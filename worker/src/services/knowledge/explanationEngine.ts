import type { RetrievedPassageAttribution } from './retrievalEngine';

export type AcademicExplanationMode =
  | 'simplified'
  | 'detailed'
  | 'definitions'
  | 'mechanisms'
  | 'classifications'
  | 'important_exam_concepts';

export interface GroundedExplanationStatement {
  text: string;
  citations: Array<{
    sourceDocumentId: string;
    documentTitle: string;
    authors: string | null;
    edition: string | null;
    chapterTitle: string | null;
    pageNumber: number;
    sectionId: string;
  }>;
}

export interface GroundedAcademicExplanationBundle {
  topicTitle: string;
  groundingStatus: 'grounded' | 'partial' | 'insufficient_sources';
  synthesisMode: 'gemini_ai_grounded' | 'deterministic_extractive' | 'insufficient_sources';
  externalAiAvailable: boolean;
  externalAiError?: string | null;
  sourcesUsedCount: number;
  passagesAnalyzedCount: number;
  simplified: GroundedExplanationStatement[];
  detailed: GroundedExplanationStatement[];
  definitions: GroundedExplanationStatement[];
  mechanisms: GroundedExplanationStatement[];
  classifications: GroundedExplanationStatement[];
  importantExamConcepts: GroundedExplanationStatement[];
  structuredTables: Array<{
    documentId: string;
    documentTitle: string;
    edition: string | null;
    chapterTitle: string | null;
    pageNumber: number;
    caption: string | null;
    headers: string[];
    rows: string[][];
  }>;
  limitations: string[];
}

export interface MultiSourceBookEntry {
  documentId: string;
  documentTitle: string;
  authors: string | null;
  edition: string | null;
  documentType: string;
  verificationStatus: string;
  chaptersReferenced: string[];
  pagesReferenced: number[];
  keyExcerpts: Array<{
    pageNumber: number;
    chapterTitle: string | null;
    sectionHeading: string | null;
    excerpt: string;
  }>;
  numericThresholdsFound: string[];
}

export interface MultiSourceComparisonResult {
  comparable: boolean;
  topicTitle: string;
  sourcesCount: number;
  sources: MultiSourceBookEntry[];
  sharedConcepts: string[];
  differencesDetected: Array<{
    aspect: string;
    summary: string;
    sourcePositions: Array<{
      documentId: string;
      documentTitle: string;
      edition: string | null;
      pageNumber: number;
      detail: string;
    }>;
  }>;
  limitationNotice: string | null;
}

function splitCleanSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24 && s.length <= 520);
}

function toCitation(p: RetrievedPassageAttribution) {
  return {
    sourceDocumentId: p.sourceDocumentId,
    documentTitle: p.documentTitle,
    authors: p.authors,
    edition: p.edition,
    chapterTitle: p.chapterTitle,
    pageNumber: p.pageNumber,
    sectionId: p.sectionId,
  };
}

