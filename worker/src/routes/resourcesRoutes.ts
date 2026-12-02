import { requireD1 } from '../db/d1Client';
import { writeAuditRecord } from '../db/repositories/auditRepository';
import {
  createResourceScaffold,
  findResourceWithDetails,
  listResources,
} from '../db/repositories/resourcesRepository';
import { ForbiddenError, NotFoundError } from '../errors/AppError';
import { authenticateOptional, requireAuth, requireRole } from '../middleware/auth';
import { readBoundedJsonBody } from '../middleware/requestLimits';
import { headR2Object } from '../storage/r2Service';
import { jsonSuccess, sha256Hex } from '../utils/http';
import {
  assertOptionalString,
  assertSafeId,
  parsePagination,
  validateCreateResourceInput,
} from '../validation/validators';
import type { ApiRouter } from './router';

export function registerResourcesRoutes(router: ApiRouter, apiPrefix: string): void {
  router.on('GET', `${apiPrefix}/resources`, async ({ request, url, env, config, context, jwkProvider }) => {
    const db = requireD1(env);
    const user = await authenticateOptional(request, env, config, jwkProvider);
    context.user = user;

    const { limit, offset } = parsePagination(url.searchParams);
    const department = assertOptionalString(url.searchParams.get('department'), 'department', 100);
    const resourceType = assertOptionalString(url.searchParams.get('type'), 'type', 40);

    const items = await listResources(db, {
      includeAuthenticated: Boolean(user),
      department,
      resourceType,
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

  router.on('GET', `${apiPrefix}/resources/:id`, async ({ request, env, config, context, jwkProvider }) => {
    const db = requireD1(env);
    const resourceId = assertSafeId(context.routeParams.id, 'id');
    const user = await authenticateOptional(request, env, config, jwkProvider);
    context.user = user;

    const details = await findResourceWithDetails(db, resourceId);
    if (!details) {
      throw new NotFoundError('Academic resource was not found.');
    }

    const { resource } = details;
    if (resource.access_level === 'authenticated' && !user) {
      throw new ForbiddenError('Authentication is required to view this resource.');
    }
    if (resource.access_level === 'restricted') {
      if (!user || (!['reviewer', 'administrator'].includes(user.role) && resource.created_by !== user.uid)) {
        throw new ForbiddenError('Insufficient privileges to view restricted resource.');
      }
    }

    return jsonSuccess(details, config.apiVersion, context.requestId);
  });

  router.on('POST', `${apiPrefix}/resources`, async ({ request, env, config, context, jwkProvider }) => {
    const user = await requireAuth(request, env, config, context, jwkProvider);
    requireRole(user, ['contributor', 'reviewer', 'administrator']);

    const db = requireD1(env);
    const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
    const validated = validateCreateResourceInput(body);

    const created = await createResourceScaffold(db, user.uid, validated);
    const ipHash = await sha256Hex(context.clientIp);

    await writeAuditRecord(db, {
      actorUserId: user.uid,
      action: 'resource.create',
      targetType: 'academic_resource',
      targetId: created.id,
      outcome: 'success',
      ipHash,
      metadata: {
        slug: created.slug,
        resourceType: created.resource_type,
      },
    });

    return jsonSuccess(created, config.apiVersion, context.requestId, 201);
  });

  router.on(
    'GET',
    `${apiPrefix}/resources/:id/storage`,
    async ({ request, env, config, context, jwkProvider }) => {
      const db = requireD1(env);
      const resourceId = assertSafeId(context.routeParams.id, 'id');
      const user = await authenticateOptional(request, env, config, jwkProvider);
      context.user = user;

      const details = await findResourceWithDetails(db, resourceId);
      if (!details) {
        throw new NotFoundError('Academic resource was not found.');
      }
      if (!details.resource.r2_object_key) {
        throw new NotFoundError('No R2 storage object is linked to this resource.');
      }

      const metadata = await headR2Object(env, user, details.resource.r2_object_key);
      return jsonSuccess(
        {
          resourceId: details.resource.id,
          storage: metadata,
        },
        config.apiVersion,
        context.requestId
      );
    }
  );
}
