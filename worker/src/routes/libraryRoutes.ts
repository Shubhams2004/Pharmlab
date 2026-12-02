import { requireD1 } from '../db/d1Client';
import { writeAuditRecord } from '../db/repositories/auditRepository';
import {
  createPersonalLibraryReference,
  deletePersonalLibraryReference,
  findPersonalLibraryReferenceById,
  listImportJobsForUser,
  listPersonalLibraryReferences,
  listSharedLibraryReferences,
} from '../db/repositories/libraryRepository';
import { upsertUserFromAuth } from '../db/repositories/usersRepository';
import { BadRequestError, NotFoundError } from '../errors/AppError';
import { requireAuth, requireOwnershipOrAdmin } from '../middleware/auth';
import { readBoundedBodyBytes, readBoundedJsonBody } from '../middleware/requestLimits';
import {
  deleteR2Object,
  getR2ObjectResponse,
  headR2Object,
  uploadR2Object,
} from '../storage/r2Service';
import { jsonSuccess, sha256Hex } from '../utils/http';
import {
  assertNonEmptyString,
  assertOptionalString,
  assertSafeId,
  parsePagination,
  validateCreatePersonalReferenceInput,
} from '../validation/validators';
import type { ApiRouter } from './router';

export function registerLibraryRoutes(router: ApiRouter, apiPrefix: string): void {
  router.on('GET', `${apiPrefix}/library/shared`, async ({ url, env, config, context }) => {
    const db = requireD1(env);
    const { limit, offset } = parsePagination(url.searchParams);
    const department = assertOptionalString(url.searchParams.get('department'), 'department', 100);

    const items = await listSharedLibraryReferences(db, {
      department,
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
  });

  router.on('GET', `${apiPrefix}/library/personal`, async ({ request, url, env, config, context, jwkProvider }) => {
    const authUser = await requireAuth(request, env, config, context, jwkProvider);
    const db = requireD1(env);
    const { limit, offset } = parsePagination(url.searchParams);

    const items = await listPersonalLibraryReferences(db, authUser.uid, limit, offset);
    return jsonSuccess(
      {
        items,
        pagination: { limit, offset, count: items.length },
      },
      config.apiVersion,
      context.requestId
    );
  });

  router.on('POST', `${apiPrefix}/library/personal`, async ({ request, env, config, context, jwkProvider }) => {
    const authUser = await requireAuth(request, env, config, context, jwkProvider);
    const db = requireD1(env);

    await upsertUserFromAuth(db, authUser);
    const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
    const validated = validateCreatePersonalReferenceInput(body);

    const created = await createPersonalLibraryReference(db, authUser.uid, validated);
    const ipHash = await sha256Hex(context.clientIp);
    await writeAuditRecord(db, {
      actorUserId: authUser.uid,
      action: 'library.personal.create',
      targetType: 'personal_library_reference',
      targetId: created.id,
      outcome: 'success',
      ipHash,
    });

    return jsonSuccess(created, config.apiVersion, context.requestId, 201);
  });

  router.on(
    'DELETE',
    `${apiPrefix}/library/personal/:id`,
    async ({ request, env, config, context, jwkProvider }) => {
      const authUser = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      const refId = assertSafeId(context.routeParams.id, 'id');

      const existing = await findPersonalLibraryReferenceById(db, refId);
      if (!existing) {
        throw new NotFoundError('Personal library reference was not found.');
      }

      requireOwnershipOrAdmin(authUser, existing.user_id);
      await deletePersonalLibraryReference(db, refId, existing.user_id);

      const ipHash = await sha256Hex(context.clientIp);
      await writeAuditRecord(db, {
        actorUserId: authUser.uid,
        action: 'library.personal.delete',
        targetType: 'personal_library_reference',
        targetId: refId,
        outcome: 'success',
        ipHash,
      });

      return jsonSuccess({ deleted: true, id: refId }, config.apiVersion, context.requestId);
    }
  );

  router.on(
    'GET',
    `${apiPrefix}/library/import-jobs`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const authUser = await requireAuth(request, env, config, context, jwkProvider);
      const db = requireD1(env);
      const { limit, offset } = parsePagination(url.searchParams);

      const jobs = await listImportJobsForUser(db, authUser.uid, limit, offset);
      return jsonSuccess(
        {
          items: jobs,
          pagination: { limit, offset, count: jobs.length },
        },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // R2 Object Storage Endpoints (private-by-default & RBAC-enforced)
  router.on(
    'GET',
    `${apiPrefix}/library/objects/metadata`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const authUser = await requireAuth(request, env, config, context, jwkProvider);
      const key = assertNonEmptyString(url.searchParams.get('key'), 'key', 3, 300);
      const meta = await headR2Object(env, authUser, key);
      return jsonSuccess(meta, config.apiVersion, context.requestId);
    }
  );

  router.on(
    'GET',
    `${apiPrefix}/library/objects`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const authUser = await requireAuth(request, env, config, context, jwkProvider);
      const key = assertNonEmptyString(url.searchParams.get('key'), 'key', 3, 300);
      return getR2ObjectResponse(env, authUser, key);
    }
  );

  router.on(
    'PUT',
    `${apiPrefix}/library/objects`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const authUser = await requireAuth(request, env, config, context, jwkProvider);
      const key = assertNonEmptyString(url.searchParams.get('key'), 'key', 3, 300);
      const fileName = assertNonEmptyString(
        url.searchParams.get('fileName') ?? key.split('/').pop(),
        'fileName',
        3,
        180
      );
      const contentType = request.headers.get('Content-Type') ?? '';
      if (!contentType) {
        throw new BadRequestError('Content-Type header is required for object upload.');
      }

      const bytes = await readBoundedBodyBytes(request, config.maxUploadBytes);
      const uploaded = await uploadR2Object(env, authUser, {
        key,
        fileName,
        contentType,
        bytes,
        maxUploadBytes: config.maxUploadBytes,
      });

      return jsonSuccess(uploaded, config.apiVersion, context.requestId, 201);
    }
  );

  router.on(
    'DELETE',
    `${apiPrefix}/library/objects`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const authUser = await requireAuth(request, env, config, context, jwkProvider);
      const key = assertNonEmptyString(url.searchParams.get('key'), 'key', 3, 300);
      const result = await deleteR2Object(env, authUser, key);
      return jsonSuccess(result, config.apiVersion, context.requestId);
    }
  );
}
