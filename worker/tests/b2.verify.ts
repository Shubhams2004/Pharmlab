import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { deflateSync } from 'node:zlib';
import { createWorkerHandler } from '../src/app';
import type { FirebaseJwk } from '../src/auth/firebaseJwt';
import type { Env } from '../src/types/env';
import { PharmaLabApiClient } from '../../src/services/api/client';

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
      throw new Error('withSession not needed');
    },
  } as unknown as D1Database;
}

function createInMemoryR2Bucket(): {
  bucket: R2Bucket;
  keys: () => string[];
} {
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

  const bucket = {
    async put(
      key: string,
      value: ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob,
      options?: R2PutOptions
    ) {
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
          return item.bytes.buffer.slice(
            item.bytes.byteOffset,
            item.bytes.byteOffset + item.bytes.byteLength
          );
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
  } as unknown as R2Bucket;

  return { bucket, keys: () => Array.from(store.keys()) };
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
  const header = toBase64Url(
    new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid }))
  );
  const claims = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signingInput = new TextEncoder().encode(`${header}.${claims}`);
  const sig = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, signingInput)
  );
  return `${header}.${claims}.${toBase64Url(sig)}`;
}

/**
 * Generates a real valid multi-page compressed PDF 1.4 binary with /Outlines,
 * /FlateDecode page content streams, multi-column tabular data, embedded JPEG /Image XObject,
 * and B.Pharm academic content.
 */
