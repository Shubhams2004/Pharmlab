import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSearch,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Maximize2,
  Plus,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Trash2,
  Upload
} from 'lucide-react';
import { useLibraryNavigation } from '../../../context/LibraryNavigationContext';
import Experiment3DPanel from '../../assets-3d/Experiment3DPanel';
import { PRACTICAL_CATALOG_ENTRIES } from '../../coverage-analyzer/practicalCatalog';
import { PracticalCatalogEntry } from '../../coverage-analyzer/practicalTypes';
import { InteractiveAnnotation } from '../../visual-library/academicTypes';
import ImageViewerModal from '../../visual-library/ImageViewerModal';
import {
  discoverOpenAccessImages,
  DiscoverySourceFilter
} from '../../visual-library/openAccessDiscovery';
import { OpenAccessCandidate, VisualMediaItem } from '../../visual-library/types';
import { getAllVisuals, resolveVisualImageSrc } from '../../visual-library/visualDb';
import VisualThumbnail from '../../visual-library/VisualThumbnail';
import { StandardizedPracticalRecord } from '../types';
import {
  attachVisualToPracticals,
  detachVisualFromPractical,
  getAllPracticalVisualLinksWithItemQc,
  getPracticalIdsForVisualSync,
  getVerifiedAnnotationsForPracticalVisual,
  importOpenAccessCandidateForPractical,
  PdfVisualEvidenceHit,
  searchPdfKnowledgeVisualEvidence,
  updatePracticalVisualLink,
  uploadLocalImageForPractical
} from './practicalVisualDb';
import { getPracticalVisualRequirement } from './practicalVisualRequirements';
import {
  ImageQualityFlag,
  LabelsAccuracyState,
  PRACTICAL_VISUAL_CATEGORIES,
  PracticalVisualCategory,
  PracticalVisualLink,
  RelevanceAssessmentState,
  TextbookPageReference
} from './practicalVisualTypes';
import { VisualQcStatusChip } from './visualQcBadges';

interface Props {
  record: StandardizedPracticalRecord;
  catalogEntry: PracticalCatalogEntry;
  onVisualLinksChanged?: () => void;
}

type AcquireTab = 'library' | 'pdf' | 'upload' | 'open_access';

function inferBPharmDepartmentForPanel(subjectCode: string): 'anatomy' | 'inorganic' | 'pharmacognosy' | 'general_pharmacy' {
  const code = subjectCode.toUpperCase();
  if (code.includes('109') || code.includes('201') || code.includes('404')) return 'anatomy';
  if (code.includes('110') || code.includes('405')) return 'pharmacognosy';
  if (code.includes('111') || code.includes('208') || code.includes('701')) return 'inorganic';
  return 'general_pharmacy';
}

