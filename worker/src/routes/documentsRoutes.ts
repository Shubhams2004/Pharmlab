import { requireD1 } from '../db/d1Client';
import { writeAuditRecord } from '../db/repositories/auditRepository';
import {
  attachUploadedFileToDocument,
  createDocumentRecord,
  createTopicMapping,
  deleteDocumentRecord,
  findDocumentById,
  findDocumentFigureById,
  getDocumentPageDetail,
  listAccessibleDocuments,
  listDocumentChapters,
  listDocumentFigures,
  listDocumentPageSummaries,
  listDocumentSections,
  listDocumentTopicMappings,
  listProcessingJobs,
  searchIndexedDocumentSections,
  updateDocumentMetadata,
  updateTopicMappingVerification,
  type AcademicDocumentRecord,
} from '../db/repositories/documentsRepository';
import { upsertUserFromAuth } from '../db/repositories/usersRepository';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  PayloadTooLargeError,
} from '../errors/AppError';
import {
  authenticateOptional,
  requireAuth,
  requireOwnershipOrAdmin,
} from '../middleware/auth';
import {
  readBoundedBodyBytes,
  readBoundedJsonBody,
  readBoundedMultipartFormData,
} from '../middleware/requestLimits';
import { runDocumentIngestionPipeline } from '../services/pdf/pdfIngestionPipeline';
import {
  deleteR2Object,
  getR2ObjectResponse,
  uploadR2Object,
} from '../storage/r2Service';
import type { AuthenticatedUser } from '../types/env';
import { jsonSuccess, sha256Hex } from '../utils/http';
import {
  assertEnum,
  assertOptionalString,
  assertSafeId,
  parsePagination,
  sanitizeSafeFileName,
  validateCreateDocumentInput,
  validateCreateTopicMappingInput,
  validateUpdateDocumentInput,
} from '../validation/validators';
import type { ApiRouter } from './router';

function assertCanReadDocument(
  doc: AcademicDocumentRecord,
  user: AuthenticatedUser | null
): void {
  if (doc.access_level === 'public' || doc.access_level === 'shared_curated') {
    return;
  }
  if (!user) {
    throw new ForbiddenError('Authentication is required to access this academic document.');
  }
  if (doc.access_level === 'authenticated') {
    return;
  }
  // private
  if (
    doc.owner_uid !== user.uid &&
    user.role !== 'administrator' &&
    user.role !== 'reviewer'
  ) {
    throw new ForbiddenError('Cross-user private academic document access is prohibited.');
  }
}

