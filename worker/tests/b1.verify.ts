import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createWorkerHandler } from '../src/app';
import type { FirebaseJwk } from '../src/auth/firebaseJwt';
import type { Env } from '../src/types/env';
import { PharmaLabApiClient } from '../../src/services/api/client';

/**
 * Lightweight SQLite-backed D1Database adapter using Node 22 built-in node:sqlite
 * so we verify the real SQL migration DDL + parameterized D1 queries end-to-end.
 */
function createSqliteD1Adapter(sqlite: DatabaseSync): D1Database {
  const createPrepared = (sql: string, boundParams: unknown[] = []): D1PreparedStatement => ({
    bind(...values: unknown[]) {
      return createPrepared(sql, values);
    },
    async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
      const stmt = sqlite.prepare(sql);
      const row = stmt.get(...(boundParams as never[])) as Record<string, unknown> | undefined;
      if (!row) return null;
      if (colName) return (row[colName] as T) ?? null;
      return row as T;
    },
    async all<T = Record<string, unknown>>() {
      const stmt = sqlite.prepare(sql);
      const rows = stmt.all(...(boundParams as never[])) as T[];
      return {
        results: rows,
        success: true,
        meta: {
          duration: 0,
          size_after: 0,
          rows_read: rows.length,
          rows_written: 0,
          last_row_id: 0,
          changed_db: false,
          changes: 0,
        },
      };
    },
    async raw<T = unknown[]>() {
      const stmt = sqlite.prepare(sql);
      const rows = stmt.all(...(boundParams as never[])) as Record<string, unknown>[];
      return rows.map((r) => Object.values(r)) as T[];
    },
    async run() {
      const stmt = sqlite.prepare(sql);
      const res = stmt.run(...(boundParams as never[]));
      return {
        results: [],
        success: true,
        meta: {
          duration: 0,
          size_after: 0,
          rows_read: 0,
          rows_written: Number(res.changes ?? 0),
          last_row_id: Number(res.lastInsertRowid ?? 0),
          changed_db: Number(res.changes ?? 0) > 0,
          changes: Number(res.changes ?? 0),
        },
      };
    },
  });

  return {
    prepare(query: string) {
      return createPrepared(query);
    },
    async dump() {
      return new ArrayBuffer(0);
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]) {
      const out = [];
      for (const st of statements) {
        out.push(await st.all<T>());
      }
      return out;
    },
    async exec(query: string) {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
    withSession() {
      throw new Error('withSession not needed in B1 test adapter');
    },
  } as unknown as D1Database;
}

function createInMemoryR2Bucket(): R2Bucket {
  const store = new Map<
    string,
    {
      bytes: Uint8Array;
      etag: string;
      uploaded: Date;
      httpMetadata?: R2HTTPMetadata;
      customMetadata?: Record<string, string>;
    }
  >();

  return {
    async put(key: string, value: ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob, options?: R2PutOptions) {
      let bytes: Uint8Array;
      if (value instanceof Uint8Array) {
        bytes = new Uint8Array(value);
      } else if (value instanceof ArrayBuffer) {
        bytes = new Uint8Array(value);
      } else if (typeof value === 'string') {
        bytes = new TextEncoder().encode(value);
      } else {
        bytes = new Uint8Array(0);
      }
      const etag = `"etag-${bytes.byteLength}"`;
      const uploaded = new Date();
      store.set(key, {
        bytes,
        etag,
        uploaded,
        httpMetadata: options?.httpMetadata as R2HTTPMetadata | undefined,
        customMetadata: options?.customMetadata,
      });
      return {
        key,
        version: 'v1',
        size: bytes.byteLength,
        etag,
        httpEtag: etag,
        checksums: {},
        uploaded,
        httpMetadata: options?.httpMetadata ?? {},
        customMetadata: options?.customMetadata ?? {},
        range: undefined,
        storageClass: 'Standard',
        writeHttpMetadata(headers: Headers) {
          if ((options?.httpMetadata as R2HTTPMetadata | undefined)?.contentType) {
            headers.set('Content-Type', (options?.httpMetadata as R2HTTPMetadata).contentType!);
          }
        },
      } as unknown as R2Object;
    },
    async head(key: string) {
      const item = store.get(key);
      if (!item) return null;
      return {
        key,
        version: 'v1',
        size: item.bytes.byteLength,
        etag: item.etag,
        httpEtag: item.etag,
        checksums: {},
        uploaded: item.uploaded,
        httpMetadata: item.httpMetadata ?? {},
        customMetadata: item.customMetadata ?? {},
        storageClass: 'Standard',
        writeHttpMetadata(headers: Headers) {
          if (item.httpMetadata?.contentType) {
            headers.set('Content-Type', item.httpMetadata.contentType);
          }
        },
      } as unknown as R2Object;
    },
    async get(key: string) {
      const item = store.get(key);
      if (!item) return null;
      return {
        key,
        version: 'v1',
        size: item.bytes.byteLength,
        etag: item.etag,
        httpEtag: item.etag,
        checksums: {},
        uploaded: item.uploaded,
        httpMetadata: item.httpMetadata ?? {},
        customMetadata: item.customMetadata ?? {},
        storageClass: 'Standard',
        body: new Blob([item.bytes as BlobPart]).stream(),
        bodyUsed: false,
        async arrayBuffer() {
          return item.bytes.buffer.slice(item.bytes.byteOffset, item.bytes.byteOffset + item.bytes.byteLength);
        },
        async text() {
          return new TextDecoder().decode(item.bytes);
        },
        async json() {
          return JSON.parse(new TextDecoder().decode(item.bytes));
        },
        async blob() {
          return new Blob([item.bytes as BlobPart]);
        },
        writeHttpMetadata(headers: Headers) {
          if (item.httpMetadata?.contentType) {
            headers.set('Content-Type', item.httpMetadata.contentType);
          }
        },
      } as unknown as R2ObjectBody;
    },
    async delete(keys: string | string[]) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) store.delete(k);
    },
    async list() {
      return { objects: [], truncated: false, delimitedPrefixes: [] };
    },
    createMultipartUpload() {
      throw new Error('Not used');
    },
    resumeMultipartUpload() {
      throw new Error('Not used');
    },
  } as unknown as R2Bucket;
}

function toBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function signTestJwt(
  privateKey: CryptoKey,
  kid: string,
  payload: Record<string, unknown>
): Promise<string> {
  const header = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid })));
  const claims = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signingInput = new TextEncoder().encode(`${header}.${claims}`);
  const sig = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, signingInput)
  );
  return `${header}.${claims}.${toBase64Url(sig)}`;
}

async function runTests() {
  console.log('1. Validating D1 migration SQL execution...');
  const sqlite = new DatabaseSync(':memory:');
  const migrationSql = readFileSync(resolve('migrations/0001_initial_schema.sql'), 'utf8');
  sqlite.exec(migrationSql);

  const tables = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    .all() as { name: string }[];
  const tableNames = tables.map((t) => t.name);
  for (const expected of [
    'schema_versions',
    'users',
    'academic_resources',
    'resource_metadata',
    'resource_source_records',
    'personal_library_references',
    'shared_library_references',
    'import_jobs',
    'audit_records',
  ]) {
    assert(tableNames.includes(expected), `Missing table ${expected}`);
  }

  console.log('2. Setting up RS256 test keys and Worker handlers...');
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const exportedPublicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as FirebaseJwk;
  const kid = 'pharmlab-test-kid-1';
  const testJwk: FirebaseJwk = { ...exportedPublicJwk, kid, alg: 'RS256', use: 'sig' };

  const worker = createWorkerHandler({
    jwkProvider: async () => [testJwk],
  });

  const d1 = createSqliteD1Adapter(sqlite);
  const r2 = createInMemoryR2Bucket();
  const projectId = 'pharmlab-test-proj';

  const unconfiguredEnv: Env = {
    ENVIRONMENT: 'development',
    API_VERSION: 'v1',
    ALLOWED_ORIGINS: 'http://localhost:3000',
  };

  const fullEnv: Env = {
    DB: d1,
    STORAGE: r2,
    ENVIRONMENT: 'development',
    API_VERSION: 'v1',
    ALLOWED_ORIGINS: 'http://localhost:3000',
    FIREBASE_PROJECT_ID: projectId,
    RATE_LIMIT_MAX_REQUESTS: '30',
    RATE_LIMIT_WINDOW_SECONDS: '60',
    MAX_REQUEST_BODY_BYTES: '1024',
    MAX_UPLOAD_BYTES: '4096',
    LOG_LEVEL: 'error',
  };

  console.log('3. Testing /health, /system, and truthful unconfigured 503 responses...');
  const healthRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/health', {
      headers: { Origin: 'http://localhost:3000' },
    }),
    unconfiguredEnv
  );
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('Access-Control-Allow-Origin'), 'http://localhost:3000');
  const healthJson = (await healthRes.json()) as { ok: boolean; data: { status: string; version: string } };
  assert.equal(healthJson.ok, true);
  assert.equal(healthJson.data.status, 'ok');
  assert.equal(healthJson.data.version, 'v1');

  const systemRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/system'),
    unconfiguredEnv
  );
  assert.equal(systemRes.status, 200);
  const systemJson = (await systemRes.json()) as {
    data: { capabilities: { database: { configured: boolean }; authentication: { configured: boolean } } };
  };
  assert.equal(systemJson.data.capabilities.database.configured, false);
  assert.equal(systemJson.data.capabilities.authentication.configured, false);

  const unconfiguredDbRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/resources'),
    unconfiguredEnv
  );
  assert.equal(unconfiguredDbRes.status, 503);

  const unconfiguredAuthRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/users/me', {
      headers: { Authorization: 'Bearer fake.token.value' },
    }),
    unconfiguredEnv
  );
  assert.equal(unconfiguredAuthRes.status, 503);

  console.log('4. Testing Firebase RS256 token verification edge cases...');
  const now = Math.floor(Date.now() / 1000);
  const studentToken = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'student-uid-1',
    email: 'student@pharmlab.edu',
    email_verified: true,
    name: 'Aarav Patel',
    iat: now - 30,
    exp: now + 3600,
    auth_time: now - 30,
  });

  const expiredToken = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'student-uid-1',
    iat: now - 7200,
    exp: now - 3600,
  });

  const wrongAudToken = await signTestJwt(keyPair.privateKey, kid, {
    aud: 'wrong-project',
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'student-uid-1',
    iat: now - 30,
    exp: now + 3600,
  });

  assert.equal(
    (
      await worker.fetch(
        new Request('https://api.pharmlab.local/api/v1/users/me', {
          headers: { Authorization: `Bearer ${expiredToken}` },
        }),
        fullEnv
      )
    ).status,
    401
  );

  assert.equal(
    (
      await worker.fetch(
        new Request('https://api.pharmlab.local/api/v1/users/me', {
          headers: { Authorization: `Bearer ${wrongAudToken}` },
        }),
        fullEnv
      )
    ).status,
    401
  );

  const tamperedToken = `${studentToken.slice(0, -4)}AAAA`;
  assert.equal(
    (
      await worker.fetch(
        new Request('https://api.pharmlab.local/api/v1/users/me', {
          headers: { Authorization: `Bearer ${tamperedToken}` },
        }),
        fullEnv
      )
    ).status,
    401
  );

  console.log('5. Testing /api/v1/users/me, RBAC, and /api/v1/resources...');
  const meRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/users/me', {
      headers: { Authorization: `Bearer ${studentToken}` },
    }),
    fullEnv
  );
  assert.equal(meRes.status, 200);
  const meJson = (await meRes.json()) as { data: { profile: { id: string; role: string } } };
  assert.equal(meJson.data.profile.id, 'student-uid-1');
  assert.equal(meJson.data.profile.role, 'student');

  // Student blocked from creating resource
  const studentCreateResource = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/resources', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        slug: 'ip-titration-guide',
        title: 'IP Titration Guide',
        resourceType: 'monograph',
        department: 'Pharmaceutical Analysis',
      }),
    }),
    fullEnv
  );
  assert.equal(studentCreateResource.status, 403);

  // Register contributor & promote role in D1
  const contributorToken = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'contrib-uid-2',
    email: 'faculty@pharmlab.edu',
    email_verified: true,
    iat: now - 30,
    exp: now + 3600,
  });
  await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/users/me', {
      headers: { Authorization: `Bearer ${contributorToken}` },
    }),
    fullEnv
  );
  sqlite.prepare("UPDATE users SET role = 'contributor' WHERE id = ?").run('contrib-uid-2');

  const contribCreateRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/resources', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${contributorToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        slug: 'indian-pharmacopoeia-assay',
        title: 'Indian Pharmacopoeia Assay Standards',
        resourceType: 'monograph',
        department: 'Pharmaceutical Analysis',
        accessLevel: 'public',
      }),
    }),
    fullEnv
  );
  assert.equal(contribCreateRes.status, 201);

  const listPublicRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/resources'),
    fullEnv
  );
  assert.equal(listPublicRes.status, 200);
  const listPublicJson = (await listPublicRes.json()) as { data: { items: Array<{ slug: string }> } };
  assert.equal(listPublicJson.data.items.length, 1);
  assert.equal(listPublicJson.data.items[0].slug, 'indian-pharmacopoeia-assay');

  console.log('6. Testing personal library ownership and R2 object security...');
  const createLibRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/library/personal', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId: 'spoofed-other-uid',
        title: 'My Titration Notes',
        notes: 'Standardized with KHP',
      }),
    }),
    fullEnv
  );
  assert.equal(createLibRes.status, 201);
  const createdLibJson = (await createLibRes.json()) as { data: { id: string; user_id: string } };
  assert.equal(createdLibJson.data.user_id, 'student-uid-1');

  // Contributor cannot delete student's personal library entry
  const crossDeleteRes = await worker.fetch(
    new Request(`https://api.pharmlab.local/api/v1/library/personal/${createdLibJson.data.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${contributorToken}` },
    }),
    fullEnv
  );
  assert.equal(crossDeleteRes.status, 403);

  // R2 valid PDF upload + cross-user denial + magic-byte rejection
  const validPdfBytes = new TextEncoder().encode('%PDF-1.4 PharmaLab Sample Monograph');
  const uploadOk = await worker.fetch(
    new Request(
      'https://api.pharmlab.local/api/v1/library/objects?key=private/student-uid-1/notes.pdf&fileName=notes.pdf',
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'Content-Type': 'application/pdf',
        },
        body: validPdfBytes,
      }
    ),
    fullEnv
  );
  assert.equal(uploadOk.status, 201);

  const crossReadR2 = await worker.fetch(
    new Request(
      'https://api.pharmlab.local/api/v1/library/objects?key=private/student-uid-1/notes.pdf',
      {
        headers: { Authorization: `Bearer ${contributorToken}` },
      }
    ),
    fullEnv
  );
  assert.equal(crossReadR2.status, 403);

  const badMagicR2 = await worker.fetch(
    new Request(
      'https://api.pharmlab.local/api/v1/library/objects?key=private/student-uid-1/fake.pdf&fileName=fake.pdf',
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'Content-Type': 'application/pdf',
        },
        body: new TextEncoder().encode('NOT_A_REAL_PDF'),
      }
    ),
    fullEnv
  );
  assert.equal(badMagicR2.status, 400);

  const traversalR2 = await worker.fetch(
    new Request(
      'https://api.pharmlab.local/api/v1/library/objects?key=private/../shared/escape.pdf&fileName=escape.pdf',
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${studentToken}`,
          'Content-Type': 'application/pdf',
        },
        body: validPdfBytes,
      }
    ),
    fullEnv
  );
  assert.equal(traversalR2.status, 400);

  console.log('7. Testing CORS rejection, body limit, and rate limiting...');
  const badOriginRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/health', {
      headers: { Origin: 'https://untrusted.example.com' },
    }),
    fullEnv
  );
  assert.equal(badOriginRes.status, 403);

  const oversizedBody = JSON.stringify({ title: 'A'.repeat(2000) });
  const oversizedRes = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/library/personal', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json',
      },
      body: oversizedBody,
    }),
    fullEnv
  );
  assert.equal(oversizedRes.status, 413);

  const tightEnv: Env = { ...fullEnv, RATE_LIMIT_MAX_REQUESTS: '5' };
  const tightWorker = createWorkerHandler({ jwkProvider: async () => [testJwk] });
  for (let i = 0; i < 5; i += 1) {
    const r = await tightWorker.fetch(
      new Request('https://api.pharmlab.local/api/v1/health', {
        headers: { 'CF-Connecting-IP': '198.51.100.10' },
      }),
      tightEnv
    );
    assert.equal(r.status, 200);
  }
  const rateLimitedRes = await tightWorker.fetch(
    new Request('https://api.pharmlab.local/api/v1/health', {
      headers: { 'CF-Connecting-IP': '198.51.100.10' },
    }),
    tightEnv
  );
  assert.equal(rateLimitedRes.status, 429);
  assert(rateLimitedRes.headers.get('Retry-After'));

  console.log('8. Testing Frontend PharmaLabApiClient offline fallback & live integration...');
  const unconfiguredClient = new PharmaLabApiClient({ baseUrl: null });
  assert.equal(unconfiguredClient.isConfigured(), false);
  const offlineConn = await unconfiguredClient.checkConnectivity();
  assert.equal(offlineConn.status, 'unconfigured');
  assert.equal(offlineConn.configured, false);

  const liveClient = new PharmaLabApiClient({
    baseUrl: 'https://api.pharmlab.local',
    getAuthToken: () => studentToken,
    fetchImpl: (input, init) => worker.fetch(new Request(input, init), fullEnv),
  });
  const liveConn = await liveClient.checkConnectivity();
  assert.equal(liveConn.status, 'online');
  assert.equal(liveConn.health?.status, 'ok');
  const clientMe = await liveClient.getCurrentUser();
  assert.equal(clientMe.profile.id, 'student-uid-1');

  console.log('ALL B1 VERIFICATION TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('B1 verification failed:', err);
  process.exit(1);
});
