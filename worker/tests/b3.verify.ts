import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { deflateSync } from 'node:zlib';
import { createWorkerHandler } from '../src/app';
import type { FirebaseJwk } from '../src/auth/firebaseJwt';
import type { Env } from '../src/types/env';
import { ApiClientError, PharmaLabApiClient } from '../../src/services/api/client';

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

function buildCustomTwoPagePdf(opts: {
  title: string;
  author: string;
  ch1Title: string;
  ch1Lines: string[];
  tableRows?: string[][];
  ch2Title: string;
  ch2Lines: string[];
}): Uint8Array {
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
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R /Outlines 9 0 R >>\nendobj\n');
  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\nendobj\n');
  startObj(5);
  pushStr('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  startObj(6);
  pushStr('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');

  const p1Lines: string[] = [
    'BT',
    `/F2 16 Tf 1 0 0 1 72 740 Tm (${opts.ch1Title}) Tj`,
  ];
  let y = 708;
  for (const line of opts.ch1Lines) {
    p1Lines.push(`/F1 11 Tf 1 0 0 1 72 ${y} Tm (${line}) Tj`);
    y -= 20;
  }
  if (opts.tableRows) {
    y -= 10;
    for (const row of opts.tableRows) {
      p1Lines.push(
        `1 0 0 1 72 ${y} Tm (${row[0]}) Tj 1 0 0 1 220 ${y} Tm (${row[1]}) Tj 1 0 0 1 380 ${y} Tm (${row[2]}) Tj`
      );
      y -= 18;
    }
  }
  p1Lines.push('ET');
  const p1Buf = deflateSync(Buffer.from(p1Lines.join('\n'), 'latin1'));
  startObj(7);
  pushStr(`<< /Length ${p1Buf.byteLength} /Filter /FlateDecode >>\nstream\n`);
  pushBuf(p1Buf);
  pushStr('\nendstream\nendobj\n');

  const p2Lines: string[] = [
    'BT',
    `/F2 16 Tf 1 0 0 1 72 740 Tm (${opts.ch2Title}) Tj`,
  ];
  let y2 = 708;
  for (const line of opts.ch2Lines) {
    p2Lines.push(`/F1 11 Tf 1 0 0 1 72 ${y2} Tm (${line}) Tj`);
    y2 -= 20;
  }
  p2Lines.push('ET');
  const p2Buf = deflateSync(Buffer.from(p2Lines.join('\n'), 'latin1'));
  startObj(8);
  pushStr(`<< /Length ${p2Buf.byteLength} /Filter /FlateDecode >>\nstream\n`);
  pushBuf(p2Buf);
  pushStr('\nendstream\nendobj\n');

  startObj(3);
  pushStr('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 7 0 R >>\nendobj\n');
  startObj(4);
  pushStr('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 8 0 R >>\nendobj\n');

  startObj(9);
  pushStr('<< /Type /Outlines /First 10 0 R /Last 11 0 R /Count 2 >>\nendobj\n');
  startObj(10);
  pushStr(`<< /Title (${opts.ch1Title}) /Parent 9 0 R /Next 11 0 R /Dest [3 0 R /Fit] >>\nendobj\n`);
  startObj(11);
  pushStr(`<< /Title (${opts.ch2Title}) /Parent 9 0 R /Prev 10 0 R /Dest [4 0 R /Fit] >>\nendobj\n`);

  startObj(12);
  pushStr(`<< /Title (${opts.title}) /Author (${opts.author}) >>\nendobj\n`);

  const xrefOffset = cursor;
  pushStr('xref\n0 13\n0000000000 65535 f \n');
  for (let i = 1; i <= 12; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 13 /Root 1 0 R /Info 12 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  return new Uint8Array(Buffer.concat(parts));
}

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
  const rawImageData = 'RAW_SCANNED_PAGE_BYTES_123456';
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

async function runB3Tests() {
  console.log('1. Applying migrations & bootstrapping B3 test environment...');
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(resolve('migrations/0001_initial_schema.sql'), 'utf8'));
  sqlite.exec(readFileSync(resolve('migrations/0002_document_ingestion_engine.sql'), 'utf8'));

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
  const kid = 'pharmlab-b3-kid';
  const testJwk: FirebaseJwk = { ...exportedPublicJwk, kid, alg: 'RS256', use: 'sig' };

  const worker = createWorkerHandler({ jwkProvider: async () => [testJwk] });
  const d1 = createSqliteD1Adapter(sqlite);
  const r2 = createInMemoryR2Bucket();
  const projectId = 'pharmlab-b3-proj';

  const envWithoutAi: Env = {
    DB: d1,
    STORAGE: r2,
    ENVIRONMENT: 'development',
    API_VERSION: 'v1',
    ALLOWED_ORIGINS: 'http://localhost:3000',
    FIREBASE_PROJECT_ID: projectId,
    RATE_LIMIT_MAX_REQUESTS: '300',
    RATE_LIMIT_WINDOW_SECONDS: '60',
    MAX_REQUEST_BODY_BYTES: '65536',
    MAX_UPLOAD_BYTES: '2097152',
    LOG_LEVEL: 'error',
  };

  const now = Math.floor(Date.now() / 1000);
  const student1Token = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'student-b3-1',
    email: 'student1@pharmlab.edu',
    email_verified: true,
    iat: now - 30,
    exp: now + 3600,
  });
  const student2Token = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'student-b3-2',
    email: 'student2@pharmlab.edu',
    email_verified: true,
    iat: now - 30,
    exp: now + 3600,
  });
  const reviewerToken = await signTestJwt(keyPair.privateKey, kid, {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'reviewer-b3-1',
    email: 'faculty@pharmlab.edu',
    email_verified: true,
    iat: now - 30,
    exp: now + 3600,
  });

  await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/users/me', {
      headers: { Authorization: `Bearer ${reviewerToken}` },
    }),
    envWithoutAi
  );
  sqlite.prepare("UPDATE users SET role = 'reviewer' WHERE id = ?").run('reviewer-b3-1');

  const student1Client = new PharmaLabApiClient({
    baseUrl: 'https://api.pharmlab.local',
    getAuthToken: () => student1Token,
    fetchImpl: (input, init) => worker.fetch(new Request(input, init), envWithoutAi),
  });
  const student2Client = new PharmaLabApiClient({
    baseUrl: 'https://api.pharmlab.local',
    getAuthToken: () => student2Token,
    fetchImpl: (input, init) => worker.fetch(new Request(input, init), envWithoutAi),
  });
  const reviewerClient = new PharmaLabApiClient({
    baseUrl: 'https://api.pharmlab.local',
    getAuthToken: () => reviewerToken,
    fetchImpl: (input, init) => worker.fetch(new Request(input, init), envWithoutAi),
  });
  const anonClient = new PharmaLabApiClient({
    baseUrl: 'https://api.pharmlab.local',
    fetchImpl: (input, init) => worker.fetch(new Request(input, init), envWithoutAi),
  });

  console.log('2. Checking /api/v1/system optional AI capability flag...');
  const sysInfoNoAi = await anonClient.getSystemCapabilities();
  assert.equal(sysInfoNoAi.capabilities.aiSynthesis?.configured, false);

  const sysResWithAi = await worker.fetch(
    new Request('https://api.pharmlab.local/api/v1/system'),
    { ...envWithoutAi, GEMINI_API_KEY: 'test-gemini-secret-never-exposed' }
  );
  const sysJsonWithAi = (await sysResWithAi.json()) as {
    data: { capabilities: { aiSynthesis: { configured: boolean; model: string } } };
  };
  assert.equal(sysJsonWithAi.data.capabilities.aiSynthesis.configured, true);
  assert(!JSON.stringify(sysJsonWithAi).includes('test-gemini-secret-never-exposed'));

  console.log('3. Uploading multi-book corpus (Book A private textbook, Book B verified pharmacopoeia, Book C public reference, Scanned PDF)...');
  const bookABytes = buildCustomTwoPagePdf({
    title: 'Textbook of Pharmaceutical Inorganic Chemistry',
    author: 'G.R. Chatwal',
    ch1Title: 'Chapter 1 Limit Tests for Inorganic Impurities',
    ch1Lines: [
      'A limit test is defined as a semi-quantitative assay designed to identify and control trace impurities.',
      'The mechanism of sulphate limit test reacts with barium chloride in dilute hydrochloric acid to form turbidity.',
      'Gutzeit apparatus liberates arsine gas for arsenic detection against a 10 ppm pedagogical standard.',
    ],
    tableRows: [
      ['Impurity', 'Reagent', 'Limit'],
      ['Chloride', 'Silver Nitrate', '25 ppm'],
      ['Sulphate', 'Barium Chloride', '10 ppm'],
    ],
    ch2Title: 'Chapter 2 Acid-Base Buffers',
    ch2Lines: [
      'Henderson-Hasselbalch equation governs buffer capacity in pharmaceutical isotonic solutions.',
    ],
  });
  const bookA = await student1Client.uploadDocumentPdf(
    new Blob([bookABytes], { type: 'application/pdf' }),
    'chatwal-inorganic.pdf',
    {
      title: 'Textbook of Pharmaceutical Inorganic Chemistry',
      authors: 'G.R. Chatwal',
      edition: '6th Edition',
      documentType: 'textbook',
      department: 'pharmacology',
      subjectCode: 'BP104T',
      accessLevel: 'private',
      processNow: true,
    }
  );
  assert.equal(bookA.document.processing_status, 'indexed');

  const bookBBytes = buildCustomTwoPagePdf({
    title: 'Indian Pharmacopoeia Reference Standards',
    author: 'IPC Monograph Committee',
    ch1Title: 'Chapter 1 Compendial Limit Tests',
    ch1Lines: [
      'Limit tests are classified into turbidity comparison tests and stain tests such as Gutzeit arsine testing.',
      'Opalescence comparison in Nessler cylinders requires 20 ppm sulfate standard tolerance under monograph conditions.',
      'Standard barium sulfate reagent produces uniform turbidity for compendial verification.',
    ],
    ch2Title: 'Chapter 2 Volumetric Assay Standards',
    ch2Lines: [
      'Primary standards include potassium hydrogen phthalate and sodium carbonate.',
    ],
  });
  const bookB = await reviewerClient.uploadDocumentPdf(
    new Blob([bookBBytes], { type: 'application/pdf' }),
    'ip-standards.pdf',
    {
      title: 'Indian Pharmacopoeia Reference Standards',
      authors: 'IPC Monograph Committee',
      edition: 'IP 2022',
      documentType: 'pharmacopoeia',
      department: 'pharmaceutical_chemistry',
      subjectCode: 'BP104T',
      accessLevel: 'shared_curated',
      processNow: true,
    }
  );
  await reviewerClient.updateDocument(bookB.document.id, { verificationStatus: 'verified' });

  const bookCBytes = buildCustomTwoPagePdf({
    title: 'Anatomy & Physiology Companion',
    author: 'Gerard Tortora',
    ch1Title: 'Chapter 1 Urinary System & Nephron',
    ch1Lines: [
      'A nephron is defined as the functional filtration unit of the kidney consisting of glomerulus and renal tubules.',
      'Glomerular ultrafiltration pathway depends on hydrostatic pressure gradients.',
    ],
    ch2Title: 'Chapter 2 Digestive Tract Histology',
    ch2Lines: [
      'Intestinal villi increase mucosal surface area for nutrient absorption.',
    ],
  });
  const bookC = await reviewerClient.uploadDocumentPdf(
    new Blob([bookCBytes], { type: 'application/pdf' }),
    'tortora-hap.pdf',
    {
      title: 'Anatomy & Physiology Companion',
      authors: 'Gerard Tortora',
      edition: '15th Edition',
      documentType: 'reference_book',
      department: 'anatomy',
      subjectCode: 'BP101T',
      accessLevel: 'public',
      processNow: true,
    }
  );
  await reviewerClient.updateDocument(bookC.document.id, { verificationStatus: 'verified' });

  const scannedRes = await reviewerClient.uploadDocumentPdf(
    new Blob([buildScannedImageOnlyPdf()], { type: 'application/pdf' }),
    'scanned-atlas.pdf',
    {
      title: 'Scanned Historical Atlas',
      documentType: 'reference_book',
      department: 'general',
      accessLevel: 'public',
      processNow: true,
    }
  );
  assert.equal(scannedRes.document.is_scanned_pdf, 1);

  console.log('4. Verifying RBAC isolation and filter facets on /api/v1/knowledge/filters...');
  const filtersStudent1 = await student1Client.getKnowledgeFilters();
  const filtersStudent2 = await student2Client.getKnowledgeFilters();
  assert(
    filtersStudent1.documents.some((d) => d.id === bookA.document.id),
    'Owner student1 should see private Book A in filters'
  );
  assert(
    !filtersStudent2.documents.some((d) => d.id === bookA.document.id),
    'Other student2 must NOT see student1 private Book A in filters'
  );
  assert(filtersStudent2.documents.some((d) => d.id === bookB.document.id));
  assert(filtersStudent2.documents.some((d) => d.id === bookC.document.id));

  console.log('5. Verifying retrieval accuracy, synonym expansion, quality ranking & scanned PDF notice...');
  const searchS1 = await student1Client.searchKnowledge({ q: 'sulfate limit test' });
  assert(searchS1.passages.length >= 2, 'Expected passages from both Book A and Book B');
  // Verified pharmacopoeia Book B should outrank draft Book A on quality + relevance
  const firstDocId = searchS1.passages[0].sourceDocumentId;
  assert.equal(firstDocId, bookB.document.id, 'Verified pharmacopoeia Book B should rank first');
  // Check complete source attribution fields
  const samplePassage = searchS1.passages[0];
  assert.equal(samplePassage.documentTitle, 'Indian Pharmacopoeia Reference Standards');
  assert.equal(samplePassage.authors, 'IPC Monograph Committee');
  assert.equal(samplePassage.edition, 'IP 2022');
  assert(samplePassage.chapterTitle && samplePassage.chapterTitle.includes('Compendial Limit Tests'));
  assert.equal(samplePassage.pageNumber, 1);
  assert.equal(samplePassage.sourceDocumentId, bookB.document.id);
  assert(samplePassage.pdfPagePath.includes(`/documents/${bookB.document.id}/file#page=1`));

  // Synonym retrieval check ("renal" matches "nephron" / "glomerular" in Book C)
  const synonymSearch = await student2Client.searchKnowledge({ q: 'renal' });
  assert(
    synonymSearch.passages.some((p) => p.sourceDocumentId === bookC.document.id),
    'Pharmaceutical synonym expansion should match nephron/glomerular passages for "renal"'
  );
  // Scanned PDF limitation noticed honestly
  assert(
    synonymSearch.scannedDocumentsNotice.some((n) => n.includes('Scanned Historical Atlas')),
    'Scanned PDF limitation should be reported transparently'
  );
  // RBAC on search: student2 cannot retrieve private Book A even by explicit documentId filter
  const student2PrivateSearch = await student2Client.searchKnowledge({
    q: 'Gutzeit',
    documentId: bookA.document.id,
  });
  assert(
    !student2PrivateSearch.passages.some((p) => p.sourceDocumentId === bookA.document.id),
    'student2 must not retrieve passages from private Book A'
  );

  // verifiedOnly filter excludes draft Book A even for student1
  const verifiedOnlySearch = await student1Client.searchKnowledge({
    q: 'Gutzeit',
    verifiedOnly: true,
  });
  assert(verifiedOnlySearch.passages.every((p) => p.verificationStatus === 'verified'));
  assert(!verifiedOnlySearch.passages.some((p) => p.sourceDocumentId === bookA.document.id));

  console.log('6. Verifying Study Mode /topic-context grounded explanations & insufficient source honesty...');
  const topicCtx = await student1Client.getTopicKnowledgeContext({
    topicTitle: 'Limit Tests for Impurities',
    subjectCode: 'BP104T',
    course: 'B.Pharm',
    keywords: ['sulfate', 'chloride', 'arsenic', 'Gutzeit'],
  });
  assert.equal(topicCtx.explanationBundle.groundingStatus, 'grounded');
  assert.equal(topicCtx.explanationBundle.synthesisMode, 'deterministic_extractive');
  assert.equal(topicCtx.explanationBundle.externalAiAvailable, false);
  assert(topicCtx.explanationBundle.sourcesUsedCount >= 2);
  assert(topicCtx.explanationBundle.definitions.length > 0);
  assert(topicCtx.explanationBundle.mechanisms.length > 0);
  assert(topicCtx.explanationBundle.classifications.length > 0);
  assert(topicCtx.explanationBundle.importantExamConcepts.length > 0);
  assert(topicCtx.explanationBundle.structuredTables.length > 0);
  assert(topicCtx.explanationBundle.simplified[0].citations[0].pageNumber >= 1);

  const insufficientCtx = await student2Client.getTopicKnowledgeContext({
    topicTitle: 'Quantum Cosmology Dark Energy',
    subjectCode: 'NONE',
  });
  assert.equal(insufficientCtx.explanationBundle.groundingStatus, 'insufficient_sources');
  assert.equal(insufficientCtx.explanationBundle.synthesisMode, 'insufficient_sources');
  assert.equal(insufficientCtx.explanationBundle.simplified.length, 0);
  assert(insufficientCtx.explanationBundle.limitations.length >= 1);

  console.log('7. Verifying Multi-Source Side-by-Side Comparison & Quantitative Difference Detection...');
  const cmpStudent1 = await student1Client.compareKnowledgeSources({
    topicTitle: 'Limit Tests for Sulphate and Arsenic',
    query: 'sulfate limit',
    documentIds: [bookA.document.id, bookB.document.id],
  });
  assert.equal(cmpStudent1.comparison.comparable, true);
  assert.equal(cmpStudent1.comparison.sourcesCount, 2);
  assert(cmpStudent1.comparison.sharedConcepts.length >= 1);
  assert(
    cmpStudent1.comparison.differencesDetected.some((d) =>
      d.aspect.toLowerCase().includes('quantitative')
    ),
    'Comparison should detect 10 ppm vs 20 ppm quantitative standard difference between Book A and Book B'
  );

  // student2 cannot compare Book A + Book B; falls back honestly to single accessible source
  const cmpStudent2 = await student2Client.compareKnowledgeSources({
    topicTitle: 'Limit Tests for Sulphate',
    query: 'sulfate limit',
    documentIds: [bookA.document.id, bookB.document.id],
  });
  assert.equal(cmpStudent2.comparison.comparable, false);
  assert.equal(cmpStudent2.comparison.sourcesCount, 1);
  assert(Boolean(cmpStudent2.comparison.limitationNotice));

  console.log('8. Verifying clean offline fallback behavior when client is unconfigured...');
  const offlineClient = new PharmaLabApiClient({ baseUrl: '' });
  await assert.rejects(
    () => offlineClient.searchKnowledge({ q: 'sulfate' }),
    (err: unknown) => err instanceof ApiClientError && err.code === 'BACKEND_UNCONFIGURED'
  );

  console.log('✅ All B3 Source-Grounded Academic Knowledge Engine tests passed!');
}

runB3Tests().catch((err) => {
  console.error('❌ B3 verification failed:', err);
  process.exit(1);
});
