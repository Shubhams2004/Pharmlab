import type {
  ExtractedPdfImageMeta,
  ParsedPdfDocumentResult,
  PositionedTextRun,
} from './pdfBinaryParser';

export interface StructuredChapterNode {
  tempId: string;
  parentTempId: string | null;
  chapterNumber: string | null;
  title: string;
  level: number;
  startPage: number;
  endPage: number;
  sortOrder: number;
  sourceOrigin: 'pdf_outline' | 'heading_heuristic';
}

export interface StructuredSectionNode {
  tempId: string;
  chapterTempId: string | null;
  pageNumber: number;
  pageEnd: number;
  sectionType: 'heading' | 'paragraph' | 'table' | 'figure_caption';
  heading: string | null;
  contentText: string;
  structuredJson: string | null;
  sortOrder: number;
  contentOrigin: 'extracted_pdf_text' | 'extracted_table' | 'extracted_figure_meta';
}

export interface StructuredFigureNode {
  pageNumber: number;
  objectName: string;
  width: number | null;
  height: number | null;
  colorSpace: string | null;
  filterName: string | null;
  captionText: string | null;
  rawJpegBytes: Uint8Array | null;
  extractionNote: string;
}

export interface StructuredPageResult {
  pageNumber: number;
  textContent: string;
  charCount: number;
  paragraphCount: number;
  hasExtractableText: boolean;
  isScannedSuspect: boolean;
  imagesCount: number;
  tablesCount: number;
  warnings: string[];
}

export interface ExtractedDocumentStructure {
  pageCount: number;
  searchablePagesCount: number;
  isScannedPdf: boolean;
  processingStatus: 'indexed' | 'partial' | 'scanned_ocr_required';
  chapters: StructuredChapterNode[];
  pages: StructuredPageResult[];
  sections: StructuredSectionNode[];
  figures: StructuredFigureNode[];
  warnings: string[];
}

interface TextLine {
  y: number;
  xStart: number;
  xEnd: number;
  avgFontSize: number;
  text: string;
  cells: Array<{ xStart: number; xEnd: number; text: string }>;
}

function groupRunsIntoLines(runs: PositionedTextRun[]): TextLine[] {
  if (runs.length === 0) return [];

  // Sort primarily top-to-bottom (higher Y first in PDF coordinates), then left-to-right
  const sorted = [...runs].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 3.0) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });

  const lineBuckets: PositionedTextRun[][] = [];
  for (const run of sorted) {
    const lastBucket = lineBuckets[lineBuckets.length - 1];
    if (lastBucket && Math.abs(lastBucket[0].y - run.y) <= Math.max(3.5, run.fontSize * 0.45)) {
      lastBucket.push(run);
    } else {
      lineBuckets.push([run]);
    }
  }

  const lines: TextLine[] = [];
  for (const bucket of lineBuckets) {
    bucket.sort((a, b) => a.x - b.x);
    const cells: Array<{ xStart: number; xEnd: number; text: string }> = [];
    let fullText = '';
    let prevEndX: number | null = null;
    let currentCellText = '';
    let currentCellStart = bucket[0].x;
    let currentCellEnd = bucket[0].x;
    let fontWeightSum = 0;

    for (const run of bucket) {
      const piece = run.text;
      const pieceWidth = Math.max(piece.length * run.fontSize * 0.45, 4);
      const gap = prevEndX !== null ? run.x - prevEndX : 0;

      if (prevEndX !== null) {
        if (gap > Math.max(18, run.fontSize * 1.4)) {
          // Significant columnar gap -> distinct table cell candidate
          if (currentCellText.trim()) {
            cells.push({
              xStart: Number(currentCellStart.toFixed(1)),
              xEnd: Number(currentCellEnd.toFixed(1)),
              text: currentCellText.trim(),
            });
          }
          currentCellStart = run.x;
          currentCellText = piece;
          fullText += '  ' + piece;
        } else {
          if (gap > Math.max(2.2, run.fontSize * 0.2) && !fullText.endsWith(' ') && !piece.startsWith(' ')) {
            fullText += ' ';
            currentCellText += ' ';
          }
          fullText += piece;
          currentCellText += piece;
        }
      } else {
        fullText = piece;
        currentCellText = piece;
        currentCellStart = run.x;
      }

      currentCellEnd = run.x + pieceWidth;
      prevEndX = currentCellEnd;
      fontWeightSum += run.fontSize;
    }

    if (currentCellText.trim()) {
      cells.push({
        xStart: Number(currentCellStart.toFixed(1)),
        xEnd: Number(currentCellEnd.toFixed(1)),
        text: currentCellText.trim(),
      });
    }

    const cleanedText = fullText.replace(/\s+/g, ' ').trim();
    if (!cleanedText) continue;

    lines.push({
      y: bucket[0].y,
      xStart: bucket[0].x,
      xEnd: prevEndX ?? bucket[0].x,
      avgFontSize: Number((fontWeightSum / bucket.length).toFixed(2)),
      text: cleanedText,
      cells,
    });
  }

  return lines;
}

