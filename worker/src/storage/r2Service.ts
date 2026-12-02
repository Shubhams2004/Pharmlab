import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  PayloadTooLargeError,
  ServiceUnavailableError,
  UnsupportedMediaTypeError,
} from '../errors/AppError';
import type { AuthenticatedUser, Env } from '../types/env';

export interface AllowedFilePolicy {
  mimeType: string;
  extensions: string[];
  magicPrefixes?: number[][];
}

const ALLOWED_MIME_POLICIES: readonly AllowedFilePolicy[] = [
  {
    mimeType: 'application/pdf',
    extensions: ['.pdf'],
    magicPrefixes: [[0x25, 0x50, 0x44, 0x46, 0x2d]], // %PDF-
  },
  {
    mimeType: 'model/gltf-binary',
    extensions: ['.glb'],
    magicPrefixes: [[0x67, 0x6c, 0x54, 0x46]], // glTF
  },
  {
    mimeType: 'model/gltf+json',
    extensions: ['.gltf'],
  },
  {
    mimeType: 'image/png',
    extensions: ['.png'],
    magicPrefixes: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  },
  {
    mimeType: 'image/jpeg',
    extensions: ['.jpg', '.jpeg'],
    magicPrefixes: [[0xff, 0xd8, 0xff]],
  },
  {
    mimeType: 'image/webp',
    extensions: ['.webp'],
    magicPrefixes: [[0x52, 0x49, 0x46, 0x46]], // RIFF
  },
  {
    mimeType: 'text/plain',
    extensions: ['.txt', '.csv', '.md'],
  },
  {
    mimeType: 'application/json',
    extensions: ['.json'],
  },
];

const SAFE_SEGMENT_REGEX = /^[a-zA-Z0-9._-]+$/;

export interface R2ObjectMetadataSummary {
  key: string;
  size: number;
  etag: string;
  contentType: string | null;
  uploadedAt: string;
  customMetadata: Record<string, string>;
}

export function requireR2(env: Env): R2Bucket {
  if (!env.STORAGE) {
    throw new ServiceUnavailableError(
      'R2_NOT_CONFIGURED',
      'Cloudflare R2 storage bucket binding (STORAGE) is not configured for this Worker environment.'
    );
  }
  return env.STORAGE;
}

export function sanitizeObjectKey(rawKey: string): string {
  const trimmed = rawKey.trim().replace(/^\/+/, '');
  if (!trimmed || trimmed.length > 300) {
    throw new BadRequestError('Object key must be between 1 and 300 characters.');
  }
  if (trimmed.includes('..') || trimmed.includes('\\') || trimmed.includes('\0')) {
    throw new BadRequestError('Object key contains disallowed path traversal characters.');
  }

  const segments = trimmed.split('/');
  if (segments.some((seg) => seg.length === 0 || seg === '.' || seg === '..' || !SAFE_SEGMENT_REGEX.test(seg))) {
    throw new BadRequestError('Object key contains invalid path segments.');
  }

  const root = segments[0];
  if (root !== 'private' && root !== 'shared' && root !== 'staging') {
    throw new BadRequestError("Object key must reside under 'private/', 'shared/', or 'staging/'.");
  }

  return segments.join('/');
}

export function assertObjectAccessPermission(
  key: string,
  operation: 'read' | 'write' | 'delete',
  user: AuthenticatedUser | null
): void {
  const normalized = sanitizeObjectKey(key);
  const parts = normalized.split('/');
  const namespace = parts[0];

  // Private by default: private/<uid>/... and staging/<uid>/... require matching user or administrator
  if (namespace === 'private' || namespace === 'staging') {
    if (!user) {
      throw new ForbiddenError('Authentication is required to access private storage objects.');
    }
    const ownerUid = parts[1];
    if (user.role !== 'administrator' && ownerUid !== user.uid) {
      throw new ForbiddenError('Cross-user private storage access is prohibited.');
    }
    return;
  }

  // shared/... reads require authentication unless served via verified public catalog metadata;
  // writes/deletes require contributor, reviewer, or administrator role.
  if (operation === 'write' || operation === 'delete') {
    if (!user || !['contributor', 'reviewer', 'administrator'].includes(user.role)) {
      throw new ForbiddenError('Shared storage modification requires contributor or administrator privileges.');
    }
  }
}

