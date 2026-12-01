import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  History,
  Images,
  Layers,
  Microscope,
  PlusCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Star,
  Trash2,
  XCircle
} from 'lucide-react';
import { useLibraryNavigation } from '../../context/LibraryNavigationContext';
import {
  loadResourceHubState,
  updateSavedVerificationStatus
} from '../resource-hub/resourceHubStorage';
import { SavedResourceRecord } from '../resource-hub/types';
import { sanitizeHttpUrl } from '../resource-hub/utils';
import { getAllVisuals, resolveVisualImageSrc } from '../visual-library/visualDb';
import { VisualMediaItem } from '../visual-library/types';
import {
  ALL_HISTOLOGY_BY_ID,
  ALL_HISTOLOGY_SPECIMENS,
  HISTOLOGY_SYSTEM_BY_ID,
  HISTOLOGY_SYSTEM_META,
  TISSUE_COMPARISON_PRESETS
} from './expandedHistologyCatalog';
import {
  clearIncorrectReviewQueue,
  evaluateTypedSpotAnswer,
  getSpottingChoices,
  loadHistologyProgress,
  markSpecimenStudied,
  recordIncorrectReviewItem,
  recordMcqAnswer,
  recordRecentlyViewedSpecimen,
  recordSpotGuess,
  resetSpottingProgress,
  resolveIncorrectReviewItem,
  saveSpecimenNote,
  toggleFavoriteSpecimen
} from './histologyProgressDb';
import TissueComparisonLab from './TissueComparisonLab';
import {
  DigestiveHistologySpecimen,
  HistologyDifficulty,
  HistologyLabJumpTarget,
  HistologyLearningMode,
  HistologySystemId
} from './types';
import VirtualMicroscopeViewer from './VirtualMicroscopeViewer';

interface DigestiveHistologyWorkspaceProps {
  jumpTarget?: HistologyLabJumpTarget | null;
  initialSpecimenId?: string | null;
  navNonce?: number;
}

type LearnPanelTab = 'structures' | 'exam' | 'source';
type TrayQuickFilter = 'all' | 'favorites' | 'recent';
type SpotChallengeKind = 'organ_spot' | 'structure_id';
type TimerOption = 0 | 60 | 90;

function customVisualToSpecimen(
  item: VisualMediaItem,
  idx: number,
  resolvedImgUrl?: string
): DigestiveHistologySpecimen {
  return {
    id: `custom_${item.id}`,
    orderIndex: 100 + idx,
    visualId: item.id,
    subjectId: item.subjectId || `subj_${item.id}`,
    anatomyCatalogId: 'anat_07_small_intestine',
    systemId: 'digestive',
    systemLabel: 'User Uploaded (Unverified)',
    difficulty: 'moderate',
    studyTopicId: 'topic_digestive_system',
    studySubjectCode: 'BP104T',
    organName: item.title,
    scientificName: 'User Uploaded Microscopy Slide',
    regionGroup: 'digestive',
    tissueName: item.caption || item.title,
    stain: item.tags.find((t) => /h&e|pas|masson|giemsa|stain/i.test(t)) || 'User-provided stain',
    magnificationNote: 'User-imported microscopy specimen',
    specimenScopeNote:
      item.description ||
      'Imported from PharmaLab Visual Library. Annotate and review directly inside the Virtual Microscope.',
    imageUrl: resolvedImgUrl || item.assetUrl || item.remoteUrl || '',
    fullResolutionUrl: item.remoteUrl || resolvedImgUrl || item.assetUrl || '',
    sourceUrl: item.sourceUrl || '',
    width: item.width || 1200,
    height: item.height || 900,
    creator: item.creator || 'User Upload',
    license: item.license || 'License Unverified',
    licenseUrl: '',
    attribution: item.attribution || `${item.sourceName} · ${item.license || 'License Unverified'}`,
    verificationStatus: 'user_imported',
    tissueIdentificationGuide:
      item.description || 'User-imported histological slide from the PharmaLab Visual Library.',
    keyMicroscopicStructures:
      item.annotations?.map((a) => `${a.label}: ${a.definition}`) || [
        'Use digital viewport zoom and pan to examine mucosal and stromal layers.'
      ],
    histologicalCharacteristics: item.topics.length > 0 ? item.topics : ['User-imported slide'],
    practicalExamPoints: [
      'Inspect cellular morphology across digital zoom scales.',
      'Compare tissue architecture against built-in curriculum slides.'
    ],
    differentialFeatures: [],
    acceptedSpotAnswers: [item.title.toLowerCase()],
    spottingCluePrompt: 'Identify this user-imported microscopy slide.',
    structures: (item.annotations || []).map((a, sIdx) => ({
      ...a,
      tissueLayer: a.location || 'User Annotated Region',
      diagnosticAppearance: a.definition,
      shortCode: a.shortCode || String(sIdx + 1)
    })),
    spottingQuestions: [],
    customVisualItem: item
  };
}

function inferHistologySystemFromRecord(rec: SavedResourceRecord): HistologySystemId {
  const hay = [
    rec.resource.title,
    rec.resource.summary,
    ...rec.resource.tags,
    ...rec.contexts.map((c) => c.label)
  ]
    .join(' ')
    .toLowerCase();
  if (/artery|vein|capillary|cardiac|heart|myocard/.test(hay)) return 'cardiovascular';
  if (/trachea|bronch|alveol|lung|respirat/.test(hay)) return 'respiratory';
  if (/kidney|renal|glomerul|nephron|bladder|urinary/.test(hay)) return 'urinary';
  if (/neuron|spinal|cerebel|cerebr|nerve|nervous|brain/.test(hay)) return 'nervous';
  if (/thyroid|parathyroid|adrenal|pituitary|endocrine/.test(hay)) return 'endocrine';
  if (/lymph|spleen|thymus|tonsil|immune/.test(hay)) return 'lymphatic';
  if (/bone|muscle|cartilage|osteon|skeletal|musculoskel/.test(hay)) return 'musculoskeletal';
  return 'digestive';
}

