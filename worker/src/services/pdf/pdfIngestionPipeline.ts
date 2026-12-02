import { executeStatement } from '../../db/d1Client';
import { writeAuditRecord } from '../../db/repositories/auditRepository';
import {
  clearExtractedDocumentArtifacts,
  createProcessingJob,
  createTopicMapping,
  findDocumentById,
  listDocumentChapters,
  listDocumentFigures,
  listDocumentPageSummaries,
  listDocumentTopicMappings,
  updateDocumentProcessingState,
  updateProcessingJob,
  type AcademicDocumentRecord,
  type DocumentProcessingJobRecord,
} from '../../db/repositories/documentsRepository';
import { BadRequestError, NotFoundError } from '../../errors/AppError';
import { uploadR2Object } from '../../storage/r2Service';
import type { AuthenticatedUser, Env } from '../../types/env';
import { parsePdfBinaryDocument } from './pdfBinaryParser';
import { extractDocumentStructure } from './pdfStructureExtractor';
import { suggestSyllabusTopicMappings } from './syllabusLinker';

export const PARSER_ENGINE_VERSION = 'pharmlab-worker-pdf-v1';

export interface DocumentProcessingSummary {
  document: AcademicDocumentRecord;
  job: DocumentProcessingJobRecord;
  chaptersCount: number;
  sectionsCount: number;
  tablesCount: number;
  figuresCount: number;
  suggestedTopicsCount: number;
  warnings: string[];
}

