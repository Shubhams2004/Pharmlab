import {
  PreloadedLibraryData,
  TextbookRetrievalBundle,
  searchTextbooksForQuery
} from '../enrichment-workspace/textbookSearchEngine';
import { getAllBooks } from '../knowledge-library/libraryDb';
import { LibraryBookMeta } from '../knowledge-library/types';
import {
  getAllPharmacopoeiaProfiles,
  getAllReferences
} from '../reference-center/referenceDb';
import { PharmacopoeiaProfileMeta, ReferenceItem } from '../reference-center/types';
import { PHARMACOPOEIA_DIRECTORY } from './pharmacopoeiaCatalog';
import { DrugRecord, DrugSectionKey, MonographDiscoveryResult } from './types';

export interface MonographDiscoveryInput {
  query: string;
  drug?: DrugRecord | null;
  preloaded?: PreloadedLibraryData & {
    pharmaProfiles?: PharmacopoeiaProfileMeta[];
  };
}

export interface MonographDiscoveryBundle {
  queryUsed: string;
  results: MonographDiscoveryResult[];
  hasFullLocalMonograph: boolean;
  localPdfReadinessMessage: string;
}

/**
 * Searches pharmacopoeial monograph sources in strict priority order:
 * 1. Legally accessible & user-imported local pharmacopoeia/reference PDFs
 * 2. Existing PharmaLab reference documents & section links
 * 3. Official publicly accessible pharmacopoeial portals / compendia
 * 4. Academic reference materials (PubChem / NCBI Bookshelf)
 * 5. External scientific literature indexes (Europe PMC / PubMed)
 *
 * Explicitly distinguishes actual full monograph text (only when a local PDF is imported)
 * from monograph existence / portal pointers. Never fabricates official specifications.
 */
