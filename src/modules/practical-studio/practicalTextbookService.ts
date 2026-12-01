import { searchTextbooksForQuery, TextbookRetrievalBundle } from '../enrichment-workspace/textbookSearchEngine';
import { LibraryBookMeta } from '../knowledge-library/types';
import { PdfEvidenceAttachment, StandardizedPracticalRecord } from './types';

function mapDepartmentToLibraryBookDept(departmentId: string): LibraryBookMeta['department'] | undefined {
  const lower = departmentId.toLowerCase();
  if (lower.includes('pharmaceutics') || lower.includes('general_pharmacy')) return 'pharmaceutics';
  if (lower.includes('inorganic') || lower.includes('analysis') || lower.includes('chem')) return 'inorganic';
  if (lower.includes('anatomy') || lower.includes('physiology') || lower.includes('pcol')) return 'anatomy';
  if (lower.includes('pharmacognosy') || lower.includes('micro')) return 'pharmacognosy';
  if (lower.includes('psychology') || lower.includes('practice')) return 'psychology';
  if (lower.includes('python') || lower.includes('biostat')) return 'python';
  return undefined;
}

export async function searchPracticalPdfEvidence(
  record: Pick<
    StandardizedPracticalRecord,
    'title' | 'subjectTitle' | 'subjectCode' | 'relevantConcepts' | 'chemicalsAndReagents' | 'apparatusAndInstruments'
  >
): Promise<TextbookRetrievalBundle> {
  const extraKeywords = [
    ...record.relevantConcepts,
    ...record.chemicalsAndReagents.slice(0, 4),
    ...record.apparatusAndInstruments.slice(0, 3)
  ];

  return searchTextbooksForQuery({
    query: record.title,
    extraKeywords,
    preferredDepartment: mapDepartmentToLibraryBookDept(record.subjectTitle),
    limitPerBook: 4,
    maxTotalHits: 12
  });
}

export function textbookHitToPdfAttachment(
  hit: TextbookRetrievalBundle['hits'][number]
): PdfEvidenceAttachment {
  return {
    id: `pdfatt_${hit.bookId}_p${hit.pageNumber}`,
    bookId: hit.bookId,
    referenceId: hit.referenceId,
    bookTitle: hit.bookTitle,
    authors: hit.authors,
    edition: hit.edition,
    pageNumber: hit.pageNumber,
    chapterHeading: hit.chapterHeading,
    passageExcerpt: hit.passageExcerpt,
    matchedTerms: hit.matchedTerms,
    extractionQuality: hit.extractionQuality,
    attachedAt: Date.now()
  };
}
