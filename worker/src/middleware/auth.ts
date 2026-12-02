import type { AppConfig } from '../config/config';
import type { JwkProvider } from '../auth/firebaseJwt';
import { verifyFirebaseIdToken } from '../auth/firebaseJwt';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import type { AuthenticatedUser, Env, RequestContext, UserRole } from '../types/env';
import { findUserRoleById } from '../db/repositories/usersRepository';

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization');
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw new UnauthorizedError('Authorization header must follow Bearer token format.');
  }
  return match[1].trim();
}

export async function authenticateOptional(
  request: Request,
  env: Env,
  config: AppConfig,
  jwkProvider?: JwkProvider
): Promise<AuthenticatedUser | null> {
  const token = extractBearerToken(request);
  if (!token) return null;

  const verified = await verifyFirebaseIdToken(token, config.firebaseProjectId, { jwkProvider });

  // If D1 is bound, hydrate authoritative server-side role from D1 users table when present
  if (env.DB) {
    const dbUser = await findUserRoleById(env.DB, verified.uid);
    if (dbUser) {
      if (dbUser.status !== 'active') {
        throw new ForbiddenError('User account is not active.');
      }
      return {
        ...verified,
        role: dbUser.role,
      };
    }
  }

  return verified;
}

export async function requireAuth(
  request: Request,
  env: Env,
  config: AppConfig,
  context: RequestContext,
  jwkProvider?: JwkProvider
): Promise<AuthenticatedUser> {
  if (context.user) {
    return context.user;
  }

  const token = extractBearerToken(request);
  if (!token) {
    if (!config.firebaseProjectId) {
      // Fail closed and truthfully inform caller whether auth verification is configured
      await verifyFirebaseIdToken('', null, { jwkProvider });
    }
    throw new UnauthorizedError('Missing Bearer authentication token.');
  }

  const user = await verifyFirebaseIdToken(token, config.firebaseProjectId, { jwkProvider });

  if (env.DB) {
    const dbUser = await findUserRoleById(env.DB, user.uid);
    if (dbUser) {
      if (dbUser.status !== 'active') {
        throw new ForbiddenError('User account is not active.');
      }
      user.role = dbUser.role;
    }
  }

  context.user = user;
  return user;
}

export function requireRole(user: AuthenticatedUser, allowedRoles: readonly UserRole[]): void {
  if (!allowedRoles.includes(user.role)) {
    throw new ForbiddenError(
      `Action requires one of the following roles: ${allowedRoles.join(', ')}.`
    );
  }
}

export function requireOwnershipOrAdmin(user: AuthenticatedUser, ownerUid: string | null): void {
  if (user.role === 'administrator') return;
  if (!ownerUid || ownerUid !== user.uid) {
    throw new ForbiddenError('You do not have permission to access or modify another user’s resource.');
  }
}
