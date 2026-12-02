import type { ExtractedDocumentStructure } from './pdfStructureExtractor';

export interface SyllabusTopicDescriptor {
  subjectCode: string;
  topicId: string;
  topicTitle: string;
  keywords: string[];
}

/**
 * Curated B.Pharm PCI Syllabus topic descriptors matching PharmaLab's academicEngineRegistry
 * and bpharmSem1Syllabus identifiers so ingested textbooks map deterministically to syllabus topics.
 * Every auto-suggested link is strictly marked `auto_keyword_match` + `unverified`.
 */
export const BPHARM_SYLLABUS_TOPICS: readonly SyllabusTopicDescriptor[] = [
  {
    subjectCode: 'BP101T',
    topicId: 'topic_pk_modeling',
    topicTitle: 'Pharmacokinetic Clearance, Half-Life & Pharmaceutical Computing',
    keywords: ['pharmacokinetic', 'bioavailability', 'clearance', 'half-life', 'cmax', 'auc', 'dissolution'],
  },
  {
    subjectCode: 'BP102T',
    topicId: 'topic_compounding',
    topicTitle: 'Posology, Isotonicity, Dosage Forms & Compounding',
    keywords: ['posology', 'isotonicity', 'isotonic', 'alligation', 'compounding', 'suspension', 'emulsion', 'suppository'],
  },
  {
    subjectCode: 'BP103T',
    topicId: 'topic_clinical_counseling',
    topicTitle: 'Clinical Communication, SPIKES & Medication Adherence',
    keywords: ['counseling', 'communication', 'adherence', 'spikes', 'sbar', 'patient interview'],
  },
  {
    subjectCode: 'BP104T',
    topicId: 'topic_cardiovascular_system',
    topicTitle: 'Cardiovascular System, Cardiac Cycle & ECG',
    keywords: ['cardiovascular', 'myocardium', 'sinoatrial', 'ventricle', 'blood pressure', 'electrocardiogram'],
  },
  {
    subjectCode: 'BP104T',
    topicId: 'topic_nervous_system',
    topicTitle: 'Nervous System, Action Potential & Neurotransmission',
    keywords: ['cerebellum', 'cerebral cortex', 'action potential', 'synapse', 'autonomic', 'neurotransmitter'],
  },
  {
    subjectCode: 'BP104T',
    topicId: 'topic_digestive_system',
    topicTitle: 'Digestive System & Hepatobiliary Physiology',
    keywords: ['esophagus', 'duodenum', 'jejunum', 'ileum', 'hepatocyte', 'pancreas', 'gallbladder'],
  },
  {
    subjectCode: 'BP104T',
    topicId: 'topic_urinary_system',
    topicTitle: 'Urinary System, Nephron & Glomerular Filtration',
    keywords: ['nephron', 'glomerulus', 'bowman', 'tubular reabsorption', 'renal clearance', 'loop of henle'],
  },
  {
    subjectCode: 'BP104T',
    topicId: 'topic_respiratory_system',
    topicTitle: 'Respiratory System & Alveolar Gas Exchange',
    keywords: ['trachea', 'bronchus', 'alveoli', 'surfactant', 'pulmonary ventilation'],
  },
  {
    subjectCode: 'BP104T',
    topicId: 'topic_endocrine_system',
    topicTitle: 'Endocrine System & Hormonal Regulation',
    keywords: ['thyroid', 'parathyroid', 'adrenal cortex', 'pituitary', 'endocrine'],
  },
  {
    subjectCode: 'BP104T',
    topicId: 'topic_lymphatic_system',
    topicTitle: 'Lymphatic System, Spleen, Thymus & Hematology',
    keywords: ['erythrocyte', 'leukocyte', 'hemoglobin', 'spleen', 'thymus', 'lymph node', 'hematopoiesis'],
  },
  {
    subjectCode: 'BP104T',
    topicId: 'topic_tissues',
    topicTitle: 'Primary Tissues & Histology',
    keywords: ['epithelial tissue', 'connective tissue', 'histology', 'chondrocyte', 'osteocyte', 'sarcomere'],
  },
  {
    subjectCode: 'BP105T',
    topicId: 'topic_botanical_microscopy',
    topicTitle: 'Pharmacognosy, Leaf Constants & Phytoconstituents',
    keywords: ['stomatal index', 'vein-islet', 'trichome', 'alkaloid', 'glycoside', 'tannin', 'crude drug'],
  },
  {
    subjectCode: 'BP106T',
    topicId: 'topic_limit_tests',
    topicTitle: 'Pharmacopoeial Limit Tests, Buffers & Volumetric Assays',
    keywords: ['limit test', 'nessler cylinder', 'gutzeit', 'henderson-hasselbalch', 'titration', 'standardization', 'arsenic', 'chloride', 'sulphate'],
  },
];

export interface SuggestedTopicMapping {
  chapterTempId: string | null;
  sectionTempId: string | null;
  syllabusSubjectCode: string;
  syllabusTopicId: string;
  topicTitle: string;
  pageNumber: number;
  endPage: number;
  relevanceNote: string;
}

export function suggestSyllabusTopicMappings(
  structure: ExtractedDocumentStructure,
  preferredSubjectCode: string | null
): SuggestedTopicMapping[] {
  const suggestions: SuggestedTopicMapping[] = [];
  const seenKeys = new Set<string>();

  for (const page of structure.pages) {
    if (!page.hasExtractableText) continue;
    const lower = page.textContent.toLowerCase();

    for (const topic of BPHARM_SYLLABUS_TOPICS) {
      const matched = topic.keywords.filter((kw) => lower.includes(kw));
      // Require either >= 2 keyword hits, or >= 1 hit when the document matches that subject code
      const minHits = preferredSubjectCode && preferredSubjectCode.startsWith(topic.subjectCode.slice(0, 5)) ? 1 : 2;
      if (matched.length < minHits) continue;

      const dedupeKey = `${topic.topicId}:p${page.pageNumber}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const pageSection = structure.sections.find(
        (s) => s.pageNumber === page.pageNumber && s.sectionType === 'heading'
      ) || structure.sections.find((s) => s.pageNumber === page.pageNumber);

      suggestions.push({
        chapterTempId: pageSection?.chapterTempId ?? null,
        sectionTempId: pageSection?.tempId ?? null,
        syllabusSubjectCode: topic.subjectCode,
        syllabusTopicId: topic.topicId,
        topicTitle: topic.topicTitle,
        pageNumber: page.pageNumber,
        endPage: page.pageNumber,
        relevanceNote: `Unverified keyword match on page ${page.pageNumber}: ${matched.slice(0, 4).join(', ')}`,
      });

      if (suggestions.length >= 60) return suggestions;
    }
  }

  return suggestions;
}
