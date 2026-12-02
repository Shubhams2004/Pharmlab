import { ServiceUnavailableError, UnauthorizedError } from '../errors/AppError';
import type { AuthenticatedUser, UserRole } from '../types/env';
import { isValidUserRole } from '../validation/validators';

export const FIREBASE_JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

export interface FirebaseJwk extends JsonWebKey {
  kid: string;
  alg?: string;
  use?: string;
}

export interface JwkKeySet {
  keys: FirebaseJwk[];
  expiresAtMs: number;
}

export type JwkProvider = (forceRefresh?: boolean) => Promise<FirebaseJwk[]>;

interface JwtHeader {
  alg?: unknown;
  kid?: unknown;
  typ?: unknown;
}

interface FirebaseTokenClaims {
  aud?: unknown;
  iss?: unknown;
  sub?: unknown;
  exp?: unknown;
  iat?: unknown;
  auth_time?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  role?: unknown;
  pharmlab_role?: unknown;
}

let cachedJwkSet: JwkKeySet | null = null;

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 300;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 300;
  const seconds = Number.parseInt(match[1], 10);
  return Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, 86400) : 300;
}

export async function fetchGoogleFirebaseJwks(forceRefresh = false): Promise<FirebaseJwk[]> {
  const now = Date.now();
  if (!forceRefresh && cachedJwkSet && now < cachedJwkSet.expiresAtMs) {
    return cachedJwkSet.keys;
  }

  const response = await fetch(FIREBASE_JWK_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new ServiceUnavailableError(
      'AUTH_KEY_FETCH_FAILED',
      'Unable to fetch Firebase public verification keys.'
    );
  }

  const payload = (await response.json()) as { keys?: FirebaseJwk[] };
  if (!payload || !Array.isArray(payload.keys) || payload.keys.length === 0) {
    throw new ServiceUnavailableError(
      'AUTH_KEY_FETCH_FAILED',
      'Firebase public key set was empty or malformed.'
    );
  }

  const maxAgeSeconds = parseMaxAgeSeconds(response.headers.get('Cache-Control'));
  cachedJwkSet = {
    keys: payload.keys,
    expiresAtMs: now + maxAgeSeconds * 1000,
  };

  return payload.keys;
}

function decodeBase64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const paddingNeeded = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(paddingNeeded);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string, label: string): T {
  try {
    const bytes = decodeBase64UrlToBytes(segment);
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as T;
  } catch {
    throw new UnauthorizedError(`Malformed JWT ${label}.`);
  }
}

function resolveTokenRole(claims: FirebaseTokenClaims): UserRole {
  const candidate = claims.pharmlab_role ?? claims.role;
  if (isValidUserRole(candidate)) {
    return candidate;
  }
  return 'student';
}

export async function verifyFirebaseIdToken(
  token: string,
  firebaseProjectId: string | null,
  options?: {
    jwkProvider?: JwkProvider;
    nowSeconds?: number;
  }
): Promise<AuthenticatedUser> {
  if (!firebaseProjectId) {
    throw new ServiceUnavailableError(
      'AUTH_NOT_CONFIGURED',
      'Firebase Authentication verification is not configured on this backend (FIREBASE_PROJECT_ID is unset).'
    );
  }

  const trimmed = token.trim();
  const segments = trimmed.split('.');
  if (segments.length !== 3 || segments.some((s) => s.length === 0)) {
    throw new UnauthorizedError('Invalid bearer token format.');
  }

  const [headerSegment, payloadSegment, signatureSegment] = segments;
  const header = decodeBase64UrlJson<JwtHeader>(headerSegment, 'header');

  if (header.alg !== 'RS256') {
    throw new UnauthorizedError('Unsupported JWT signing algorithm.');
  }
  if (typeof header.kid !== 'string' || header.kid.trim().length === 0) {
    throw new UnauthorizedError('JWT header is missing key identifier (kid).');
  }

  const provider = options?.jwkProvider ?? fetchGoogleFirebaseJwks;
  let keys = await provider(false);
  let matchingKey = keys.find((k) => k.kid === header.kid);

  if (!matchingKey) {
    // Key rotation fallback: refresh JWK cache once before rejecting
    keys = await provider(true);
    matchingKey = keys.find((k) => k.kid === header.kid);
  }

  if (!matchingKey) {
    throw new UnauthorizedError('Unable to locate matching Firebase signing key.');
  }

  let cryptoKey: CryptoKey;
  try {
    cryptoKey = await crypto.subtle.importKey(
      'jwk',
      matchingKey,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
  } catch {
    throw new UnauthorizedError('Invalid Firebase verification key format.');
  }

  const signingInput = new TextEncoder().encode(`${headerSegment}.${payloadSegment}`);
  let signatureBytes: Uint8Array;
  try {
    signatureBytes = decodeBase64UrlToBytes(signatureSegment);
  } catch {
    throw new UnauthorizedError('Malformed JWT signature encoding.');
  }

  const signatureValid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signatureBytes as BufferSource,
    signingInput as BufferSource
  );

  if (!signatureValid) {
    throw new UnauthorizedError('Invalid Firebase ID token signature.');
  }

  const claims = decodeBase64UrlJson<FirebaseTokenClaims>(payloadSegment, 'claims');
  const nowSeconds = options?.nowSeconds ?? Math.floor(Date.now() / 1000);
  const clockSkewSeconds = 60;

  if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp) || claims.exp <= nowSeconds - clockSkewSeconds) {
    throw new UnauthorizedError('Firebase ID token has expired.');
  }

  if (typeof claims.iat !== 'number' || !Number.isFinite(claims.iat) || claims.iat > nowSeconds + clockSkewSeconds) {
    throw new UnauthorizedError('Firebase ID token issued-at (iat) claim is invalid.');
  }

  if (
    claims.auth_time !== undefined &&
    (typeof claims.auth_time !== 'number' || !Number.isFinite(claims.auth_time) || claims.auth_time > nowSeconds + clockSkewSeconds)
  ) {
    throw new UnauthorizedError('Firebase ID token auth_time claim is invalid.');
  }

  if (claims.aud !== firebaseProjectId) {
    throw new UnauthorizedError('Firebase ID token audience does not match project.');
  }

  const expectedIssuer = `https://securetoken.google.com/${firebaseProjectId}`;
  if (claims.iss !== expectedIssuer) {
    throw new UnauthorizedError('Firebase ID token issuer mismatch.');
  }

  if (typeof claims.sub !== 'string' || claims.sub.trim().length === 0 || claims.sub.length > 128) {
    throw new UnauthorizedError('Firebase ID token subject (sub) is invalid.');
  }

  return {
    uid: claims.sub.trim(),
    email: typeof claims.email === 'string' ? claims.email : null,
    emailVerified: claims.email_verified === true,
    displayName: typeof claims.name === 'string' ? claims.name : null,
    role: resolveTokenRole(claims),
    tokenIssuedAt: claims.iat,
    tokenExpiresAt: claims.exp,
  };
}