function isHeadingCandidate(line: TextLine, medianFontSize: number): {
  isHeading: boolean;
  level: number;
  chapterNumber: string | null;
} {
  const txt = line.text.trim();
  if (txt.length < 3 || txt.length > 140) {
    return { isHeading: false, level: 2, chapterNumber: null };
  }

  const chapterMatch = txt.match(/^(chapter|unit|module|part)\s+([0-9]+|[ivxlcdm]+)\b[:.\-\s]*(.*)$/i);
  if (chapterMatch) {
    return {
      isHeading: true,
      level: 1,
      chapterNumber: `${chapterMatch[1]} ${chapterMatch[2]}`.trim(),
    };
  }

  const numberedSectionMatch = txt.match(/^(\d+(?:\.\d+){1,2})\s+([A-Z][A-Za-z0-9\s,\-()/:&]{2,90})$/);
  if (numberedSectionMatch && !/[.?!]$/.test(txt)) {
    const dots = numberedSectionMatch[1].split('.').length;
    return {
      isHeading: true,
      level: Math.min(3, dots),
      chapterNumber: numberedSectionMatch[1],
    };
  }

  // Font-size prominent single line without trailing sentence punctuation
  if (
    line.avgFontSize >= medianFontSize * 1.28 &&
    txt.length <= 100 &&
    !/[.;?!]$/.test(txt) &&
    line.cells.length <= 2
  ) {
    return {
      isHeading: true,
      level: line.avgFontSize >= medianFontSize * 1.55 ? 1 : 2,
      chapterNumber: null,
    };
  }

  // Concise ALL CAPS header
  if (
    txt.length >= 5 &&
    txt.length <= 75 &&
    txt === txt.toUpperCase() &&
    /[A-Z]{3}/.test(txt) &&
    !/^\d+$/.test(txt) &&
    line.cells.length === 1
  ) {
    return { isHeading: true, level: 2, chapterNumber: null };
  }

  return { isHeading: false, level: 2, chapterNumber: null };
}

function detectAlignedTables(lines: TextLine[]): {
  tables: Array<{ startLineIdx: number; endLineIdx: number; headers: string[]; rows: string[][] }>;
  tableLineSet: Set<number>;
} {
  const tables: Array<{ startLineIdx: number; endLineIdx: number; headers: string[]; rows: string[][] }> = [];
  const tableLineSet = new Set<number>();

  let i = 0;
  while (i < lines.length) {
    if (lines[i].cells.length < 2) {
      i += 1;
      continue;
    }

    let j = i;
    while (j < lines.length && lines[j].cells.length >= 2) {
      if (j > i && Math.abs(lines[j - 1].y - lines[j].y) > 48) break;
      j += 1;
    }

    const span = j - i;
    if (span >= 3) {
      // Check column alignment consistency across rows
      const maxCols = Math.max(...lines.slice(i, j).map((l) => l.cells.length));
      if (maxCols >= 2 && maxCols <= 8) {
        const headers = lines[i].cells.map((c) => c.text);
        const rows = lines.slice(i + 1, j).map((l) => l.cells.map((c) => c.text));
        tables.push({
          startLineIdx: i,
          endLineIdx: j - 1,
          headers,
          rows,
        });
        for (let k = i; k < j; k += 1) {
          tableLineSet.add(k);
        }
      }
    }
    i = Math.max(j, i + 1);
  }

  return { tables, tableLineSet };
}

function matchCaptionsToImages(
  images: ExtractedPdfImageMeta[],
  lines: TextLine[],
  pageNumber: number
): StructuredFigureNode[] {
  const captionLines = lines
    .map((l) => l.text)
    .filter((t) => /^(?:fig\.?|figure|plate|diagram|chart|scheme)\s*\d+/i.test(t));

  return images.map((img, idx) => ({
    pageNumber,
    objectName: img.objectName,
    width: img.width > 0 ? img.width : null,
    height: img.height > 0 ? img.height : null,
    colorSpace: img.colorSpace,
    filterName: img.filterName,
    captionText: captionLines[idx] ? captionLines[idx].slice(0, 240) : null,
    rawJpegBytes: img.rawJpegBytes,
    extractionNote: img.extractionNote,
  }));
}