function buildSampleAcademicPdf(): Uint8Array {
  const parts: Buffer[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = Buffer.from(s, 'latin1');
    parts.push(b);
    cursor += b.byteLength;
  };
  const pushBuf = (b: Buffer) => {
    parts.push(b);
    cursor += b.byteLength;
  };
  const startObj = (id: number) => {
    offsets[id] = cursor;
    pushStr(`${id} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1: Catalog
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R /Outlines 12 0 R >>\nendobj\n');

  // 2: Pages
  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >>\nendobj\n');

  // Fonts 6 & 7
  startObj(6);
  pushStr('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  startObj(7);
  pushStr('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');

  // Embedded JPEG /Image XObject (obj 8)
  const fakeJpegPayload = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
  ]);
  startObj(8);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width 320 /Height 240 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${fakeJpegPayload.byteLength} >>\nstream\n`
  );
  pushBuf(fakeJpegPayload);
  pushStr('\nendstream\nendobj\n');

  // Page 1 content stream (compressed FlateDecode): Heading + Paragraph + 3-col Table + Figure caption
  const page1Ops = [
    'BT',
    '/F2 16 Tf 1 0 0 1 72 740 Tm (Chapter 1 Limit Tests and Volumetric Analysis) Tj',
    '/F1 11 Tf 1 0 0 1 72 708 Tm (Pharmacopoeial limit tests control trace inorganic impurities using Nessler cylinder turbidity and Gutzeit arsenic apparatus comparisons.) Tj',
    // Aligned 3-column table
    '1 0 0 1 72 660 Tm (Impurity) Tj 1 0 0 1 200 660 Tm (Reagent) Tj 1 0 0 1 360 660 Tm (Apparatus) Tj',
    '1 0 0 1 72 642 Tm (Chloride) Tj 1 0 0 1 200 642 Tm (Silver Nitrate) Tj 1 0 0 1 360 642 Tm (Nessler Cylinder) Tj',
    '1 0 0 1 72 624 Tm (Sulphate) Tj 1 0 0 1 200 624 Tm (Barium Chloride) Tj 1 0 0 1 360 624 Tm (Nessler Cylinder) Tj',
    '1 0 0 1 72 606 Tm (Arsenic) Tj 1 0 0 1 200 606 Tm (Mercuric Chloride) Tj 1 0 0 1 360 606 Tm (Gutzeit Apparatus) Tj',
    '1 0 0 1 72 540 Tm (Figure 1.1: Gutzeit apparatus and Nessler cylinder standard opalescence comparison.) Tj',
    'ET',
    'q 200 0 0 140 72 380 cm /Im1 Do Q',
  ].join('\n');
  const p1Compressed = deflateSync(Buffer.from(page1Ops, 'latin1'));
  startObj(9);
  pushStr(`<< /Length ${p1Compressed.byteLength} /Filter /FlateDecode >>\nstream\n`);
  pushBuf(p1Compressed);
  pushStr('\nendstream\nendobj\n');

  // Page 2 content stream (Renal Physiology / Nephron)
  const page2Ops = [
    'BT',
    '/F2 16 Tf 1 0 0 1 72 740 Tm (Chapter 2 Renal Physiology and Nephron Function) Tj',
    '/F1 11 Tf 1 0 0 1 72 708 Tm (Each nephron comprises the glomerulus, Bowman capsule, loop of Henle, and collecting tubule governing renal clearance and ultrafiltration.) Tj',
    'ET',
  ].join('\n');
  const p2Compressed = deflateSync(Buffer.from(page2Ops, 'latin1'));
  startObj(10);
  pushStr(`<< /Length ${p2Compressed.byteLength} /Filter /FlateDecode >>\nstream\n`);
  pushBuf(p2Compressed);
  pushStr('\nendstream\nendobj\n');

  // Page 3 content stream (Pharmacognosy)
  const page3Ops = [
    'BT',
    '/F2 16 Tf 1 0 0 1 72 740 Tm (Chapter 3 Quantitative Leaf Microscopy) Tj',
    '/F1 11 Tf 1 0 0 1 72 708 Tm (Stomatal index, vein-islet number, and alkaloid screening identify crude drug specimens accurately.) Tj',
    'ET',
  ].join('\n');
  const p3Compressed = deflateSync(Buffer.from(page3Ops, 'latin1'));
  startObj(11);
  pushStr(`<< /Length ${p3Compressed.byteLength} /Filter /FlateDecode >>\nstream\n`);
  pushBuf(p3Compressed);
  pushStr('\nendstream\nendobj\n');

  // Page objects 3, 4, 5
  startObj(3);
  pushStr(
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 6 0 R /F2 7 0 R >> /XObject << /Im1 8 0 R >> >> /Contents 9 0 R >>\nendobj\n'
  );
  startObj(4);
  pushStr(
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 6 0 R /F2 7 0 R >> >> /Contents 10 0 R >>\nendobj\n'
  );
  startObj(5);
  pushStr(
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 6 0 R /F2 7 0 R >> >> /Contents 11 0 R >>\nendobj\n'
  );

  // Outlines: 12 root -> 13, 14, 15
  startObj(12);
  pushStr('<< /Type /Outlines /First 13 0 R /Last 15 0 R /Count 3 >>\nendobj\n');
  startObj(13);
  pushStr('<< /Title (Chapter 1: Limit Tests & Volumetric Analysis) /Parent 12 0 R /Next 14 0 R /Dest [3 0 R /Fit] >>\nendobj\n');
  startObj(14);
  pushStr('<< /Title (Chapter 2: Renal Physiology & Nephron Function) /Parent 12 0 R /Prev 13 0 R /Next 15 0 R /Dest [4 0 R /Fit] >>\nendobj\n');
  startObj(15);
  pushStr('<< /Title (Chapter 3: Quantitative Leaf Microscopy) /Parent 12 0 R /Prev 14 0 R /Dest [5 0 R /Fit] >>\nendobj\n');

  // Info (16)
  startObj(16);
  pushStr('<< /Title (PharmaLab Reference Monograph) /Author (PharmaLab Curriculum Board) >>\nendobj\n');

  const xrefOffset = cursor;
  const maxObj = 16;
  pushStr(`xref\n0 ${maxObj + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= maxObj; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${maxObj + 1} /Root 1 0 R /Info 16 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  return new Uint8Array(Buffer.concat(parts));
}

/**
 * Generates an image-only PDF simulating a scanned textbook (zero text operators).
 */
function buildScannedImageOnlyPdf(): Uint8Array {
  const parts: Buffer[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = Buffer.from(s, 'latin1');
    parts.push(b);
    cursor += b.byteLength;
  };
  const startObj = (id: number) => {
    offsets[id] = cursor;
    pushStr(`${id} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n');
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  startObj(4);
  const rawImageData = 'RAW_SCANNED_PAGE_BYTES';
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width 800 /Height 1100 /ColorSpace /DeviceGray /BitsPerComponent 8 /Length ${rawImageData.length} >>\nstream\n${rawImageData}\nendstream\nendobj\n`
  );
  const content = 'q 595 0 0 842 0 0 cm /ScanImg1 Do Q';
  startObj(5);
  pushStr(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
  startObj(3);
  pushStr(
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /ScanImg1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'
  );

  const xrefOffset = cursor;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);
  return new Uint8Array(Buffer.concat(parts));
}

async function runB2Tests() {
  console.log('1. Applying migrations 0001 + 0002 to SQLite...');
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(resolve('migrations/0001_initial_schema.sql'), 'utf8'));
  sqlite.exec(readFileSync(resolve('migrations/0002_document_ingestion_engine.sql'), 'utf8'));

  const tables = (
    sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<{ name: string }>
  ).map((t) => t.name);
  for (const tbl of [
    'academic_documents',
    'document_processing_jobs',
    'document_chapters',
    'document_pages',
    'document_sections',
    'document_figures',
    'document_topic_mappings',
  ]) {
    assert(tables.includes(tbl), `Missing B2 table: ${tbl}`);
  }

  console.log('2. Setting up Worker + Auth keys + R2 bucket...');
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
  const kid = 'pharmlab-b2-kid';
  const testJwk: FirebaseJwk = { ...exportedPublicJwk, kid, alg: 'RS256', use: 'sig' };

  const worker = createWorkerHandler({ jwkProvider: async () => [testJwk] });
  const d1 = createSqliteD1Adapter(sqlite);
  const { bucket: r2, keys: r2Keys } = createInMemoryR2Bucket();
  const projectId = 'pharmlab-test-proj';

  const env: Env = {
    DB: d1,
    STORAGE: r2,
    ENVIRONMENT: 'development',
    API_VERSION: 'v1',
    ALLOWED_ORIGINS: 'http://localhost:3000',
    FIREBASE_PROJECT_ID: projectId,
    RATE_LIMIT_MAX_REQUESTS: '200',
    RATE_LIMIT_WINDOW_SECONDS: '60',
    MAX_REQUEST_BODY_BYTES: '65536',
    MAX_UPLOAD_BYTES: '1048576', // 1 MB
    LOG_LEVEL: 'error',
  };

  const now = Math.floor(Date.now() / 1000);
  const student1Token = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'student-b2-1',
    email: 'student1@pharmlab.edu',
    email_verified: true,
    iat: now - 30,
    exp: now + 3600,
  });
  const student2Token = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'student-b2-2',
    email: 'student2@pharmlab.edu',
    email_verified: true,
    iat: now - 30,
    exp: now + 3600,
  });
  const reviewerToken = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'reviewer-b2-1',
    email: 'faculty.reviewer@pharmlab.edu',
    email_verified: true,
    iat: now - 30,
    exp: now + 3600,
  });

  // Register reviewer and promote in D1
  await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/users/me', {
      headers: { Authorization: `Bearer ${reviewerToken}` },
    }),
    env
  );
  sqlite.prepare("UPDATE users SET role = 'reviewer' WHERE id = ?").run('reviewer-b2-1');

  const student1Client = new PharmaLabApiClient({
    baseUrl: 'https://api.pharmlab.local',
    getAuthToken: () => student1Token,
    fetchImpl: (input, init) => worker.fetch(new Request(input, init), env),
  });

  const student2Client = new PharmaLabApiClient({
    baseUrl: 'https://api.pharmlab.local',
    getAuthToken: () => student2Token,
    fetchImpl: (input, init) => worker.fetch(new Request(input, init), env),
  });

  const reviewerClient = new PharmaLabApiClient({
    baseUrl: 'https://api.pharmlab.local',
    getAuthToken: () => reviewerToken,
    fetchImpl: (input, init) => worker.fetch(new Request(input, init), env),
  });

  console.log('3. Testing Multipart PDF Upload + Full FlateDecode PDF Extraction Pipeline...');
  const samplePdfBytes = buildSampleAcademicPdf();
  const sampleBlob = new Blob([samplePdfBytes], { type: 'application/pdf' });
  const uploadResult = await student1Client.uploadDocumentPdf(
    sampleBlob,
    'pharmalab-compendium.pdf',
    {
      title: 'B.Pharm Compendium & Limit Tests',
      documentType: 'pharmacopoeia',
      department: 'inorganic',
      subjectCode: 'BP106T',
      edition: '9th Edition',
      sourceName: 'Student Lab Compendium',
      licenseType: 'Personal Study',
      accessLevel: 'private',
    },
    true
  );

  assert('job' in uploadResult, 'Expected immediate processing job summary');
  assert.equal(uploadResult.document.page_count, 3);
  assert.equal(uploadResult.document.searchable_pages_count, 3);
  assert.equal(uploadResult.document.is_scanned_pdf, 0);
  assert.equal(uploadResult.document.processing_status, 'indexed');
  assert.equal(uploadResult.document.verification_status, 'draft');
  assert(uploadResult.document.r2_object_key?.startsWith('private/student-b2-1/documents/'));
  assert.equal(uploadResult.chaptersCount, 3);
  assert(uploadResult.tablesCount >= 1, 'Expected aligned 3-column table extracted on page 1');
  assert.equal(uploadResult.figuresCount, 1);
  assert(uploadResult.suggestedTopicsCount >= 3, 'Expected auto-suggested PCI syllabus links');

  const docId = uploadResult.document.id;
  // Confirm extracted JPEG figure also stored in private R2
  assert(r2Keys().some((k) => k.includes(`${docId}/figures/`)));

  console.log('4. Verifying exact page numbering, chapter outlines, table JSON, and syllabus links...');
  const bundle = await student1Client.getDocumentDetails(docId);
  assert.equal(bundle.chapters.length, 3);
  assert.equal(bundle.chapters[0].source_origin, 'pdf_outline');
  assert.equal(bundle.chapters[0].start_page, 1);
  assert.equal(bundle.chapters[1].start_page, 2);
  assert.equal(bundle.chapters[2].start_page, 3);

  const page1 = await student1Client.getDocumentPage(docId, 1);
  assert(page1.page.text_content.includes('Nessler cylinder'));
  const tableSection = page1.sections.find((s) => s.section_type === 'table');
  assert(tableSection && tableSection.structured_json, 'Expected structured table section on page 1');
  const parsedTable = JSON.parse(tableSection.structured_json) as { headers: string[]; rows: string[][] };
  assert.equal(parsedTable.headers[0], 'Impurity');
  assert.equal(parsedTable.rows.length, 3);

  const page2 = await student1Client.getDocumentPage(docId, 2);
  assert(page2.page.text_content.toLowerCase().includes('glomerulus'));

  // Verify auto-suggested syllabus mappings are strictly marked unverified
  assert(bundle.topicMappings.every((tm) => tm.mapping_origin === 'auto_keyword_match'));
  assert(bundle.topicMappings.every((tm) => tm.verification_status === 'unverified'));

  console.log('5. Testing Ownership Isolation, Student Write Restrictions, and Reviewer Verification...');
  // Cross-user private access denied
  await assert.rejects(() => student2Client.getDocumentDetails(docId), /prohibited|403/i);
  await assert.rejects(() => student2Client.fetchDocumentPdfBytes(docId), /prohibited|403/i);

  // Student cannot directly publish shared/public or verify own document
  await assert.rejects(
    () => student1Client.updateDocument(docId, { verificationStatus: 'verified' }),
    /reviewers/i
  );
  await assert.rejects(
    () =>
      student1Client.createDocumentDraft({
        title: 'Unauthorized Public Doc',
        documentType: 'textbook',
        department: 'anatomy',
        accessLevel: 'public',
      }),
    /contributors|reviewers/i
  );

  // Reviewer verifies and curates document to shared_curated
  const verifiedRes = await reviewerClient.updateDocument(docId, {
    verificationStatus: 'verified',
    accessLevel: 'shared_curated',
  });
  assert.equal(verifiedRes.document.verification_status, 'verified');
  assert.equal(verifiedRes.document.verified_by, 'reviewer-b2-1');

  // Now student2 CAN search the verified curated index and fetch original PDF bytes
  const searchRes = await student2Client.searchDocuments({ q: 'Gutzeit' });
  assert(searchRes.items.length >= 1);
  assert.equal(searchRes.items[0].document_id, docId);
  assert.equal(searchRes.items[0].page_number, 1);

  const streamedBytes = new Uint8Array(await student2Client.fetchDocumentPdfBytes(docId));
  assert.equal(streamedBytes.byteLength, samplePdfBytes.byteLength);

  console.log('6. Testing Honest Scanned PDF Detection (Zero Fake Text)...');
  const scannedPdfBytes = buildScannedImageOnlyPdf();
  const scannedRes = await student1Client.uploadDocumentPdf(
    new Blob([scannedPdfBytes], { type: 'application/pdf' }),
    'scanned-atlas.pdf',
    {
      title: 'Scanned Histology Atlas',
      documentType: 'reference_book',
      department: 'anatomy',
      subjectCode: 'BP104T',
    },
    true
  );
  assert('job' in scannedRes);
  assert.equal(scannedRes.document.is_scanned_pdf, 1);
  assert.equal(scannedRes.document.searchable_pages_count, 0);
  assert.equal(scannedRes.document.processing_status, 'scanned_ocr_required');
  assert(scannedRes.warnings.some((w) => w.toLowerCase().includes('ocr')));

  console.log('7. Testing Corrupted PDF Failure Reporting & Upload Guardrails...');
  const draft = await student1Client.createDocumentDraft({
    title: 'Corrupted PDF Test',
    documentType: 'lab_manual',
    department: 'general_pharmacy',
  });
  // Reject invalid magic bytes
  await assert.rejects(
    () =>
      student1Client.uploadDocumentBinary(
        draft.document.id,
        'not-a-pdf.pdf',
        new TextEncoder().encode('PLAIN_TEXT_SPOOF'),
        'application/pdf'
      ),
    /signature/i
  );
  // Reject oversized file (> 1 MB test cap)
  await assert.rejects(
    () =>
      student1Client.uploadDocumentBinary(
        draft.document.id,
        'huge.pdf',
        new Uint8Array(1048576 + 10),
        'application/pdf'
      ),
    /maximum|large/i
  );
  // Upload truncated PDF (%PDF- header ok, missing %%EOF) -> processing reports clear failure
  await student1Client.uploadDocumentBinary(
    draft.document.id,
    'broken.pdf',
    new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Broken true >>\nendobj\n'),
    'application/pdf'
  );
  await assert.rejects(() => student1Client.processDocument(draft.document.id), /%%EOF|extraction failed/i);
  const failedDetails = await student1Client.getDocumentDetails(draft.document.id);
  assert.equal(failedDetails.document.processing_status, 'failed');
  assert(failedDetails.document.processing_error?.includes('%%EOF'));

  console.log('8. Testing Cascade Delete (D1 + R2 cleanup)...');
  await student1Client.deleteDocument(docId);
  await assert.rejects(() => student1Client.getDocumentDetails(docId), /not found/i);
  assert(!r2Keys().some((k) => k.includes(docId)), 'Expected R2 PDF & figures deleted cleanly');

  console.log('ALL B2 VERIFICATION TESTS PASSED!');
}

runB2Tests().catch((err) => {
  console.error('B2 verification failed:', err);
  process.exit(1);
});