function deduplicateStatements(
  items: GroundedExplanationStatement[],
  limit = 6
): GroundedExplanationStatement[] {
  const seen = new Set<string>();
  const out: GroundedExplanationStatement[] = [];
  for (const item of items) {
    const key = item.text.toLowerCase().slice(0, 90);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

async function tryGeminiGroundedSynthesis(
  geminiApiKey: string,
  topicTitle: string,
  passages: RetrievedPassageAttribution[],
  subtopics: string[]
): Promise<{
  ok: true;
  simplified: string[];
  detailed: string[];
  definitions: string[];
  mechanisms: string[];
  classifications: string[];
  importantExamConcepts: string[];
} | { ok: false; error: string }> {
  const numberedSources = passages.slice(0, 10).map((p, idx) => {
    const meta = [
      p.documentTitle,
      p.authors || undefined,
      p.edition || undefined,
      p.chapterTitle || undefined,
      `p.${p.pageNumber}`,
    ]
      .filter(Boolean)
      .join(', ');
    return `[S${idx + 1}] (${meta}): ${p.fullExcerpt.slice(0, 650)}`;
  });

  const systemInstruction =
    'You are PharmaLab academic synthesis assistant for B.Pharm students. ' +
    'Use ONLY facts explicitly supported by the supplied numbered source excerpts [S1]..[Sn]. ' +
    'Every statement MUST cite the exact source tag(s) like [S1, p.12]. ' +
    'If the provided sources do not contain evidence for a requested category (e.g. mechanisms or classifications), return an empty array [] for that field rather than inventing ungrounded facts. ' +
    'Respond strictly in valid JSON with keys: simplified, detailed, definitions, mechanisms, classifications, importantExamConcepts (each an array of concise strings).';

  const userPrompt =
    `Topic: ${topicTitle}\n` +
    (subtopics.length > 0 ? `Subtopics: ${subtopics.join('; ')}\n\n` : '\n') +
    `Sources:\n${numberedSources.join('\n\n')}`;

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
          'User-Agent': 'aistudio-build',
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      return { ok: false, error: `External AI service returned status ${response.status}.` };
    }

    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return { ok: false, error: 'External AI service returned an empty synthesis payload.' };
    }

    const parsed = JSON.parse(rawText) as Partial<Record<string, string[]>>;
    const asArr = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : [];

    return {
      ok: true,
      simplified: asArr(parsed.simplified),
      detailed: asArr(parsed.detailed),
      definitions: asArr(parsed.definitions),
      mechanisms: asArr(parsed.mechanisms),
      classifications: asArr(parsed.classifications),
      importantExamConcepts: asArr(parsed.importantExamConcepts),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach external AI synthesis service.',
    };
  }
}