export function extractDocumentStructure(parsed: ParsedPdfDocumentResult): ExtractedDocumentStructure {
  const allFontSizes: number[] = [];
  const pageLines = parsed.pages.map((p) => {
    for (const r of p.runs) allFontSizes.push(r.fontSize);
    return groupRunsIntoLines(p.runs);
  });

  allFontSizes.sort((a, b) => a - b);
  const medianFontSize =
    allFontSizes.length > 0 ? allFontSizes[Math.floor(allFontSizes.length / 2)] : 11;

  const chapters: StructuredChapterNode[] = [];
  const pages: StructuredPageResult[] = [];
  const sections: StructuredSectionNode[] = [];
  const figures: StructuredFigureNode[] = [];
  const docWarnings: string[] = [...parsed.warnings];

  // 1. Prefer embedded PDF /Outlines for canonical chapter tree when available
  if (parsed.outlines.length > 0) {
    parsed.outlines.forEach((item, idx) => {
      const startPage = Math.max(1, Math.min(parsed.pageCount, item.pageNumber ?? 1));
      const chMatch = item.title.match(/^(chapter|unit|module|\d+(?:\.\d+)*)\b[:.\-\s]*(.*)$/i);
      chapters.push({
        tempId: `ch_outline_${idx + 1}`,
        parentTempId: null,
        chapterNumber: chMatch ? chMatch[1] : null,
        title: item.title,
        level: Math.max(1, Math.min(4, item.level)),
        startPage,
        endPage: parsed.pageCount,
        sortOrder: idx + 1,
        sourceOrigin: 'pdf_outline',
      });
    });
  }

  let sectionOrder = 0;
  let heuristicChapterSeq = 0;

  // 2. Process each page in strict 1-based original PDF page order
  for (let idx = 0; idx < parsed.pages.length; idx += 1) {
    const rawPage = parsed.pages[idx];
    const lines = pageLines[idx];
    const { tables, tableLineSet } = detectAlignedTables(lines);

    const pageFigures = matchCaptionsToImages(rawPage.images, lines, rawPage.pageNumber);
    figures.push(...pageFigures);

    // Emit table sections and headings/paragraphs in reading order
    let paragraphCount = 0;
    let currentParaLines: string[] = [];
    let currentHeading: string | null = null;

    const findActiveChapterId = (pageNum: number): string | null => {
      let best: StructuredChapterNode | null = null;
      for (const ch of chapters) {
        if (ch.startPage <= pageNum) best = ch;
      }
      return best ? best.tempId : null;
    };

    const flushParagraph = () => {
      if (currentParaLines.length === 0) return;
      const body = currentParaLines.join(' ').replace(/\s+/g, ' ').trim();
      currentParaLines = [];
      if (body.length < 3) return;
      sectionOrder += 1;
      paragraphCount += 1;
      sections.push({
        tempId: `sec_${sectionOrder}`,
        chapterTempId: findActiveChapterId(rawPage.pageNumber),
        pageNumber: rawPage.pageNumber,
        pageEnd: rawPage.pageNumber,
        sectionType: 'paragraph',
        heading: currentHeading,
        contentText: body,
        structuredJson: null,
        sortOrder: sectionOrder,
        contentOrigin: 'extracted_pdf_text',
      });
    };

    const emittedTableStarts = new Set<number>();

    for (let lIdx = 0; lIdx < lines.length; lIdx += 1) {
      if (tableLineSet.has(lIdx)) {
        flushParagraph();
        if (!emittedTableStarts.has(lIdx)) {
          const table = tables.find((t) => t.startLineIdx === lIdx);
          if (table) {
            emittedTableStarts.add(lIdx);
            sectionOrder += 1;
            const tableTextLines = [
              table.headers.join(' | '),
              ...table.rows.map((r) => r.join(' | ')),
            ];
            sections.push({
              tempId: `sec_${sectionOrder}`,
              chapterTempId: findActiveChapterId(rawPage.pageNumber),
              pageNumber: rawPage.pageNumber,
              pageEnd: rawPage.pageNumber,
              sectionType: 'table',
              heading: currentHeading || 'Extracted Table',
              contentText: tableTextLines.join('\n'),
              structuredJson: JSON.stringify({
                headers: table.headers,
                rows: table.rows,
                rowCount: table.rows.length,
                columnCount: table.headers.length,
              }),
              sortOrder: sectionOrder,
              contentOrigin: 'extracted_table',
            });
          }
        }
        continue;
      }

      const line = lines[lIdx];
      const headingInfo = isHeadingCandidate(line, medianFontSize);

      if (headingInfo.isHeading) {
        flushParagraph();
        currentHeading = line.text;

        if (parsed.outlines.length === 0 && headingInfo.level <= 2) {
          heuristicChapterSeq += 1;
          chapters.push({
            tempId: `ch_heur_${heuristicChapterSeq}`,
            parentTempId: null,
            chapterNumber: headingInfo.chapterNumber,
            title: line.text.slice(0, 180),
            level: headingInfo.level,
            startPage: rawPage.pageNumber,
            endPage: parsed.pageCount,
            sortOrder: heuristicChapterSeq,
            sourceOrigin: 'heading_heuristic',
          });
        }

        sectionOrder += 1;
        sections.push({
          tempId: `sec_${sectionOrder}`,
          chapterTempId: findActiveChapterId(rawPage.pageNumber),
          pageNumber: rawPage.pageNumber,
          pageEnd: rawPage.pageNumber,
          sectionType: 'heading',
          heading: line.text,
          contentText: line.text,
          structuredJson: null,
          sortOrder: sectionOrder,
          contentOrigin: 'extracted_pdf_text',
        });
        continue;
      }

      // Figure caption detection
      if (/^(?:fig\.?|figure|plate|diagram|chart|scheme)\s*\d+/i.test(line.text)) {
        flushParagraph();
        sectionOrder += 1;
        sections.push({
          tempId: `sec_${sectionOrder}`,
          chapterTempId: findActiveChapterId(rawPage.pageNumber),
          pageNumber: rawPage.pageNumber,
          pageEnd: rawPage.pageNumber,
          sectionType: 'figure_caption',
          heading: currentHeading,
          contentText: line.text,
          structuredJson: null,
          sortOrder: sectionOrder,
          contentOrigin: 'extracted_figure_meta',
        });
        continue;
      }

      // Paragraph break detection by vertical line spacing
      const prevLine = lIdx > 0 ? lines[lIdx - 1] : null;
      const yGap = prevLine ? Math.abs(prevLine.y - line.y) : 0;
      if (prevLine && !tableLineSet.has(lIdx - 1) && yGap > line.avgFontSize * 1.9) {
        flushParagraph();
      }
      currentParaLines.push(line.text);
    }

    flushParagraph();

    const pageText = lines.map((l) => l.text).join('\n').trim();
    const charCount = pageText.replace(/\s+/g, '').length;
    const hasExtractableText = charCount >= 20;
    const hasSignificantImage = pageFigures.some(
      (fig) => (fig.width ?? 0) >= 80 && (fig.height ?? 0) >= 80
    );
    const isScannedSuspect = !hasExtractableText && hasSignificantImage;

    const pageWarnings = [...rawPage.warnings];
    if (isScannedSuspect) {
      pageWarnings.push(
        `Page ${rawPage.pageNumber} contains image content (${pageFigures.length} image object(s)) with no selectable text layer (likely scanned). Server-side OCR is unavailable.`
      );
    }

    pages.push({
      pageNumber: rawPage.pageNumber,
      textContent: pageText,
      charCount,
      paragraphCount,
      hasExtractableText,
      isScannedSuspect,
      imagesCount: pageFigures.length,
      tablesCount: tables.length,
      warnings: pageWarnings,
    });
  }

  // Finalize chapter endPage ranges cleanly in ascending sort order
  chapters.sort((a, b) => a.startPage - b.startPage || a.sortOrder - b.sortOrder);
  for (let c = 0; c < chapters.length; c += 1) {
    const nextSameOrHigher = chapters.slice(c + 1).find((candidate) => candidate.level <= chapters[c].level);
    if (nextSameOrHigher) {
      chapters[c].endPage = Math.max(chapters[c].startPage, nextSameOrHigher.startPage - 1);
    } else {
      chapters[c].endPage = parsed.pageCount;
    }
  }

  const searchablePagesCount = pages.filter((p) => p.hasExtractableText).length;
  const scannedPagesCount = pages.filter((p) => p.isScannedSuspect).length;
  const isScannedPdf = searchablePagesCount === 0 && (scannedPagesCount > 0 || pages.length > 0);

  let processingStatus: 'indexed' | 'partial' | 'scanned_ocr_required' = 'indexed';
  if (searchablePagesCount === 0) {
    processingStatus = 'scanned_ocr_required';
    docWarnings.push(
      `No selectable PDF text layer was found across ${parsed.pageCount} page(s)${
        scannedPagesCount > 0 ? ` (${scannedPagesCount} page(s) contain scanned image XObjects)` : ''
      }. Server-side OCR is not enabled; full-text indexing skipped cleanly without fabricating content.`
    );
  } else if (searchablePagesCount < parsed.pageCount) {
    processingStatus = 'partial';
    docWarnings.push(
      `Extracted text from ${searchablePagesCount} of ${parsed.pageCount} pages. Remaining pages contain image-only or non-extractable content.`
    );
  }

  return {
    pageCount: parsed.pageCount,
    searchablePagesCount,
    isScannedPdf,
    processingStatus,
    chapters,
    pages,
    sections,
    figures,
    warnings: docWarnings,
  };
}
