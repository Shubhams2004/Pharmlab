import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  Box,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  FolderKanban,
  Globe,
  History,
  Images,
  Library,
  Loader2,
  Microscope,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  WifiOff,
  X,
  XCircle
} from 'lucide-react';
import { useLibraryNavigation } from '../../context/LibraryNavigationContext';
import Academic3DContentPanel from '../assets-3d/Academic3DContentPanel';
import { getAll3DAssets } from '../assets-3d/asset3dDb';
import { Asset3DItem, mapWorkspaceDeptToBPharmDept } from '../assets-3d/types';
import { deleteBook, getAllBooks } from '../knowledge-library/libraryDb';
import { LibraryBookMeta } from '../knowledge-library/types';
import { DiscoverySourceFilter } from '../visual-library/openAccessDiscovery';
import { VisualMediaItem } from '../visual-library/types';
import { deleteVisual, getAllVisuals } from '../visual-library/visualDb';
import ResourceDetailsDrawer from './ResourceDetailsDrawer';
import ResourceImportModal from './ResourceImportModal';
import UniversalImportPanel from './UniversalImportPanel';
import {
  buildPortalSearchUrl,
  CLIENT_VS_BACKEND_CAPABILITIES,
  CURATED_PORTAL_CONNECTORS,
  curatedPortalToScientificResource
} from './providers/curatedRepositories';
import { discoverScientificResources } from './providers/discoverResources';
import { PROVIDER_BY_ID, PROVIDER_REGISTRY } from './providers/registry';
import { searchVisualProviders } from './providers/visualProvidersAdapter';
import { deleteDatasetAsset, getAllDatasetAssets } from './resourceAssetDb';
import {
  addRecentSearchQuery,
  clearImportHistory,
  detectDuplicateResource,
  loadResourceHubState,
  removeSavedResourceRecord,
  setProviderEnabled,
  updateSavedVerificationStatus,
  upsertSavedResourceRecord,
  buildUnifiedResourceIndex
} from './resourceHubStorage';
import {
  AcademicContextRef,
  AcquisitionMethod,
  ImportStatus,
  PublicationDateWindow,
  ResourceHubTab,
  ResourceProviderId,
  ResourceSortMode,
  ResourceType,
  SavedResourceRecord,
  ScientificResourceItem,
  StoredDatasetAsset,
  UnifiedResourceEntry,
  UniversalResourceCategory,
  VerificationStatus,
  VisualDiscoveryCategoryId
} from './types';
import {
  ACQUISITION_METHOD_LABELS,
  ALL_RESOURCE_TYPES,
  DISCOVER_SEARCH_SUGGESTIONS,
  formatAuthorsLine,
  RESOURCE_TYPE_LABELS,
  sanitizeHttpUrl,
  UNIVERSAL_CATEGORY_LABEL_BY_ID,
  UNIVERSAL_RESOURCE_CATEGORIES,
  VERIFICATION_STATUS_LABELS,
  VISUAL_DISCOVERY_CATEGORIES
} from './utils';

export interface ResourceHubModuleProps {
  initialQuery?: string | null;
  initialTab?: ResourceHubTab | null;
  initialResourceType?: ResourceType | null;
  initialCategory?: UniversalResourceCategory | null;
  initialContext?: AcademicContextRef | null;
  navNonce?: number;
}

const IMPORT_STATUS_META: Record<
  ImportStatus,
  { label: string; toneClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  external: {
    label: 'External Source',
    toneClass: 'text-slate-600 dark:text-slate-400',
    icon: Globe
  },
  saved_reference: {
    label: 'Saved Reference',
    toneClass: 'text-sky-700 dark:text-sky-300',
    icon: Bookmark
  },
  pending_import: {
    label: 'Pending Import',
    toneClass: 'text-amber-700 dark:text-amber-300',
    icon: RefreshCw
  },
  imported: {
    label: 'Imported in PharmaLab',
    toneClass: 'text-emerald-700 dark:text-emerald-300',
    icon: CheckCircle2
  },
  failed: {
    label: 'Import Failed',
    toneClass: 'text-rose-700 dark:text-rose-300',
    icon: AlertTriangle
  },
  unavailable: {
    label: 'Direct Fetch Restricted',
    toneClass: 'text-amber-700 dark:text-amber-300',
    icon: AlertTriangle
  }
};