async function computeBytesSha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function registerDocumentsRoutes(router: ApiRouter, apiPrefix: string): void {
  // 1. Unified Academic Document Library Listing
  router.on(
    'GET',
    `${apiPrefix}/documents`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;

      const { limit, offset } = parsePagination(url.searchParams);
      const category = assertOptionalString(url.searchParams.get('category'), 'category', 40);
      const documentType = assertOptionalString(url.searchParams.get('documentType'), 'documentType', 40);
      const department = assertOptionalString(url.searchParams.get('department'), 'department', 100);
      const subjectCode = assertOptionalString(url.searchParams.get('subjectCode'), 'subjectCode', 40);
      const processingStatus = assertOptionalString(
        url.searchParams.get('processingStatus'),
        'processingStatus',
        40
      );
      const verificationStatus = assertOptionalString(
        url.searchParams.get('verificationStatus'),
        'verificationStatus',
        40
      );
      const q = assertOptionalString(url.searchParams.get('q'), 'q', 160);

      const isAdminOrReviewer = Boolean(
        user && (user.role === 'administrator' || user.role === 'reviewer')
      );

      const items = await listAccessibleDocuments(db, {
        viewerUid: user?.uid ?? null,
        isAdminOrReviewer,
        category,
        documentType,
        department,
        subjectCode,
        processingStatus,
        verificationStatus,
        q,
        limit,
        offset,
      });

      return jsonSuccess(
        {
          items,
          pagination: { limit, offset, count: items.length },
        },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // 2. Cross-Document Source-Based Academic Index Search (Book -> Chapter -> Section -> Topic -> Page)
  router.on(
    'GET',
    `${apiPrefix}/documents/search`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;

      const { limit, offset } = parsePagination(url.searchParams);
      const q = assertOptionalString(url.searchParams.get('q'), 'q', 180);
      const documentType = assertOptionalString(url.searchParams.get('documentType'), 'documentType', 40);
      const department = assertOptionalString(url.searchParams.get('department'), 'department', 100);
      const subjectCode = assertOptionalString(url.searchParams.get('subjectCode'), 'subjectCode', 40);
      const topicId = assertOptionalString(url.searchParams.get('topicId'), 'topicId', 120);
      const verifiedOnly = url.searchParams.get('verifiedOnly') === 'true';

      if (!q && !subjectCode && !topicId) {
        throw new BadRequestError(
          "Provide at least one search filter: 'q', 'subjectCode', or 'topicId'."
        );
      }

      const isAdminOrReviewer = Boolean(
        user && (user.role === 'administrator' || user.role === 'reviewer')
      );

      const hits = await searchIndexedDocumentSections(db, {
        viewerUid: user?.uid ?? null,
        isAdminOrReviewer,
        q,
        documentType,
        department,
        subjectCode,
        topicId,
        verifiedOnly,
        limit,
        offset,
      });

      return jsonSuccess(
        {
          items: hits,
          pagination: { limit, offset, count: hits.length },
        },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // 3. Create Academic Document (JSON draft OR Multipart PDF Upload + Auto-Ingest)
  router.on(
    'POST',
    `${apiPrefix}/documents`,
    async ({ request, env, config, context, jwkProvider }) => {
      const user = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      await upsertUserFromAuth(db, user);
      const contentType = (request.headers.get('Content-Type') ?? '').toLowerCase();
      const ipHash = await sha256Hex(context.clientIp);

      if (contentType.includes('multipart/form-data')) {
        const form = await readBoundedMultipartFormData(request, config.maxUploadBytes);
        const fileEntry = form.get('file');
        if (!fileEntry || typeof fileEntry === 'string') {
          throw new BadRequestError("Multipart field 'file' containing a PDF document is required.");
        }
        const file = fileEntry as File;
        if (file.size > config.maxUploadBytes) {
          throw new PayloadTooLargeError(config.maxUploadBytes);
        }

        const rawPayload: Record<string, unknown> = {
          title: form.get('title') ?? file.name.replace(/\.pdf$/i, ''),
          documentType: form.get('documentType') ?? 'textbook',
          department: form.get('department') ?? 'general',
          subjectCode: form.get('subjectCode') ?? undefined,
          authors: form.get('authors') ?? undefined,
          edition: form.get('edition') ?? undefined,
          publisher: form.get('publisher') ?? undefined,
          isbnOrDoi: form.get('isbnOrDoi') ?? undefined,
          publicationYear: form.get('publicationYear') ?? undefined,
          language: form.get('language') ?? undefined,
          sourceType: form.get('sourceType') ?? undefined,
          sourceName: form.get('sourceName') ?? undefined,
          sourceUrl: form.get('sourceUrl') ?? undefined,
          licenseType: form.get('licenseType') ?? undefined,
          attributionText: form.get('attributionText') ?? undefined,
          accessLevel: form.get('accessLevel') ?? 'private',
        };

        const validated = validateCreateDocumentInput(rawPayload);
        if (
          validated.accessLevel !== 'private' &&
          !['contributor', 'reviewer', 'administrator'].includes(user.role)
        ) {
          throw new ForbiddenError(
            'Only contributors, reviewers, or administrators can publish shared or public documents directly.'
          );
        }

        const bytes = new Uint8Array(await file.arrayBuffer());
        const docId = `doc_${crypto.randomUUID()}`;
        const safeFileName = sanitizeSafeFileName(file.name, `${docId}.pdf`);
        const objectKey = `private/${user.uid}/documents/${docId}/${safeFileName}`;

        const storedObj = await uploadR2Object(env, user, {
          key: objectKey,
          fileName: safeFileName,
          contentType: file.type || 'application/pdf',
          bytes,
          maxUploadBytes: config.maxUploadBytes,
          customMetadata: {
            documentId: docId,
            documentType: validated.documentType,
          },
        });

        const checksum = await computeBytesSha256Hex(bytes);

        await createDocumentRecord(db, {
          id: docId,
          ownerUid: user.uid,
          ...validated,
          processingStatus: 'uploaded',
        });

        await attachUploadedFileToDocument(db, docId, {
          r2ObjectKey: storedObj.key,
          fileName: safeFileName,
          mimeType: storedObj.contentType || 'application/pdf',
          fileSizeBytes: storedObj.size,
          checksumSha256: checksum,
        });

        await writeAuditRecord(db, {
          actorUserId: user.uid,
          action: 'document.upload',
          targetType: 'academic_document',
          targetId: docId,
          outcome: 'success',
          ipHash,
          metadata: {
            fileName: safeFileName,
            size: storedObj.size,
            documentType: validated.documentType,
          },
        });

        const processImmediately = form.get('processImmediately') !== 'false';
        if (processImmediately) {
          const processingResult = await runDocumentIngestionPipeline(
            env,
            db,
            user,
            docId,
            ipHash
          );
          return jsonSuccess(processingResult, config.apiVersion, context.requestId, 201);
        }

        const doc = await findDocumentById(db, docId);
        return jsonSuccess({ document: doc }, config.apiVersion, context.requestId, 201);
      }

      // JSON metadata scaffold creation (then binary uploaded via PUT /documents/:id/upload)
      const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
      const validated = validateCreateDocumentInput(body);
      if (
        validated.accessLevel !== 'private' &&
        !['contributor', 'reviewer', 'administrator'].includes(user.role)
      ) {
        throw new ForbiddenError(
          'Only contributors, reviewers, or administrators can publish shared or public documents directly.'
        );
      }

      const created = await createDocumentRecord(db, {
        ownerUid: user.uid,
        ...validated,
        processingStatus: 'draft_metadata',
      });

      await writeAuditRecord(db, {
        actorUserId: user.uid,
        action: 'document.create',
        targetType: 'academic_document',
        targetId: created.id,
        outcome: 'success',
        ipHash,
        metadata: { documentType: created.document_type, accessLevel: created.access_level },
      });

      return jsonSuccess({ document: created }, config.apiVersion, context.requestId, 201);
    }
  );

  // 4. Upload Raw PDF Binary to Private R2 Storage
  router.on(
    'PUT',
    `${apiPrefix}/documents/:id/upload`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const user = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) {
        throw new NotFoundError('Academic document was not found.');
      }
      requireOwnershipOrAdmin(user, doc.owner_uid);

      const rawFileName =
        url.searchParams.get('fileName') ||
        doc.file_name ||
        `${docId}.pdf`;
      const safeFileName = sanitizeSafeFileName(rawFileName, `${docId}.pdf`);
      const contentType = request.headers.get('Content-Type') || 'application/pdf';
      const bytes = await readBoundedBodyBytes(request, config.maxUploadBytes);
      const objectKey = `private/${doc.owner_uid}/documents/${doc.id}/${safeFileName}`;

      const stored = await uploadR2Object(env, user, {
        key: objectKey,
        fileName: safeFileName,
        contentType,
        bytes,
        maxUploadBytes: config.maxUploadBytes,
        customMetadata: {
          documentId: doc.id,
          documentType: doc.document_type,
        },
      });

      const checksum = await computeBytesSha256Hex(bytes);
      const updated = await attachUploadedFileToDocument(db, doc.id, {
        r2ObjectKey: stored.key,
        fileName: safeFileName,
        mimeType: stored.contentType || 'application/pdf',
        fileSizeBytes: stored.size,
        checksumSha256: checksum,
      });

      const ipHash = await sha256Hex(context.clientIp);
      await writeAuditRecord(db, {
        actorUserId: user.uid,
        action: 'document.upload',
        targetType: 'academic_document',
        targetId: doc.id,
        outcome: 'success',
        ipHash,
        metadata: { fileName: safeFileName, size: stored.size },
      });

      return jsonSuccess({ document: updated }, config.apiVersion, context.requestId);
    }
  );

  // 5. Run Server-Side PDF Processing Pipeline
  router.on(
    'POST',
    `${apiPrefix}/documents/:id/process`,
    async ({ request, env, config, context, jwkProvider }) => {
      const user = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      await upsertUserFromAuth(db, user);
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) {
        throw new NotFoundError('Academic document was not found.');
      }
      requireOwnershipOrAdmin(user, doc.owner_uid);

      const ipHash = await sha256Hex(context.clientIp);
      const result = await runDocumentIngestionPipeline(env, db, user, docId, ipHash);

      return jsonSuccess(result, config.apiVersion, context.requestId);
    }
  );

  // 6. Get Document Details, Processing Jobs, Chapters, Page Summaries, Figures, Topic Links
  router.on(
    'GET',
    `${apiPrefix}/documents/:id`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) {
        throw new NotFoundError('Academic document was not found.');
      }
      assertCanReadDocument(doc, user);

      const [jobs, chapters, pages, figures, topicMappings] = await Promise.all([
        listProcessingJobs(db, docId),
        listDocumentChapters(db, docId),
        listDocumentPageSummaries(db, docId),
        listDocumentFigures(db, docId),
        listDocumentTopicMappings(db, docId),
      ]);

      return jsonSuccess(
        {
          document: doc,
          jobs,
          chapters,
          pages,
          figures,
          topicMappings,
        },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // 7. Update Metadata or Reviewer Verification Status
  router.on(
    'PATCH',
    `${apiPrefix}/documents/:id`,
    async ({ request, env, config, context, jwkProvider }) => {
      const user = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      await upsertUserFromAuth(db, user);
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) {
        throw new NotFoundError('Academic document was not found.');
      }

      const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
      const patch = validateUpdateDocumentInput(body);

      const isReviewerOrAdmin = user.role === 'reviewer' || user.role === 'administrator';
      if (patch.verificationStatus !== undefined && !isReviewerOrAdmin) {
        throw new ForbiddenError(
          'Only reviewers or administrators can verify or reject academic documents.'
        );
      }
      if (
        (patch.accessLevel === 'shared_curated' || patch.accessLevel === 'public') &&
        !isReviewerOrAdmin
      ) {
        throw new ForbiddenError(
          'Publishing documents as shared curated or public requires reviewer or administrator approval.'
        );
      }
      if (!isReviewerOrAdmin) {
        requireOwnershipOrAdmin(user, doc.owner_uid);
      }

      const updated = await updateDocumentMetadata(db, docId, {
        ...patch,
        ...(patch.verificationStatus === 'verified'
          ? { verifiedBy: user.uid, verifiedAt: new Date().toISOString() }
          : {}),
      });

      const ipHash = await sha256Hex(context.clientIp);
      await writeAuditRecord(db, {
        actorUserId: user.uid,
        action: 'document.update',
        targetType: 'academic_document',
        targetId: docId,
        outcome: 'success',
        ipHash,
        metadata: {
          verificationStatus: patch.verificationStatus ?? doc.verification_status,
          accessLevel: patch.accessLevel ?? doc.access_level,
        },
      });

      return jsonSuccess({ document: updated }, config.apiVersion, context.requestId);
    }
  );

  // 8. Delete Document + Cascading D1 Records + Private R2 Binary
  router.on(
    'DELETE',
    `${apiPrefix}/documents/:id`,
    async ({ request, env, config, context, jwkProvider }) => {
      const user = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) {
        throw new NotFoundError('Academic document was not found.');
      }
      requireOwnershipOrAdmin(user, doc.owner_uid);

      const figures = await listDocumentFigures(db, docId);
      for (const fig of figures) {
        if (fig.r2_object_key) {
          await deleteR2Object(env, user, fig.r2_object_key).catch(() => undefined);
        }
      }
      if (doc.r2_object_key) {
        await deleteR2Object(env, user, doc.r2_object_key).catch(() => undefined);
      }

      await deleteDocumentRecord(db, docId);

      const ipHash = await sha256Hex(context.clientIp);
      await writeAuditRecord(db, {
        actorUserId: user.uid,
        action: 'document.delete',
        targetType: 'academic_document',
        targetId: docId,
        outcome: 'success',
        ipHash,
      });

      return jsonSuccess({ deleted: true, id: docId }, config.apiVersion, context.requestId);
    }
  );

  // 9. Stream Original PDF File from Private R2 Storage (with Document RBAC Check)
  router.on(
    'GET',
    `${apiPrefix}/documents/:id/file`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) {
        throw new NotFoundError('Academic document was not found.');
      }
      assertCanReadDocument(doc, user);

      if (!doc.r2_object_key) {
        throw new NotFoundError('No PDF binary is linked to this document.');
      }

      // If access check above granted read via shared_curated/public/authenticated, pass service read
      // for owner key when access_level is shared/public, while preserving strict private R2 isolation.
      const effectiveReader: AuthenticatedUser | null =
        doc.access_level === 'private'
          ? user
          : {
              uid: doc.owner_uid,
              email: user?.email ?? null,
              emailVerified: true,
              displayName: user?.displayName ?? null,
              role: user?.role ?? 'student',
              tokenIssuedAt: 0,
              tokenExpiresAt: 0,
            };

      return getR2ObjectResponse(env, effectiveReader, doc.r2_object_key);
    }
  );

  // 10. Stream Extracted JPEG Figure File from R2
  router.on(
    'GET',
    `${apiPrefix}/documents/:id/figures/:figureId/file`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;
      const docId = assertSafeId(context.routeParams.id, 'id');
      const figureId = assertSafeId(context.routeParams.figureId, 'figureId');

      const doc = await findDocumentById(db, docId);
      if (!doc) throw new NotFoundError('Academic document was not found.');
      assertCanReadDocument(doc, user);

      const figure = await findDocumentFigureById(db, docId, figureId);
      if (!figure || !figure.r2_object_key) {
        throw new NotFoundError('Extracted figure image was not found.');
      }

      const effectiveReader: AuthenticatedUser | null =
        doc.access_level === 'private'
          ? user
          : {
              uid: doc.owner_uid,
              email: user?.email ?? null,
              emailVerified: true,
              displayName: user?.displayName ?? null,
              role: user?.role ?? 'student',
              tokenIssuedAt: 0,
              tokenExpiresAt: 0,
            };

      return getR2ObjectResponse(env, effectiveReader, figure.r2_object_key);
    }
  );

  // 11. Page-by-Page Extracted Content (Exact Original Page Number)
  router.on(
    'GET',
    `${apiPrefix}/documents/:id/pages/:pageNumber`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;
      const docId = assertSafeId(context.routeParams.id, 'id');
      const pageNum = Number.parseInt(context.routeParams.pageNumber, 10);
      if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > 10000) {
        throw new BadRequestError("Route parameter 'pageNumber' must be a positive integer.");
      }

      const doc = await findDocumentById(db, docId);
      if (!doc) {
        throw new NotFoundError('Academic document was not found.');
      }
      assertCanReadDocument(doc, user);

      const detail = await getDocumentPageDetail(db, docId, pageNum);
      if (!detail.page) {
        throw new NotFoundError(`Extracted page ${pageNum} was not found for this document.`);
      }

      return jsonSuccess(
        {
          documentId: doc.id,
          documentTitle: doc.title,
          verificationStatus: doc.verification_status,
          pageNumber: pageNum,
          page: detail.page,
          chapter: detail.chapter,
          sections: detail.sections,
          figures: detail.figures,
        },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // 12. Document Chapters & Sections
  router.on(
    'GET',
    `${apiPrefix}/documents/:id/chapters`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) throw new NotFoundError('Academic document was not found.');
      assertCanReadDocument(doc, user);

      const chapters = await listDocumentChapters(db, docId);
      return jsonSuccess({ items: chapters }, config.apiVersion, context.requestId);
    }
  );

  router.on(
    'GET',
    `${apiPrefix}/documents/:id/sections`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) throw new NotFoundError('Academic document was not found.');
      assertCanReadDocument(doc, user);

      const { limit, offset } = parsePagination(url.searchParams);
      const chapterId = assertOptionalString(url.searchParams.get('chapterId'), 'chapterId', 80);
      const sectionType = assertOptionalString(url.searchParams.get('sectionType'), 'sectionType', 40);

      const sections = await listDocumentSections(db, docId, {
        chapterId,
        sectionType,
        limit,
        offset,
      });

      return jsonSuccess(
        { items: sections, pagination: { limit, offset, count: sections.length } },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // 13. Syllabus Topic Links & Verification
  router.on(
    'GET',
    `${apiPrefix}/documents/:id/topic-links`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) throw new NotFoundError('Academic document was not found.');
      assertCanReadDocument(doc, user);

      const links = await listDocumentTopicMappings(db, docId);
      return jsonSuccess({ items: links }, config.apiVersion, context.requestId);
    }
  );

  router.on(
    'POST',
    `${apiPrefix}/documents/:id/topic-links`,
    async ({ request, env, config, context, jwkProvider }) => {
      const user = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      await upsertUserFromAuth(db, user);
      const docId = assertSafeId(context.routeParams.id, 'id');

      const doc = await findDocumentById(db, docId);
      if (!doc) throw new NotFoundError('Academic document was not found.');
      requireOwnershipOrAdmin(user, doc.owner_uid);

      const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
      const input = validateCreateTopicMappingInput(body);

      const created = await createTopicMapping(db, {
        documentId: docId,
        chapterId: input.chapterId,
        sectionId: input.sectionId,
        syllabusSubjectCode: input.syllabusSubjectCode,
        syllabusTopicId: input.syllabusTopicId,
        topicTitle: input.topicTitle,
        pageNumber: input.pageNumber,
        endPage: input.endPage,
        relevanceNote: input.relevanceNote,
        mappingOrigin: 'manual',
        verificationStatus: 'pending_review',
        createdBy: user.uid,
      });

      const ipHash = await sha256Hex(context.clientIp);
      await writeAuditRecord(db, {
        actorUserId: user.uid,
        action: 'document.topic_link.create',
        targetType: 'academic_document',
        targetId: docId,
        outcome: 'success',
        ipHash,
        metadata: {
          linkId: created.id,
          syllabusTopicId: created.syllabus_topic_id,
          pageNumber: created.page_number,
        },
      });

      return jsonSuccess(created, config.apiVersion, context.requestId, 201);
    }
  );

  router.on(
    'PATCH',
    `${apiPrefix}/documents/:id/topic-links/:linkId`,
    async ({ request, env, config, context, jwkProvider }) => {
      const user = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      const docId = assertSafeId(context.routeParams.id, 'id');
      const linkId = assertSafeId(context.routeParams.linkId, 'linkId');

      const doc = await findDocumentById(db, docId);
      if (!doc) throw new NotFoundError('Academic document was not found.');

      const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
      const nextStatus = assertEnum(body.verificationStatus, 'verificationStatus', [
        'unverified',
        'pending_review',
        'verified',
      ] as const);
      const relevanceNote = assertOptionalString(body.relevanceNote, 'relevanceNote', 600);

      if (
        nextStatus === 'verified' &&
        user.role !== 'reviewer' &&
        user.role !== 'administrator'
      ) {
        throw new ForbiddenError(
          'Only reviewers or administrators can mark a syllabus topic mapping as verified.'
        );
      }
      if (user.role !== 'reviewer' && user.role !== 'administrator') {
        requireOwnershipOrAdmin(user, doc.owner_uid);
      }

      const updated = await updateTopicMappingVerification(
        db,
        docId,
        linkId,
        nextStatus,
        relevanceNote
      );
      if (!updated) {
        throw new NotFoundError('Topic mapping link was not found.');
      }

      return jsonSuccess(updated, config.apiVersion, context.requestId);
    }
  );
}