function savedRecordToVerifiedSpecimen(
  rec: SavedResourceRecord,
  visualItem: VisualMediaItem | undefined,
  resolvedVisualSrc: string | undefined,
  idx: number
): DigestiveHistologySpecimen {
  const sysId = inferHistologySystemFromRecord(rec);
  const sysMeta = HISTOLOGY_SYSTEM_BY_ID[sysId] || HISTOLOGY_SYSTEM_META[0];
  const imgUrl =
    resolvedVisualSrc ||
    visualItem?.assetUrl ||
    visualItem?.remoteUrl ||
    sanitizeHttpUrl(rec.resource.thumbnailUrl) ||
    sanitizeHttpUrl(rec.resource.sourceUrl) ||
    '';

  const annotations = visualItem?.annotations?.length
    ? visualItem.annotations.map((a, sIdx) => ({
        ...a,
        tissueLayer: a.location || 'Verified Imported Region',
        diagnosticAppearance: a.definition,
        shortCode: a.shortCode || String(sIdx + 1)
      }))
    : (rec.resource.annotationsDraft || []).map((a, sIdx) => ({
        id: a.id,
        label: a.label,
        x: a.x,
        y: a.y,
        definition: a.definition,
        functionRole: 'Annotated imported structure',
        location: a.location || 'Imported region',
        tissueLayer: a.location || 'Annotated Region',
        diagnosticAppearance: a.definition,
        shortCode: String(sIdx + 1)
      }));

  return {
    id: `imported_${rec.id}`,
    orderIndex: 200 + idx,
    visualId: visualItem?.id,
    subjectId: `imported_${rec.id}`,
    anatomyCatalogId: sysMeta.studyTopicId,
    systemId: sysId,
    systemLabel: 'Verified Imported Slide',
    difficulty: 'moderate',
    studyTopicId: sysMeta.studyTopicId,
    studySubjectCode: 'BP104T',
    organName: rec.resource.title,
    scientificName: 'Verified Imported Microscopy Slide',
    regionGroup: 'digestive',
    tissueName: rec.resource.summary || rec.resource.title,
    stain:
      rec.resource.tags.find((t) => /h&e|pas|masson|giemsa|stain/i.test(t)) ||
      'Source-documented stain',
    magnificationNote: 'Reviewer-approved imported microscopy slide',
    specimenScopeNote:
      rec.resource.summary ||
      'Imported via Universal Scientific Resource Importer and approved for the Virtual Microscope.',
    imageUrl: imgUrl,
    fullResolutionUrl:
      visualItem?.remoteUrl || sanitizeHttpUrl(rec.resource.sourceUrl) || imgUrl,
    sourceUrl: sanitizeHttpUrl(rec.resource.sourceUrl) || '',
    width: visualItem?.width || 1200,
    height: visualItem?.height || 900,
    creator: rec.resource.authors[0] || rec.resource.providerName,
    license:
      rec.licenseStatus === 'license_unverified'
        ? 'License Unverified'
        : rec.resource.license || 'Open Academic License',
    licenseUrl: '',
    attribution: `${rec.resource.providerName} · ${
      rec.licenseStatus === 'license_unverified' ? 'License Unverified' : rec.resource.license
    }`,
    verificationStatus: 'source_verified',
    tissueIdentificationGuide:
      rec.resource.summary ||
      'Verified imported specimen integrated from PharmaLab Resource Hub.',
    keyMicroscopicStructures:
      annotations.length > 0
        ? annotations.map((a) => `${a.label}: ${a.definition}`)
        : ['Inspect cellular architecture across viewport zoom levels.'],
    histologicalCharacteristics:
      rec.resource.tags.length > 0 ? rec.resource.tags : ['Verified imported histology plate'],
    practicalExamPoints: [
      'Review provenance & licensing metadata in Source & Links.',
      'Compare tissue morphology against Built-in Verified Atlas specimens.'
    ],
    differentialFeatures: [],
    acceptedSpotAnswers: [rec.resource.title.toLowerCase()],
    spottingCluePrompt: 'Identify this verified imported microscopy slide.',
    structures: annotations,
    spottingQuestions: [],
    customVisualItem: visualItem
  };
}