export async function generateSourceGroundedExplanation(options: {
  topicTitle: string;
  passages: RetrievedPassageAttribution[];
  subtopics?: string[];
  geminiApiKey?: string | null;
  includeAiSynthesis?: boolean;
  extraLimitations?: string[];
}): Promise<GroundedAcademicExplanationBundle> {
  const { topicTitle, passages } = options;
  const externalAiAvailable = Boolean(options.geminiApiKey);
  const distinctSources = new Set(passages.map((p) => p.sourceDocumentId));
  const totalChars = passages.reduce((sum, p) => sum + p.fullExcerpt.length, 0);

  if (passages.length === 0 || totalChars < 60) {
    return {
      topicTitle,
      groundingStatus: 'insufficient_sources',
      synthesisMode: 'insufficient_sources',
      externalAiAvailable,
      externalAiError: null,
      sourcesUsedCount: distinctSources.size,
      passagesAnalyzedCount: passages.length,
      simplified: [],
      detailed: [],
      definitions: [],
      mechanisms: [],
      classifications: [],
      importantExamConcepts: [],
      structuredTables: [],
      limitations: [
        ...(options.extraLimitations ?? []),
        `Insufficient indexed source material for "${topicTitle}" in uploaded textbooks, manuals, or pharmacopoeias. Upload or link an indexed PDF covering this topic rather than relying on unverified assumptions.`,
      ],
    };
  }

  const simplified: GroundedExplanationStatement[] = [];
  const detailed: GroundedExplanationStatement[] = [];
  const definitions: GroundedExplanationStatement[] = [];
  const mechanisms: GroundedExplanationStatement[] = [];
  const classifications: GroundedExplanationStatement[] = [];
  const importantExamConcepts: GroundedExplanationStatement[] = [];
  const structuredTables: GroundedAcademicExplanationBundle['structuredTables'] = [];

  for (const passage of passages.slice(0, 14)) {
    const citation = toCitation(passage);

    if (passage.sectionType === 'table' && passage.structuredJson) {
      try {
        const parsedTable = JSON.parse(passage.structuredJson) as {
          headers?: string[];
          rows?: string[][];
        };
        if (Array.isArray(parsedTable.headers) && Array.isArray(parsedTable.rows)) {
          structuredTables.push({
            documentId: passage.sourceDocumentId,
            documentTitle: passage.documentTitle,
            edition: passage.edition,
            chapterTitle: passage.chapterTitle,
            pageNumber: passage.pageNumber,
            caption: passage.sectionHeading,
            headers: parsedTable.headers,
            rows: parsedTable.rows.slice(0, 12),
          });
        }
      } catch {
        // Ignore malformed table JSON
      }
      continue;
    }

    if (passage.sectionType === 'heading' && passage.fullExcerpt.length < 80) {
      continue;
    }

    // Detailed explanation preserves full retrieved paragraphs per book
    detailed.push({
      text: passage.fullExcerpt.trim(),
      citations: [citation],
    });

    const sentences = splitCleanSentences(passage.fullExcerpt);
    if (sentences.length > 0 && simplified.length < 5) {
      simplified.push({
        text: sentences[0],
        citations: [citation],
      });
    }

    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();

      if (
        /\b(is defined as|defined as|refers to|is the branch|is a process|consists of|is termed)\b/i.test(
          lower
        )
      ) {
        definitions.push({ text: sentence, citations: [citation] });
      }

      if (
        /\b(mechanism|pathway|principle|reaction|reacts with|produces|liberates|filtration|reabsorption|secretion|transport|mediated by|catalysed|catalyzed|leads to|results in)\b/i.test(
          lower
        )
      ) {
        mechanisms.push({ text: sentence, citations: [citation] });
      }

      if (
        /\b(classified into|classification|types of|divided into|categories|classes include|major groups|subdivided)\b/i.test(
          lower
        ) ||
        sentence.includes(':')
      ) {
        classifications.push({ text: sentence, citations: [citation] });
      }

      if (
        /\b(important|significant|standard|limit|maximum|minimum|reagent|indicator|apparatus|nessler|gutzeit|precaution|pharmacopoeia|normal value|equation|rule|formula|clinical)\b/i.test(
          lower
        ) ||
        /\d+\s*(?:mg|ml|ppm|g|%|mmhg|ph|mEq|ug|µg)/i.test(sentence)
      ) {
        importantExamConcepts.push({ text: sentence, citations: [citation] });
      }
    }
  }

  let synthesisMode: GroundedAcademicExplanationBundle['synthesisMode'] =
    'deterministic_extractive';
  let externalAiError: string | null = null;

  if (options.includeAiSynthesis && options.geminiApiKey) {
    const aiRes = await tryGeminiGroundedSynthesis(
      options.geminiApiKey,
      topicTitle,
      passages,
      options.subtopics ?? []
    );
    if (aiRes.ok) {
      synthesisMode = 'gemini_ai_grounded';
      const fallbackCitations = passages.slice(0, 3).map(toCitation);
      const mapStrings = (arr: string[]): GroundedExplanationStatement[] =>
        arr.map((text) => ({
          text,
          citations: fallbackCitations,
        }));

      if (aiRes.simplified.length > 0) simplified.unshift(...mapStrings(aiRes.simplified));
      if (aiRes.detailed.length > 0) detailed.unshift(...mapStrings(aiRes.detailed));
      if (aiRes.definitions.length > 0) definitions.unshift(...mapStrings(aiRes.definitions));
      if (aiRes.mechanisms.length > 0) mechanisms.unshift(...mapStrings(aiRes.mechanisms));
      if (aiRes.classifications.length > 0) {
        classifications.unshift(...mapStrings(aiRes.classifications));
      }
      if (aiRes.importantExamConcepts.length > 0) {
        importantExamConcepts.unshift(...mapStrings(aiRes.importantExamConcepts));
      }
    } else {
      externalAiError = aiRes.error;
    }
  } else if (options.includeAiSynthesis && !options.geminiApiKey) {
    externalAiError =
      'External Gemini AI synthesis is not configured (GEMINI_API_KEY unset on backend); serving strictly source-grounded deterministic synthesis.';
  }

  const finalSimplified = deduplicateStatements(simplified, 5);
  const finalDetailed = deduplicateStatements(detailed, 6);
  const finalDefinitions = deduplicateStatements(definitions, 5);
  const finalMechanisms = deduplicateStatements(mechanisms, 6);
  const finalClassifications = deduplicateStatements(classifications, 5);
  const finalExamConcepts = deduplicateStatements(importantExamConcepts, 6);

  const limitations: string[] = [...(options.extraLimitations ?? [])];
  if (finalDefinitions.length === 0) {
    limitations.push(
      'No explicit formal definition sentence was detected in the retrieved passages.'
    );
  }
  if (finalMechanisms.length === 0) {
    limitations.push(
      'No reaction principle or physiological mechanism passages matched in the current uploaded sources.'
    );
  }
  if (distinctSources.size < 2) {
    limitations.push(
      'Only one source document contributed passages for this topic; upload an additional textbook or pharmacopoeia for multi-source verification.'
    );
  }

  const groundingStatus: GroundedAcademicExplanationBundle['groundingStatus'] =
    distinctSources.size >= 1 && finalDetailed.length >= 2 ? 'grounded' : 'partial';

  return {
    topicTitle,
    groundingStatus,
    synthesisMode,
    externalAiAvailable,
    externalAiError,
    sourcesUsedCount: distinctSources.size,
    passagesAnalyzedCount: passages.length,
    simplified: finalSimplified,
    detailed: finalDetailed,
    definitions: finalDefinitions,
    mechanisms: finalMechanisms,
    classifications: finalClassifications,
    importantExamConcepts: finalExamConcepts,
    structuredTables: structuredTables.slice(0, 4),
    limitations: Array.from(new Set(limitations)),
  };
}