export function validateUploadFile(
  fileName: string,
  declaredContentType: string,
  bytes: Uint8Array,
  maxUploadBytes: number
): AllowedFilePolicy {
  if (bytes.byteLength === 0) {
    throw new BadRequestError('Uploaded file cannot be empty.');
  }
  if (bytes.byteLength > maxUploadBytes) {
    throw new PayloadTooLargeError(maxUploadBytes);
  }

  const normalizedMime = declaredContentType.split(';')[0].trim().toLowerCase();
  const policy = ALLOWED_MIME_POLICIES.find((p) => p.mimeType === normalizedMime);
  if (!policy) {
    throw new UnsupportedMediaTypeError(`MIME type '${normalizedMime || 'unknown'}' is not allowed.`);
  }

  const lowerName = fileName.trim().toLowerCase();
  const hasMatchingExtension = policy.extensions.some((ext) => lowerName.endsWith(ext));
  if (!hasMatchingExtension) {
    throw new BadRequestError(
      `File extension does not match declared MIME type '${normalizedMime}'.`
    );
  }

  if (policy.magicPrefixes && policy.magicPrefixes.length > 0) {
    const matchesMagic = policy.magicPrefixes.some((prefix) =>
      prefix.every((byte, idx) => bytes[idx] === byte)
    );
    if (!matchesMagic) {
      throw new BadRequestError('File binary signature does not match declared file type.');
    }
  }

  return policy;
}

export async function uploadR2Object(
  env: Env,
  user: AuthenticatedUser,
  options: {
    key: string;
    fileName: string;
    contentType: string;
    bytes: Uint8Array;
    maxUploadBytes: number;
    customMetadata?: Record<string, string>;
  }
): Promise<R2ObjectMetadataSummary> {
  const bucket = requireR2(env);
  const safeKey = sanitizeObjectKey(options.key);
  assertObjectAccessPermission(safeKey, 'write', user);
  const policy = validateUploadFile(
    options.fileName,
    options.contentType,
    options.bytes,
    options.maxUploadBytes
  );

  const putResult = await bucket.put(safeKey, options.bytes, {
    httpMetadata: {
      contentType: policy.mimeType,
      cacheControl: safeKey.startsWith('private/') ? 'private, max-age=0, no-store' : 'private, max-age=3600',
    },
    customMetadata: {
      uploadedBy: user.uid,
      originalFileName: options.fileName.slice(0, 180),
      ...options.customMetadata,
    },
  });

  if (!putResult) {
    throw new ServiceUnavailableError('R2_UPLOAD_FAILED', 'R2 storage failed to store object.');
  }

  return {
    key: putResult.key,
    size: putResult.size,
    etag: putResult.httpEtag,
    contentType: putResult.httpMetadata?.contentType ?? policy.mimeType,
    uploadedAt: putResult.uploaded.toISOString(),
    customMetadata: putResult.customMetadata ?? {},
  };
}

export async function headR2Object(
  env: Env,
  user: AuthenticatedUser | null,
  key: string
): Promise<R2ObjectMetadataSummary> {
  const bucket = requireR2(env);
  const safeKey = sanitizeObjectKey(key);
  assertObjectAccessPermission(safeKey, 'read', user);

  const head = await bucket.head(safeKey);
  if (!head) {
    throw new NotFoundError('Storage object was not found.');
  }

  return {
    key: head.key,
    size: head.size,
    etag: head.httpEtag,
    contentType: head.httpMetadata?.contentType ?? null,
    uploadedAt: head.uploaded.toISOString(),
    customMetadata: head.customMetadata ?? {},
  };
}

export async function getR2ObjectResponse(
  env: Env,
  user: AuthenticatedUser | null,
  key: string
): Promise<Response> {
  const bucket = requireR2(env);
  const safeKey = sanitizeObjectKey(key);
  assertObjectAccessPermission(safeKey, 'read', user);

  const obj = await bucket.get(safeKey);
  if (!obj) {
    throw new NotFoundError('Storage object was not found.');
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('ETag', obj.httpEtag);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'");
  if (safeKey.startsWith('private/')) {
    headers.set('Cache-Control', 'private, no-store');
  }

  return new Response(obj.body, { status: 200, headers });
}

export async function deleteR2Object(
  env: Env,
  user: AuthenticatedUser,
  key: string
): Promise<{ deleted: true; key: string }> {
  const bucket = requireR2(env);
  const safeKey = sanitizeObjectKey(key);
  assertObjectAccessPermission(safeKey, 'delete', user);

  const existing = await bucket.head(safeKey);
  if (!existing) {
    throw new NotFoundError('Storage object was not found.');
  }

  await bucket.delete(safeKey);
  return { deleted: true, key: safeKey };
}
