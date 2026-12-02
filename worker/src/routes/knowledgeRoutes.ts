import { requireD1 } from '../db/d1Client';
import { BadRequestError } from '../errors/AppError';
import { authenticateOptional } from '../middleware/auth';
import { readBoundedJsonBody } from '../middleware/requestLimits';
import {
  comparePassagesAcrossSources,
  generateSourceGroundedExplanation,
} from '../services/knowledge/explanationEngine';
import {
  listKnowledgeFilterOptions,
  retrieveGroundedPassages,
} from '../services/knowledge/retrievalEngine';
import { jsonSuccess } from '../utils/http';
import {
  assertNonEmptyString,
  assertOptionalString,
  assertSafeId,
  parsePagination,
} from '../validation/validators';
import type { ApiRouter } from './router';

function parseStringArrayField(raw: unknown, maxItems = 12, maxLen = 140): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, maxLen))
    .slice(0, maxItems);
}

function parseSafeIdArrayField(raw: unknown, maxItems = 12): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw.slice(0, maxItems)) {
    if (typeof item === 'string' && item.trim().length > 0) {
      out.push(assertSafeId(item, 'documentIds'));
    }
  }
  return out;
}

export function registerKnowledgeRoutes(router: ApiRouter, apiPrefix: string): void {
  // 1. Unified Academic Filter Facets (accessible books & chapters for Search UI)
  router.on(
    'GET',
    `${apiPrefix}/knowledge/filters`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;

      const isAdminOrReviewer = Boolean(
        user && (user.role === 'administrator' || user.role === 'reviewer')
      );

      const facets = await listKnowledgeFilterOptions(db, user?.uid ?? null, isAdminOrReviewer);

      return jsonSuccess(
        {
          documents: facets.documents,
          chapters: facets.chapters,
          externalAiAvailable: config.bindings.geminiConfigured,
        },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // 2. Unified Multi-Textbook Retrieval Search
  router.on(
    'GET',
    `${apiPrefix}/knowledge/search`,
    async ({ request, url, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;

      const { limit, offset } = parsePagination(url.searchParams);
      const q = assertOptionalString(url.searchParams.get('q'), 'q', 200);
      const course = assertOptionalString(url.searchParams.get('course'), 'course', 60);
      const subjectCode = assertOptionalString(url.searchParams.get('subjectCode'), 'subjectCode', 40);
      const department = assertOptionalString(url.searchParams.get('department'), 'department', 100);
      const category = assertOptionalString(url.searchParams.get('category'), 'category', 40);
      const documentType = assertOptionalString(url.searchParams.get('documentType'), 'documentType', 40);
      const rawDocId = url.searchParams.get('documentId');
      const documentId = rawDocId ? assertSafeId(rawDocId, 'documentId') : null;
      const rawChapterId = url.searchParams.get('chapterId');
      const chapterId = rawChapterId ? assertSafeId(rawChapterId, 'chapterId') : null;
      const topicId = assertOptionalString(url.searchParams.get('topicId'), 'topicId', 120);
      const verifiedOnly = url.searchParams.get('verifiedOnly') === 'true';

      if (!q && !subjectCode && !topicId && !documentId && !chapterId && !category) {
        throw new BadRequestError(
          "Provide at least one search filter such as 'q', 'subjectCode', 'topicId', 'documentId', 'chapterId', or 'category'."
        );
      }

      const isAdminOrReviewer = Boolean(
        user && (user.role === 'administrator' || user.role === 'reviewer')
      );

      const retrieval = await retrieveGroundedPassages(db, {
        viewerUid: user?.uid ?? null,
        isAdminOrReviewer,
        query: q,
        course,
        subjectCode,
        department,
        category,
        documentType,
        documentId,
        chapterId,
        topicId,
        verifiedOnly,
        limit,
        offset,
      });

      return jsonSuccess(
        {
          ...retrieval,
          pagination: {
            limit,
            offset,
            count: retrieval.passages.length,
            total: retrieval.totalMatchedPassages,
          },
        },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // 3. Study Mode Topic Context: Retrieval + Academic Explanations + Multi-Source Comparison
  router.on(
    'POST',
    `${apiPrefix}/knowledge/topic-context`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;

      const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
      const topicTitle = assertNonEmptyString(body.topicTitle, 'topicTitle', 2, 220);
      const query = assertOptionalString(body.query, 'query', 220) ?? topicTitle;
      const topicId = assertOptionalString(body.topicId, 'topicId', 120);
      const subjectCode = assertOptionalString(body.subjectCode, 'subjectCode', 40);
      const course = assertOptionalString(body.course, 'course', 60);
      const department = assertOptionalString(body.department, 'department', 100);
      const subtopics = parseStringArrayField(body.subtopics, 12, 160);
      const keywords = parseStringArrayField(body.keywords, 16, 80);
      const documentIds = parseSafeIdArrayField(body.documentIds, 10);
      const includeAiSynthesis = Boolean(body.includeAiSynthesis);
      const verifiedOnly = Boolean(body.verifiedOnly);

      const isAdminOrReviewer = Boolean(
        user && (user.role === 'administrator' || user.role === 'reviewer')
      );

      const retrieval = await retrieveGroundedPassages(
        db,
        {
          viewerUid: user?.uid ?? null,
          isAdminOrReviewer,
          query,
          course,
          subjectCode,
          department,
          topicId,
          documentIds: documentIds.length > 0 ? documentIds : null,
          verifiedOnly,
          limit: 24,
          offset: 0,
        },
        [...keywords, ...subtopics.slice(0, 4)]
      );

      const explanationBundle = await generateSourceGroundedExplanation({
        topicTitle,
        passages: retrieval.passages,
        subtopics,
        geminiApiKey: config.geminiApiKey,
        includeAiSynthesis,
        extraLimitations: retrieval.scannedDocumentsNotice,
      });

      const multiSourceComparison = comparePassagesAcrossSources(
        topicTitle,
        retrieval.passages
      );

      return jsonSuccess(
        {
          topicTitle,
          topicId,
          subjectCode,
          retrieval,
          explanationBundle,
          multiSourceComparison,
        },
        config.apiVersion,
        context.requestId
      );
    }
  );

  // 4. Dedicated Multi-Source Book Comparison Endpoint
  router.on(
    'POST',
    `${apiPrefix}/knowledge/compare`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;

      const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
      const topicTitle = assertNonEmptyString(body.topicTitle, 'topicTitle', 2, 220);
      const query = assertOptionalString(body.query, 'query', 220) ?? topicTitle;
      const subjectCode = assertOptionalString(body.subjectCode, 'subjectCode', 40);
      const topicId = assertOptionalString(body.topicId, 'topicId', 120);
      const documentIds = parseSafeIdArrayField(body.documentIds, 8);

      const isAdminOrReviewer = Boolean(
        user && (user.role === 'administrator' || user.role === 'reviewer')
      );

      const retrieval = await retrieveGroundedPassages(db, {
        viewerUid: user?.uid ?? null,
        isAdminOrReviewer,
        query,
        subjectCode,
        topicId,
        documentIds: documentIds.length > 0 ? documentIds : null,
        limit: 30,
        offset: 0,
      });

      const comparison = comparePassagesAcrossSources(topicTitle, retrieval.passages);

      return jsonSuccess(
        {
          comparison,
          matchedBooks: retrieval.matchedBooks,
          passagesCount: retrieval.passages.length,
        },
        config.apiVersion,
        context.requestId
      );
    }
  );
}