export default function PracticalVisualWorkspace({
  record,
  catalogEntry,
  onVisualLinksChanged
}: Props) {
  const nav = useLibraryNavigation();

  const [allVisuals, setAllVisuals] = useState<VisualMediaItem[]>([]);
  const [allLinks, setAllLinks] = useState<PracticalVisualLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewerItem, setViewerItem] = useState<VisualMediaItem | null>(null);
  const [viewerAnnotationId, setViewerAnnotationId] = useState<string | null>(null);

  const [acquireOpen, setAcquireOpen] = useState(false);
  const [acquireTab, setAcquireTab] = useState<AcquireTab>('library');
  const [feedback, setFeedback] = useState<string | null>(null);

  // QC & Metadata Inspector state
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editCategory, setEditCategory] = useState<PracticalVisualCategory>('Apparatus');
  const [editRelevance, setEditRelevance] = useState<RelevanceAssessmentState>('needs_review');
  const [editLabelsAcc, setEditLabelsAcc] = useState<LabelsAccuracyState>('unlabeled_or_unverified');
  const [editSourceVerified, setEditSourceVerified] = useState(false);
  const [editLicenseVerified, setEditLicenseVerified] = useState(false);
  const [editAttributionComplete, setEditAttributionComplete] = useState(false);
  const [editQualityFlag, setEditQualityFlag] = useState<ImageQualityFlag>('ok');
  const [editBookTitle, setEditBookTitle] = useState('');
  const [editPageNumber, setEditPageNumber] = useState('');
  const [editReviewerNotes, setEditReviewerNotes] = useState('');

  // Multi-practical assign modal
  const [assigningVisual, setAssigningVisual] = useState<VisualMediaItem | null>(null);
  const [assignSelectedIds, setAssignSelectedIds] = useState<string[]>([]);
  const [assignSearch, setAssignSearch] = useState('');

  // Existing Library picker filter
  const [libFilterQuery, setLibFilterQuery] = useState('');

  // PDF Knowledge search state
  const [pdfQuery, setPdfQuery] = useState('');
  const [pdfSearching, setPdfSearching] = useState(false);
  const [pdfHits, setPdfHits] = useState<PdfVisualEvidenceHit[]>([]);
  const [pdfBooksCount, setPdfBooksCount] = useState<number>(0);

  // Local Upload state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadSource, setUploadSource] = useState('Laboratory Manual / Textbook');
  const [uploadCreator, setUploadCreator] = useState('');
  const [uploadLicense, setUploadLicense] = useState('');
  const [uploadAttribution, setUploadAttribution] = useState('');
  const [uploadCategory, setUploadCategory] = useState<PracticalVisualCategory>('Apparatus');
  const [uploadBookTitle, setUploadBookTitle] = useState('');
  const [uploadBookPage, setUploadBookPage] = useState('');
  const [uploading, setUploading] = useState(false);

  // Open-access discovery state
  const [oaQuery, setOaQuery] = useState('');
  const [oaSource, setOaSource] = useState<DiscoverySourceFilter>('all');
  const [oaSearching, setOaSearching] = useState(false);
  const [oaCandidates, setOaCandidates] = useState<OpenAccessCandidate[]>([]);
  const [oaWarnings, setOaWarnings] = useState<string[]>([]);
  const [importingCandidateId, setImportingCandidateId] = useState<string | null>(null);

  // Spotting & Annotation Exercise state
  const [spottingVisualId, setSpottingVisualId] = useState<string>('');
  const [showLabelsOnSpotter, setShowLabelsOnSpotter] = useState<boolean>(true);
  const [spotterMode, setSpotterMode] = useState<'explore' | 'quiz'>('explore');
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const [quizTargetIdx, setQuizTargetIdx] = useState<number>(0);
  const [quizResult, setQuizResult] = useState<{ correct: boolean; message: string } | null>(null);
  const [quizScore, setQuizScore] = useState<{ correct: number; total: number }>({
    correct: 0,
    total: 0
  });
  const [spotterImgSrc, setSpotterImgSrc] = useState<string | null>(null);

  // Optional 3D override when practical prefers 2D
  const [showOptional3D, setShowOptional3D] = useState(false);

  const requirement = useMemo(
    () => getPracticalVisualRequirement(catalogEntry),
    [catalogEntry]
  );

  const loadVisualData = useCallback(async () => {
    setLoading(true);
    try {
      const [visuals, links] = await Promise.all([
        getAllVisuals(),
        getAllPracticalVisualLinksWithItemQc()
      ]);
      setAllVisuals(visuals);
      setAllLinks(links);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVisualData();
  }, [loadVisualData]);

  useEffect(() => {
    setAcquireOpen(false);
    setEditingLinkId(null);
    setFeedback(null);
    setShowOptional3D(false);
    setOaQuery(requirement.recommendedSearchQueries[0] || catalogEntry.syllabusExperimentTitle);
    setPdfQuery(catalogEntry.syllabusExperimentTitle.split(' ').slice(0, 5).join(' '));
    setOaCandidates([]);
    setOaWarnings([]);
  }, [catalogEntry.id, catalogEntry.syllabusExperimentTitle, requirement]);

  const visualMap = useMemo(
    () => new Map(allVisuals.map((v) => [v.id, v])),
    [allVisuals]
  );

  const practicalLinks = useMemo(
    () => allLinks.filter((l) => l.practicalCatalogId === catalogEntry.id),
    [allLinks, catalogEntry.id]
  );

  const brokenCatalogVisualIds = useMemo(
    () => catalogEntry.linkedVisualIds.filter((vid) => !visualMap.has(vid)),
    [catalogEntry.linkedVisualIds, visualMap]
  );

  const coveredRoles = useMemo(
    () =>
      new Set(
        practicalLinks
          .filter(
            (l) =>
              visualMap.has(l.visualId) &&
              !l.computedQcStatuses.includes('Incorrect or Unrelated')
          )
          .flatMap((l) => l.roles)
      ),
    [practicalLinks, visualMap]
  );

  const coveredCategories = useMemo(
    () =>
      new Set(
        practicalLinks
          .filter(
            (l) =>
              visualMap.has(l.visualId) &&
              !l.computedQcStatuses.includes('Incorrect or Unrelated')
          )
          .map((l) => l.practicalCategory)
      ),
    [practicalLinks, visualMap]
  );

  // Interactive annotations strictly from verified built-in plates or explicit user pins (never guessed!)
  const annotatedLinkedItems = useMemo(() => {
    return practicalLinks
      .map((l) => {
        const item = visualMap.get(l.visualId);
        if (!item) return null;
        const annotations = getVerifiedAnnotationsForPracticalVisual(item, l);
        return {
          link: l,
          item,
          annotations
        };
      })
      .filter(
        (x): x is { link: PracticalVisualLink; item: VisualMediaItem; annotations: InteractiveAnnotation[] } =>
          Boolean(x && x.annotations.length > 0)
      );
  }, [practicalLinks, visualMap]);

  useEffect(() => {
    if (annotatedLinkedItems.length === 0) {
      setSpottingVisualId('');
      setSpotterImgSrc(null);
      return;
    }
    const stillValid = annotatedLinkedItems.some((a) => a.item.id === spottingVisualId);
    const active = stillValid
      ? annotatedLinkedItems.find((a) => a.item.id === spottingVisualId)!
      : annotatedLinkedItems[0];
    setSpottingVisualId(active.item.id);
    setActivePinId(active.annotations[0]?.id || null);
    setQuizTargetIdx(0);
    setQuizResult(null);
  }, [annotatedLinkedItems, spottingVisualId]);

  const activeSpotter = useMemo(
    () => annotatedLinkedItems.find((a) => a.item.id === spottingVisualId) || null,
    [annotatedLinkedItems, spottingVisualId]
  );

  useEffect(() => {
    let cancelled = false;
    if (!activeSpotter) {
      setSpotterImgSrc(null);
      return;
    }
    resolveVisualImageSrc(activeSpotter.item)
      .then((src) => {
        if (!cancelled) setSpotterImgSrc(src);
      })
      .catch(() => {
        if (!cancelled) setSpotterImgSrc(activeSpotter.item.assetUrl || null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSpotter]);

  const notifyParent = () => {
    onVisualLinksChanged?.();
  };

  const openQcEditor = (link: PracticalVisualLink) => {
    setEditingLinkId(link.id);
    setEditCaption(link.practicalCaption || '');
    setEditCategory(link.practicalCategory);
    setEditRelevance(link.qcAssessment.relevanceState);
    setEditLabelsAcc(link.qcAssessment.labelsAccuracyState);
    setEditSourceVerified(link.qcAssessment.sourceVerified);
    setEditLicenseVerified(link.qcAssessment.licenseVerified);
    setEditAttributionComplete(link.qcAssessment.attributionComplete);
    setEditQualityFlag(link.qcAssessment.qualityFlag);
    setEditBookTitle(link.textbookPageRef?.bookTitle || '');
    setEditPageNumber(
      link.textbookPageRef?.pageNumber ? String(link.textbookPageRef.pageNumber) : ''
    );
    setEditReviewerNotes(link.qcAssessment.reviewerNotes || '');
  };

  const handleSaveQc = async (link: PracticalVisualLink) => {
    const item = visualMap.get(link.visualId);
    const pageNum = Number(editPageNumber);
    const nextRef: TextbookPageReference | undefined = editBookTitle.trim()
      ? {
          bookId: link.textbookPageRef?.bookId,
          bookTitle: editBookTitle.trim(),
          pageNumber: Number.isFinite(pageNum) && pageNum > 0 ? pageNum : undefined,
          sourceTier: link.textbookPageRef?.sourceTier || 'academic_reference'
        }
      : undefined;

    await updatePracticalVisualLink(
      link.id,
      {
        practicalCaption: editCaption.trim(),
        practicalCategory: editCategory,
        textbookPageRef: nextRef,
        qcAssessment: {
          relevanceState: editRelevance,
          labelsAccuracyState: editLabelsAcc,
          sourceVerified: editSourceVerified,
          licenseVerified: editLicenseVerified,
          attributionComplete: editAttributionComplete,
          qualityFlag: editQualityFlag,
          reviewerNotes: editReviewerNotes.trim() || undefined
        }
      },
      item
    );
    await loadVisualData();
    notifyParent();
    setEditingLinkId(null);
    setFeedback('Saved independent Quality Control assessment & practical metadata.');
  };

  const handleDetach = async (visualId: string) => {
    await detachVisualFromPractical(catalogEntry.id, visualId);
    await loadVisualData();
    notifyParent();
    setFeedback('Detached visual link from this practical (central visual preserved for other practicals).');
  };

  const handleAttachExisting = async (item: VisualMediaItem) => {
    await attachVisualToPracticals({
      visualItem: item,
      practicalCatalogIds: [catalogEntry.id]
    });
    await loadVisualData();
    notifyParent();
    setFeedback(`Linked "${item.title}" to ${catalogEntry.subjectCode}. Review QC status independently before marking Verified Relevant.`);
  };

  const handleOpenMultiAssign = (item: VisualMediaItem) => {
    setAssigningVisual(item);
    setAssignSelectedIds(getPracticalIdsForVisualSync(item.id));
    setAssignSearch('');
  };

  const handleSaveMultiAssign = async () => {
    if (!assigningVisual) return;
    const prevIds = new Set(getPracticalIdsForVisualSync(assigningVisual.id));
    const nextIds = new Set(assignSelectedIds);

    const toAdd = assignSelectedIds.filter((id) => !prevIds.has(id));
    const toRemove = Array.from(prevIds).filter((id) => !nextIds.has(id));

    if (toAdd.length > 0) {
      await attachVisualToPracticals({
        visualItem: assigningVisual,
        practicalCatalogIds: toAdd
      });
    }
    for (const rid of toRemove) {
      await detachVisualFromPractical(rid, assigningVisual.id);
    }

    await loadVisualData();
    notifyParent();
    setFeedback(
      `Updated "${assigningVisual.title}" across ${assignSelectedIds.length} practical(s) with zero duplicate image copies.`
    );
    setAssigningVisual(null);
  };

  const handleSearchPdfs = async () => {
    setPdfSearching(true);
    try {
      const res = await searchPdfKnowledgeVisualEvidence(pdfQuery, 8);
      setPdfBooksCount(res.totalBooksInLibrary);
      setPdfHits(res.hits);
    } finally {
      setPdfSearching(false);
    }
  };

  const handleLocalUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setFeedback('Select an image file before uploading.');
      return;
    }
    setUploading(true);
    try {
      const parsedPage = Number(uploadBookPage);
      const bookRef: TextbookPageReference | undefined = uploadBookTitle.trim()
        ? {
            bookTitle: uploadBookTitle.trim(),
            pageNumber: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : undefined,
            sourceTier: 'user_uploaded_pdf'
          }
        : undefined;

      const res = await uploadLocalImageForPractical({
        file: uploadFile,
        title: uploadTitle.trim() || uploadFile.name.replace(/\.[^.]+$/, ''),
        caption: uploadCaption.trim(),
        sourceName: uploadSource.trim() || 'User Uploaded Laboratory Image',
        creator: uploadCreator.trim(),
        license: uploadLicense.trim(),
        attribution: uploadAttribution.trim(),
        practicalCategory: uploadCategory,
        practicalCatalogIds: [catalogEntry.id],
        tags: [catalogEntry.subjectCode, uploadCategory],
        textbookPageRef: bookRef
      });

      await loadVisualData();
      notifyParent();
      setFeedback(
        res.deduplicated
          ? `Duplicate image detected ("${res.item.title}"). Reused existing visual without duplicating stored files.`
          : `Uploaded "${res.item.title}" cleanly. Complete independent QC inspection below.`
      );
      setUploadFile(null);
      setUploadTitle('');
      setUploadCaption('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleRunOaSearch = async () => {
    if (oaQuery.trim().length < 2) return;
    setOaSearching(true);
    try {
      const res = await discoverOpenAccessImages(oaQuery, oaSource);
      setOaCandidates(res.candidates);
      setOaWarnings(res.warnings);
    } finally {
      setOaSearching(false);
    }
  };

  const handleImportCandidate = async (cand: OpenAccessCandidate) => {
    setImportingCandidateId(cand.id);
    try {
      const res = await importOpenAccessCandidateForPractical({
        candidate: cand,
        practicalCatalogIds: [catalogEntry.id]
      });
      await loadVisualData();
      notifyParent();
      setFeedback(
        res.deduplicated
          ? `Duplicate repository asset prevented: linked existing "${res.item.title}" to this practical.`
          : `Imported "${res.item.title}" with status "Needs Review" (source & relevance require manual confirmation).`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImportingCandidateId(null);
    }
  };

  const existingLibraryMatches = useMemo(() => {
    const linkedSet = new Set(practicalLinks.map((l) => l.visualId));
    const q = libFilterQuery.trim().toLowerCase();
    return allVisuals.filter((v) => {
      if (!q) return true;
      return `${v.title} ${v.caption} ${v.category} ${v.tags.join(' ')} ${v.sourceName}`
        .toLowerCase()
        .includes(q);
    }).map((v) => ({
      item: v,
      alreadyLinked: linkedSet.has(v.id),
      usedCount: getPracticalIdsForVisualSync(v.id).length
    }));
  }, [allVisuals, practicalLinks, libFilterQuery]);

  const handleSpotterPinClick = (pin: InteractiveAnnotation) => {
    setActivePinId(pin.id);
    if (spotterMode !== 'quiz' || !activeSpotter) return;
    const targetPin = activeSpotter.annotations[quizTargetIdx];
    if (!targetPin) return;
    const isHit = pin.id === targetPin.id;
    setQuizScore((prev) => ({
      correct: prev.correct + (isHit ? 1 : 0),
      total: prev.total + 1
    }));
    setQuizResult({
      correct: isHit,
      message: isHit
        ? `Correct: ${targetPin.label} — ${targetPin.functionRole}`
        : `Selected "${pin.label}", whereas target was "${targetPin.label}".`
    });
    if (isHit && activeSpotter.annotations.length > 1) {
      setQuizTargetIdx((idx) => (idx + 1) % activeSpotter.annotations.length);
    }
  };

  const departmentFor3D = inferBPharmDepartmentForPanel(record.subjectCode);

  return (
    <div className="space-y-5 text-xs">
      {/* Header & Genuine Requirement Coverage */}
      <section className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              P5.3 · Practical Visual Intelligence &amp; Apparatus Identification
            </p>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Visual Resources, Authentic Diagrams &amp; Quality Control ({practicalLinks.length} linked)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAcquireOpen((v) => !v)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{acquireOpen ? 'Close Visual Finder' : 'Add / Discover Visuals'}</span>
            </button>
          </div>
        </div>

        {/* Genuine Visual Needs Checklist */}
        {requirement.visualRequirementTier === 'optional_conceptual' ? (
          <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-white">Non-Visual / Conceptual Lab:</strong>{' '}
            {requirement.expectedVisualNote}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Genuinely Required Visual Categories for This Practical:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {requirement.needs.map((need) => {
                const satisfied =
                  coveredRoles.has(need.role) || coveredCategories.has(need.category);
                return (
                  <div
                    key={`${need.role}_${need.label}`}
                    className={`p-2.5 rounded-lg border flex items-start gap-2 ${
                      satisfied
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                        : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60'
                    }`}
                  >
                    {satisfied ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {need.label}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          · {need.category} · {need.priority === 'essential' ? 'Essential' : 'Recommended'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {need.rationale}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {brokenCatalogVisualIds.length > 0 && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Broken / Legacy Catalog Visual ID Detected:</strong>{' '}
              <code className="font-mono">{brokenCatalogVisualIds.join(', ')}</code> does not resolve in the central Visual Library. Verified P5.3 replacement plates below can be inspected directly.
            </div>
          </div>
        )}

        {feedback && (
          <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Acquisition & Reuse Drawer */}
      {acquireOpen && (
        <section className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-500/40 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
            {[
              { id: 'library', label: '1. Reuse Visual Library', icon: Layers },
              { id: 'pdf', label: '2. PDF Knowledge Library (Priority 1)', icon: BookOpen },
              { id: 'upload', label: '3. Add Local Image', icon: Upload },
              { id: 'open_access', label: '4. Open-Access Repositories', icon: FileSearch }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = acquireTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAcquireTab(tab.id as AcquireTab)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {acquireTab === 'library' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={libFilterQuery}
                  onChange={(e) => setLibFilterQuery(e.target.value)}
                  placeholder="Search existing PharmaLab visual library (microscope, gutzeit, heart, apparatus...)"
                  className="w-full min-h-[38px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                {existingLibraryMatches.map(({ item, alreadyLinked, usedCount }) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-3"
                  >
                    <div className="w-16 h-14 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden shrink-0">
                      <VisualThumbnail item={item} className="w-full h-full" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.sourceName} · Used in {usedCount} practical{usedCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={alreadyLinked}
                      onClick={() => handleAttachExisting(item)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg font-semibold shrink-0 ${
                        alreadyLinked
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {alreadyLinked ? 'Linked' : 'Attach'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {acquireTab === 'pdf' && (
            <div className="space-y-3">
              <p className="text-slate-600 dark:text-slate-400">
                Search your uploaded textbooks and laboratory manuals first (Priority 1). Open a textbook page directly in Knowledge Library to inspect or crop verified diagrams without fabricating page citations.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={pdfQuery}
                  onChange={(e) => setPdfQuery(e.target.value)}
                  placeholder="Search uploaded PDF manuals & textbooks..."
                  className="flex-1 min-h-[38px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleSearchPdfs}
                  disabled={pdfSearching}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  {pdfSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>Search PDFs</span>
                </button>
                <button
                  type="button"
                  onClick={() => nav.openKnowledgeLibrary({ searchQuery: pdfQuery })}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-200"
                >
                  Open PDF Library
                </button>
              </div>
              {pdfBooksCount === 0 && pdfHits.length === 0 ? (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                  No PDF textbooks uploaded in this browser yet, or click <strong>Search PDFs</strong> to scan indexed books. You can upload textbooks in <strong>PDF Knowledge Library</strong> and crop figures straight into Visual Library.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {pdfHits.map((hit, i) => (
                    <div
                      key={`${hit.book.id}_${hit.match.pageNumber}_${i}`}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {hit.book.title} · Page {hit.match.pageNumber}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                          {hit.match.snippet}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          nav.openKnowledgeLibrary({
                            bookId: hit.book.id,
                            pageNumber: hit.match.pageNumber
                          })
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold shrink-0"
                      >
                        Crop Page Figure
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {acquireTab === 'upload' && (
            <form onSubmit={handleLocalUpload} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="space-y-1 md:col-span-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Image File (PNG, JPG, WebP, SVG)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-600 dark:text-slate-300"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Title</span>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g., Matched 50 mL Nessler Cylinders"
                  className="w-full min-h-[36px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Practical Category
                </span>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as PracticalVisualCategory)}
                  className="w-full min-h-[36px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
                >
                  {PRACTICAL_VISUAL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Source / Textbook Title (optional)
                </span>
                <input
                  type="text"
                  value={uploadBookTitle}
                  onChange={(e) => setUploadBookTitle(e.target.value)}
                  placeholder="Exact textbook or manual name"
                  className="w-full min-h-[36px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Page Number (only if verified)
                </span>
                <input
                  type="number"
                  min={1}
                  value={uploadBookPage}
                  onChange={(e) => setUploadBookPage(e.target.value)}
                  placeholder="Page #"
                  className="w-full min-h-[36px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Creator / Author
                </span>
                <input
                  type="text"
                  value={uploadCreator}
                  onChange={(e) => setUploadCreator(e.target.value)}
                  placeholder="Photographer / Illustrator"
                  className="w-full min-h-[36px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  License (e.g. CC BY 4.0, Fair Educational Use)
                </span>
                <input
                  type="text"
                  value={uploadLicense}
                  onChange={(e) => setUploadLicense(e.target.value)}
                  placeholder="Leave blank if license unknown"
                  className="w-full min-h-[36px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Attribution &amp; Caption
                </span>
                <input
                  type="text"
                  value={uploadAttribution}
                  onChange={(e) => {
                    setUploadAttribution(e.target.value);
                    if (!uploadCaption) setUploadCaption(e.target.value);
                  }}
                  placeholder="Full source attribution or lab bench caption"
                  className="w-full min-h-[36px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white"
                />
              </label>
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={uploading || !uploadFile}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold"
                >
                  {uploading ? 'Saving Locally...' : 'Save & Link to Practical'}
                </button>
              </div>
            </form>
          )}

          {acquireTab === 'open_access' && (
            <div className="space-y-3">
              <p className="text-slate-600 dark:text-slate-400">
                Discover open-access scientific diagrams &amp; specimens from Wikimedia Commons, OpenStax (CC BY), PubChem NIH, GBIF Botanical, and PubMed Central (NLM Open-i). Imported images enter <strong>Needs Review</strong> until source &amp; relevance are independently verified.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={oaQuery}
                  onChange={(e) => setOaQuery(e.target.value)}
                  placeholder="Search open-access apparatus, specimen, or microscopy..."
                  className="flex-1 min-h-[38px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-slate-900 dark:text-white"
                />
                <select
                  value={oaSource}
                  onChange={(e) => setOaSource(e.target.value as DiscoverySourceFilter)}
                  aria-label="Open-access source"
                  className="min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <option value="all">All Open Repositories</option>
                  <option value="wikimedia">Wikimedia Commons</option>
                  <option value="openstax">OpenStax (CC BY)</option>
                  <option value="pubchem">PubChem NIH</option>
                  <option value="gbif">GBIF Botanical</option>
                  <option value="pmc">PubMed Central (Open-i)</option>
                </select>
                <button
                  type="button"
                  onClick={handleRunOaSearch}
                  disabled={oaSearching || oaQuery.trim().length < 2}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  {oaSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>Search</span>
                </button>
              </div>

              {oaWarnings.length > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200">
                  {oaWarnings.join(' · ')}
                </div>
              )}

              {oaCandidates.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
                  {oaCandidates.map((cand) => (
                    <div
                      key={cand.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex gap-3"
                    >
                      <div className="w-20 h-20 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                        <img
                          src={cand.previewUrl}
                          alt={cand.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {cand.repository} · {cand.license}
                        </p>
                        <p className="font-bold text-slate-900 dark:text-white line-clamp-2">
                          {cand.title}
                        </p>
                        {cand.licenseWarning && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-300">
                            {cand.licenseWarning}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={importingCandidateId === cand.id}
                          onClick={() => handleImportCandidate(cand)}
                          className="min-h-[32px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold"
                        >
                          {importingCandidateId === cand.id
                            ? 'Importing...'
                            : 'Import & Link (Needs Review)'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Linked Practical Visual Gallery */}
      {loading ? (
        <div className="p-6 text-center text-slate-500 dark:text-slate-400">
          Loading practical visual intelligence...
        </div>
      ) : practicalLinks.length === 0 ? (
        <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <ImageIcon className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            No authentic practical visuals linked yet.
          </p>
          <p className="text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            Click <strong>Add / Discover Visuals</strong> above to reuse existing PharmaLab diagrams, link an uploaded textbook page, upload a lab photograph, or import open-access scientific media.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {practicalLinks.map((link) => {
            const item = visualMap.get(link.visualId);
            if (!item) return null;
            const verifiedAnnotations = getVerifiedAnnotationsForPracticalVisual(item, link);
            const usageCount = getPracticalIdsForVisualSync(item.id).length;
            const isEditing = editingLinkId === link.id;

            return (
              <article
                key={link.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setViewerItem(item);
                        setViewerAnnotationId(null);
                      }}
                      className="w-full h-full block focus:outline-none"
                      aria-label={`Inspect ${item.title} full screen`}
                    >
                      <VisualThumbnail
                        item={item}
                        className="w-full h-full"
                        imgClassName="w-full h-full object-contain p-2"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setViewerItem(item);
                        setViewerAnnotationId(null);
                      }}
                      className="absolute bottom-2.5 right-2.5 min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-900/85 hover:bg-slate-900 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Zoom &amp; Fullscreen</span>
                    </button>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {link.practicalCategory}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.sourceName}</span>
                      {verifiedAnnotations.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
                            {verifiedAnnotations.length} Verified Labels
                          </span>
                        </>
                      )}
                      {usageCount > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Reused in {usageCount} practicals</span>
                        </>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h4>

                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {link.practicalCaption || item.caption}
                    </p>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                      <p>
                        <strong>Attribution:</strong> {item.attribution || 'Missing attribution'}
                      </p>
                      <p>
                        <strong>License:</strong> {item.license || 'Missing license information'}
                      </p>
                      {link.textbookPageRef && (
                        <p className="flex flex-wrap items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {link.textbookPageRef.bookTitle}
                            {link.textbookPageRef.pageNumber
                              ? ` · Page ${link.textbookPageRef.pageNumber}`
                              : ''}
                          </span>
                          {link.textbookPageRef.bookId && (
                            <button
                              type="button"
                              onClick={() =>
                                nav.openKnowledgeLibrary({
                                  bookId: link.textbookPageRef?.bookId,
                                  pageNumber: link.textbookPageRef?.pageNumber
                                })
                              }
                              className="underline font-semibold"
                            >
                              Open Page
                            </button>
                          )}
                        </p>
                      )}
                    </div>

                    {/* All 7 Quality Control Statuses */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {link.computedQcStatuses.map((st) => (
                        <VisualQcStatusChip key={st} status={st} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Action Bar & Inline Independent QC Inspector */}
                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          isEditing ? setEditingLinkId(null) : openQcEditor(link)
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>{isEditing ? 'Close QC' : 'QC & Metadata'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenMultiAssign(item)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Reuse Across Practicals</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDetach(item.id)}
                      className="min-h-[34px] px-2 py-1 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1"
                      title="Unlink from this practical only"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Unlink</span>
                    </button>
                  </div>

                  {isEditing && (
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                      <p className="font-bold text-slate-900 dark:text-white">
                        Independent Quality Control Assessment
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Relevance to Experiment
                          </span>
                          <select
                            value={editRelevance}
                            onChange={(e) =>
                              setEditRelevance(e.target.value as RelevanceAssessmentState)
                            }
                            className="w-full min-h-[34px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 text-slate-900 dark:text-white"
                          >
                            <option value="verified_relevant">Verified Relevant</option>
                            <option value="needs_review">Needs Review</option>
                            <option value="incorrect_unrelated">Incorrect or Unrelated</option>
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Component Labels Accuracy
                          </span>
                          <select
                            value={editLabelsAcc}
                            onChange={(e) =>
                              setEditLabelsAcc(e.target.value as LabelsAccuracyState)
                            }
                            className="w-full min-h-[34px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 text-slate-900 dark:text-white"
                          >
                            <option value="verified_accurate">Labels Verified Accurate</option>
                            <option value="unlabeled_or_unverified">Unlabeled / Pending Check</option>
                            <option value="mismatch_flagged">Label Mismatch Flagged</option>
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Practical Visual Category
                          </span>
                          <select
                            value={editCategory}
                            onChange={(e) =>
                              setEditCategory(e.target.value as PracticalVisualCategory)
                            }
                            className="w-full min-h-[34px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 text-slate-900 dark:text-white"
                          >
                            {PRACTICAL_VISUAL_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Image Technical Quality
                          </span>
                          <select
                            value={editQualityFlag}
                            onChange={(e) =>
                              setEditQualityFlag(e.target.value as ImageQualityFlag)
                            }
                            className="w-full min-h-[34px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 text-slate-900 dark:text-white"
                          >
                            <option value="ok">Clear &amp; Readable</option>
                            <option value="low_resolution">Low Quality / Low Resolution</option>
                            <option value="blurry_or_unusable">Blurry / Obscured Labels</option>
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-wrap gap-3 pt-1">
                        <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={editSourceVerified}
                            onChange={(e) => setEditSourceVerified(e.target.checked)}
                          />
                          <span>Source Verified</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={editAttributionComplete}
                            onChange={(e) => setEditAttributionComplete(e.target.checked)}
                          />
                          <span>Attribution Complete</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={editLicenseVerified}
                            onChange={(e) => setEditLicenseVerified(e.target.checked)}
                          />
                          <span>License Verified</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={editBookTitle}
                          onChange={(e) => setEditBookTitle(e.target.value)}
                          placeholder="Textbook / manual title (if any)"
                          className="sm:col-span-2 min-h-[34px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 text-slate-900 dark:text-white"
                        />
                        <input
                          type="number"
                          min={1}
                          value={editPageNumber}
                          onChange={(e) => setEditPageNumber(e.target.value)}
                          placeholder="Page #"
                          className="min-h-[34px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 text-slate-900 dark:text-white"
                        />
                      </div>

                      <input
                        type="text"
                        value={editCaption}
                        onChange={(e) => setEditCaption(e.target.value)}
                        placeholder="Experiment-specific caption..."
                        className="w-full min-h-[34px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={editReviewerNotes}
                        onChange={(e) => setEditReviewerNotes(e.target.value)}
                        placeholder="Reviewer notes (optional)..."
                        className="w-full min-h-[34px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 text-slate-900 dark:text-white"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingLinkId(null)}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveQc(link)}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                        >
                          Save QC Status
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Interactive Component Spotting & Labeled/Unlabeled Exercise */}
      <section className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Interactive Component Identification &amp; Spotting Exercise</span>
            </h4>
            <p className="text-slate-600 dark:text-slate-400">
              Practice apparatus &amp; specimen identification using verified component markers only. Toggle unlabeled mode to test recall before viva.
            </p>
          </div>

          {activeSpotter && (
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowLabelsOnSpotter((v) => !v)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                {showLabelsOnSpotter ? (
                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                )}
                <span>{showLabelsOnSpotter ? 'Labeled View' : 'Unlabeled (Blind Test)'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextMode = spotterMode === 'explore' ? 'quiz' : 'explore';
                  setSpotterMode(nextMode);
                  setQuizResult(null);
                  if (nextMode === 'quiz') setShowLabelsOnSpotter(false);
                  else setShowLabelsOnSpotter(true);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 ${
                  spotterMode === 'quiz'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{spotterMode === 'quiz' ? 'Exit Spotting Test' : 'Start Spotting Test'}</span>
              </button>
            </div>
          )}
        </div>

        {!activeSpotter ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
            No linked visual on this practical currently carries verified interactive component pins. PharmaLab never invents or guesses diagram labels — open any attached image in <strong>Zoom &amp; Fullscreen</strong> to inspect or add verified pins manually.
          </div>
        ) : (
          <div className="space-y-3">
            {annotatedLinkedItems.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {annotatedLinkedItems.map((entry) => (
                  <button
                    key={entry.item.id}
                    type="button"
                    onClick={() => setSpottingVisualId(entry.item.id)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg border font-semibold ${
                      entry.item.id === activeSpotter.item.id
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {entry.item.title} ({entry.annotations.length} pins)
                  </button>
                ))}
              </div>
            )}

            {spotterMode === 'quiz' && activeSpotter.annotations[quizTargetIdx] && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">
                    Locate Component: {activeSpotter.annotations[quizTargetIdx].label}
                  </span>
                  {quizResult && (
                    <p
                      className={`mt-0.5 ${
                        quizResult.correct
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {quizResult.message}
                    </p>
                  )}
                </div>
                <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                  Score: {quizScore.correct}/{quizScore.total}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden aspect-[4/3]">
                {spotterImgSrc ? (
                  <img
                    src={spotterImgSrc}
                    alt={activeSpotter.item.title}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <VisualThumbnail item={activeSpotter.item} className="w-full h-full" />
                )}

                {activeSpotter.annotations.map((pin, idx) => {
                  const isSelected = activePinId === pin.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => handleSpotterPinClick(pin)}
                      style={{
                        left: `${pin.xPercent}%`,
                        top: `${pin.yPercent}%`
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold shadow transition-transform ${
                        isSelected
                          ? 'bg-emerald-600 text-white scale-110 ring-2 ring-white'
                          : 'bg-slate-900/90 text-white hover:bg-emerald-600'
                      }`}
                    >
                      <span className="tabular-nums">{idx + 1}</span>
                      {showLabelsOnSpotter && <span>{pin.label}</span>}
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-5 space-y-2 max-h-80 overflow-y-auto pr-1">
                {activeSpotter.annotations.map((pin, idx) => {
                  const isSelected = activePinId === pin.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => handleSpotterPinClick(pin)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                        isSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      <p className="font-bold text-slate-900 dark:text-white">
                        {idx + 1}. {spotterMode === 'quiz' && !showLabelsOnSpotter ? 'Component Marker #' + (idx + 1) : pin.label}
                      </p>
                      {(spotterMode === 'explore' || showLabelsOnSpotter) && (
                        <>
                          <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                            {pin.definition}
                          </p>
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                            Role: {pin.functionRole}
                          </p>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Selective P3 3D Apparatus Engine Integration */}
      <section className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Box className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>3D Apparatus &amp; Structure Integration (P3 Universal 3D Engine)</span>
            </h4>
            <p className="text-slate-600 dark:text-slate-400">{requirement.threeDGuidance}</p>
          </div>
          {!requirement.shouldShow3D && (
            <button
              type="button"
              onClick={() => setShowOptional3D((v) => !v)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-semibold text-slate-700 dark:text-slate-300 shrink-0"
            >
              {showOptional3D ? 'Hide Optional 3D Panel' : 'Show Optional 3D Panel'}
            </button>
          )}
        </div>

        {(requirement.shouldShow3D || showOptional3D) && (
          <Experiment3DPanel
            department={departmentFor3D}
            experimentId={catalogEntry.existingExperimentId || catalogEntry.id}
            experimentTitle={record.title}
            subjectCode={record.subjectCode}
            topicTitle={record.title}
            compact
            title={`3D Apparatus & Setup Models — ${record.subjectCode}`}
          />
        )}
      </section>

      {/* Multi-Practical Reuse Modal */}
      {assigningVisual && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Reuse Visual Across Practicals (Zero Duplication)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Attaching "{assigningVisual.title}" links one normalized visual record across selected practicals without duplicating stored files.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningVisual(null)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold"
              >
                Close
              </button>
            </div>

            <input
              type="text"
              value={assignSearch}
              onChange={(e) => setAssignSearch(e.target.value)}
              placeholder="Filter practicals by course code or title..."
              className="min-h-[38px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 text-xs text-slate-900 dark:text-white"
            />

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {PRACTICAL_CATALOG_ENTRIES.filter((p) => {
                if (!assignSearch.trim()) return true;
                return `${p.subjectCode} ${p.semesterLabel} ${p.syllabusExperimentTitle}`
                  .toLowerCase()
                  .includes(assignSearch.trim().toLowerCase());
              }).map((p) => {
                const checked = assignSelectedIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className="p-2.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setAssignSelectedIds((prev) =>
                          e.target.checked
                            ? [...prev, p.id]
                            : prev.filter((id) => id !== p.id)
                        );
                      }}
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {p.subjectCode} · {p.semesterLabel}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        {p.syllabusExperimentTitle}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                Selected: {assignSelectedIds.length} practical(s)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAssigningVisual(null)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveMultiAssign}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Practical Links</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reused Zoomable & Fullscreen Image Viewer Modal */}
      {viewerItem && (
        <ImageViewerModal
          item={viewerItem}
          allVisuals={allVisuals}
          initialAnnotationId={viewerAnnotationId}
          onClose={() => {
            setViewerItem(null);
            setViewerAnnotationId(null);
          }}
          onSelectVisual={(nextItem) => setViewerItem(nextItem)}
          onUpdated={() => {
            loadVisualData();
            notifyParent();
          }}
        />
      )}
    </div>
  );
}