const COMPARE_STOP_WORDS = new Set([
  'the', 'and', 'with', 'from', 'that', 'this', 'which', 'into', 'used', 'using',
  'between', 'their', 'under', 'about', 'also', 'when', 'where', 'than', 'then',
  'have', 'been', 'were', 'such', 'other', 'only', 'both', 'each', 'more', 'most',
]);

function extractKeyConceptsFromText(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !COMPARE_STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

function extractNumericStandards(text: string): string[] {
  const matches =
    text.match(/\b\d+(?:\.\d+)?\s*(?:ppm|mg|ml|g|kg|%|mmhg|min|hr|hours|°c|c|ph|m|n|µg|ug)\b/gi) || [];
  return Array.from(new Set(matches.map((m) => m.trim())));
}

export function comparePassagesAcrossSources(
  topicTitle: string,
  passages: RetrievedPassageAttribution[]
): MultiSourceComparisonResult {
  const byDoc = new Map<string, RetrievedPassageAttribution[]>();
  for (const p of passages) {
    if (p.sectionType === 'heading' && p.fullExcerpt.length < 70) continue;
    const list = byDoc.get(p.sourceDocumentId) ?? [];
    list.push(p);
    byDoc.set(p.sourceDocumentId, list);
  }

  const sources: MultiSourceBookEntry[] = [];
  const termSets: Array<Set<string>> = [];

  for (const [docId, list] of byDoc.entries()) {
    const first = list[0];
    const chapters = Array.from(
      new Set(list.map((x) => x.chapterTitle).filter((c): c is string => Boolean(c)))
    );
    const pages = Array.from(new Set(list.map((x) => x.pageNumber))).sort((a, b) => a - b);
    const combinedText = list.map((x) => x.fullExcerpt).join(' ');

    sources.push({
      documentId: docId,
      documentTitle: first.documentTitle,
      authors: first.authors,
      edition: first.edition,
      documentType: first.documentType,
      verificationStatus: first.verificationStatus,
      chaptersReferenced: chapters,
      pagesReferenced: pages,
      keyExcerpts: list.slice(0, 3).map((x) => ({
        pageNumber: x.pageNumber,
        chapterTitle: x.chapterTitle,
        sectionHeading: x.sectionHeading,
        excerpt: x.fullExcerpt.slice(0, 420),
      })),
      numericThresholdsFound: extractNumericStandards(combinedText),
    });

    termSets.push(new Set(extractKeyConceptsFromText(combinedText)));
  }

  if (sources.length < 2) {
    return {
      comparable: false,
      topicTitle,
      sourcesCount: sources.length,
      sources,
      sharedConcepts: [],
      differencesDetected: [],
      limitationNotice:
        sources.length === 0
          ? `No uploaded reference books contained matching passages for "${topicTitle}".`
          : `Only one reference document ("${sources[0].documentTitle}") matched "${topicTitle}". Upload or select at least two documents to compare source perspectives.`,
    };
  }

  // Shared terminology across first two top sources
  const sharedConcepts = Array.from(termSets[0])
    .filter((t) => termSets.slice(1).some((s) => s.has(t)))
    .slice(0, 12);

  const differencesDetected: MultiSourceComparisonResult['differencesDetected'] = [];

  // 1. Quantitative / standard limit differences
  const sourcesWithNumbers = sources.filter((s) => s.numericThresholdsFound.length > 0);
  if (sourcesWithNumbers.length >= 2) {
    const firstNums = new Set(sourcesWithNumbers[0].numericThresholdsFound.map((n) => n.toLowerCase()));
    const secondNums = sourcesWithNumbers[1].numericThresholdsFound.map((n) => n.toLowerCase());
    const differs = secondNums.some((n) => !firstNums.has(n));
    if (differs) {
      differencesDetected.push({
        aspect: 'Quantitative Limits, Doses, or Conditions',
        summary:
          'Sources specify distinct numerical thresholds, reagent concentrations, or experimental durations — check individual pharmacopoeia/textbook specifications before lab execution.',
        sourcePositions: sourcesWithNumbers.slice(0, 3).map((s) => ({
          documentId: s.documentId,
          documentTitle: s.documentTitle,
          edition: s.edition,
          pageNumber: s.pagesReferenced[0] ?? 1,
          detail: s.numericThresholdsFound.slice(0, 5).join(', '),
        })),
      });
    }
  }

  // 2. Terminological / scope focus differences between Book A and Book B
  const uniquePerSource = sources.slice(0, 3).map((s, idx) => {
    const others = new Set<string>();
    termSets.forEach((set, oIdx) => {
      if (oIdx !== idx) {
        set.forEach((w) => others.add(w));
      }
    });
    const distinctive = Array.from(termSets[idx]).filter((w) => !others.has(w)).slice(0, 6);
    return { source: s, distinctive };
  });

  if (uniquePerSource.some((u) => u.distinctive.length > 0)) {
    differencesDetected.push({
      aspect: 'Distinctive Emphasis & Coverage Focus',
      summary:
        'Each source emphasizes different analytical terms, reagents, or anatomical/clinical aspects based on its document type (e.g. monograph standard vs textbook pedagogy).',
      sourcePositions: uniquePerSource.map(({ source, distinctive }) => ({
        documentId: source.documentId,
        documentTitle: source.documentTitle,
        edition: source.edition,
        pageNumber: source.pagesReferenced[0] ?? 1,
        detail:
          distinctive.length > 0
            ? `Distinctive terms: ${distinctive.join(', ')}`
            : `Coverage on p.${source.pagesReferenced.slice(0, 3).join(', ')}`,
      })),
    });
  }

  // 3. Authority / document type distinction
  const distinctTypes = new Set(sources.map((s) => s.documentType));
  if (distinctTypes.size > 1) {
    differencesDetected.push({
      aspect: 'Source Authority & Document Type',
      summary:
        'Compendial pharmacopoeias define binding assay/limit tolerances, whereas textbooks provide mechanistic rationale and pedagogical context.',
      sourcePositions: sources.slice(0, 3).map((s) => ({
        documentId: s.documentId,
        documentTitle: s.documentTitle,
        edition: s.edition,
        pageNumber: s.pagesReferenced[0] ?? 1,
        detail: `${s.documentType.replace(/_/g, ' ')} (${s.verificationStatus})`,
      })),
    });
  }

  return {
    comparable: true,
    topicTitle,
    sourcesCount: sources.length,
    sources,
    sharedConcepts,
    differencesDetected,
    limitationNotice: null,
  };
}