export default function ResourceHubModule({
  initialQuery,
  initialTab,
  initialResourceType,
  initialCategory,
  initialContext,
  navNonce = 0
}: ResourceHubModuleProps) {
  const {
    openKnowledgeLibrary,
    openVisualLibrary,
    openAsset3DEngine,
    openHistologyLab,
    navigateToModule,
    setWorkspaceSection
  } = useLibraryNavigation();

  const [activeTab, setActiveTab] = useState<ResourceHubTab>(initialTab || 'discover');
  const [hubState, setHubState] = useState(() => loadResourceHubState());
  const [books, setBooks] = useState<LibraryBookMeta[]>([]);
  const [visuals, setVisuals] = useState<VisualMediaItem[]>([]);
  const [assets3d, setAssets3d] = useState<Asset3DItem[]>([]);
  const [datasets, setDatasets] = useState<StoredDatasetAsset[]>([]);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [activeContext, setActiveContext] = useState<AcademicContextRef | null>(
    initialContext || null
  );

  // Discover state
  const [query, setQuery] = useState(initialQuery || '');
  const [selectedSourceFilter, setSelectedSourceFilter] = useState<'all' | ResourceProviderId>('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | ResourceType>(
    initialResourceType || 'all'
  );
  const [dateWindow, setDateWindow] = useState<PublicationDateWindow>('all');
  const [sortMode, setSortMode] = useState<ResourceSortMode>('relevance');
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<ScientificResourceItem[]>([]);
  const [searchWarnings, setSearchWarnings] = useState<string[]>([]);
  const [providerCounts, setProviderCounts] = useState<Partial<Record<ResourceProviderId, number>>>({});
  const [expandedAbstractIds, setExpandedAbstractIds] = useState<Record<string, boolean>>({});
  const activeSearchAbortRef = useRef<AbortController | null>(null);
  const handledNonceRef = useRef<number>(-1);

  // 9-Category Unified Browser state
  const [categoryFilter, setCategoryFilter] = useState<'all' | UniversalResourceCategory>(
    initialCategory || 'all'
  );
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryMethodFilter, setCategoryMethodFilter] = useState<'all' | AcquisitionMethod>('all');
  const [categoryVerificationFilter, setCategoryVerificationFilter] = useState<'all' | VerificationStatus>('all');
  const [detailsEntry, setDetailsEntry] = useState<UnifiedResourceEntry | null>(null);

  // Connected Portals search helper
  const [portalQuery, setPortalQuery] = useState('');

  // Visual Discovery state
  const [visualCategory, setVisualCategory] = useState<VisualDiscoveryCategoryId>('all');
  const [visualQuery, setVisualQuery] = useState('Human nephron anatomy');
  const [visualSource, setVisualSource] = useState<DiscoverySourceFilter>('all');
  const [visualSearching, setVisualSearching] = useState(false);
  const [visualResults, setVisualResults] = useState<ScientificResourceItem[]>([]);
  const [visualWarnings, setVisualWarnings] = useState<string[]>([]);
  const [visualPreviewItem, setVisualPreviewItem] = useState<ScientificResourceItem | null>(null);

  // Saved & Imported filter state
  const [savedSearch, setSavedSearch] = useState('');
  const [savedStatusFilter, setSavedStatusFilter] = useState<'all' | ImportStatus>('all');
  const [savedTypeFilter, setSavedTypeFilter] = useState<'all' | ResourceType>('all');

  // Review & Import modal + Notice
  const [importTarget, setImportTarget] = useState<ScientificResourceItem | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const refreshLocalLibraries = useCallback(async () => {
    try {
      const [loadedBooks, loadedVisuals, loaded3d, loadedDatasets] = await Promise.all([
        getAllBooks(),
        getAllVisuals(),
        getAll3DAssets(),
        getAllDatasetAssets()
      ]);
      setBooks(loadedBooks);
      setVisuals(loadedVisuals);
      setAssets3d(loaded3d);
      setDatasets(loadedDatasets);
    } catch {
      // ignore IndexedDB errors
    }
    setHubState(loadResourceHubState());
  }, []);

  useEffect(() => {
    refreshLocalLibraries();
  }, [refreshLocalLibraries]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const labelMap: Record<ResourceHubTab, string> = {
      discover: 'Discover',
      categories: '9-Category Browser',
      import: 'Import & Upload',
      visuals: 'Visual Discovery',
      sources: 'Connected Sources',
      review: 'Review & History',
      saved: 'Saved & Imported'
    };
    setWorkspaceSection('Scientific Resource Hub', labelMap[activeTab]);
    return () => setWorkspaceSection(null);
  }, [activeTab, setWorkspaceSection]);

  const executeDiscoverSearch = useCallback(
    async (
      searchTerm: string,
      opts?: {
        source?: 'all' | ResourceProviderId;
        type?: 'all' | ResourceType;
        date?: PublicationDateWindow;
        sort?: ResourceSortMode;
      }
    ) => {
      const clean = searchTerm.trim();
      if (clean.length < 2) return;

      activeSearchAbortRef.current?.abort();
      const controller = new AbortController();
      activeSearchAbortRef.current = controller;

      const sourceFilter = opts?.source ?? selectedSourceFilter;
      const typeFilter = opts?.type ?? selectedTypeFilter;
      const dateFilter = opts?.date ?? dateWindow;
      const sort = opts?.sort ?? sortMode;

      const enabledProviders = (Object.keys(hubState.enabledProviders) as ResourceProviderId[]).filter(
        (id) => hubState.enabledProviders[id]
      );
      const providers =
        sourceFilter !== 'all'
          ? [sourceFilter]
          : enabledProviders.length > 0
            ? enabledProviders
            : undefined;

      setSearching(true);
      setHasSearched(true);
      setSearchWarnings([]);
      setHubState(addRecentSearchQuery(clean));

      try {
        const res = await discoverScientificResources(
          clean,
          {
            providers,
            resourceTypes: typeFilter !== 'all' ? [typeFilter] : undefined,
            dateWindow: dateFilter,
            sortMode: sort
          },
          controller.signal
        );
        if (controller.signal.aborted) return;
        setResults(res.items);
        setSearchWarnings(res.warnings);
        setProviderCounts(res.providerCounts);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setResults([]);
        setSearchWarnings([
          err instanceof Error ? err.message : 'Unable to reach scientific repositories.'
        ]);
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    },
    [dateWindow, hubState.enabledProviders, selectedSourceFilter, selectedTypeFilter, sortMode]
  );

  const executeVisualSearch = useCallback(
    async (term: string, sourceFilter: DiscoverySourceFilter = visualSource) => {
      const clean = term.trim();
      if (clean.length < 2) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setVisualWarnings(['Offline mode active. Connect to the internet to query Wikimedia Commons, OpenStax figures, PubChem, or GBIF.']);
        setVisualResults([]);
        return;
      }
      setVisualSearching(true);
      setVisualWarnings([]);
      try {
        const { items, warnings } = await searchVisualProviders(clean, sourceFilter);
        setVisualResults(items);
        setVisualWarnings(warnings);
      } catch (err) {
        setVisualWarnings([
          err instanceof Error ? err.message : 'Visual discovery failed.'
        ]);
      } finally {
        setVisualSearching(false);
      }
    },
    [visualSource]
  );

  useEffect(() => {
    if (handledNonceRef.current === navNonce) return;
    handledNonceRef.current = navNonce;

    if (initialTab) setActiveTab(initialTab);
    if (initialContext) setActiveContext(initialContext);
    if (initialResourceType) setSelectedTypeFilter(initialResourceType);
    if (initialCategory) setCategoryFilter(initialCategory);

    const q = (initialQuery || '').trim();
    if (q.length >= 2 && initialTab !== 'import' && initialTab !== 'categories') {
      if (initialTab === 'visuals') {
        setVisualQuery(q);
        void executeVisualSearch(q);
      } else {
        setQuery(q);
        void executeDiscoverSearch(q, {
          type: initialResourceType || 'all'
        });
      }
    }
  }, [
    executeDiscoverSearch,
    executeVisualSearch,
    initialCategory,
    initialContext,
    initialQuery,
    initialResourceType,
    initialTab,
    navNonce
  ]);

  const handleQuickSaveReference = (item: ScientificResourceItem) => {
    const initialContexts = activeContext ? [activeContext] : [];
    const { state } = upsertSavedResourceRecord(item, {
      status: 'saved_reference',
      acquisitionMethod: item.accessType === 'external_portal' ? 'connect' : 'link',
      destination: 'reference_list',
      contexts: initialContexts,
      topics: activeContext ? [activeContext.label, ...item.topics] : item.topics
    });
    setHubState(state);
    setToastNotice(`Saved "${item.title}" to Saved & Imported.`);
  };

  const handleDeleteSavedRecord = async (rec: SavedResourceRecord, alsoDeleteImportedAsset: boolean) => {
    if (alsoDeleteImportedAsset) {
      try {
        if (rec.linkedBookId) await deleteBook(rec.linkedBookId);
        if (rec.linkedVisualId) await deleteVisual(rec.linkedVisualId);
        if (rec.linkedDatasetId) await deleteDatasetAsset(rec.linkedDatasetId);
      } catch {
        // ignore missing item in IndexedDB
      }
    }
    setHubState(removeSavedResourceRecord(rec.id));
    await refreshLocalLibraries();
    setToastNotice(`Removed "${rec.resource.title}" from Resource Hub.`);
  };

  const handleUpdateVerification = (
    recordId: string,
    nextStatus: VerificationStatus,
    reviewNote?: string
  ) => {
    const nextState = updateSavedVerificationStatus(recordId, nextStatus, reviewNote);
    setHubState(nextState);
    if (detailsEntry?.savedRecordId === recordId) {
      setDetailsEntry((prev) => (prev ? { ...prev, verificationStatus: nextStatus } : null));
    }
    setToastNotice(`Updated resource verification to ${VERIFICATION_STATUS_LABELS[nextStatus]}.`);
  };

  const unifiedEntries = useMemo(
    () =>
      buildUnifiedResourceIndex({
        books,
        visuals,
        assets3d,
        datasets,
        savedRecords: hubState.savedRecords
      }),
    [books, visuals, assets3d, datasets, hubState.savedRecords]
  );

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<UniversalResourceCategory, number>> = {};
    for (const e of unifiedEntries) {
      counts[e.universalCategory] = (counts[e.universalCategory] || 0) + 1;
    }
    return counts;
  }, [unifiedEntries]);

  const filteredUnifiedEntries = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    return unifiedEntries.filter((e) => {
      if (categoryFilter !== 'all' && e.universalCategory !== categoryFilter) return false;
      if (categoryMethodFilter !== 'all' && e.acquisitionMethod !== categoryMethodFilter) return false;
      if (categoryVerificationFilter !== 'all' && e.verificationStatus !== categoryVerificationFilter) return false;
      if (!q) return true;
      const hay = `${e.title} ${e.subtitle} ${e.description} ${e.sourceName} ${e.topics.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [unifiedEntries, categoryFilter, categoryMethodFilter, categoryVerificationFilter, categorySearch]);

  const pendingReviewRecords = useMemo(
    () => hubState.savedRecords.filter((r) => r.verificationStatus === 'pending_review'),
    [hubState.savedRecords]
  );

  const filteredSavedRecords = useMemo(() => {
    const q = savedSearch.trim().toLowerCase();
    return hubState.savedRecords.filter((rec) => {
      if (savedStatusFilter !== 'all' && rec.status !== savedStatusFilter) return false;
      if (savedTypeFilter !== 'all' && rec.resource.resourceType !== savedTypeFilter) return false;
      if (!q) return true;
      const haystack = [
        rec.resource.title,
        rec.resource.providerName,
        rec.resource.journalOrPublisher,
        ...rec.linkedTopics,
        ...rec.linkedContexts.map((c) => c.label),
        rec.resource.authors.join(' ')
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [hubState.savedRecords, savedSearch, savedStatusFilter, savedTypeFilter]);

  const getResourceDisplayState = (item: ScientificResourceItem) => {
    const dup = detectDuplicateResource(
      item,
      books,
      visuals,
      hubState.savedRecords,
      assets3d,
      datasets
    );
    if (dup.existingBookId || dup.existingVisualId || dup.existingAsset3dId || dup.existingDatasetId) {
      return {
        status: 'imported' as ImportStatus,
        dup
      };
    }
    if (dup.savedRecord) {
      return {
        status: dup.savedRecord.status,
        dup
      };
    }
    return {
      status: 'external' as ImportStatus,
      dup
    };
  };

  const enabledProviderCount = useMemo(
    () =>
      PROVIDER_REGISTRY.filter(
        (p) => p.accessMode === 'live_cors_api' && hubState.enabledProviders[p.id]
      ).length,
    [hubState.enabledProviders]
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Hub Header */}
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm dark:shadow-none space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              Universal Scientific Resource Connector · <span className="tabular-nums">{enabledProviderCount}</span> Live APIs · <span className="tabular-nums">{unifiedEntries.length}</span> Unified Items
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Scientific Resource Hub
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Discover peer-reviewed papers, open textbooks, histology micrographs, 3D models, videos, and CSV/JSON datasets — or import via URL/upload into PharmaLab&rsquo;s 9-category unified registry with license verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import URL / Upload File</span>
            </button>
            <button
              type="button"
              onClick={() => openVisualLibrary()}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap font-mono tabular-nums"
            >
              <Images className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Visuals ({visuals.length})</span>
            </button>
            <button
              type="button"
              onClick={() => openKnowledgeLibrary()}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap font-mono tabular-nums"
            >
              <Library className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>PDFs ({books.length})</span>
            </button>
            <button
              type="button"
              onClick={() =>
                openAsset3DEngine({
                  tab: 'library',
                  query: query.trim() || undefined
                })
              }
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap font-mono tabular-nums"
            >
              <Box className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>3D ({assets3d.length})</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Scientific Resource Hub sections"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 border-t border-slate-200 dark:border-slate-800 pt-4"
        >
          {[
            { id: 'discover', label: 'Discover', icon: Search },
            { id: 'categories', label: `Browse Categories (${unifiedEntries.length})`, icon: FolderKanban },
            { id: 'import', label: 'Import / Upload', icon: Upload },
            { id: 'visuals', label: 'Visual Discovery', icon: Images },
            { id: 'sources', label: `Connected Sources (${PROVIDER_REGISTRY.length})`, icon: Globe },
            {
              id: 'review',
              label: pendingReviewRecords.length > 0
                ? `Review & History (${pendingReviewRecords.length} pending)`
                : `Review & History (${hubState.importHistory.length})`,
              icon: History
            },
            { id: 'saved', label: `Saved & Linked (${hubState.savedRecords.length})`, icon: Bookmark }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id as ResourceHubTab)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Active Contextual Topic Banner */}
      {activeContext && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              Contextual Discovery Active: <strong>{activeContext.label}</strong> — saved or imported resources and 3D models can attach directly to this subject.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                openAsset3DEngine({
                  tab: 'library',
                  department: activeContext.departmentId
                    ? mapWorkspaceDeptToBPharmDept(activeContext.departmentId)
                    : undefined,
                  query: activeContext.label
                })
              }
              className="text-xs font-semibold hover:underline inline-flex items-center gap-1"
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D Models</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveContext(null)}
              className="text-xs font-semibold hover:underline inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Context</span>
            </button>
          </div>
        </div>
      )}

      {/* Offline Banner */}
      {!isOnline && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Offline Mode Detected</p>
            <p className="text-xs mt-0.5">
              Live external discovery requires an active internet connection. Your Saved &amp; Imported resources, IndexedDB PDFs, and Visual Library remain available offline.
            </p>
          </div>
        </div>
      )}

      {/* Feedback Toast */}
      {toastNotice && (
        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-500/40 flex items-center justify-between gap-3 text-xs sm:text-sm text-slate-800 dark:text-slate-100 shadow-sm">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{toastNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setToastNotice(null)}
            className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ======================= TAB 1: DISCOVER ======================= */}
      {activeTab === 'discover' && (
        <div className="space-y-5">
          {/* Search & Filter Controls */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void executeDiscoverSearch(query);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search scientific topics, organs, drugs, mechanisms, or textbooks (e.g. 'glomerular filtration')..."
                  className="w-full min-h-[46px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-9 py-2.5 text-sm sm:text-base text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    aria-label="Clear query"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={searching || query.trim().length < 2}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Search Repositories</span>
              </button>
            </form>

            {/* Filters Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label htmlFor="rh-src-filter" className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Filter className="w-3 h-3" />
                  <span>Source</span>
                </label>
                <select
                  id="rh-src-filter"
                  value={selectedSourceFilter}
                  onChange={(e) => {
                    const next = e.target.value as 'all' | ResourceProviderId;
                    setSelectedSourceFilter(next);
                    if (hasSearched && query.trim().length >= 2) {
                      void executeDiscoverSearch(query, { source: next });
                    }
                  }}
                  className="w-full min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">All Enabled Sources ({enabledProviderCount})</option>
                  {PROVIDER_REGISTRY.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="rh-type-filter" className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  Resource Type
                </label>
                <select
                  id="rh-type-filter"
                  value={selectedTypeFilter}
                  onChange={(e) => {
                    const next = e.target.value as 'all' | ResourceType;
                    setSelectedTypeFilter(next);
                    if (hasSearched && query.trim().length >= 2) {
                      void executeDiscoverSearch(query, { type: next });
                    }
                  }}
                  className="w-full min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">All Resource Types</option>
                  {ALL_RESOURCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {RESOURCE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="rh-date-filter" className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  Publication Date
                </label>
                <select
                  id="rh-date-filter"
                  value={dateWindow}
                  onChange={(e) => {
                    const next = e.target.value as PublicationDateWindow;
                    setDateWindow(next);
                    if (hasSearched && query.trim().length >= 2) {
                      void executeDiscoverSearch(query, { date: next });
                    }
                  }}
                  className="w-full min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">Any Publication Date</option>
                  <option value="1y">Last 1 Year</option>
                  <option value="5y">Last 5 Years</option>
                  <option value="10y">Last 10 Years</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="rh-sort-filter" className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  Sort Order
                </label>
                <select
                  id="rh-sort-filter"
                  value={sortMode}
                  onChange={(e) => {
                    const next = e.target.value as ResourceSortMode;
                    setSortMode(next);
                    if (hasSearched && query.trim().length >= 2) {
                      void executeDiscoverSearch(query, { sort: next });
                    }
                  }}
                  className="w-full min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white"
                >
                  <option value="relevance">Relevance</option>
                  <option value="date_desc">Publication Date (Newest)</option>
                </select>
              </div>
            </div>

            {/* Search Suggestions & Recent Queries */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
              <span className="font-semibold text-slate-500 dark:text-slate-400 mr-1">
                Suggested:
              </span>
              {DISCOVER_SEARCH_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    void executeDiscoverSearch(term);
                  }}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-xs text-slate-700 dark:text-slate-300 transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>

            {hubState.recentQueries.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-slate-500 dark:text-slate-400 mr-1">
                  Recent:
                </span>
                {hubState.recentQueries.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      void executeDiscoverSearch(term);
                    }}
                    className="min-h-[30px] px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Partial / Provider Warnings */}
          {searchWarnings.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Partial Source Notice</span>
              </p>
              <ul className="list-disc pl-5 text-xs space-y-0.5">
                {searchWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Results Section */}
          {searching ? (
            <div className="py-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-medium">
                Querying Europe PMC, PubMed, PMC, NCBI Bookshelf, OpenStax &amp; Visual Archives...
              </p>
            </div>
          ) : !hasSearched ? (
            <div className="py-12 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-3">
              <Compass className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Search Open Scientific Literature &amp; Textbooks
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
                Enter any anatomical organ, drug class, physiological mechanism, or textbook title above — or click a suggested biomedical topic to query live repositories.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-2">
              <p className="text-base font-bold text-slate-900 dark:text-white">
                No matching open resources found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Try broadening the publication date window, switching resource types to All, or using standard anatomical/pharmacological terminology.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 px-1">
                <p className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {results.length} resources retrieved across repositories
                </p>
                <p className="tabular-nums">
                  {Object.entries(providerCounts)
                    .filter(([, cnt]) => (cnt || 0) > 0)
                    .map(([pid, cnt]) => `${PROVIDER_BY_ID[pid as ResourceProviderId]?.shortName || pid}: ${cnt}`)
                    .join(' · ')}
                </p>
              </div>

              <div className="space-y-3.5">
                {results.map((item) => {
                  const { status, dup } = getResourceDisplayState(item);
                  const statusMeta = IMPORT_STATUS_META[status];
                  const StatusIcon = statusMeta.icon;
                  const safeUrl = sanitizeHttpUrl(item.sourceUrl);
                  const safePdf = sanitizeHttpUrl(item.pdfUrl);
                  const expanded = Boolean(expandedAbstractIds[item.id]);

                  return (
                    <article
                      key={item.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 shadow-sm dark:shadow-none"
                    >
                      {item.previewUrl && (
                        <div className="w-full sm:w-32 h-32 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                          <img
                            src={item.previewUrl}
                            alt={item.title}
                            loading="lazy"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <p className="font-semibold text-slate-600 dark:text-slate-400">
                            <span className="text-emerald-700 dark:text-emerald-400">
                              {item.providerName}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{RESOURCE_TYPE_LABELS[item.resourceType]}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{item.publicationDate}</span>
                          </p>

                          <span className={`inline-flex items-center gap-1 font-semibold ${statusMeta.toneClass}`}>
                            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{statusMeta.label}</span>
                          </span>
                        </div>

                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                          {item.title}
                        </h3>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatAuthorsLine(item.authors)} · {item.journalOrPublisher}
                          {item.identifiers.pmid ? ` · PMID ${item.identifiers.pmid}` : ''}
                          {item.identifiers.pmcid ? ` · ${item.identifiers.pmcid}` : ''}
                          {item.identifiers.doi ? ` · DOI ${item.identifiers.doi}` : ''}
                          {item.identifiers.nbkId ? ` · ${item.identifiers.nbkId}` : ''}
                        </p>

                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                          {expanded && item.abstractText ? item.abstractText : item.summary}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <ShieldCheck
                                className={`w-3.5 h-3.5 ${
                                  item.isOpenAccess ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                                }`}
                              />
                              <span>{item.license}</span>
                            </span>
                            {item.abstractText && item.abstractText.length > item.summary.length && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedAbstractIds((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id]
                                  }))
                                }
                                className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                              >
                                {expanded ? 'Show concise summary' : 'Read full abstract'}
                              </button>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Open Original</span>
                              </a>
                            )}

                            {safePdf && (
                              <a
                                href={safePdf}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Official PDF</span>
                              </a>
                            )}

                            {status === 'external' && (
                              <button
                                type="button"
                                onClick={() => handleQuickSaveReference(item)}
                                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Bookmark className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                <span>Save Reference</span>
                              </button>
                            )}

                            {dup.existingBookId ? (
                              <button
                                type="button"
                                onClick={() => openKnowledgeLibrary({ bookId: dup.existingBookId })}
                                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Library className="w-3.5 h-3.5" />
                                <span>Open in PDF Library</span>
                              </button>
                            ) : dup.existingVisualId ? (
                              <button
                                type="button"
                                onClick={() => openVisualLibrary({ visualId: dup.existingVisualId })}
                                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Images className="w-3.5 h-3.5" />
                                <span>Open in Visual Library</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setImportTarget(item)}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Review &amp; Import</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================= TAB 2: VISUAL DISCOVERY ======================= */}
      {activeTab === 'visuals' && (
        <div className="space-y-5">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Open-Access Visual &amp; Diagram Discovery
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Preview anatomical illustrations, stained histology slides, chemical formulas, and apparatus before importing into PharmaLab&rsquo;s Visual Library.
                </p>
              </div>
              <select
                aria-label="Visual discovery repository"
                value={visualSource}
                onChange={(e) => {
                  const next = e.target.value as DiscoverySourceFilter;
                  setVisualSource(next);
                  void executeVisualSearch(visualQuery, next);
                }}
                className="min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white"
              >
                <option value="all">All Visual Sources (Wikimedia, OpenStax, PubChem)</option>
                <option value="wikimedia">Wikimedia Commons</option>
                <option value="openstax">OpenStax Scientific Figures</option>
                <option value="pubchem">PubChem (NIH) 2D Structures</option>
                <option value="gbif">GBIF Medicinal Plants</option>
              </select>
            </div>

            {/* Category Bar (11 Required Visual Categories) */}
            <div className="flex flex-wrap gap-1.5">
              {VISUAL_DISCOVERY_CATEGORIES.map((cat) => {
                const active = visualCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setVisualCategory(cat.id);
                      setVisualQuery(cat.defaultQuery);
                      void executeVisualSearch(cat.defaultQuery);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void executeVisualSearch(visualQuery);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={visualQuery}
                  onChange={(e) => setVisualQuery(e.target.value)}
                  placeholder="Search anatomical plates, histology, microscopy, compounds (e.g. 'nephron', 'aspirin')..."
                  className="w-full min-h-[44px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={visualSearching || visualQuery.trim().length < 2}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {visualSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Images className="w-4 h-4" />}
                <span>Discover Visuals</span>
              </button>
            </form>
          </section>

          {visualWarnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200">
              {visualWarnings.join(' · ')}
            </div>
          )}

          {visualSearching ? (
            <div className="py-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              <p className="text-sm">Fetching open-licensed images &amp; attribution metadata...</p>
            </div>
          ) : visualResults.length === 0 ? (
            <div className="py-12 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-3">
              <Images className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Choose any visual category above or enter a scientific subject to browse open-access images.
              </p>
              <button
                type="button"
                onClick={() => void executeVisualSearch(visualQuery)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>Load Sample Visuals ({visualQuery})</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visualResults.map((item) => {
                const dup = detectDuplicateResource(item, books, visuals, hubState.savedRecords);
                return (
                  <article
                    key={item.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setVisualPreviewItem(item)}
                        className="w-full aspect-[4/3] bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 overflow-hidden relative group block"
                      >
                        <img
                          src={item.previewUrl || item.imageUrl}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-contain p-2 group-hover:scale-[1.02] transition-transform"
                        />
                        <span className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-slate-900/75 text-white text-xs font-medium inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          <span>Preview</span>
                        </span>
                      </button>

                      <div className="p-4 space-y-2">
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          {item.providerName} · {item.license}
                        </p>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {item.summary}
                        </p>
                        {item.licenseWarning && (
                          <p className="text-xs text-amber-700 dark:text-amber-300 flex items-start gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{item.licenseWarning}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setVisualPreviewItem(item)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>

                      {dup.existingVisualId ? (
                        <button
                          type="button"
                          onClick={() => openVisualLibrary({ visualId: dup.existingVisualId })}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>In Visual Library</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setImportTarget(item)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Review &amp; Import</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================= TAB 1B: 9-CATEGORY UNIFIED BROWSER ======================= */}
      {activeTab === 'categories' && (
        <div className="space-y-5">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Unified 9-Category Resource Registry
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Single unified view bridging PharmaLab&rsquo;s PDF Knowledge Library, Visual Library, 3D Asset Engine, Datasets, Videos, and Connected Academic Links.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('import')}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Add to Registry</span>
              </button>
            </div>

            {/* 9 Category Selector Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-emerald-500/40'
                }`}
              >
                <p className="text-xs font-bold">All Categories</p>
                <p className={`text-xs font-mono tabular-nums mt-0.5 ${categoryFilter === 'all' ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {unifiedEntries.length} items
                </p>
              </button>
              {UNIVERSAL_RESOURCE_CATEGORIES.map((cat) => {
                const count = categoryCounts[cat.id] || 0;
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-emerald-500/40'
                    }`}
                  >
                    <p className="text-xs font-bold truncate">{cat.shortLabel}</p>
                    <p className={`text-xs font-mono tabular-nums mt-0.5 ${active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {count} {count === 1 ? 'item' : 'items'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Search & Governance Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Filter by title, topic, source, or keyword..."
                className="min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
              />
              <select
                aria-label="Filter by acquisition method"
                value={categoryMethodFilter}
                onChange={(e) => setCategoryMethodFilter(e.target.value as 'all' | AcquisitionMethod)}
                className="min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
              >
                <option value="all">All Acquisition Methods</option>
                {(Object.keys(ACQUISITION_METHOD_LABELS) as AcquisitionMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {ACQUISITION_METHOD_LABELS[m]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by verification status"
                value={categoryVerificationFilter}
                onChange={(e) => setCategoryVerificationFilter(e.target.value as 'all' | VerificationStatus)}
                className="min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
              >
                <option value="all">All Verification Statuses</option>
                {(Object.keys(VERIFICATION_STATUS_LABELS) as VerificationStatus[]).map((v) => (
                  <option key={v} value={v}>
                    {VERIFICATION_STATUS_LABELS[v]}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {filteredUnifiedEntries.length === 0 ? (
            <div className="py-12 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-2">
              <p className="text-base font-bold text-slate-900 dark:text-white">
                No resources in this category view yet
              </p>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Use Import / Upload or Discover to add books, histology slides, videos, datasets, or 3D models.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredUnifiedEntries.slice(0, 60).map((entry) => (
                <article
                  key={entry.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                        {UNIVERSAL_CATEGORY_LABEL_BY_ID[entry.universalCategory]}
                      </span>
                      <span
                        className={`font-semibold ${
                          entry.verificationStatus === 'verified_academic'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : entry.verificationStatus === 'pending_review'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {VERIFICATION_STATUS_LABELS[entry.verificationStatus]}
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-2">
                      {entry.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.subtitle} · {ACQUISITION_METHOD_LABELS[entry.acquisitionMethod]}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {entry.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`truncate ${
                        entry.licenseStatus === 'license_unverified'
                          ? 'text-amber-700 dark:text-amber-300 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {entry.license}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailsEntry(entry)}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 text-slate-800 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 font-semibold inline-flex items-center gap-1 shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================= TAB 1C: IMPORT / UPLOAD WORKBENCH ======================= */}
      {activeTab === 'import' && (
        <UniversalImportPanel
          activeContext={activeContext}
          initialResourceType={initialResourceType}
          existingBooks={books}
          existingVisuals={visuals}
          existingAssets3d={assets3d}
          existingDatasets={datasets}
          savedRecords={hubState.savedRecords}
          onCompleted={async (summary) => {
            setToastNotice(summary.message);
            await refreshLocalLibraries();
          }}
        />
      )}

      {/* ======================= TAB 3: CONNECTED SOURCES & LIMITATIONS ======================= */}
      {activeTab === 'sources' && (
        <div className="space-y-6">
          {/* Transparent Client vs Backend Architecture Notice */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Connected Scientific Sources &amp; Repository Architecture
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                PharmaLab clearly separates repositories that support live browser CORS queries from curated university/OER portals that restrict automated scraping or require backend proxy services.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/25 space-y-2">
                <p className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Works Directly in Client Browser (Live Now)</span>
                </p>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {CLIENT_VS_BACKEND_CAPABILITIES.worksDirectlyInBrowser.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/25 space-y-2">
                <p className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Requires Server-Side Backend Proxy / Tile Server</span>
                </p>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {CLIENT_VS_BACKEND_CAPABILITIES.requiresBackendProxyOrServer.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Live CORS Search Providers + Connected Modules */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PROVIDER_REGISTRY.map((provider) => {
              const enabled = Boolean(hubState.enabledProviders[provider.id]);
              const isLiveApi = provider.accessMode === 'live_cors_api';
              return (
                <article
                  key={provider.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          {provider.baseDomain} ·{' '}
                          {isLiveApi
                            ? 'Live CORS API'
                            : provider.accessMode === 'portal_connect'
                              ? 'Portal Connector (No API Scrape)'
                              : 'Direct Intake Pipeline'}
                        </p>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                          {provider.name}
                        </h3>
                      </div>
                      {isLiveApi && (
                        <button
                          type="button"
                          onClick={() => setHubState(setProviderEnabled(provider.id, !enabled))}
                          aria-pressed={enabled}
                          className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                            enabled
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {enabled ? 'Enabled' : 'Disabled'}
                        </button>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {provider.description}
                    </p>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 leading-relaxed space-y-1">
                      <p>
                        <strong className="text-slate-800 dark:text-slate-200">Integration Mode: </strong>
                        {provider.directBrowserPdfImportNote}
                      </p>
                      {provider.apiOrCorsLimitationNote && (
                        <p className="text-amber-800 dark:text-amber-300">
                          <strong>Limitation: </strong>
                          {provider.apiOrCorsLimitationNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                    {provider.homepageUrl ? (
                      <a
                        href={provider.homepageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Official Portal</span>
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400">Built-in Intake</span>
                    )}

                    {isLiveApi ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('discover');
                          setSelectedSourceFilter(provider.id);
                          const sample = provider.id === 'pubchem' ? 'Aspirin' : 'Nephron';
                          setQuery(sample);
                          void executeDiscoverSearch(sample, { source: provider.id });
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>Query {provider.shortName}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : provider.id === 'direct_url_upload' ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab('import')}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>Open Importer</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Curated Non-API Histology & OER Portal Directory */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Histology Guide, University Atlases &amp; Open Educational Portals
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Launch official deep-searches or connect these academic collections cleanly to PharmaLab without unauthorized scraping.
                </p>
              </div>
              <input
                type="text"
                value={portalQuery}
                onChange={(e) => setPortalQuery(e.target.value)}
                placeholder="Term for portal deep-search (e.g. ileum, kidney)..."
                className="min-h-[38px] sm:w-72 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {CURATED_PORTAL_CONNECTORS.map((portal) => {
                const searchHref = buildPortalSearchUrl(portal, portalQuery);
                return (
                  <div
                    key={portal.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {portal.institution}
                      </p>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {portal.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {portal.description}
                      </p>
                      <p className="text-[11px] text-amber-800 dark:text-amber-300">
                        {portal.accessLimitationNote}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                      <a
                        href={searchHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{portalQuery.trim() ? `Search "${portalQuery.trim()}"` : 'Open Portal'}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleQuickSaveReference(curatedPortalToScientificResource(portal))}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Connect to Registry</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ======================= TAB 3B: PENDING VERIFICATION & IMPORT HISTORY ======================= */}
      {activeTab === 'review' && (
        <div className="space-y-6">
          {/* Histology & Uploaded Resource Verification Queue */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Microscope className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span>Pending Verification Queue ({pendingReviewRecords.length})</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  Newly imported or uploaded histology micrographs await verification before joining the verified P6 Virtual Microscope Atlas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openHistologyLab()}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <Microscope className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Open Virtual Microscope</span>
              </button>
            </div>

            {pendingReviewRecords.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                No histology slides or submissions currently pending verification.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingReviewRecords.map((rec) => {
                  const matchingEntry = unifiedEntries.find((u) => u.savedRecordId === rec.id) || null;
                  return (
                    <div
                      key={rec.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-mono text-amber-700 dark:text-amber-300 font-semibold">
                          Pending Review · {rec.histologySystemId || 'Histology'} · {rec.resource.license || 'License Unverified'}
                        </p>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                          {rec.resource.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {rec.resource.width ? `${rec.resource.width}×${rec.resource.height} px · ` : ''}
                          {rec.annotations?.length ? `${rec.annotations.length} annotations · ` : ''}
                          Attribution: {rec.resource.attribution || 'User Upload'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {matchingEntry && (
                          <button
                            type="button"
                            onClick={() => setDetailsEntry(matchingEntry)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateVerification(rec.id, 'verified_academic', 'Approved for P6 Histology Lab')
                          }
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve to Histology</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateVerification(rec.id, 'rejected', 'Rejected in review')}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Import History & Failed Imports Log */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span>Import History &amp; Diagnostics Log ({hubState.importHistory.length})</span>
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Tracks recently imported files, successful URL/embed connectors, pending reviews, WSI external references, and CORS-blocked attempts.
                </p>
              </div>
              {hubState.importHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHubState(clearImportHistory());
                    setToastNotice('Cleared import history log.');
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  Clear Log
                </button>
              )}
            </div>

            {hubState.importHistory.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                No import pipeline events recorded yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {hubState.importHistory.map((h) => (
                  <div
                    key={h.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {new Date(h.timestamp).toLocaleString()} · {h.stage} · {ACQUISITION_METHOD_LABELS[h.acquisitionMethod]}
                      </p>
                      <p className="font-bold text-slate-900 dark:text-white truncate">{h.title}</p>
                      <p className="text-slate-600 dark:text-slate-400">{h.message}</p>
                      {h.errorDetail && (
                        <p className="text-rose-700 dark:text-rose-300 font-medium">{h.errorDetail}</p>
                      )}
                    </div>
                    <span
                      className={`font-semibold whitespace-nowrap shrink-0 ${
                        h.status === 'success'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : h.status === 'pending_review' || h.status === 'blocked_cors' || h.status === 'wsi_external_only'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {h.status.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ======================= TAB 4: SAVED & IMPORTED ======================= */}
      {activeTab === 'saved' && (
        <div className="space-y-5">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Saved References &amp; Imported Resources
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Manage citations, imported PDFs, visual plates, and attached B.Pharm curriculum contexts.
                </p>
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                {hubState.savedRecords.length} tracked · {books.length} local PDFs · {visuals.length} visuals
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={savedSearch}
                onChange={(e) => setSavedSearch(e.target.value)}
                placeholder="Search saved titles, sources, or linked structures..."
                className="min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white"
              />
              <select
                aria-label="Filter saved status"
                value={savedStatusFilter}
                onChange={(e) => setSavedStatusFilter(e.target.value as 'all' | ImportStatus)}
                className="min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white"
              >
                <option value="all">All Statuses</option>
                <option value="imported">Imported in PharmaLab</option>
                <option value="saved_reference">Saved References</option>
                <option value="unavailable">Direct Fetch Restricted</option>
                <option value="failed">Import Failed</option>
              </select>
              <select
                aria-label="Filter saved resource type"
                value={savedTypeFilter}
                onChange={(e) => setSavedTypeFilter(e.target.value as 'all' | ResourceType)}
                className="min-h-[40px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white"
              >
                <option value="all">All Resource Types</option>
                {ALL_RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {RESOURCE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {activeContext && (
            <Academic3DContentPanel
              compact
              departmentId={
                activeContext.departmentId
                  ? mapWorkspaceDeptToBPharmDept(activeContext.departmentId)
                  : 'anatomy'
              }
              topicId={
                activeContext.kind === 'topic' && activeContext.id.startsWith('study_topic:')
                  ? activeContext.id.replace('study_topic:', '')
                  : undefined
              }
              topicTitle={activeContext.label}
              structureId={activeContext.structureId}
              defaultSearchQuery={activeContext.label}
              title={`3D Scientific Models for ${activeContext.label}`}
              subtitle="Models linked directly to your active study context"
            />
          )}

          {filteredSavedRecords.length === 0 ? (
            <div className="py-12 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-3">
              <Bookmark className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {hubState.savedRecords.length === 0
                  ? 'No saved or imported scientific resources yet'
                  : 'No saved items match your current filter'}
              </p>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Use Discover or Visual Discovery to find textbooks, articles, or illustrations, then save citations or import them locally.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('discover')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>Go to Discover</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSavedRecords.map((rec) => {
                const statusMeta = IMPORT_STATUS_META[rec.status] || IMPORT_STATUS_META.saved_reference;
                const StatusIcon = statusMeta.icon;
                const safeUrl = sanitizeHttpUrl(rec.resource.sourceUrl);
                const linkedBook = rec.linkedBookId
                  ? books.find((b) => b.id === rec.linkedBookId)
                  : undefined;
                const linkedVisual = rec.linkedVisualId
                  ? visuals.find((v) => v.id === rec.linkedVisualId)
                  : undefined;

                return (
                  <article
                    key={rec.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <p className="font-semibold text-slate-600 dark:text-slate-400">
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {rec.resource.providerName}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{RESOURCE_TYPE_LABELS[rec.resource.resourceType]}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{rec.resource.publicationDate}</span>
                      </p>

                      <span className={`inline-flex items-center gap-1 font-semibold ${statusMeta.toneClass}`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{statusMeta.label}</span>
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      {rec.resource.title}
                    </h3>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatAuthorsLine(rec.resource.authors)} · {rec.resource.journalOrPublisher}
                    </p>

                    {rec.importNote && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2">
                        Note: {rec.importNote}
                      </p>
                    )}

                    {rec.lastError && (
                      <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                        {rec.lastError}
                      </p>
                    )}

                    {/* Attached Academic Contexts */}
                    {(rec.linkedContexts.length > 0 || rec.linkedTopics.length > 0) && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-600 dark:text-slate-400">
                          Linked Topics:
                        </span>
                        {rec.linkedContexts.map((ctx) => (
                          <button
                            key={ctx.id}
                            type="button"
                            onClick={() => {
                              if (ctx.structureId) {
                                navigateToModule('anatomy', 'explorer', { structureId: ctx.structureId });
                              } else if (ctx.moduleId) {
                                navigateToModule(ctx.moduleId, ctx.tab || null);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold hover:underline"
                          >
                            {ctx.label}
                          </button>
                        ))}
                        {rec.linkedTopics
                          .filter((t) => !rec.linkedContexts.some((c) => c.label === t))
                          .map((t) => (
                            <span
                              key={t}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                            >
                              {t}
                            </span>
                          ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-2">
                        {linkedBook && (
                          <button
                            type="button"
                            onClick={() => openKnowledgeLibrary({ bookId: linkedBook.id })}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Library className="w-3.5 h-3.5" />
                            <span>Read in PDF Library</span>
                          </button>
                        )}
                        {linkedVisual && (
                          <button
                            type="button"
                            onClick={() => openVisualLibrary({ visualId: linkedVisual.id })}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Images className="w-3.5 h-3.5" />
                            <span>Inspect in Visual Library</span>
                          </button>
                        )}
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Original Source</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setImportTarget(rec.resource)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Edit Links / Import</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {(linkedBook || linkedVisual) && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteSavedRecord(rec, true)}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Asset</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteSavedRecord(rec, false)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove Entry</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Visual Preview-Before-Import Modal */}
      {visualPreviewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Visual preview before import"
          onClick={() => setVisualPreviewItem(null)}
        >
          <div
            className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {visualPreviewItem.providerName} · {visualPreviewItem.license}
                </p>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                  {visualPreviewItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVisualPreviewItem(null)}
                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close visual preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 max-h-[55vh] flex items-center justify-center p-4 border-b border-slate-200 dark:border-slate-800">
              <img
                src={visualPreviewItem.imageUrl || visualPreviewItem.previewUrl}
                alt={visualPreviewItem.title}
                className="max-h-[48vh] max-w-full object-contain"
              />
            </div>

            <div className="p-5 space-y-3 text-xs sm:text-sm">
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {visualPreviewItem.summary}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Attribution: {visualPreviewItem.attribution || formatAuthorsLine(visualPreviewItem.authors)}
                {visualPreviewItem.width && visualPreviewItem.height
                  ? ` · ${visualPreviewItem.width}×${visualPreviewItem.height} px`
                  : ''}
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                {sanitizeHttpUrl(visualPreviewItem.sourceUrl) && (
                  <a
                    href={sanitizeHttpUrl(visualPreviewItem.sourceUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Source Page</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = visualPreviewItem;
                    setVisualPreviewItem(null);
                    setImportTarget(target);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Review &amp; Import to Visual Library</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Import Review Modal */}
      {importTarget && (
        <ResourceImportModal
          item={importTarget}
          initialContexts={activeContext ? [activeContext] : []}
          existingBooks={books}
          existingVisuals={visuals}
          savedRecords={hubState.savedRecords}
          onClose={() => setImportTarget(null)}
          onOpenExistingBook={(bookId) => {
            setImportTarget(null);
            openKnowledgeLibrary({ bookId });
          }}
          onOpenExistingVisual={(visualId) => {
            setImportTarget(null);
            openVisualLibrary({ visualId });
          }}
          onCompleted={async (res) => {
            setImportTarget(null);
            setToastNotice(res.message);
            await refreshLocalLibraries();
          }}
        />
      )}

      {/* Detailed Unified Resource Drawer */}
      <ResourceDetailsDrawer
        entry={detailsEntry}
        onClose={() => setDetailsEntry(null)}
        onUpdateVerification={(recordId, status, note) => handleUpdateVerification(recordId, status, note)}
        onOpenBook={(bookId) => {
          setDetailsEntry(null);
          openKnowledgeLibrary({ bookId });
        }}
        onOpenVisual={(visualId) => {
          setDetailsEntry(null);
          openVisualLibrary({ visualId });
        }}
        onOpen3D={(assetId) => {
          setDetailsEntry(null);
          openAsset3DEngine({ assetId });
        }}
        onOpenHistology={(specimenId) => {
          setDetailsEntry(null);
          openHistologyLab({ specimenId });
        }}
      />
    </div>
  );
}
