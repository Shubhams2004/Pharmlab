import { INITIAL_DRUG_CATALOG } from './drugSeedCatalog';
import {
  DrugEvidenceAttachment,
  DrugRecord,
  DrugSearchHit
} from './types';

const DB_NAME = 'pharmlab_drug_intelligence';
const DB_VERSION = 1;
const STORE_DRUGS = 'drugs';
const SEED_FLAG_KEY = 'pharmlab_drugs_seeded_v1';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDrugDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DRUGS)) {
        const store = db.createObjectStore(STORE_DRUGS, { keyPath: 'id' });
        store.createIndex('genericName', 'genericName', { unique: false });
        store.createIndex('pubchemCid', 'pubchemCid', { unique: false });
      }
    };

    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open Drug Intelligence database.'));
    };
  });

  return dbPromise;
}

function wrapReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function wrapTx(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Drug DB transaction failed.'));
    tx.onabort = () => reject(tx.error || new Error('Drug DB transaction aborted.'));
  });
}

export function normalizeDrugKey(val?: string | null): string {
  return (val || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function makeStableDrugId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `drug_${slug || Date.now()}`;
}

/**
 * Deduplicates by stable id, PubChem CID, exact generic name, or exact synonym/API match.
 */
export function findDuplicateDrug(
  candidate: Partial<DrugRecord>,
  existing: DrugRecord[]
): DrugRecord | null {
  const candId = (candidate.id || '').trim();
  const candCid = (candidate.pubchemCid || '').trim();
  const candGeneric = normalizeDrugKey(candidate.genericName);
  const candChem = normalizeDrugKey(candidate.chemicalName);

  for (const d of existing) {
    if (candId && d.id === candId) return d;
    if (candCid && d.pubchemCid && d.pubchemCid.trim() === candCid) return d;
    if (candGeneric) {
      if (normalizeDrugKey(d.genericName) === candGeneric) return d;
      if (d.synonyms.some((s) => normalizeDrugKey(s) === candGeneric)) return d;
    }
    if (candChem && d.chemicalName && normalizeDrugKey(d.chemicalName) === candChem) return d;
  }
  return null;
}

export async function ensureDrugsSeeded(): Promise<void> {
  const db = await openDrugDb();
  const readTx = db.transaction(STORE_DRUGS, 'readonly');
  const existing = await wrapReq(readTx.objectStore(STORE_DRUGS).getAll() as IDBRequest<DrugRecord[]>);

  let alreadySeeded = false;
  try {
    alreadySeeded = localStorage.getItem(SEED_FLAG_KEY) === '1';
  } catch {
    alreadySeeded = false;
  }

  const existingIds = new Set(existing.map((d) => d.id));
  const missing = INITIAL_DRUG_CATALOG.filter(
    (seed) =>
      !existingIds.has(seed.id) &&
      (!alreadySeeded || existing.length === 0) &&
      !findDuplicateDrug(seed, existing)
  );

  if (missing.length > 0) {
    const writeTx = db.transaction(STORE_DRUGS, 'readwrite');
    const store = writeTx.objectStore(STORE_DRUGS);
    for (const d of missing) {
      store.put(d);
    }
    await wrapTx(writeTx);
  }

  try {
    localStorage.setItem(SEED_FLAG_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export async function getAllDrugs(): Promise<DrugRecord[]> {
  if (typeof indexedDB === 'undefined') {
    return [...INITIAL_DRUG_CATALOG];
  }
  await ensureDrugsSeeded();
  const db = await openDrugDb();
  const tx = db.transaction(STORE_DRUGS, 'readonly');
  const list = await wrapReq(tx.objectStore(STORE_DRUGS).getAll() as IDBRequest<DrugRecord[]>);
  return list.sort(
    (a, b) =>
      (b.bookmarked ? 1 : 0) - (a.bookmarked ? 1 : 0) ||
      (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0) ||
      a.genericName.localeCompare(b.genericName)
  );
}

export async function upsertDrug(record: DrugRecord): Promise<{
  saved: DrugRecord;
  duplicateOf: DrugRecord | null;
}> {
  await ensureDrugsSeeded();
  const existing = await getAllDrugs();
  const duplicate = findDuplicateDrug(record, existing);
  if (duplicate && duplicate.id !== record.id) {
    return { saved: duplicate, duplicateOf: duplicate };
  }

  const db = await openDrugDb();
  const tx = db.transaction(STORE_DRUGS, 'readwrite');
  const clean: DrugRecord = {
    ...record,
    id: record.id || makeStableDrugId(record.genericName),
    updatedAt: Date.now()
  };
  tx.objectStore(STORE_DRUGS).put(clean);
  await wrapTx(tx);
  return { saved: clean, duplicateOf: null };
}

export async function updateDrug(
  id: string,
  patch: Partial<DrugRecord>
): Promise<DrugRecord | null> {
  await ensureDrugsSeeded();
  const db = await openDrugDb();
  const tx = db.transaction(STORE_DRUGS, 'readwrite');
  const store = tx.objectStore(STORE_DRUGS);
  const current = await wrapReq(store.get(id) as IDBRequest<DrugRecord | undefined>);
  if (!current) return null;

  const updated: DrugRecord = {
    ...current,
    ...patch,
    id: current.id,
    updatedAt: Date.now()
  };
  store.put(updated);
  await wrapTx(tx);
  return updated;
}

export async function deleteDrug(id: string): Promise<void> {
  const db = await openDrugDb();
  const tx = db.transaction(STORE_DRUGS, 'readwrite');
  tx.objectStore(STORE_DRUGS).delete(id);
  await wrapTx(tx);
}

export async function toggleDrugBookmark(id: string): Promise<DrugRecord | null> {
  const db = await openDrugDb();
  const tx = db.transaction(STORE_DRUGS, 'readwrite');
  const store = tx.objectStore(STORE_DRUGS);
  const current = await wrapReq(store.get(id) as IDBRequest<DrugRecord | undefined>);
  if (!current) return null;

  const updated: DrugRecord = {
    ...current,
    bookmarked: !current.bookmarked,
    updatedAt: Date.now()
  };
  store.put(updated);
  await wrapTx(tx);
  return updated;
}

export async function markDrugOpened(id: string): Promise<DrugRecord | null> {
  const db = await openDrugDb();
  const tx = db.transaction(STORE_DRUGS, 'readwrite');
  const store = tx.objectStore(STORE_DRUGS);
  const current = await wrapReq(store.get(id) as IDBRequest<DrugRecord | undefined>);
  if (!current) return null;

  const updated: DrugRecord = {
    ...current,
    lastOpenedAt: Date.now()
  };
  store.put(updated);
  await wrapTx(tx);
  return updated;
}

export async function attachEvidenceToDrug(
  drugId: string,
  attachment: DrugEvidenceAttachment
): Promise<DrugRecord | null> {
  const db = await openDrugDb();
  const tx = db.transaction(STORE_DRUGS, 'readwrite');
  const store = tx.objectStore(STORE_DRUGS);
  const current = await wrapReq(store.get(drugId) as IDBRequest<DrugRecord | undefined>);
  if (!current) return null;

  const duplicate = current.evidenceAttachments.some(
    (e) =>
      e.bookId === attachment.bookId &&
      e.pageNumber === attachment.pageNumber &&
      e.targetSection === attachment.targetSection
  );
  if (duplicate) return current;

  const updated: DrugRecord = {
    ...current,
    evidenceAttachments: [attachment, ...current.evidenceAttachments],
    provenanceBySection: {
      ...current.provenanceBySection,
      [attachment.targetSection]: {
        provenance: attachment.provenance,
        sourceNote: `${attachment.bookTitle} (p. ${attachment.pageNumber})`,
        verified: true,
        updatedAt: Date.now()
      }
    },
    updatedAt: Date.now()
  };
  store.put(updated);
  await wrapTx(tx);
  return updated;
}

export async function removeEvidenceFromDrug(
  drugId: string,
  attachmentId: string
): Promise<DrugRecord | null> {
  const db = await openDrugDb();
  const tx = db.transaction(STORE_DRUGS, 'readwrite');
  const store = tx.objectStore(STORE_DRUGS);
  const current = await wrapReq(store.get(drugId) as IDBRequest<DrugRecord | undefined>);
  if (!current) return null;

  const updated: DrugRecord = {
    ...current,
    evidenceAttachments: current.evidenceAttachments.filter((e) => e.id !== attachmentId),
    updatedAt: Date.now()
  };
  store.put(updated);
  await wrapTx(tx);
  return updated;
}

/**
 * Ranks normalized drug matches across generic name, synonyms, salts, chemical name,
 * formula, dosage forms, drug class, analytical methods, academic topics & monographs.
 */
export function searchDrugIndex(drugs: DrugRecord[], rawQuery: string): DrugSearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) return [];
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const hits: DrugSearchHit[] = [];

  for (const d of drugs) {
    const genericL = d.genericName.toLowerCase();
    const apiL = d.apiName.toLowerCase();
    const chemL = (d.chemicalName || '').toLowerCase();
    const formulaL = (d.molecularFormula || '').toLowerCase();
    const synonymsL = d.synonyms.map((s) => s.toLowerCase());
    const saltsL = d.salts.map((s) => s.toLowerCase());
    const dosageL = d.dosageForms.join(' ').toLowerCase();
    const classL = d.drugClass.toLowerCase();
    const methodsL = [
      ...d.assayMethods,
      ...d.identificationTests,
      ...d.qcTests,
      ...d.analyticalMethods.map((m) => `${m.technique} ${m.methodName} ${m.principle}`)
    ]
      .join(' ')
      .toLowerCase();
    const monographsL = d.pharmacopoeialRefs
      .map((m) => `${m.pharmacopoeiaCode} ${m.pharmacopoeiaName} ${m.monographTitle}`)
      .join(' ')
      .toLowerCase();
    const academicL = d.academicConnections
      .map((c) => `${c.subjectCode} ${c.subjectTitle} ${c.topicTitle}`)
      .join(' ')
      .toLowerCase();

    const haystack = [
      genericL,
      apiL,
      chemL,
      formulaL,
      synonymsL.join(' '),
      saltsL.join(' '),
      dosageL,
      classL,
      methodsL,
      monographsL,
      academicL
    ].join(' \n ');

    const phraseMatch = haystack.includes(q);
    const allTokens = tokens.every((t) => haystack.includes(t));
    if (!phraseMatch && !allTokens) continue;

    let score = phraseMatch ? 60 : 35;
    let matchReason = 'Matched substance profile';

    if (genericL === q || apiL === q) {
      score += 120;
      matchReason = 'Exact drug name match';
    } else if (synonymsL.some((s) => s === q)) {
      score += 105;
      matchReason = `Exact synonym match (${d.synonyms.find((s) => s.toLowerCase() === q)})`;
    } else if (genericL.includes(q) || apiL.includes(q)) {
      score += 85;
      matchReason = 'Partial drug name match';
    } else if (synonymsL.some((s) => s.includes(q)) || saltsL.some((s) => s.includes(q))) {
      score += 75;
      matchReason = 'Synonym / salt form match';
    } else if (chemL.includes(q) || formulaL === q) {
      score += 68;
      matchReason = 'Chemical name / formula match';
    } else if (methodsL.includes(q) || tokens.some((t) => methodsL.includes(t))) {
      score += 55;
      matchReason = 'Analytical method match';
    } else if (monographsL.includes(q)) {
      score += 50;
      matchReason = 'Pharmacopoeial monograph match';
    } else if (academicL.includes(q)) {
      score += 45;
      matchReason = 'Academic topic / syllabus link';
    } else if (classL.includes(q) || dosageL.includes(q)) {
      score += 40;
      matchReason = 'Drug class / dosage form match';
    }

    // Boost records with richer verified sources/attachments
    score += Math.min(15, d.pharmacopoeialRefs.length * 2 + d.evidenceAttachments.length * 4);

    hits.push({ drug: d, score, matchReason });
  }

  return hits.sort((a, b) => b.score - a.score || a.drug.genericName.localeCompare(b.drug.genericName));
}

export interface PubChemLookupResult {
  cid: string;
  genericName: string;
  iupacName?: string;
  molecularFormula?: string;
  molecularWeight?: string;
  synonyms: string[];
  structureImageUrl: string;
  sourceUrl: string;
}

/**
 * Fetches verified public-domain chemical identity from NCBI PubChem PUG REST (no API key required).
 * Throws clear error if offline or drug not found; never fabricates values.
 */
export async function lookupDrugOnPubChem(query: string): Promise<PubChemLookupResult> {
  const clean = query.trim();
  if (clean.length < 2) {
    throw new Error('Enter at least 2 characters to search PubChem.');
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Offline mode active. Connect to the internet to query NCBI PubChem.');
  }

  const encoded = encodeURIComponent(clean);
  const propUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encoded}/property/Title,IUPACName,MolecularFormula,MolecularWeight/JSON`;

  const res = await fetch(propUrl);
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error(`No PubChem compound record matched "${clean}".`);
    }
    throw new Error(`PubChem returned HTTP ${res.status}.`);
  }

  const json = await res.json();
  const prop = json?.PropertyTable?.Properties?.[0] as
    | {
        CID?: number;
        Title?: string;
        IUPACName?: string;
        MolecularFormula?: string;
        MolecularWeight?: string;
      }
    | undefined;

  if (!prop?.CID) {
    throw new Error(`No PubChem compound record matched "${clean}".`);
  }

  let synonyms: string[] = [];
  try {
    const synRes = await fetch(
      `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${prop.CID}/synonyms/JSON`
    );
    if (synRes.ok) {
      const synJson = await synRes.json();
      const rawList = synJson?.InformationList?.Information?.[0]?.Synonym;
      if (Array.isArray(rawList)) {
        synonyms = rawList
          .filter((s: unknown): s is string => typeof s === 'string' && s.length <= 48 && !/^\d+-\d+-\d+$/.test(s))
          .slice(0, 8);
      }
    }
  } catch {
    // Synonyms endpoint is optional enrichment
  }

  const cidStr = String(prop.CID);
  return {
    cid: cidStr,
    genericName: prop.Title || clean,
    iupacName: prop.IUPACName,
    molecularFormula: prop.MolecularFormula,
    molecularWeight: prop.MolecularWeight ? `${prop.MolecularWeight} g/mol` : undefined,
    synonyms,
    structureImageUrl: `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cidStr}/PNG?image_size=large`,
    sourceUrl: `https://pubchem.ncbi.nlm.nih.gov/compound/${cidStr}`
  };
}