export async function discoverMonographs(
  input: MonographDiscoveryInput
): Promise<MonographDiscoveryBundle> {
  const cleanQuery = input.query.trim();
  const drug = input.drug || null;
  if (cleanQuery.length < 2 && !drug) {
    return {
      queryUsed: cleanQuery,
      results: [],
      hasFullLocalMonograph: false,
      localPdfReadinessMessage: 'Enter a drug, substance, or monograph name to search.'
    };
  }

  const searchTerm = drug ? drug.genericName : cleanQuery;
  const extraKeywords = drug
    ? [...drug.synonyms, ...drug.salts, drug.chemicalName || '', drug.molecularFormula || ''].filter(
        Boolean
      )
    : [];

  const [books, references, profiles] = await Promise.all([
    input.preloaded?.books
      ? Promise.resolve(input.preloaded.books)
      : getAllBooks().catch(() => [] as LibraryBookMeta[]),
    input.preloaded?.references
      ? Promise.resolve(input.preloaded.references)
      : getAllReferences().catch(() => [] as ReferenceItem[]),
    input.preloaded?.pharmaProfiles
      ? Promise.resolve(input.preloaded.pharmaProfiles)
      : getAllPharmacopoeiaProfiles().catch(() => [] as PharmacopoeiaProfileMeta[])
  ]);

  const textbookBundle = await searchTextbooksForQuery({
    query: searchTerm,
    extraKeywords,
    limitPerBook: 2,
    maxTotalHits: 10,
    preloaded: input.preloaded
  });

  const results: MonographDiscoveryResult[] = [];
  const refById = new Map(references.map((r) => [r.id, r]));

  // -----------------------------------------------------------------------
  // Priority 1: Locally Imported Pharmacopoeia & Reference PDFs
  // -----------------------------------------------------------------------
  for (const hit of textbookBundle.hits) {
    const linkedRef = hit.referenceId ? refById.get(hit.referenceId) : undefined;
    const isPharmaPdf =
      linkedRef?.collectionType === 'pharmacopoeia' ||
      /pharmacopoeia|ip\b|bp\b|usp|ph\.\s*eur|compend/i.test(hit.bookTitle);

    if (isPharmaPdf || hit.priorityTier === 1) {
      results.push({
        id: `mono_p1_${hit.bookId}_${hit.pageNumber}`,
        priorityTier: 1,
        priorityLabel: 'Priority 1 · Local Pharmacopoeia / Reference PDF',
        pharmacopoeia: linkedRef?.shortTitle || linkedRef?.title || hit.bookTitle,
        monographTitle: `${searchTerm}${hit.chapterHeading ? ` — ${hit.chapterHeading}` : ''}`,
        drugName: searchTerm,
        edition: hit.edition,
        sourceType: 'Imported Pharmacopoeia PDF',
        accessStatus: 'full_text_local_pdf',
        isFullMonographAvailable: true,
        pageNumber: hit.pageNumber,
        bookId: hit.bookId,
        referenceId: hit.referenceId,
        excerpt: hit.passageExcerpt,
        disclaimer:
          'Local user-imported PDF page excerpt. Inspect the PDF page directly for complete tables and acceptance limits.'
      });
    }
  }

  // Also check explicit 12-section Pharmacopoeia links that point to PDF pages
  const lowerTerms = [searchTerm, ...extraKeywords].map((t) => t.toLowerCase()).filter(Boolean);
  for (const profile of profiles) {
    const parentRef = refById.get(profile.referenceId);
    if (!parentRef) continue;
    for (const link of profile.sectionLinks) {
      const hay = `${link.title} ${link.note || ''}`.toLowerCase();
      if (!lowerTerms.some((t) => t.length >= 3 && hay.includes(t))) continue;

      const hasLocalPage = link.kind === 'pdf_page' && Boolean(link.bookId || parentRef.linkedBookId);
      results.push({
        id: `mono_link_${link.id}`,
        priorityTier: hasLocalPage ? 1 : 2,
        priorityLabel: hasLocalPage
          ? 'Priority 1 · Indexed Pharmacopoeia PDF Section'
          : 'Priority 2 · PharmaLab Pharmacopoeia Index Entry',
        pharmacopoeia: profile.code,
        monographTitle: link.title,
        drugName: searchTerm,
        edition: parentRef.edition,
        sourceType: hasLocalPage ? 'Imported Pharmacopoeia PDF' : 'PharmaLab Reference Document',
        accessStatus: hasLocalPage ? 'full_text_local_pdf' : 'catalog_reference_only',
        isFullMonographAvailable: hasLocalPage,
        pageNumber: link.pageNumber,
        bookId: link.bookId || parentRef.linkedBookId,
        referenceId: parentRef.id,
        externalUrl: link.externalUrl,
        excerpt: link.note,
        disclaimer: hasLocalPage
          ? 'User-indexed page inside local PDF.'
          : 'Index/study reference only — not full official compendial text.'
      });
    }
  }

  // -----------------------------------------------------------------------
  // Priority 2: Existing PharmaLab Reference Documents matching the drug/query
  // -----------------------------------------------------------------------
  for (const ref of references) {
    const hay = `${ref.title} ${ref.shortTitle || ''} ${ref.description} ${ref.tags.join(' ')} ${(ref.chapterNotes || []).join(' ')} ${ref.academicConnections.map((c) => c.label).join(' ')}`.toLowerCase();
    const matched = lowerTerms.some((t) => t.length >= 3 && hay.includes(t));
    if (!matched) continue;
    // Avoid duplicating items already surfaced via PDF page hits
    if (ref.linkedBookId && results.some((r) => r.bookId === ref.linkedBookId)) continue;

    results.push({
      id: `mono_p2_ref_${ref.id}`,
      priorityTier: 2,
      priorityLabel: 'Priority 2 · PharmaLab Reference Catalog',
      pharmacopoeia: ref.shortTitle || ref.sourceName,
      monographTitle: `${ref.title} — "${searchTerm}" context`,
      drugName: searchTerm,
      edition: ref.edition,
      sourceType: 'PharmaLab Reference Document',
      accessStatus: ref.linkedBookId ? 'full_text_local_pdf' : 'catalog_reference_only',
      isFullMonographAvailable: Boolean(ref.linkedBookId),
      bookId: ref.linkedBookId,
      referenceId: ref.id,
      externalUrl: ref.externalUrl,
      excerpt: ref.description,
      disclaimer: ref.linkedBookId
        ? 'Linked local PDF available in Knowledge Library.'
        : 'Catalog metadata reference only — attach a local PDF or consult the official publisher.'
    });
  }

  // -----------------------------------------------------------------------
  // Priority 3: Official Publicly Accessible Pharmacopoeial Portals
  // -----------------------------------------------------------------------
  if (drug && drug.pharmacopoeialRefs.length > 0) {
    for (const pRef of drug.pharmacopoeialRefs) {
      const catalogRef = references.find(
        (r) =>
          r.collectionType === 'pharmacopoeia' &&
          (r.shortTitle?.toLowerCase() === pRef.pharmacopoeiaCode.toLowerCase() ||
            r.title.toLowerCase().includes(pRef.pharmacopoeiaName.toLowerCase()))
      );
      const localLinkedBook = catalogRef?.linkedBookId
        ? books.find((b) => b.id === catalogRef.linkedBookId)
        : undefined;

      results.push({
        id: `mono_p3_${drug.id}_${pRef.pharmacopoeiaCode}`,
        priorityTier: localLinkedBook ? 1 : 3,
        priorityLabel: localLinkedBook
          ? 'Priority 1 · Linked Official Compendium PDF Available'
          : 'Priority 3 · Official Pharmacopoeial Portal Reference',
        pharmacopoeia: `${pRef.pharmacopoeiaName} (${pRef.pharmacopoeiaCode})`,
        monographTitle: pRef.monographTitle,
        drugName: drug.genericName,
        edition: pRef.verifiedEdition || catalogRef?.edition,
        sourceType: localLinkedBook ? 'Imported Pharmacopoeia PDF' : 'Official Pharmacopoeial Portal',
        accessStatus: localLinkedBook ? 'full_text_local_pdf' : 'official_portal_link',
        isFullMonographAvailable: Boolean(localLinkedBook),
        bookId: localLinkedBook?.id,
        referenceId: catalogRef?.id,
        externalUrl: pRef.officialPortalUrl,
        excerpt:
          pRef.notes ||
          (pRef.pharmacopoeiaCode === 'Ph. Int.' || pRef.pharmacopoeiaCode === 'JP'
            ? 'Official open-access pharmacopoeial portal listing. Follow portal link to verify the latest published monograph.'
            : 'Official monograph existence reference. Full compendial specifications require an authorized copy or institutional portal subscription.'),
        disclaimer: localLinkedBook
          ? `Your linked local PDF (${localLinkedBook.title}) is attached to ${pRef.pharmacopoeiaCode}; open it to search the full monograph text.`
          : 'Monograph existence & official portal pointer only — PharmaLab never fabricates copyrighted compendial limits.'
      });
    }
  } else {
    // Generic query across all official pharmacopoeial portals when no single DrugRecord was supplied
    for (const entry of PHARMACOPOEIA_DIRECTORY.filter((e) => e.code !== 'Martindale')) {
      results.push({
        id: `mono_p3_dir_${entry.id}`,
        priorityTier: 3,
        priorityLabel: 'Priority 3 · Official Pharmacopoeial Portal',
        pharmacopoeia: `${entry.name} (${entry.code})`,
        monographTitle: `Search "${searchTerm}" on ${entry.code} Official Portal`,
        drugName: searchTerm,
        sourceType: 'Official Pharmacopoeial Portal',
        accessStatus: 'official_portal_link',
        isFullMonographAvailable: false,
        referenceId: entry.referenceItemId,
        externalUrl: entry.officialPortalUrl,
        excerpt: entry.accessSummary,
        disclaimer:
          'Official compendium portal link — search the authority portal or attach your authorized PDF copy locally.'
      });
    }
  }

  // -----------------------------------------------------------------------
  // Priority 4: Academic Reference Portals (PubChem & NCBI Bookshelf)
  // -----------------------------------------------------------------------
  results.push({
    id: `mono_p4_pubchem_${searchTerm.toLowerCase().replace(/\s+/g, '_')}`,
    priorityTier: 4,
    priorityLabel: 'Priority 4 · Public Academic Substance Record',
    pharmacopoeia: 'NCBI PubChem (NIH)',
    monographTitle: drug?.pubchemCid
      ? `${drug.genericName} — PubChem Compound CID ${drug.pubchemCid}`
      : `Search "${searchTerm}" in NCBI PubChem`,
    drugName: searchTerm,
    sourceType: 'Academic Reference',
    accessStatus: 'academic_excerpt',
    isFullMonographAvailable: false,
    externalUrl: drug?.pubchemCid
      ? `https://pubchem.ncbi.nlm.nih.gov/compound/${drug.pubchemCid}`
      : `https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(searchTerm)}`,
    excerpt:
      drug?.chemicalName
        ? `IUPAC: ${drug.chemicalName}${drug.molecularFormula ? ` · Formula: ${drug.molecularFormula}` : ''}${drug.molecularWeight ? ` · MW: ${drug.molecularWeight}` : ''}`
        : 'Public-domain chemical structure, IUPAC nomenclature, molecular formula, and pharmacology summary.',
    disclaimer: 'Academic chemical database reference — supplementary to pharmacopoeial monographs.'
  });

  // -----------------------------------------------------------------------
  // Priority 5: Supplementary Scientific Literature Indexes
  // -----------------------------------------------------------------------
  results.push({
    id: `mono_p5_epmc_${searchTerm.toLowerCase().replace(/\s+/g, '_')}`,
    priorityTier: 5,
    priorityLabel: 'Priority 5 · Supplementary Literature Index',
    pharmacopoeia: 'Europe PMC & PubMed',
    monographTitle: `Analytical & Pharmacopoeial Literature for "${searchTerm}"`,
    drugName: searchTerm,
    sourceType: 'External Scientific Resource',
    accessStatus: 'external_index',
    isFullMonographAvailable: false,
    externalUrl: `https://europepmc.org/search?query=${encodeURIComponent(`${searchTerm} analytical assay monograph`)}`,
    excerpt:
      'Peer-reviewed analytical method validations and stability studies (supplementary; does not override official pharmacopoeias or textbooks).',
    disclaimer: 'Supplementary literature link — use Research Discovery inside Reference Center to inspect abstracts.'
  });

  results.sort((a, b) => a.priorityTier - b.priorityTier);

  const hasFullLocalMonograph = results.some((r) => r.isFullMonographAvailable);
  const localPdfReadinessMessage =
    books.length === 0
      ? 'No local pharmacopoeia or reference textbook PDFs are imported yet. Official portals and textbook catalog metadata are shown below.'
      : textbookBundle.hits.length > 0
        ? `Found ${textbookBundle.hits.length} matching page excerpts across ${textbookBundle.readiness.searchableBooksCount} indexed local PDFs.`
        : `Searched ${textbookBundle.readiness.searchableBooksCount} local PDFs with no direct page hit for "${searchTerm}". Import or link the relevant pharmacopoeia/textbook PDF for full monograph text.`;

  return {
    queryUsed: searchTerm,
    results,
    hasFullLocalMonograph,
    localPdfReadinessMessage
  };
}

