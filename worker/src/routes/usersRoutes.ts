import { requireD1 } from '../db/d1Client';
import { writeAuditRecord } from '../db/repositories/auditRepository';
import {
  listUsersPaginated,
  updateUserProfile,
  upsertUserFromAuth,
} from '../db/repositories/usersRepository';
import { NotFoundError } from '../errors/AppError';
import { requireAuth, requireRole } from '../middleware/auth';
import { readBoundedJsonBody } from '../middleware/requestLimits';
import { jsonSuccess, sha256Hex } from '../utils/http';
import { parsePagination, validateUpdateProfileInput } from '../validation/validators';
import type { ApiRouter } from './router';

export function registerUsersRoutes(router: ApiRouter, apiPrefix: string): void {
  router.on('GET', `${apiPrefix}/users/me`, async ({ request, env, config, context, jwkProvider }) => {
    const authUser = await requireAuth(request, env, config, context, jwkProvider);
    const db = requireD1(env);

    // Sync/register user record grounded strictly in verified Firebase UID
    const profile = await upsertUserFromAuth(db, authUser);

    return jsonSuccess(
      {
        profile,
        authClaims: {
          uid: authUser.uid,
          emailVerified: authUser.emailVerified,
          tokenExpiresAt: authUser.tokenExpiresAt,
        },
      },
      config.apiVersion,
      context.requestId
    );
  });

  router.on('PUT', `${apiPrefix}/users/me`, async ({ request, env, config, context, jwkProvider }) => {
    const authUser = await requireAuth(request, env, config, context, jwkProvider);
    const db = requireD1(env);

    await upsertUserFromAuth(db, authUser);
    const body = await readBoundedJsonBody(request, config.maxRequestBodyBytes);
    const validated = validateUpdateProfileInput(body);

    const updated = await updateUserProfile(db, authUser.uid, validated);
    if (!updated) {
      throw new NotFoundError('User profile record was not found.');
    }

    const ipHash = await sha256Hex(context.clientIp);
    await writeAuditRecord(db, {
      actorUserId: authUser.uid,
      action: 'user.profile.update',
      targetType: 'user',
      targetId: authUser.uid,
      outcome: 'success',
      ipHash,
    });

    return jsonSuccess(
      {
        profile: updated,
      },
      config.apiVersion,
      context.requestId
    );
  });

  router.on('GET', `${apiPrefix}/users`, async ({ request, url, env, config, context, jwkProvider }) => {
    const authUser = await requireAuth(request, env, config, context, jwkProvider);
    requireRole(authUser, ['administrator']);

    const db = requireD1(env);
    const { limit, offset } = parsePagination(url.searchParams);
    const users = await listUsersPaginated(db, limit, offset);

    return jsonSuccess(
      {
        items: users,
        pagination: { limit, offset, count: users.length },
      },
      config.apiVersion,
      context.requestId
    );
  });
}