export async function runDocumentIngestionPipeline(
  env: Env,
  db: D1Database,
  user: AuthenticatedUser,
  documentId: string,
  ipHash: string
): Promise<DocumentProcessingSummary> {
  const doc = await findDocumentById(db, documentId);
  if (!doc) {
    throw new NotFoundError('Academic document was not found.');
  }
  if (!doc.r2_object_key) {
    throw new BadRequestError(
      'No PDF binary is stored in R2 for this document yet. Upload the PDF first.'
    );
  }
  if (!env.STORAGE) {
    throw new BadRequestError('R2 storage binding is not configured.');
  }

  const job = await createProcessingJob(db, documentId, user.uid);
  const warnings: string[] = [];

  try {
    // Stage 1: Validate
    await updateDocumentProcessingState(db, documentId, {
      processingStatus: 'validating',
      processingError: null,
    });
    await updateProcessingJob(db, job.id, {
      stage: 'validate',
      status: 'running',
      progressPercent: 18,
    });

    const r2Object = await env.STORAGE.get(doc.r2_object_key);
    if (!r2Object) {
      throw new Error('Stored PDF object could not be retrieved from R2 bucket.');
    }
    const rawBuffer = await r2Object.arrayBuffer();
    const pdfBytes = new Uint8Array(rawBuffer);

    // Stage 2: Extract raw PDF objects, streams, text runs, Outlines, images
    await updateDocumentProcessingState(db, documentId, {
      processingStatus: 'extracting',
      processingError: null,
    });
    await updateProcessingJob(db, job.id, {
      stage: 'extract',
      status: 'running',
      progressPercent: 42,
    });

    const parsedPdf = await parsePdfBinaryDocument(pdfBytes);

    // Stage 3: Structure pages -> chapters, headings, paragraphs, tables, figures, scanned check
    await updateDocumentProcessingState(db, documentId, {
      processingStatus: 'structuring',
      processingError: null,
    });
    await updateProcessingJob(db, job.id, {
      stage: 'structure',
      status: 'running',
      progressPercent: 68,
      pagesTotal: parsedPdf.pageCount,
    });

    const structure = extractDocumentStructure(parsedPdf);
    warnings.push(...structure.warnings);

    // Stage 4: Persist structured artifacts cleanly in D1 (no binaries in D1)
    await updateProcessingJob(db, job.id, {
      stage: 'index',
      status: 'running',
      progressPercent: 84,
      pagesTotal: structure.pageCount,
      pagesProcessed: structure.pages.length,
    });

    await clearExtractedDocumentArtifacts(db, documentId);

    const chapterIdMap = new Map<string, string>();
    const sectionIdMap = new Map<string, string>();
    const now = new Date().toISOString();

    for (const ch of structure.chapters) {
      const dbChapterId = `ch_${crypto.randomUUID()}`;
      chapterIdMap.set(ch.tempId, dbChapterId);
      await executeStatement(
        db,
        `INSERT INTO document_chapters (
          id, document_id, parent_chapter_id, chapter_number, title, level,
          start_page, end_page, sort_order, source_origin, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          dbChapterId,
          documentId,
          ch.parentTempId ? chapterIdMap.get(ch.parentTempId) ?? null : null,
          ch.chapterNumber,
          ch.title,
          ch.level,
          ch.startPage,
          ch.endPage,
          ch.sortOrder,
          ch.sourceOrigin,
          now,
        ]
      );
    }

    for (const page of structure.pages) {
      const pageId = `pg_${crypto.randomUUID()}`;
      await executeStatement(
        db,
        `INSERT INTO document_pages (
          id, document_id, page_number, text_content, char_count, paragraph_count,
          has_extractable_text, is_scanned_suspect, images_count, tables_count,
          extraction_warnings_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pageId,
          documentId,
          page.pageNumber,
          page.textContent,
          page.charCount,
          page.paragraphCount,
          page.hasExtractableText ? 1 : 0,
          page.isScannedSuspect ? 1 : 0,
          page.imagesCount,
          page.tablesCount,
          JSON.stringify(page.warnings),
          now,
        ]
      );
    }

    let tablesCount = 0;
    for (const sec of structure.sections) {
      const dbSectionId = `sec_${crypto.randomUUID()}`;
      sectionIdMap.set(sec.tempId, dbSectionId);
      if (sec.sectionType === 'table') tablesCount += 1;

      await executeStatement(
        db,
        `INSERT INTO document_sections (
          id, document_id, chapter_id, page_number, page_end, section_type,
          heading, content_text, structured_json, sort_order, content_origin,
          verification_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unverified', ?)`,
        [
          dbSectionId,
          documentId,
          sec.chapterTempId ? chapterIdMap.get(sec.chapterTempId) ?? null : null,
          sec.pageNumber,
          sec.pageEnd,
          sec.sectionType,
          sec.heading,
          sec.contentText,
          sec.structuredJson,
          sec.sortOrder,
          sec.contentOrigin,
          now,
        ]
      );
    }

    // Store extracted JPEG figure binaries in private R2 namespace only if cleanly extractable;
    // otherwise store metadata + honest extraction note in D1.
    for (let fIdx = 0; fIdx < structure.figures.length; fIdx += 1) {
      const fig = structure.figures[fIdx];
      let figureR2Key: string | null = null;
      if (fig.rawJpegBytes && fig.rawJpegBytes.byteLength > 0 && fig.rawJpegBytes.byteLength <= 4 * 1024 * 1024) {
        try {
          const safeName = `fig_p${fig.pageNumber}_${fIdx + 1}.jpg`;
          const figKey = `private/${doc.owner_uid}/documents/${documentId}/figures/${safeName}`;
          await uploadR2Object(env, user, {
            key: figKey,
            fileName: safeName,
            contentType: 'image/jpeg',
            bytes: fig.rawJpegBytes,
            maxUploadBytes: 4 * 1024 * 1024,
            customMetadata: {
              documentId,
              pageNumber: String(fig.pageNumber),
            },
          });
          figureR2Key = figKey;
        } catch {
          // Leave null if figure storage blocked by ownership/size; metadata remains intact
        }
      }

      await executeStatement(
        db,
        `INSERT INTO document_figures (
          id, document_id, page_number, object_name, width, height,
          color_space, filter_name, caption_text, r2_object_key, extraction_note, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `fig_${crypto.randomUUID()}`,
          documentId,
          fig.pageNumber,
          fig.objectName,
          fig.width,
          fig.height,
          fig.colorSpace,
          fig.filterName,
          fig.captionText,
          figureR2Key,
          fig.extractionNote,
          now,
        ]
      );
    }

    // Suggest unverified PCI syllabus topic mappings
    const suggestions = suggestSyllabusTopicMappings(structure, doc.subject_code);
    for (const sug of suggestions) {
      await createTopicMapping(db, {
        documentId,
        chapterId: sug.chapterTempId ? chapterIdMap.get(sug.chapterTempId) ?? null : null,
        sectionId: sug.sectionTempId ? sectionIdMap.get(sug.sectionTempId) ?? null : null,
        syllabusSubjectCode: sug.syllabusSubjectCode,
        syllabusTopicId: sug.syllabusTopicId,
        topicTitle: sug.topicTitle,
        pageNumber: sug.pageNumber,
        endPage: sug.endPage,
        relevanceNote: sug.relevanceNote,
        mappingOrigin: 'auto_keyword_match',
        verificationStatus: 'unverified',
        createdBy: user.uid,
      });
    }

    const completedAt = new Date().toISOString();
    const processingError =
      structure.processingStatus === 'scanned_ocr_required'
        ? warnings[0] || 'Scanned PDF requires OCR; no selectable text extracted.'
        : null;

    await updateDocumentProcessingState(db, documentId, {
      processingStatus: structure.processingStatus,
      processingError,
      pageCount: structure.pageCount,
      searchablePagesCount: structure.searchablePagesCount,
      isScannedPdf: structure.isScannedPdf,
      parserEngine: PARSER_ENGINE_VERSION,
      authorsIfEmpty: parsedPdf.info.author ?? null,
    });

    await updateProcessingJob(db, job.id, {
      stage: structure.processingStatus === 'indexed' ? 'review' : 'complete',
      status: warnings.length > 0 ? 'completed_with_warnings' : 'completed',
      progressPercent: 100,
      pagesTotal: structure.pageCount,
      pagesProcessed: structure.pages.length,
      chaptersDetected: structure.chapters.length,
      sectionsExtracted: structure.sections.length,
      tablesDetected: tablesCount,
      figuresDetected: structure.figures.length,
      warnings,
      errorMessage: processingError,
      completedAt,
    });

    await writeAuditRecord(db, {
      actorUserId: user.uid,
      action: 'document.process',
      targetType: 'academic_document',
      targetId: documentId,
      outcome: 'success',
      ipHash,
      metadata: {
        jobId: job.id,
        processingStatus: structure.processingStatus,
        pageCount: structure.pageCount,
        searchablePagesCount: structure.searchablePagesCount,
        chaptersDetected: structure.chapters.length,
        sectionsExtracted: structure.sections.length,
        tablesDetected: tablesCount,
        figuresDetected: structure.figures.length,
      },
    });

    const updatedDoc = (await findDocumentById(db, documentId))!;
    const completedJob = (await db
      .prepare('SELECT * FROM document_processing_jobs WHERE id = ? LIMIT 1')
      .bind(job.id)
      .first<DocumentProcessingJobRecord>())!;

    return {
      document: updatedDoc,
      job: completedJob,
      chaptersCount: structure.chapters.length,
      sectionsCount: structure.sections.length,
      tablesCount,
      figuresCount: structure.figures.length,
      suggestedTopicsCount: suggestions.length,
      warnings,
    };
  } catch (err) {
    const errMsg =
      err instanceof Error ? err.message : 'PDF processing pipeline failed unexpectedly.';
    const completedAt = new Date().toISOString();

    await updateDocumentProcessingState(db, documentId, {
      processingStatus: 'failed',
      processingError: errMsg,
      parserEngine: PARSER_ENGINE_VERSION,
    });

    await updateProcessingJob(db, job.id, {
      stage: 'complete',
      status: 'failed',
      progressPercent: 100,
      warnings,
      errorMessage: errMsg,
      completedAt,
    });

    await writeAuditRecord(db, {
      actorUserId: user.uid,
      action: 'document.process',
      targetType: 'academic_document',
      targetId: documentId,
      outcome: 'failure',
      ipHash,
      metadata: {
        jobId: job.id,
        error: errMsg.slice(0, 240),
      },
    });

    throw new BadRequestError(`PDF extraction failed: ${errMsg}`, {
      documentId,
      jobId: job.id,
    });
  }
}

export async function getFullDocumentBundle(db: D1Database, documentId: string) {
  const document = await findDocumentById(db, documentId);
  if (!document) return null;

  const [chapters, pages, figures, topicMappings] = await Promise.all([
    listDocumentChapters(db, documentId),
    listDocumentPageSummaries(db, documentId),
    listDocumentFigures(db, documentId),
    listDocumentTopicMappings(db, documentId),
  ]);

  return {
    document,
    chapters,
    pages,
    figures,
    topicMappings,
  };
}