/**
 * Reuses P4.2.3 Textbook Search Engine directly to retrieve exact textbook page evidence for a selected drug.
 */
export async function retrieveTextbookEvidenceForDrug(
  drug: DrugRecord,
  sectionFocus?: DrugSectionKey,
  preloaded?: PreloadedLibraryData
): Promise<TextbookRetrievalBundle> {
  const focusKeywords: string[] = [
    ...drug.synonyms,
    ...drug.salts,
    drug.chemicalName || '',
    drug.molecularFormula || ''
  ].filter(Boolean);

  if (sectionFocus === 'analytical') {
    focusKeywords.push(
      'assay',
      'titration',
      'limit test',
      ...drug.analyticalMethods.map((m) => m.technique)
    );
  } else if (sectionFocus === 'pharmaceutical') {
    focusKeywords.push('solubility', 'stability', 'storage', 'dosage', ...drug.dosageForms);
  } else if (sectionFocus === 'monographs') {
    focusKeywords.push('monograph', 'pharmacopoeia', 'indian pharmacopoeia', 'british pharmacopoeia');
  }

  const firstDept = drug.academicConnections[0]?.departmentId;
  const preferredDepartment =
    firstDept === 'inorganic' ||
    firstDept === 'general_pharmacy' ||
    firstDept === 'pharmacognosy' ||
    firstDept === 'anatomy' ||
    firstDept === 'python'
      ? firstDept
      : undefined;

  return searchTextbooksForQuery({
    query: drug.genericName,
    extraKeywords: focusKeywords,
    preferredDepartment,
    limitPerBook: 3,
    maxTotalHits: 12,
    preloaded
  });
}