function getSlideOriginLabel(
  spec: DigestiveHistologySpecimen
): 'Built-in Verified Atlas' | 'Verified Imported Slide' | 'User Uploaded (Unverified)' {
  if (spec.id.startsWith('imported_')) return 'Verified Imported Slide';
  if (spec.id.startsWith('custom_') || Boolean(spec.customVisualItem)) {
    return 'User Uploaded (Unverified)';
  }
  return 'Built-in Verified Atlas';
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function DigestiveHistologyWorkspace({
  jumpTarget,
  initialSpecimenId,
  navNonce = 0
}: DigestiveHistologyWorkspaceProps) {
  const {
    navigateToModule,
    openPracticalStudio,
    openStudyMode,
    openVisualLibrary,
    openResourceHub,
    setWorkspaceSection,
    recordActivity
  } = useLibraryNavigation();

  const [mode, setMode] = useState<HistologyLearningMode>(() => jumpTarget?.mode || 'learn');
  const [selectedSpecimenId, setSelectedSpecimenId] = useState<string>(() => {
    if (jumpTarget?.specimenId && ALL_HISTOLOGY_BY_ID[jumpTarget.specimenId]) {
      return jumpTarget.specimenId;
    }
    if (initialSpecimenId && ALL_HISTOLOGY_BY_ID[initialSpecimenId]) {
      return initialSpecimenId;
    }
    return ALL_HISTOLOGY_SPECIMENS[0].id;
  });

  const [activeComparisonId, setActiveComparisonId] = useState<string | null>(
    () => jumpTarget?.comparisonId || null
  );
  const [systemFilter, setSystemFilter] = useState<'all' | HistologySystemId>(
    () => jumpTarget?.systemId || 'all'
  );
  const [quickFilter, setQuickFilter] = useState<TrayQuickFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeViewId, setActiveViewId] = useState<string>('primary');
  const [selectedStructureId, setSelectedStructureId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [learnTab, setLearnTab] = useState<LearnPanelTab>('structures');

  const [progress, setProgress] = useState(() => loadHistologyProgress());
  const [verifiedImportedSlides, setVerifiedImportedSlides] = useState<DigestiveHistologySpecimen[]>([]);
  const [pendingHistologyReviews, setPendingHistologyReviews] = useState<SavedResourceRecord[]>([]);
  const [showPendingReviewPanel, setShowPendingReviewPanel] = useState(false);
  const [userMicroscopySlides, setUserMicroscopySlides] = useState<DigestiveHistologySpecimen[]>([]);
  const [includeUserSlides, setIncludeUserSlides] = useState(false);

  // Spotting state
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | HistologyDifficulty>('all');
  const [challengeKind, setChallengeKind] = useState<SpotChallengeKind>('organ_spot');
  const [timerOption, setTimerOption] = useState<TimerOption>(0);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [showReviewQueue, setShowReviewQueue] = useState<boolean>(false);

  const [typedGuess, setTypedGuess] = useState('');
  const [selectedMcqOrganChoice, setSelectedMcqOrganChoice] = useState<string | null>(null);
  const [selectedStructureChoice, setSelectedStructureChoice] = useState<string | null>(null);
  const [spotRevealed, setSpotRevealed] = useState(false);
  const [spotFeedback, setSpotFeedback] = useState<{
    correct: boolean;
    submittedText: string;
    expectedText?: string;
  } | null>(null);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSavedFlash, setNoteSavedFlash] = useState(false);

  const loadCustomAndImportedSlides = useCallback(async () => {
    try {
      const all = await getAllVisuals();
      const visualById = new Map(all.map((v) => [v.id, v]));
      const hubState = loadResourceHubState();

      const histologyRecords = hubState.savedRecords.filter(
        (rec) =>
          rec.resource.universalCategory === 'microscopy_histology' ||
          rec.resource.resourceType === 'histology_image' ||
          rec.resource.resourceType === 'microscopy_image'
      );

      const claimedVisualIds = new Set<string>();
      const approvedRecords = histologyRecords.filter(
        (rec) => rec.verificationStatus === 'verified_academic'
      );
      const pendingRecords = histologyRecords.filter(
        (rec) => rec.verificationStatus === 'pending_review'
      );
      histologyRecords.forEach((rec) => {
        if (rec.linkedVisualId) claimedVisualIds.add(rec.linkedVisualId);
      });

      const resolvedApproved = await Promise.all(
        approvedRecords.map(async (rec, idx) => {
          const linkedVis = rec.linkedVisualId ? visualById.get(rec.linkedVisualId) : undefined;
          const resolvedSrc = linkedVis
            ? (await resolveVisualImageSrc(linkedVis)) || undefined
            : undefined;
          return savedRecordToVerifiedSpecimen(rec, linkedVis, resolvedSrc, idx);
        })
      );

      const unverifiedVisuals = all.filter(
        (v) =>
          v.sourceType !== 'built-in' &&
          v.category === 'microscopy' &&
          !claimedVisualIds.has(v.id)
      );
      const resolvedUnverified = await Promise.all(
        unverifiedVisuals.map(async (item, idx) => {
          const resolvedSrc = (await resolveVisualImageSrc(item)) || undefined;
          return customVisualToSpecimen(item, idx, resolvedSrc);
        })
      );

      setVerifiedImportedSlides(resolvedApproved.filter((s) => Boolean(s.imageUrl)));
      setPendingHistologyReviews(pendingRecords);
      setUserMicroscopySlides(resolvedUnverified.filter((s) => Boolean(s.imageUrl)));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    void loadCustomAndImportedSlides();
  }, [loadCustomAndImportedSlides]);

  // Respond to jump targets from Anatomy Explorer, Practical Studio, Study Mode, or Command Palette
  useEffect(() => {
    if (!jumpTarget) return;
    if (jumpTarget.systemId) {
      setSystemFilter(jumpTarget.systemId);
      setQuickFilter('all');
      if (!jumpTarget.specimenId) {
        const firstInSystem = ALL_HISTOLOGY_SPECIMENS.find(
          (s) => (s.systemId || 'digestive') === jumpTarget.systemId
        );
        if (firstInSystem) {
          setSelectedSpecimenId(firstInSystem.id);
        }
      }
    }
    if (jumpTarget.specimenId) {
      const strippedVisualId = jumpTarget.specimenId.replace(/^custom_/, '');
      const matchedVerified = verifiedImportedSlides.find(
        (s) => s.id === jumpTarget.specimenId || s.visualId === strippedVisualId
      );
      const matchedCustom = userMicroscopySlides.find(
        (s) => s.id === jumpTarget.specimenId || s.visualId === strippedVisualId
      );
      const resolvedId = ALL_HISTOLOGY_BY_ID[jumpTarget.specimenId]
        ? jumpTarget.specimenId
        : matchedVerified?.id || matchedCustom?.id || null;

      if (resolvedId) {
        if (matchedCustom) setIncludeUserSlides(true);
        setSelectedSpecimenId(resolvedId);
        setActiveViewId('primary');
        setSelectedStructureId(null);
        setSpotRevealed(false);
        setSpotFeedback(null);
        setTypedGuess('');
        setSelectedMcqOrganChoice(null);
        setSelectedStructureChoice(null);
      }
    }
    if (jumpTarget.comparisonId) {
      setActiveComparisonId(jumpTarget.comparisonId);
    }
    if (jumpTarget.mode) {
      setMode(jumpTarget.mode);
    }
  }, [
    jumpTarget?.nonce,
    jumpTarget?.specimenId,
    jumpTarget?.mode,
    jumpTarget?.systemId,
    jumpTarget?.comparisonId
  ]);

  useEffect(() => {
    if (!jumpTarget?.specimenId || ALL_HISTOLOGY_BY_ID[jumpTarget.specimenId]) return;
    const strippedVisualId = jumpTarget.specimenId.replace(/^custom_/, '');
    const matchedVerified = verifiedImportedSlides.find(
      (s) => s.id === jumpTarget.specimenId || s.visualId === strippedVisualId
    );
    const matchedCustom = userMicroscopySlides.find(
      (s) => s.id === jumpTarget.specimenId || s.visualId === strippedVisualId
    );
    if (matchedVerified) {
      setSelectedSpecimenId(matchedVerified.id);
    } else if (matchedCustom) {
      setIncludeUserSlides(true);
      setSelectedSpecimenId(matchedCustom.id);
    }
  }, [jumpTarget?.specimenId, jumpTarget?.nonce, verifiedImportedSlides, userMicroscopySlides]);

  useEffect(() => {
    if (initialSpecimenId && ALL_HISTOLOGY_BY_ID[initialSpecimenId]) {
      setSelectedSpecimenId(initialSpecimenId);
      setActiveViewId('primary');
      setSelectedStructureId(null);
    }
  }, [initialSpecimenId, navNonce]);

  const allSpecimens = useMemo(() => {
    if (mode === 'spot') {
      return ALL_HISTOLOGY_SPECIMENS;
    }
    return [
      ...ALL_HISTOLOGY_SPECIMENS,
      ...verifiedImportedSlides,
      ...(includeUserSlides ? userMicroscopySlides : [])
    ];
  }, [mode, verifiedImportedSlides, includeUserSlides, userMicroscopySlides]);

  const visibleTraySpecimens = useMemo(() => {
    let list = allSpecimens;

    if (systemFilter !== 'all') {
      list = list.filter((s) => (s.systemId || 'digestive') === systemFilter);
    }

    if (mode === 'spot') {
      if (difficultyFilter !== 'all') {
        list = list.filter((s) => (s.difficulty || 'moderate') === difficultyFilter);
      }
      return list;
    }

    if (quickFilter === 'favorites') {
      list = list.filter((s) => progress.favoriteSpecimenIds.includes(s.id));
    } else if (quickFilter === 'recent') {
      const orderMap = new Map(progress.recentlyViewedIds.map((id, i) => [id, i]));
      list = list
        .filter((s) => orderMap.has(s.id))
        .sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (s) =>
          s.organName.toLowerCase().includes(q) ||
          s.tissueName.toLowerCase().includes(q) ||
          s.stain.toLowerCase().includes(q) ||
          (s.systemLabel || '').toLowerCase().includes(q) ||
          s.structures.some((st) => st.label.toLowerCase().includes(q))
      );
    }

    return list;
  }, [
    allSpecimens,
    systemFilter,
    mode,
    difficultyFilter,
    quickFilter,
    progress.favoriteSpecimenIds,
    progress.recentlyViewedIds,
    searchQuery
  ]);

  const currentSpecimen = useMemo(() => {
    return allSpecimens.find((s) => s.id === selectedSpecimenId) || ALL_HISTOLOGY_SPECIMENS[0];
  }, [allSpecimens, selectedSpecimenId]);

  const currentSystemMeta = useMemo(() => {
    const sysId = (currentSpecimen.systemId || 'digestive') as HistologySystemId;
    return HISTOLOGY_SYSTEM_BY_ID[sysId] || HISTOLOGY_SYSTEM_META[0];
  }, [currentSpecimen.systemId]);

  const matchingComparisonPreset = useMemo(() => {
    return (
      TISSUE_COMPARISON_PRESETS.find(
        (p) =>
          p.leftSpecimenId === currentSpecimen.id ||
          p.rightSpecimenId === currentSpecimen.id ||
          p.additionalSpecimenIds?.includes(currentSpecimen.id)
      ) || null
    );
  }, [currentSpecimen.id]);

  const activeSecondary = useMemo(() => {
    const mask = mode === 'spot' && !spotRevealed;
    return currentSpecimen.secondaryViews?.find(
      (v) => v.id === activeViewId && (!mask || !v.hideInSpotting)
    );
  }, [currentSpecimen, activeViewId, mode, spotRevealed]);

  const displayedStructures = useMemo(
    () => activeSecondary?.structures || currentSpecimen.structures,
    [activeSecondary, currentSpecimen.structures]
  );

  // Sync breadcrumb section
  useEffect(() => {
    if (mode === 'compare') {
      setWorkspaceSection('Tissue Comparison Lab', 'Side-by-Side');
    } else if (mode === 'spot' && !spotRevealed) {
      setWorkspaceSection('Spotting Examination', `Specimen #${currentSpecimen.orderIndex}`);
    } else {
      setWorkspaceSection(
        mode === 'spot' ? 'Spotting Examination' : currentSystemMeta.shortLabel,
        currentSpecimen.organName
      );
    }
    return () => setWorkspaceSection(null);
  }, [mode, spotRevealed, currentSpecimen, currentSystemMeta.shortLabel, setWorkspaceSection]);

  // Record study + recent history in Learning Mode
  useEffect(() => {
    if (mode === 'learn' && !currentSpecimen.customVisualItem) {
      setProgress((prev) => {
        const studied = markSpecimenStudied(prev, currentSpecimen.id);
        return recordRecentlyViewedSpecimen(studied, currentSpecimen.id);
      });
      recordActivity({
        key: `histology:${currentSpecimen.id}`,
        kind: 'histology',
        title: `${currentSpecimen.organName} Histology`,
        subtitle: `${currentSystemMeta.label} · Virtual Microscope`,
        moduleId: 'histology',
        specimenId: currentSpecimen.id
      });
    }
    setNoteDraft(progress.notesBySpecimen[currentSpecimen.id] || '');
    setNoteSavedFlash(false);
  }, [currentSpecimen.id, mode]);

  const maskIdentity = mode === 'spot' && !spotRevealed;

  // Timed identification countdown
  useEffect(() => {
    if (mode !== 'spot' || spotRevealed || timerOption === 0) {
      setTimeRemaining(timerOption);
      return;
    }
    setTimeRemaining(timerOption);
  }, [mode, spotRevealed, timerOption, currentSpecimen.id, challengeKind]);

  useEffect(() => {
    if (mode !== 'spot' || spotRevealed || timerOption === 0) return;
    if (timeRemaining <= 0) {
      // Auto-reveal & queue timeout item
      setSpotRevealed(true);
      setShowLabels(true);
      setSpotFeedback({
        correct: false,
        submittedText: 'Timed Out (00:00)',
        expectedText: currentSpecimen.organName
      });
      setProgress((prev) => {
        const withSpot = recordSpotGuess(prev, currentSpecimen.id, 'Timed Out', false);
        return recordIncorrectReviewItem(withSpot, {
          id: `timeout_${currentSpecimen.id}`,
          specimenId: currentSpecimen.id,
          kind: 'organ_spot',
          prompt: `Timed Organ Identification (#${currentSpecimen.orderIndex})`,
          submittedAnswer: 'Time expired before submission',
          correctAnswer: currentSpecimen.organName,
          explanation: currentSpecimen.tissueIdentificationGuide
        });
      });
      return;
    }
    const id = window.setTimeout(() => setTimeRemaining((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [mode, spotRevealed, timerOption, timeRemaining, currentSpecimen]);

  const handleSelectSpecimen = useCallback((specimenId: string) => {
    setSelectedSpecimenId(specimenId);
    setActiveViewId('primary');
    setSelectedStructureId(null);
    setTypedGuess('');
    setSelectedMcqOrganChoice(null);
    setSelectedStructureChoice(null);
    setSpotRevealed(false);
    setSpotFeedback(null);
    setMcqAnswers({});
  }, []);

  const handleStepSpecimen = useCallback(
    (dir: -1 | 1) => {
      const pool = visibleTraySpecimens.length > 0 ? visibleTraySpecimens : allSpecimens;
      const idx = pool.findIndex((s) => s.id === currentSpecimen.id);
      if (idx < 0) {
        handleSelectSpecimen(pool[0].id);
        return;
      }
      const next = pool[(idx + dir + pool.length) % pool.length];
      handleSelectSpecimen(next.id);
    },
    [visibleTraySpecimens, allSpecimens, currentSpecimen.id, handleSelectSpecimen]
  );

  const handleModeSwitch = (nextMode: HistologyLearningMode) => {
    setMode(nextMode);
    setSelectedStructureId(null);
    if (nextMode === 'spot') {
      if (!ALL_HISTOLOGY_BY_ID[selectedSpecimenId]) {
        setSelectedSpecimenId(ALL_HISTOLOGY_SPECIMENS[0].id);
      }
      setSpotRevealed(false);
      setSpotFeedback(null);
      setTypedGuess('');
      setSelectedMcqOrganChoice(null);
      setSelectedStructureChoice(null);
      setMcqAnswers({});
    }
  };

  const spottingChoices = useMemo(
    () => getSpottingChoices(currentSpecimen, ALL_HISTOLOGY_SPECIMENS, 1),
    [currentSpecimen]
  );

  // Structure ID Challenge target & 4 candidate choices (never spoiling organ name before reveal)
  const structureChallenge = useMemo(() => {
    const structs = currentSpecimen.structures;
    if (structs.length === 0) return null;
    const target = structs[currentSpecimen.orderIndex % structs.length] || structs[0];
    const poolLabels: string[] = [];
    for (const s of structs) {
      if (s.label !== target.label && !poolLabels.includes(s.label)) {
        poolLabels.push(s.label);
      }
    }
    const crossPool = ALL_HISTOLOGY_SPECIMENS.filter(
      (sp) => sp.id !== currentSpecimen.id && (sp.systemId || 'digestive') === (currentSpecimen.systemId || 'digestive')
    ).flatMap((sp) => sp.structures.map((st) => st.label));
    for (const lbl of crossPool) {
      if (poolLabels.length >= 3) break;
      if (lbl !== target.label && !poolLabels.includes(lbl)) {
        poolLabels.push(lbl);
      }
    }
    const choices = [target.label, ...poolLabels.slice(0, 3)].sort((a, b) => {
      const sa = (a.charCodeAt(0) * 13 + currentSpecimen.orderIndex * 5) % 31;
      const sb = (b.charCodeAt(0) * 13 + currentSpecimen.orderIndex * 5) % 31;
      return sa - sb;
    });
    return { target, choices };
  }, [currentSpecimen]);

  const handleSubmitSpotIdentification = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (challengeKind === 'structure_id' && structureChallenge) {
      if (!selectedStructureChoice) return;
      const isCorrect = selectedStructureChoice === structureChallenge.target.label;
      setSpotRevealed(true);
      setShowLabels(true);
      setSelectedStructureId(structureChallenge.target.id);
      setSpotFeedback({
        correct: isCorrect,
        submittedText: selectedStructureChoice,
        expectedText: `${structureChallenge.target.label} (${currentSpecimen.organName})`
      });
      setProgress((prev) => {
        const next = recordSpotGuess(prev, currentSpecimen.id, selectedStructureChoice, isCorrect);
        if (!isCorrect) {
          return recordIncorrectReviewItem(next, {
            id: `struct_${currentSpecimen.id}_${structureChallenge.target.id}`,
            specimenId: currentSpecimen.id,
            kind: 'structure_id',
            prompt: `Structure ID on ${currentSpecimen.organName}: ${structureChallenge.target.diagnosticAppearance}`,
            submittedAnswer: selectedStructureChoice,
            correctAnswer: structureChallenge.target.label,
            explanation: structureChallenge.target.definition
          });
        }
        return next;
      });
      return;
    }

    const candidate = selectedMcqOrganChoice || typedGuess.trim();
    if (!candidate) return;

    const isCorrect = selectedMcqOrganChoice
      ? selectedMcqOrganChoice === currentSpecimen.organName
      : evaluateTypedSpotAnswer(candidate, currentSpecimen);

    setSpotRevealed(true);
    setSpotFeedback({
      correct: isCorrect,
      submittedText: candidate,
      expectedText: currentSpecimen.organName
    });
    setShowLabels(true);
    setProgress((prev) => {
      const next = recordSpotGuess(prev, currentSpecimen.id, candidate, isCorrect);
      if (!isCorrect) {
        return recordIncorrectReviewItem(next, {
          id: `spot_${currentSpecimen.id}`,
          specimenId: currentSpecimen.id,
          kind: 'organ_spot',
          prompt: `Organ / Tissue Identification (#${currentSpecimen.orderIndex})`,
          submittedAnswer: candidate,
          correctAnswer: currentSpecimen.organName,
          explanation: currentSpecimen.tissueIdentificationGuide
        });
      }
      return next;
    });
  };

  const handleRevealWithoutGuess = () => {
    setSpotRevealed(true);
    setSpotFeedback(null);
    setShowLabels(true);
  };

  const handleAnswerExamQuestion = (
    mcqId: string,
    optionIdx: number,
    correctIndex: number,
    questionText: string,
    submittedText: string,
    correctAnswer: string,
    explanation: string
  ) => {
    const isCorrect = optionIdx === correctIndex;
    setMcqAnswers((prev) => ({ ...prev, [mcqId]: optionIdx }));
    setProgress((prev) => {
      const next = recordMcqAnswer(prev, currentSpecimen.id, mcqId, isCorrect);
      if (!isCorrect) {
        return recordIncorrectReviewItem(next, {
          id: `mcq_${mcqId}`,
          specimenId: currentSpecimen.id,
          kind: 'mcq',
          prompt: questionText,
          submittedAnswer: submittedText,
          correctAnswer,
          explanation
        });
      }
      return next;
    });
  };

  const handleNextBlindSlide = (random = false) => {
    const pool = visibleTraySpecimens.length > 0 ? visibleTraySpecimens : ALL_HISTOLOGY_SPECIMENS;
    if (random) {
      const candidates = pool.filter((s) => s.id !== currentSpecimen.id);
      const unspotted = candidates.filter(
        (s) => !(progress.spottingBySpecimen[s.id]?.correctCount > 0)
      );
      const pickPool = unspotted.length > 0 ? unspotted : candidates;
      const chosen = pickPool[Math.floor(Math.random() * pickPool.length)] || pool[0];
      handleSelectSpecimen(chosen.id);
      return;
    }
    const idx = pool.findIndex((s) => s.id === currentSpecimen.id);
    const next = pool[(idx + 1 + pool.length) % pool.length];
    handleSelectSpecimen(next.id);
  };

  const handleSaveNote = () => {
    setProgress((prev) => saveSpecimenNote(prev, currentSpecimen.id, noteDraft));
    setNoteSavedFlash(true);
    window.setTimeout(() => setNoteSavedFlash(false), 1800);
  };

  const totalBuiltInCount = ALL_HISTOLOGY_SPECIMENS.length;

  const studiedCount = useMemo(
    () =>
      ALL_HISTOLOGY_SPECIMENS.filter((s) => progress.studiedSpecimenIds.includes(s.id)).length,
    [progress.studiedSpecimenIds]
  );

  const spottedCount = useMemo(
    () =>
      ALL_HISTOLOGY_SPECIMENS.filter(
        (s) => (progress.spottingBySpecimen[s.id]?.correctCount || 0) > 0
      ).length,
    [progress.spottingBySpecimen]
  );

  const isCurrentFavorite = progress.favoriteSpecimenIds.includes(currentSpecimen.id);

  return (
    <div className="space-y-5">
      {/* Header & 3-Mode Switcher */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-emerald-700 dark:text-emerald-400">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Microscope className="w-4 h-4 shrink-0" />
              <span>BP104T / BP109P · Virtual Histology Laboratory</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-slate-600 dark:text-slate-400">
              Studied {studiedCount}/{totalBuiltInCount} · Spotted {spottedCount}/{totalBuiltInCount}{' '}
              · ★ {progress.favoriteSpecimenIds.length}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white tracking-tight">
            {mode === 'compare'
              ? 'Side-by-Side Tissue Comparison Laboratory'
              : maskIdentity
                ? `Histology Practical Spotting — Unidentified Specimen #${currentSpecimen.orderIndex}`
                : `${currentSpecimen.organName} Histology & Virtual Microscope`}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {mode === 'compare'
              ? 'Compare 8 high-yield tissue pairs or any two slides side-by-side with synchronized zoom and differential exam clues.'
              : maskIdentity
                ? 'Inspect the authentic micrograph without organ hints, then submit your organ or landmark identification.'
                : `${currentSystemMeta.label} · ${currentSpecimen.tissueName} · ${currentSpecimen.stain}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pendingHistologyReviews.length > 0 && mode !== 'spot' && (
            <button
              type="button"
              onClick={() => setShowPendingReviewPanel((v) => !v)}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                showPendingReviewPanel
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Pending Review ({pendingHistologyReviews.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              openResourceHub({
                tab: 'import',
                resourceType: 'histology_image',
                category: 'microscopy_histology',
                query: currentSpecimen.organName,
                context: {
                  id: `specimen:${currentSpecimen.id}`,
                  kind: 'histology_specimen',
                  label: `${currentSpecimen.organName} (${currentSystemMeta.shortLabel})`,
                  departmentId: 'anatomy',
                  moduleId: 'histology',
                  specimenId: currentSpecimen.id,
                  subjectCode: currentSpecimen.studySubjectCode || 'BP104T'
                }
              })
            }
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/50 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <PlusCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Add Slide / Resource</span>
          </button>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => handleModeSwitch('learn')}
              className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                mode === 'learn'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Learning</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('compare')}
              className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                mode === 'compare'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" />
              <span>Compare Lab</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('spot')}
              className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                mode === 'spot'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Spotting Exam</span>
            </button>
          </div>
        </div>
      </section>

      {showPendingReviewPanel && pendingHistologyReviews.length > 0 && mode !== 'spot' && (
        <section className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Pending Histology Slide Verification ({pendingHistologyReviews.length})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Imported slides remain separated from Spotting Exam and marked Pending Review until an academic reviewer approves or rejects them.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPendingReviewPanel(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingHistologyReviews.map((rec) => {
              const safeThumb = sanitizeHttpUrl(rec.resource.thumbnailUrl || rec.resource.sourceUrl);
              return (
                <div
                  key={rec.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-start gap-3 text-xs"
                >
                  {safeThumb && (
                    <img
                      src={safeThumb}
                      alt={rec.resource.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="font-bold text-slate-900 dark:text-white truncate">
                      {rec.resource.title}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {rec.resource.providerName} ·{' '}
                      {rec.licenseStatus === 'license_unverified' ? 'License Unverified' : rec.resource.license}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          updateSavedVerificationStatus(
                            rec.id,
                            'verified_academic',
                            'Approved inside Virtual Histology Microscope'
                          );
                          void loadCustomAndImportedSlides();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                      >
                        Approve for Atlas
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateSavedVerificationStatus(
                            rec.id,
                            'rejected',
                            'Rejected inside Virtual Histology Microscope'
                          );
                          void loadCustomAndImportedSlides();
                        }}
                        className="px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {mode === 'compare' ? (
        <TissueComparisonLab
          initialComparisonId={activeComparisonId}
          initialLeftSpecimenId={currentSpecimen.id}
          onOpenSpecimenInLearn={(specimenId) => {
            handleSelectSpecimen(specimenId);
            setMode('learn');
          }}
          onRecordComparisonAnswer={(entry) => {
            if (!entry.isCorrect) {
              setProgress((prev) =>
                recordIncorrectReviewItem(prev, {
                  id: `cmp_${entry.questionId}`,
                  specimenId: entry.specimenId,
                  kind: 'comparison',
                  prompt: entry.prompt,
                  submittedAnswer: entry.submittedAnswer,
                  correctAnswer: entry.correctAnswer,
                  explanation: entry.explanation
                })
              );
            }
          }}
        />
      ) : (
        <>
          {/* 8-System Filter Ribbon + Search + Tray */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 space-y-3">
            {/* System Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSystemFilter('all');
                  setQuickFilter('all');
                }}
                className={`min-h-[30px] px-2.5 rounded-md border font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  systemFilter === 'all' && quickFilter === 'all'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                }`}
              >
                All Systems ({totalBuiltInCount})
              </button>
              {HISTOLOGY_SYSTEM_META.map((sys) => {
                const count = ALL_HISTOLOGY_SPECIMENS.filter(
                  (s) => (s.systemId || 'digestive') === sys.id
                ).length;
                const active = systemFilter === sys.id;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => {
                      setSystemFilter(sys.id);
                      setQuickFilter('all');
                      const first = ALL_HISTOLOGY_SPECIMENS.find(
                        (s) => (s.systemId || 'digestive') === sys.id
                      );
                      if (first && (currentSpecimen.systemId || 'digestive') !== sys.id) {
                        handleSelectSpecimen(first.id);
                      }
                    }}
                    className={`min-h-[30px] px-2.5 rounded-md border font-medium whitespace-nowrap transition-colors shrink-0 ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {sys.shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            {/* Search, Favorites/Recent, or Spotting Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {mode === 'learn' ? (
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search organ, tissue, structure, or stain..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setQuickFilter((q) => (q === 'favorites' ? 'all' : 'favorites'))
                    }
                    className={`min-h-[30px] px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                      quickFilter === 'favorites'
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>Favorites ({progress.favoriteSpecimenIds.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuickFilter((q) => (q === 'recent' ? 'all' : 'recent'))}
                    className={`min-h-[30px] px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                      quickFilter === 'recent'
                        ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Recent ({progress.recentlyViewedIds.length})</span>
                  </button>

                  {userMicroscopySlides.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIncludeUserSlides((v) => !v)}
                      className={`min-h-[30px] px-2.5 rounded-md border text-xs font-medium whitespace-nowrap ${
                        includeUserSlides
                          ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      + User Uploaded (Unverified) ({userMicroscopySlides.length})
                    </button>
                  )}

                  {verifiedImportedSlides.length > 0 && (
                    <span className="px-2 py-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono">
                      +{verifiedImportedSlides.length} Verified Imported
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                    Difficulty
                  </span>
                  {(['all', 'easy', 'moderate', 'difficult'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficultyFilter(diff)}
                      className={`min-h-[28px] px-2.5 rounded-md border text-xs font-medium capitalize whitespace-nowrap ${
                        difficultyFilter === diff
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}

                  <span className="font-mono uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400 ml-1">
                    Timer
                  </span>
                  {([0, 60, 90] as TimerOption[]).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setTimerOption(sec)}
                      className={`min-h-[28px] px-2.5 rounded-md border text-xs font-mono tabular-nums font-medium whitespace-nowrap ${
                        timerOption === sec
                          ? 'bg-cyan-600 border-cyan-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sec === 0 ? 'Off' : `${sec}s`}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 text-xs">
                {mode === 'learn' && matchingComparisonPreset && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveComparisonId(matchingComparisonPreset.id);
                      setMode('compare');
                    }}
                    className="min-h-[30px] px-2.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Compare: {matchingComparisonPreset.title}</span>
                  </button>
                )}

                {mode === 'spot' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleNextBlindSlide(true)}
                      className="min-h-[30px] px-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Random Unspotted</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReviewQueue((v) => !v)}
                      className={`min-h-[30px] px-2.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                        showReviewQueue
                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span>Review Queue ({progress.incorrectReviewQueue.length})</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Slide Tray */}
            {visibleTraySpecimens.length === 0 ? (
              <div className="py-3 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                <span>No histology slides match the current filter criteria.</span>
                <button
                  type="button"
                  onClick={() => {
                    setSystemFilter('all');
                    setQuickFilter('all');
                    setDifficultyFilter('all');
                    setSearchQuery('');
                  }}
                  className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {visibleTraySpecimens.map((spec) => {
                  const isActive = spec.id === currentSpecimen.id;
                  const isStudied = progress.studiedSpecimenIds.includes(spec.id);
                  const isFav = progress.favoriteSpecimenIds.includes(spec.id);
                  const spotRec = progress.spottingBySpecimen[spec.id];
                  const isSpotted = (spotRec?.correctCount || 0) > 0;
                  const displayLabel =
                    mode === 'spot'
                      ? isActive && spotRevealed
                        ? `#${spec.orderIndex} · ${spec.organName}`
                        : isSpotted
                          ? `Slide #${spec.orderIndex} (${spec.organName})`
                          : `Slide #${spec.orderIndex} (Blind)`
                      : `${spec.orderIndex}. ${spec.organName}`;

                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => handleSelectSpecimen(spec.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                      }`}
                    >
                      {isFav && mode !== 'spot' && (
                        <Star
                          className={`w-3 h-3 shrink-0 ${
                            isActive ? 'text-amber-200 fill-amber-200' : 'text-amber-500 fill-amber-500'
                          }`}
                        />
                      )}
                      <span className="font-mono tabular-nums">{displayLabel}</span>
                      {mode === 'spot' ? (
                        isSpotted && (
                          <Check
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          />
                        )
                      ) : (
                        isStudied && (
                          <Check
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          />
                        )
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Incorrect Answers Review Queue Drawer (Spotting Mode) */}
          {mode === 'spot' && showReviewQueue && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Incorrect Answers Review Queue ({progress.incorrectReviewQueue.length})
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Missed spotting plates, structure challenges, and comparison checks saved for targeted revision.
                  </p>
                </div>
                {progress.incorrectReviewQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setProgress((prev) => clearIncorrectReviewQueue(prev))}
                    className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Queue</span>
                  </button>
                )}
              </div>

              {progress.incorrectReviewQueue.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                  No missed questions queued right now. Great microscopic accuracy!
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {progress.incorrectReviewQueue.map((item) => {
                    const spec = ALL_HISTOLOGY_BY_ID[item.specimenId];
                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase text-rose-600 dark:text-rose-400">
                            {spec?.organName || item.specimenId} · {item.kind.replace('_', ' ')} (
                            {item.attempts}×)
                          </span>
                          <div className="flex items-center gap-1.5">
                            {spec && (
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectSpecimen(spec.id);
                                  setMode('learn');
                                  setShowReviewQueue(false);
                                }}
                                className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                              >
                                Inspect Slide
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setProgress((prev) => resolveIncorrectReviewItem(prev, item.id))
                              }
                              className="text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            >
                              Resolve
                            </button>
                          </div>
                        </div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {item.prompt}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          Your answer: <span className="text-rose-600 dark:text-rose-400">{item.submittedAnswer}</span> · Correct:{' '}
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            {item.correctAnswer}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          {item.explanation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Main Split Microscope Workbench */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left/Center: Interactive Virtual Microscope Stage */}
            <div className="lg:col-span-7 space-y-3">
              <VirtualMicroscopeViewer
                specimen={currentSpecimen}
                activeViewId={activeViewId}
                onSelectViewId={(id) => {
                  setActiveViewId(id);
                  setSelectedStructureId(null);
                }}
                selectedStructureId={selectedStructureId}
                onSelectStructureId={setSelectedStructureId}
                showLabels={showLabels}
                onToggleLabels={() => setShowLabels((s) => !s)}
                maskIdentity={maskIdentity}
                specimenLabelForSpotting={`Unidentified Specimen #${currentSpecimen.orderIndex}`}
                onPrevSpecimen={() => handleStepSpecimen(-1)}
                onNextSpecimen={() => handleStepSpecimen(1)}
                canGoPrev={(visibleTraySpecimens.length || allSpecimens.length) > 1}
                canGoNext={(visibleTraySpecimens.length || allSpecimens.length) > 1}
              />

              {/* Optical Metadata & Favorite Bar below Microscope */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                {maskIdentity ? (
                  <>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Identity &amp; Stain Details Masked During Examination
                    </span>
                    <span className="font-mono tabular-nums">
                      {currentSpecimen.structures.length} diagnostic landmarks locked
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold shrink-0 ${
                          getSlideOriginLabel(currentSpecimen) === 'Verified Imported Slide'
                            ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                            : getSlideOriginLabel(currentSpecimen) === 'User Uploaded (Unverified)'
                              ? 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {getSlideOriginLabel(currentSpecimen)}
                      </span>
                      <span className="truncate">
                        {activeSecondary
                          ? activeSecondary.attribution ||
                            `${activeSecondary.creator} · ${activeSecondary.license}`
                          : currentSpecimen.attribution}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setProgress((prev) => toggleFavoriteSpecimen(prev, currentSpecimen.id))
                        }
                        className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                          isCurrentFavorite
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-300 hover:text-amber-600'
                        }`}
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${isCurrentFavorite ? 'fill-current' : ''}`}
                        />
                        <span>{isCurrentFavorite ? 'Favorited' : 'Favorite'}</span>
                      </button>

                      {(activeSecondary?.sourceUrl || currentSpecimen.sourceUrl) && (
                        <a
                          href={activeSecondary?.sourceUrl || currentSpecimen.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline font-medium whitespace-nowrap"
                        >
                          <span>Source Record</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Right: Learning Guide OR Spotting Assessment Panel */}
            <aside className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
              {mode === 'learn' ? (
                <>
                  {/* Learning Sub-Tabs */}
                  <div className="p-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'structures', label: `Structures (${displayedStructures.length})` },
                        { id: 'exam', label: 'Exam & Diff.' },
                        { id: 'source', label: 'Source & Links' }
                      ] as Array<{ id: LearnPanelTab; label: string }>
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setLearnTab(t.id)}
                        className={`min-h-[34px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          learnTab === t.id
                            ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-4 sm:p-5 space-y-4 lg:max-h-[640px] lg:overflow-y-auto">
                    {learnTab === 'structures' && (
                      <>
                        <div className="space-y-1.5">
                          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                            Tissue Identification Guide
                          </h2>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                            {currentSpecimen.tissueIdentificationGuide}
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Selectable Microscopic Structures
                            </h3>
                            <button
                              type="button"
                              onClick={() => setShowLabels((s) => !s)}
                              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              {showLabels ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>Hide Pins</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Show Pins</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="space-y-2">
                            {displayedStructures.map((st, idx) => {
                              const isSelected = selectedStructureId === st.id;
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedStructureId(isSelected ? null : st.id);
                                    if (!showLabels) setShowLabels(true);
                                  }}
                                  className={`w-full text-left p-3 rounded-xl border transition-colors space-y-1.5 ${
                                    isSelected
                                      ? 'bg-emerald-500/10 border-emerald-500/50'
                                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className={`w-5 h-5 rounded-full text-[11px] font-mono font-bold inline-flex items-center justify-center shrink-0 ${
                                          isSelected
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                                        }`}
                                      >
                                        {st.shortCode || idx + 1}
                                      </span>
                                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                        {st.label}
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                                      {st.tissueLayer}
                                    </span>
                                  </div>

                                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                                    {st.definition}
                                  </p>

                                  {isSelected && (
                                    <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-800 space-y-1 text-xs">
                                      <p className="text-slate-700 dark:text-slate-300">
                                        <strong className="text-slate-900 dark:text-white">
                                          Microscopic Appearance:
                                        </strong>{' '}
                                        {st.diagnosticAppearance}
                                      </p>
                                      <p className="text-slate-700 dark:text-slate-300">
                                        <strong className="text-emerald-700 dark:text-emerald-400">
                                          Physiological Role:
                                        </strong>{' '}
                                        {st.functionRole}
                                      </p>
                                      {st.pharmaceuticalRelevance && (
                                        <p className="text-slate-600 dark:text-slate-400">
                                          <strong className="text-slate-800 dark:text-slate-200">
                                            Pharmacy Link:
                                          </strong>{' '}
                                          {st.pharmaceuticalRelevance}
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}

                    {learnTab === 'exam' && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <h2 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Histological Characteristics
                          </h2>
                          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                            {currentSpecimen.histologicalCharacteristics.map((item) => (
                              <li key={item} className="flex items-start gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                <span className="leading-relaxed">{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <h2 className="text-xs font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                            Practical Examination Identification Points
                          </h2>
                          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                            {currentSpecimen.practicalExamPoints.map((pt) => (
                              <li
                                key={pt}
                                className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 leading-relaxed"
                              >
                                {pt}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {currentSpecimen.differentialFeatures.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                            <h2 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              How to Distinguish from Similar Slides
                            </h2>
                            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-950">
                              {currentSpecimen.differentialFeatures.map((diff) => (
                                <div key={diff.compareWith} className="p-3 space-y-1 text-xs">
                                  <p className="font-bold text-slate-900 dark:text-white">
                                    vs. {diff.compareWith}
                                  </p>
                                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                                    {diff.distinguishingPoint}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {learnTab === 'source' && (
                      <div className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                          <h2 className="font-mono uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                            Authentic Specimen &amp; Licensing Metadata
                          </h2>
                          <div className="grid grid-cols-1 gap-1.5 text-slate-700 dark:text-slate-300">
                            <p>
                              <strong>Slide Origin:</strong> {getSlideOriginLabel(currentSpecimen)}
                            </p>
                            <p>
                              <strong>System:</strong> {currentSystemMeta.label}
                            </p>
                            <p>
                              <strong>Scientific Name:</strong> {currentSpecimen.scientificName}
                            </p>
                            <p>
                              <strong>Stain:</strong>{' '}
                              {activeSecondary ? activeSecondary.stain : currentSpecimen.stain}
                            </p>
                            <p>
                              <strong>Magnification / Scope:</strong>{' '}
                              {activeSecondary
                                ? activeSecondary.magnificationNote
                                : currentSpecimen.magnificationNote}
                            </p>
                            <p>
                              <strong>Creator:</strong>{' '}
                              {activeSecondary ? activeSecondary.creator : currentSpecimen.creator}
                            </p>
                            <p>
                              <strong>License:</strong>{' '}
                              {activeSecondary ? activeSecondary.license : currentSpecimen.license}
                            </p>
                            <p className="text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                              {activeSecondary
                                ? activeSecondary.caption
                                : currentSpecimen.specimenScopeNote}
                            </p>
                          </div>
                          {(activeSecondary?.sourceUrl || currentSpecimen.sourceUrl) && (
                            <div className="pt-1 flex flex-wrap gap-2">
                              <a
                                href={activeSecondary?.sourceUrl || currentSpecimen.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:border-emerald-500/50 whitespace-nowrap"
                              >
                                <span>Open Wikimedia Page</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                              {currentSpecimen.licenseUrl && (
                                <a
                                  href={currentSpecimen.licenseUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-slate-400 whitespace-nowrap"
                                >
                                  <span>License Terms</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Personal Histology Study Notes */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="histology-personal-note"
                              className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400"
                            >
                              Personal Lab Observation Note
                            </label>
                            {noteSavedFlash && (
                              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                Saved locally
                              </span>
                            )}
                          </div>
                          <textarea
                            id="histology-personal-note"
                            rows={3}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder={`Record identification cues for ${currentSpecimen.organName}...`}
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={handleSaveNote}
                            className="min-h-[34px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            Save Specimen Note
                          </button>
                        </div>

                        {/* Connected PharmaLab Workspaces */}
                        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Connected PharmaLab Modules
                          </h3>
                          <div className="grid grid-cols-1 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                navigateToModule('anatomy', 'explorer', {
                                  structureId: currentSpecimen.anatomyCatalogId
                                })
                              }
                              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/40 text-left flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span className="truncate">
                                  Open {currentSpecimen.organName} in Anatomy Explorer
                                </span>
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </button>

                            <button
                              type="button"
                              onClick={() => openPracticalStudio({ experimentId: 'bp109p_exp2' })}
                              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/40 text-left flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <FlaskConical className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span className="truncate">
                                  Open BP109P Microscopy Practical
                                </span>
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openStudyMode({
                                  subjectCode: currentSpecimen.studySubjectCode || 'BP104T',
                                  topicId:
                                    currentSpecimen.studyTopicId || currentSystemMeta.studyTopicId
                                })
                              }
                              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/40 text-left flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span className="truncate">
                                  Open {currentSystemMeta.shortLabel} System Study Mode
                                </span>
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </button>

                            <button
                              type="button"
                              onClick={() => openVisualLibrary({ visualId: currentSpecimen.visualId })}
                              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500/40 text-left flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <Images className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span className="truncate">Inspect Plate in Visual Library</span>
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* SPOTTING / EXAMINATION MODE PANEL */
                <div className="p-4 sm:p-5 space-y-4 lg:max-h-[680px] lg:overflow-y-auto">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Practical Spotting Challenge
                        </p>
                        {timerOption > 0 && !spotRevealed && (
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[11px] font-mono tabular-nums font-semibold inline-flex items-center gap-1 ${
                              timeRemaining <= 15
                                ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-300'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            <span>{formatTimer(timeRemaining)}</span>
                          </span>
                        )}
                      </div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                        {spotRevealed
                          ? `${currentSpecimen.organName} (${currentSpecimen.scientificName})`
                          : `Unidentified Specimen #${currentSpecimen.orderIndex}`}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setProgress((prev) => resetSpottingProgress(prev));
                        setSpotRevealed(false);
                        setSpotFeedback(null);
                        setTypedGuess('');
                        setSelectedMcqOrganChoice(null);
                        setSelectedStructureChoice(null);
                        setMcqAnswers({});
                      }}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                      title="Reset spotting scores"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Score</span>
                    </button>
                  </div>

                  {/* Challenge Type Toggle: Organ/Tissue Spot vs Structure ID */}
                  {!spotRevealed && (
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setChallengeKind('organ_spot');
                          setSelectedStructureChoice(null);
                        }}
                        className={`min-h-[32px] px-2 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                          challengeKind === 'organ_spot'
                            ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Organ / Tissue Spot
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setChallengeKind('structure_id');
                          setTypedGuess('');
                          setSelectedMcqOrganChoice(null);
                        }}
                        className={`min-h-[32px] px-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                          challengeKind === 'structure_id'
                            ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Structure ID</span>
                      </button>
                    </div>
                  )}

                  {!spotRevealed ? (
                    challengeKind === 'structure_id' && structureChallenge ? (
                      <form onSubmit={handleSubmitSpotIdentification} className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                            <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Diagnostic Landmark Prompt</span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {structureChallenge.target.diagnosticAppearance}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                            Role: {structureChallenge.target.functionRole}
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Identify the Matching Microscopic Structure
                          </span>
                          <div className="space-y-1.5">
                            {structureChallenge.choices.map((choice) => {
                              const chosen = selectedStructureChoice === choice;
                              return (
                                <button
                                  key={choice}
                                  type="button"
                                  onClick={() =>
                                    setSelectedStructureChoice(chosen ? null : choice)
                                  }
                                  className={`w-full min-h-[38px] px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors ${
                                    chosen
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                                  }`}
                                >
                                  {choice}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="submit"
                            disabled={!selectedStructureChoice}
                            className="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            Submit Structure ID
                          </button>
                          <button
                            type="button"
                            onClick={handleRevealWithoutGuess}
                            className="min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
                          >
                            Reveal Answer &amp; Labels
                          </button>
                        </div>
                      </form>
                    ) : (
                      <form onSubmit={handleSubmitSpotIdentification} className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                            <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Microscopic Identification Clue</span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {currentSpecimen.spottingCluePrompt}
                          </p>
                        </div>

                        {/* Typed organ name input */}
                        <div className="space-y-1.5">
                          <label
                            htmlFor="spot-typed-answer"
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Option A — Type Organ / Tissue Name
                          </label>
                          <input
                            id="spot-typed-answer"
                            type="text"
                            value={typedGuess}
                            onChange={(e) => {
                              setTypedGuess(e.target.value);
                              if (e.target.value.trim()) setSelectedMcqOrganChoice(null);
                            }}
                            placeholder="e.g., Cardiac Muscle, Kidney Cortex, Thyroid..."
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                          />
                        </div>

                        {/* Multiple choice fallback */}
                        <div className="space-y-1.5">
                          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Option B — Or Choose from 4 Candidate Tissues
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            {spottingChoices.map((choice) => {
                              const chosen = selectedMcqOrganChoice === choice;
                              return (
                                <button
                                  key={choice}
                                  type="button"
                                  onClick={() => {
                                    setSelectedMcqOrganChoice(chosen ? null : choice);
                                    setTypedGuess('');
                                  }}
                                  className={`min-h-[38px] px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors ${
                                    chosen
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                                  }`}
                                >
                                  {choice}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="submit"
                            disabled={!typedGuess.trim() && !selectedMcqOrganChoice}
                            className="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            Submit Identification
                          </button>
                          <button
                            type="button"
                            onClick={handleRevealWithoutGuess}
                            className="min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
                          >
                            Reveal Answer &amp; Labels
                          </button>
                        </div>
                      </form>
                    )
                  ) : (
                    <div className="space-y-4">
                      {/* Feedback Banner */}
                      {spotFeedback ? (
                        <div
                          className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                            spotFeedback.correct
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-slate-900 dark:text-slate-100'
                              : 'bg-rose-500/10 border-rose-500/40 text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {spotFeedback.correct ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-1">
                            <p className="font-bold">
                              {spotFeedback.correct
                                ? `Correct — ${spotFeedback.expectedText || currentSpecimen.organName}`
                                : `Submitted "${spotFeedback.submittedText}" — Expected ${
                                    spotFeedback.expectedText || currentSpecimen.organName
                                  }`}
                            </p>
                            <p className="text-slate-600 dark:text-slate-300">
                              Structure pins on the Virtual Microscope are now unlocked for inspection.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs space-y-1">
                          <p className="font-bold text-slate-900 dark:text-white">
                            Answer Revealed: {currentSpecimen.organName}
                          </p>
                          <p className="text-slate-600 dark:text-slate-400">
                            All histological landmarks are now unlocked on the microscope stage.
                          </p>
                        </div>
                      )}

                      {/* Quick Identification Summary */}
                      <div className="space-y-1.5 text-xs">
                        <h3 className="font-mono uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                          Key Identification Points
                        </h3>
                        <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                          {currentSpecimen.practicalExamPoints.slice(0, 3).map((pt) => (
                            <li key={pt} className="flex items-start gap-1.5">
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span className="leading-relaxed">{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Practical Spotting & Viva MCQs for this slide */}
                      {currentSpecimen.spottingQuestions.length > 0 && (
                        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                              <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>
                                Viva &amp; Spotting Check ({currentSpecimen.spottingQuestions.length})
                              </span>
                            </h3>
                          </div>

                          <div className="space-y-3">
                            {currentSpecimen.spottingQuestions.map((q, qIdx) => {
                              const chosen = mcqAnswers[q.id];
                              const answered = typeof chosen === 'number';
                              return (
                                <div
                                  key={q.id}
                                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2 text-xs"
                                >
                                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                    <span>Question {qIdx + 1}</span>
                                    <span className="uppercase">{q.difficulty}</span>
                                  </div>
                                  <p className="font-semibold text-slate-900 dark:text-white leading-relaxed">
                                    {q.question}
                                  </p>
                                  <div className="space-y-1.5">
                                    {q.options.map((opt, optIdx) => {
                                      const isPicked = chosen === optIdx;
                                      const isRight = q.correctIndex === optIdx;
                                      let btnStyle =
                                        'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40';
                                      if (answered) {
                                        if (isRight) {
                                          btnStyle =
                                            'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-semibold';
                                        } else if (isPicked) {
                                          btnStyle =
                                            'bg-rose-500/15 border-rose-500 text-rose-800 dark:text-rose-200';
                                        }
                                      }
                                      return (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() =>
                                            handleAnswerExamQuestion(
                                              q.id,
                                              optIdx,
                                              q.correctIndex,
                                              q.question,
                                              opt,
                                              q.options[q.correctIndex],
                                              q.explanation
                                            )
                                          }
                                          className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${btnStyle}`}
                                        >
                                          {opt}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  {answered && (
                                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-200/70 dark:border-slate-800">
                                      {q.explanation}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Next / Retry Navigation */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleNextBlindSlide(false)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <span>Next Slide</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNextBlindSlide(true)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Shuffle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Random Unspotted</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMode('learn');
                            setLearnTab('structures');
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Study Full Guide</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
