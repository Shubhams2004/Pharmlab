import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Globe,
  Link2,
  Loader2,
  Microscope,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Video
} from 'lucide-react';
import { Asset3DCategory, Asset3DItem, BPharmDepartmentId, formatBytes } from '../assets-3d/types';
import { HISTOLOGY_SYSTEM_META } from '../histology/expandedHistologyCatalog';
import { HistologySystemId } from '../histology/types';
import { BookDepartmentTag, DocumentCategory, LibraryBookMeta, ProcessingProgress } from '../knowledge-library/types';
import { CATEGORY_LABELS, DEPARTMENT_LABELS, DepartmentId, VisualCategory, VisualMediaItem } from '../visual-library/types';
import { resolveUrlToScientificResource, UrlResolutionResult } from './providers/urlMetadataResolver';
import { detectDuplicateResource } from './resourceHubStorage';
import {
  attemptRemotePdfImport,
  importDatasetOrAnnotationFile,
  importLocalImageFileToLibrary,
  importLocalPdfForResource,
  importModel3DResource,
  importVisualResourceToLibrary,
  saveExternalLinkOrConnectResource,
  saveVideoEmbedResource,
  validateLocalUploadExtension
} from './resourceImporter';
import {
  AcademicContextRef,
  DatasetPreview,
  SavedResourceRecord,
  ScientificResourceItem,
  StoredDatasetAsset
} from './types';
import {
  buildDatasetPreviewFromFileOrText,
  extractAnnotationsFromJsonText,
  getExtensionFromPath,
  isAllowedEmbedIframeUrl
} from './utils';

interface UniversalImportPanelProps {
  activeContext?: AcademicContextRef | null;
  initialResourceType?: string | null;
  existingBooks: LibraryBookMeta[];
  existingVisuals: VisualMediaItem[];
  existingAssets3d: Asset3DItem[];
  existingDatasets: StoredDatasetAsset[];
  savedRecords: SavedResourceRecord[];
  onCompleted: (summary: { message: string; record?: SavedResourceRecord }) => void;
}

const ALL_DEPARTMENTS: DepartmentId[] = [
  'anatomy',
  'inorganic',
  'general_pharmacy',
  'pharmacognosy',
  'psychology',
  'python'
];

const QUICK_URL_EXAMPLES = [
  { label: 'Wikimedia Histology', value: 'https://commons.wikimedia.org/wiki/File:Human_liver_histology.jpg' },
  { label: 'Crossref DOI', value: '10.1038/s41586-020-2649-2' },
  { label: 'YouTube Video Embed', value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  { label: 'Histology Guide', value: 'https://histologyguide.org/slidebox/slidebox.html' }
];

function mapWorkspaceDeptToBPharm(dept: DepartmentId): BPharmDepartmentId {
  if (dept === 'general_pharmacy') return 'pharmaceutics';
  if (dept === 'inorganic') return 'pharmaceutical_chemistry';
  if (dept === 'anatomy') return 'anatomy';
  if (dept === 'pharmacognosy') return 'pharmacognosy';
  if (dept === 'python') return 'python';
  return 'pharmaceutics';
}

export default function UniversalImportPanel({
  activeContext,
  initialResourceType,
  existingBooks,
  existingVisuals,
  existingAssets3d,
  existingDatasets,
  savedRecords,
  onCompleted
}: UniversalImportPanelProps) {
  const [intakeMode, setIntakeMode] = useState<'url' | 'upload'>('url');

  // URL Intake state
  const [urlInput, setUrlInput] = useState('');
  const [resolvingUrl, setResolvingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [resolvedUrlResult, setResolvedUrlResult] = useState<UrlResolutionResult | null>(null);

  // Local Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [detectedFileKind, setDetectedFileKind] = useState<
    'pdf' | 'image' | 'model_3d' | 'dataset' | null
  >(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<{ width?: number; height?: number }>({});
  const [datasetPreview, setDatasetPreview] = useState<DatasetPreview | null>(null);
  const [rawDatasetText, setRawDatasetText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Common Form & Pipeline Assignment State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creator, setCreator] = useState('');
  const [license, setLicense] = useState('');
  const [departments, setDepartments] = useState<DepartmentId[]>(
    activeContext?.departmentId ? [activeContext.departmentId] : ['anatomy']
  );
  const [topicsInput, setTopicsInput] = useState(
    activeContext?.label ? activeContext.label : ''
  );
  const [practicalNote, setPracticalNote] = useState('');

  // Type-specific destinations
  const [pdfCategory, setPdfCategory] = useState<DocumentCategory>('textbook');
  const [visualCategory, setVisualCategory] = useState<VisualCategory>(
    initialResourceType === 'histology_image' ? 'microscopy' : 'anatomy'
  );
  const [submitHistologyReview, setSubmitHistologyReview] = useState<boolean>(
    initialResourceType === 'histology_image'
  );
  const [histologySystemId, setHistologySystemId] = useState<HistologySystemId>('digestive');
  const [model3dCategory, setModel3dCategory] = useState<Asset3DCategory>('anatomy');
  const [annotationJsonFileText, setAnnotationJsonFileText] = useState<string>('');
  const [parsedCompanionAnnotations, setParsedCompanionAnnotations] = useState<
    NonNullable<DatasetPreview['parsedAnnotations']>
  >([]);

  const [submitting, setSubmitting] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<ProcessingProgress | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pipelineLog, setPipelineLog] = useState<string[]>([]);

  const duplicateCheck = useMemo(() => {
    const candidateItem: ScientificResourceItem | null =
      intakeMode === 'url' && resolvedUrlResult
        ? { ...resolvedUrlResult.item, title: title.trim() || resolvedUrlResult.item.title }
        : selectedFile
          ? {
              id: `local_dup_probe_${selectedFile.name}`,
              providerId: 'direct_url_upload',
              providerName: 'Local Upload',
              title: title.trim() || selectedFile.name.replace(/\.[^.]+$/, ''),
              resourceType: 'educational_material',
              authors: [],
              journalOrPublisher: 'Local Upload',
              publicationDate: '',
              year: null,
              summary: '',
              sourceUrl: '',
              license: 'License Unverified',
              isOpenAccess: false,
              isPermissiveLicense: false,
              accessType: 'local_upload',
              canDirectImportVisual: false,
              canAttemptDirectPdfImport: false,
              identifiers: {},
              topics: [],
              suggestedCategory: 'anatomy',
              suggestedDepartments: departments,
              relevanceScore: 50
            }
          : null;

    if (!candidateItem) return { isDuplicate: false };
    return detectDuplicateResource(
      candidateItem,
      existingBooks,
      existingVisuals,
      savedRecords,
      existingAssets3d,
      existingDatasets
    );
  }, [
    intakeMode,
    resolvedUrlResult,
    selectedFile,
    title,
    departments,
    existingBooks,
    existingVisuals,
    savedRecords,
    existingAssets3d,
    existingDatasets
  ]);

  const toggleDept = (dept: DepartmentId) => {
    setDepartments((prev) =>
      prev.includes(dept) ? (prev.length > 1 ? prev.filter((d) => d !== dept) : prev) : [...prev, dept]
    );
  };

  const handleAnalyzeUrl = async (overrideUrl?: string) => {
    const raw = (overrideUrl ?? urlInput).trim();
    if (!raw) return;
    setUrlError(null);
    setSubmitError(null);
    setResolvingUrl(true);
    setResolvedUrlResult(null);
    setPipelineLog(['1. Analyzing URL / Academic Identifier...']);
    try {
      const resolved = await resolveUrlToScientificResource(raw);
      setResolvedUrlResult(resolved);
      setTitle(resolved.item.title);
      setDescription(resolved.item.summary);
      setCreator(resolved.item.authors.join(', '));
      setLicense(resolved.item.license);
      if (resolved.item.suggestedDepartments.length > 0 && !activeContext?.departmentId) {
        setDepartments(resolved.item.suggestedDepartments);
      }
      if (resolved.item.suggestedCategory) {
        setVisualCategory(resolved.item.suggestedCategory);
        if (resolved.item.suggestedCategory === 'microscopy') {
          setSubmitHistologyReview(true);
        }
      }
      if (resolved.datasetPreview) {
        setDatasetPreview(resolved.datasetPreview);
        setRawDatasetText(resolved.fetchedRawText || '');
      } else {
        setDatasetPreview(null);
      }
      setPipelineLog([
        `1. Detected: ${resolved.detectedKindLabel}`,
        `2. Validated scheme & format (${resolved.universalCategory.replace(/_/g, ' ')})`,
        ...resolved.resolvedSteps.map((s, idx) => `${idx + 3}. ${s}`)
      ]);
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Unable to resolve URL.');
      setPipelineLog([]);
    } finally {
      setResolvingUrl(false);
    }
  };

  const handleLocalFileChange = async (file: File | null) => {
    setFileError(null);
    setSubmitError(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }
    setImageDims({});
    setDatasetPreview(null);
    setRawDatasetText('');
    setSelectedFile(null);
    setDetectedFileKind(null);

    if (!file) return;
    const validation = validateLocalUploadExtension(file);
    if (!validation.supported || validation.kind === 'wsi' || validation.kind === 'unsupported') {
      setFileError(validation.reason || 'Unsupported file type.');
      return;
    }

    setSelectedFile(file);
    setDetectedFileKind(validation.kind);
    const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    setTitle(cleanName);
    setLicense('License Unverified');

    const logs = [
      `1. Detected local file type: ${validation.kind.toUpperCase()} (${formatBytes(file.size)})`,
      `2. Format & extension verified (${getExtensionFromPath(file.name).toUpperCase()})`
    ];

    if (validation.kind === 'image') {
      const objUrl = URL.createObjectURL(file);
      setImagePreviewUrl(objUrl);
      const img = new Image();
      img.onload = () => {
        setImageDims({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.src = objUrl;
      if (/histolog|stain|smear|slide|tissue|microscop|liver|kidney|stomach|trachea/i.test(file.name)) {
        setVisualCategory('microscopy');
        setSubmitHistologyReview(true);
      }
      logs.push('3. Native image dimensions preserved (no lossy downscaling)');
    } else if (validation.kind === 'dataset') {
      const text = await file.text();
      setRawDatasetText(text);
      const preview = buildDatasetPreviewFromFileOrText(file.name, text, file.size);
      setDatasetPreview(preview);
      setDescription(
        preview.jsonSummary ||
          `CSV table with ${preview.rowCount ?? 0} rows and ${preview.headers?.length ?? 0} columns.`
      );
      logs.push(`3. Parsed ${preview.format.toUpperCase()} structure cleanly`);
    } else if (validation.kind === 'model_3d') {
      logs.push('3. Verified 3D geometry container ready for Asset3D IndexedDB');
    } else if (validation.kind === 'pdf') {
      logs.push('3. Ready for PDF page-by-page full-text extraction');
    }

    setPipelineLog(logs);
  };

  const handleCompanionAnnotationsUpload = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    const parsed = extractAnnotationsFromJsonText(text);
    setAnnotationJsonFileText(file.name);
    setParsedCompanionAnnotations(parsed.annotations);
  };

  const parsedTopics = useMemo(
    () =>
      topicsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [topicsInput]
  );

  const buildContexts = (): AcademicContextRef[] => {
    const out: AcademicContextRef[] = activeContext ? [activeContext] : [];
    for (const d of departments) {
      out.push({
        id: `dept:${d}`,
        kind: 'department',
        label: DEPARTMENT_LABELS[d],
        departmentId: d,
        moduleId: d
      });
    }
    const dedup = new Map<string, AcademicContextRef>();
    for (const c of out) dedup.set(c.id, c);
    return Array.from(dedup.values());
  };

  const handleCommitImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    const contexts = buildContexts();
    const effectiveLicense = license.trim() || 'License Unverified';

    try {
      if (intakeMode === 'url') {
        if (!resolvedUrlResult) {
          throw new Error('Resolve a URL, DOI, PMID, or video link first.');
        }

        const editedItem: ScientificResourceItem = {
          ...resolvedUrlResult.item,
          title: title.trim() || resolvedUrlResult.item.title,
          summary: description.trim() || resolvedUrlResult.item.summary,
          authors: creator.trim() ? creator.split(',').map((s) => s.trim()).filter(Boolean) : resolvedUrlResult.item.authors,
          license: effectiveLicense
        };

        // Case A: Embeddable Video
        if (resolvedUrlResult.recommendedMethod === 'embed' && editedItem.embedUrl) {
          const record = saveVideoEmbedResource({
            item: editedItem,
            rawVideoUrl: editedItem.sourceUrl,
            contexts,
            topics: parsedTopics,
            note: practicalNote.trim() || undefined
          });
          onCompleted({
            message: `Embedded video "${editedItem.title}" into Unified Resource Hub.`,
            record
          });
          return;
        }

        // Case B: CORS Image available or Wikimedia
        if (
          resolvedUrlResult.recommendedMethod === 'import' &&
          resolvedUrlResult.universalCategory !== 'models_3d' &&
          resolvedUrlResult.universalCategory !== 'datasets' &&
          (editedItem.canDirectImportVisual || resolvedUrlResult.fetchedBlob)
        ) {
          const { visual, record } = await importVisualResourceToLibrary(editedItem, {
            title: editedItem.title,
            category: visualCategory,
            departments,
            contexts,
            topics: parsedTopics,
            note: practicalNote.trim() || undefined,
            submitForHistologyReview:
              visualCategory === 'microscopy' ? submitHistologyReview : false,
            histologySystemId:
              visualCategory === 'microscopy' ? histologySystemId : undefined,
            annotations: parsedCompanionAnnotations
          });
          onCompleted({
            message: submitHistologyReview
              ? `Imported "${visual.title}" into Pending Histology Review Queue.`
              : `Imported visual "${visual.title}" into Visual Library.`,
            record
          });
          return;
        }

        // Case C: CORS 3D Model URL
        if (
          resolvedUrlResult.universalCategory === 'models_3d' &&
          resolvedUrlResult.fetchedArrayBuffer
        ) {
          const urlFileName =
            editedItem.sourceUrl.split('/').pop()?.split('?')[0] || 'remote_model.glb';
          const { asset, record } = await importModel3DResource({
            arrayBuffer: resolvedUrlResult.fetchedArrayBuffer,
            fileName: urlFileName,
            overrides: {
              title: editedItem.title,
              description: editedItem.summary,
              category: model3dCategory,
              departments: departments.map(mapWorkspaceDeptToBPharm),
              contexts,
              topics: parsedTopics,
              creator: creator.trim() || 'Remote Contributor',
              license: effectiveLicense,
              sourceName: editedItem.providerName,
              sourceUrl: editedItem.sourceUrl,
              note: practicalNote.trim() || undefined
            }
          });
          onCompleted({
            message: `Imported 3D model "${asset.name}" into 3D Asset Engine.`,
            record
          });
          return;
        }

        // Case D: CORS Dataset URL
        if (
          resolvedUrlResult.universalCategory === 'datasets' &&
          resolvedUrlResult.fetchedRawText
        ) {
          const dsFileName =
            editedItem.sourceUrl.split('/').pop()?.split('?')[0] || 'remote_dataset.csv';
          const { dataset, record } = await importDatasetOrAnnotationFile({
            fileName: dsFileName,
            rawText: resolvedUrlResult.fetchedRawText,
            byteSize: editedItem.byteSize || resolvedUrlResult.fetchedRawText.length,
            isUrlImport: true,
            overrides: {
              title: editedItem.title,
              description: editedItem.summary,
              departments,
              contexts,
              topics: parsedTopics,
              creator: creator.trim() || editedItem.providerName,
              license: effectiveLicense,
              sourceName: editedItem.providerName,
              sourceUrl: editedItem.sourceUrl,
              note: practicalNote.trim() || undefined
            }
          });
          onCompleted({
            message: `Imported ${dataset.format.toUpperCase()} dataset "${dataset.title}".`,
            record
          });
          return;
        }

        // Case E: Remote PDF attempt (graceful CORS fallback notice)
        if (editedItem.canAttemptDirectPdfImport && resolvedUrlResult.universalCategory === 'books_pdfs') {
          try {
            const { meta, record } = await attemptRemotePdfImport(
              editedItem,
              {
                title: editedItem.title,
                category: pdfCategory,
                department: (departments[0] as BookDepartmentTag) || 'all',
                contexts,
                topics: parsedTopics,
                note: practicalNote.trim() || undefined
              },
              setPdfProgress
            );
            onCompleted({
              message: `Downloaded & indexed PDF "${meta.title}" (${meta.pageCount} pages).`,
              record
            });
            return;
          } catch {
            // Save as external link cleanly when CORS blocks direct PDF binary download
            const linkRecord = saveExternalLinkOrConnectResource({
              item: editedItem,
              acquisitionMethod: 'link',
              universalCategory: resolvedUrlResult.universalCategory,
              contexts,
              topics: parsedTopics,
              note:
                practicalNote.trim() ||
                'Saved as external link (remote PDF server blocked direct browser CORS fetch).'
            });
            onCompleted({
              message: `Remote PDF blocked browser CORS fetch — saved "${editedItem.title}" safely as an External Reference Link.`,
              record: linkRecord
            });
            return;
          }
        }

        // Case F: Safe External Link / Portal Connect / WSI Reference
        const linkRecord = saveExternalLinkOrConnectResource({
          item: editedItem,
          acquisitionMethod: editedItem.accessType === 'external_portal' ? 'connect' : 'link',
          universalCategory: resolvedUrlResult.universalCategory,
          contexts,
          topics: parsedTopics,
          note: practicalNote.trim() || undefined
        });
        onCompleted({
          message: `Saved "${editedItem.title}" to Resource Hub (${resolvedUrlResult.universalCategory.replace(/_/g, ' ')}).`,
          record: linkRecord
        });
        return;
      }

      // ================= LOCAL UPLOAD PATH =================
      if (!selectedFile || !detectedFileKind) {
        throw new Error('Select a local file to upload.');
      }

      if (detectedFileKind === 'pdf') {
        const syntheticItem: ScientificResourceItem = {
          id: `upload_pdf_${Date.now()}`,
          providerId: 'direct_url_upload',
          providerName: 'Local PDF Upload',
          title: title.trim() || selectedFile.name.replace(/\.pdf$/i, ''),
          resourceType: pdfCategory === 'research' ? 'research_paper' : pdfCategory === 'manual' ? 'practical_guide' : 'textbook',
          authors: creator.trim() ? [creator.trim()] : ['Uploaded Document'],
          journalOrPublisher: 'User Upload',
          publicationDate: new Date().toISOString().slice(0, 10),
          year: new Date().getFullYear(),
          summary: description.trim() || `Locally indexed PDF (${selectedFile.name}).`,
          sourceUrl: `https://local.pharmlab/pdf/${encodeURIComponent(selectedFile.name)}`,
          license: effectiveLicense,
          attribution: `${creator.trim() || 'User Upload'} · ${effectiveLicense}`,
          isOpenAccess: false,
          isPermissiveLicense: false,
          accessType: 'local_upload',
          canDirectImportVisual: false,
          canAttemptDirectPdfImport: false,
          identifiers: {},
          topics: parsedTopics,
          suggestedCategory: 'clinical',
          suggestedDepartments: departments,
          relevanceScore: 80
        };
        const { meta, record } = await importLocalPdfForResource(
          selectedFile,
          syntheticItem,
          {
            title: syntheticItem.title,
            category: pdfCategory,
            department: (departments[0] as BookDepartmentTag) || 'all',
            contexts,
            topics: parsedTopics,
            note: practicalNote.trim() || undefined
          },
          setPdfProgress
        );
        onCompleted({
          message: `Indexed local PDF "${meta.title}" (${meta.pageCount} pages) in Knowledge Library.`,
          record
        });
        return;
      }

      if (detectedFileKind === 'image') {
        const { visual, record } = await importLocalImageFileToLibrary(selectedFile, {
          title: title.trim() || selectedFile.name.replace(/\.[^.]+$/, ''),
          description: description.trim(),
          creator,
          license: effectiveLicense,
          overrides: {
            title: title.trim() || selectedFile.name.replace(/\.[^.]+$/, ''),
            category: visualCategory,
            departments,
            contexts,
            topics: parsedTopics,
            note: practicalNote.trim() || undefined,
            submitForHistologyReview:
              visualCategory === 'microscopy' ? submitHistologyReview : false,
            histologySystemId:
              visualCategory === 'microscopy' ? histologySystemId : undefined,
            annotations: parsedCompanionAnnotations
          }
        });
        onCompleted({
          message: submitHistologyReview && visualCategory === 'microscopy'
            ? `Uploaded "${visual.title}" (${visual.width || '?'}×${visual.height || '?'} px) to Histology Pending Review Queue.`
            : `Uploaded "${visual.title}" (${visual.width || '?'}×${visual.height || '?'} px) to Visual Library.`,
          record
        });
        return;
      }

      if (detectedFileKind === 'model_3d') {
        const { asset, record } = await importModel3DResource({
          file: selectedFile,
          fileName: selectedFile.name,
          mimeType: selectedFile.type,
          overrides: {
            title: title.trim() || selectedFile.name.replace(/\.[^.]+$/, ''),
            description: description.trim(),
            category: model3dCategory,
            departments: departments.map(mapWorkspaceDeptToBPharm),
            contexts,
            topics: parsedTopics,
            creator,
            license: effectiveLicense,
            note: practicalNote.trim() || undefined
          }
        });
        onCompleted({
          message: `Uploaded 3D model "${asset.name}" (${asset.format.toUpperCase()}) into 3D Asset Engine.`,
          record
        });
        return;
      }

      if (detectedFileKind === 'dataset') {
        const { dataset, record } = await importDatasetOrAnnotationFile({
          fileName: selectedFile.name,
          rawText: rawDatasetText,
          byteSize: selectedFile.size,
          isUrlImport: false,
          overrides: {
            title: title.trim() || selectedFile.name.replace(/\.[^.]+$/, ''),
            description: description.trim(),
            departments,
            contexts,
            topics: parsedTopics,
            creator,
            license: effectiveLicense,
            note: practicalNote.trim() || undefined
          }
        });
        onCompleted({
          message: `Stored ${dataset.format.toUpperCase()} dataset "${dataset.title}" (${dataset.rowCount ?? 0} records).`,
          record
        });
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setSubmitting(false);
      setPdfProgress(null);
    }
  };

  const licenseUnverified =
    !license.trim() || /unverified|unspecified|unknown|check source/i.test(license);

  return (
    <div className="space-y-5">
      {/* Header & Intake Switcher */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
              10-Step Universal Resource Pipeline · Local IndexedDB &amp; External Connectors
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              Import Scientific Resource or Upload Local Files
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Import DOIs, PubMed/PMC IDs, Wikimedia images, YouTube/Vimeo videos, PDFs, high-resolution histology slides, 3D GLB/GLTF/OBJ models, CSV/JSON datasets, or annotation files.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0 self-start">
            <button
              type="button"
              onClick={() => setIntakeMode('url')}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                intakeMode === 'url'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Import from URL / DOI</span>
            </button>
            <button
              type="button"
              onClick={() => setIntakeMode('upload')}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                intakeMode === 'upload'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Upload Local File</span>
            </button>
          </div>
        </div>

        {/* Step 1A: URL / Identifier Input */}
        {intakeMode === 'url' ? (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAnalyzeUrl();
                    }
                  }}
                  placeholder="Paste URL, DOI (10.xxxx/...), PMID, PMC ID, Wikimedia File URL, YouTube/Vimeo, CSV/JSON/GLB..."
                  className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                disabled={resolvingUrl || !urlInput.trim()}
                onClick={() => void handleAnalyzeUrl()}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {resolvingUrl ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                <span>{resolvingUrl ? 'Detecting & Fetching Metadata...' : 'Detect & Inspect'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Examples:</span>
              {QUICK_URL_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setUrlInput(ex.value);
                    void handleAnalyzeUrl(ex.value);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-slate-700 dark:text-slate-300 font-medium"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            {urlError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{urlError}</span>
              </div>
            )}
          </div>
        ) : (
          /* Step 1B: Local File Picker */
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleLocalFileChange(e.dataTransfer.files?.[0] || null);
              }}
              className="block p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500/60 bg-slate-50 dark:bg-slate-950 text-center cursor-pointer space-y-2 transition-colors"
            >
              <Upload className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedFile
                  ? `${selectedFile.name} · ${formatBytes(selectedFile.size)}`
                  : 'Drop or click to upload PDF, Image, Histology Micrograph, 3D Model (.glb/.gltf/.obj/.stl), CSV, or JSON'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Supported formats: .pdf · .png .jpg .jpeg .webp · .glb .gltf .obj .stl .pdb .sdf .zip · .csv · .json
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.glb,.gltf,.obj,.stl,.ply,.pdb,.sdf,.mol,.zip,.csv,.json,.svs,.ndpi,.mrxs"
                className="hidden"
                onChange={(e) => void handleLocalFileChange(e.target.files?.[0] || null)}
              />
            </label>

            {fileError && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{fileError}</span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Active Pipeline & Metadata Review Form */}
      {((intakeMode === 'url' && resolvedUrlResult) || (intakeMode === 'upload' && selectedFile && detectedFileKind)) && (
        <form
          onSubmit={handleCommitImport}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5"
        >
          {/* Pipeline trace strip */}
          {pipelineLog.length > 0 && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
                Pipeline Verification Log
              </p>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                {pipelineLog.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* CORS / WSI Notice */}
          {intakeMode === 'url' && resolvedUrlResult?.corsNotice && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{resolvedUrlResult.corsNotice}</span>
            </div>
          )}

          {/* Duplicate Detection Alert */}
          {duplicateCheck.isDuplicate && (
            <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />
              <div>
                <p className="font-bold">Duplicate Detected</p>
                <p>{duplicateCheck.reason}</p>
              </div>
            </div>
          )}

          {/* Live Previews (Image / Embed / CSV / JSON) */}
          {(imagePreviewUrl || resolvedUrlResult?.item.previewUrl || resolvedUrlResult?.item.imageUrl) && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex flex-col sm:flex-row items-center gap-4">
              <div className="w-full sm:w-44 h-36 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={imagePreviewUrl || resolvedUrlResult?.item.previewUrl || resolvedUrlResult?.item.imageUrl}
                  alt={title || 'Resource preview'}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain"
                />
              </div>
              <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 min-w-0">
                <p className="font-bold text-slate-900 dark:text-white">Visual Preview Ready</p>
                <p className="font-mono tabular-nums">
                  Resolution:{' '}
                  {imageDims.width || resolvedUrlResult?.item.width || '?'} ×{' '}
                  {imageDims.height || resolvedUrlResult?.item.height || '?'} px
                </p>
                <p>Original resolution preserved in IndexedDB upon import.</p>
              </div>
            </div>
          )}

          {resolvedUrlResult?.item.embedUrl && isAllowedEmbedIframeUrl(resolvedUrlResult.item.embedUrl) && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Video className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Verified Safe Embed Player Preview</span>
              </p>
              <div className="aspect-video w-full max-w-xl rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                <iframe
                  src={resolvedUrlResult.item.embedUrl}
                  title={title || 'Video embed preview'}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {datasetPreview && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {datasetPreview.format.toUpperCase()} Preview ·{' '}
                    <span className="font-mono tabular-nums">{datasetPreview.rowCount ?? 0} rows</span>
                  </span>
                </span>
              </div>
              {datasetPreview.headers && datasetPreview.previewRows && datasetPreview.previewRows.length > 0 && (
                <div className="overflow-x-auto max-h-48 border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        {datasetPreview.headers.slice(0, 7).map((h) => (
                          <th key={h} className="px-2.5 py-1.5 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {datasetPreview.previewRows.slice(0, 6).map((row, idx) => (
                        <tr key={idx}>
                          {datasetPreview.headers!.slice(0, 7).map((h) => (
                            <td key={h} className="px-2.5 py-1.5 text-slate-600 dark:text-slate-300 font-mono truncate max-w-[160px]">
                              {row[h] ?? ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {datasetPreview.parsedAnnotations && datasetPreview.parsedAnnotations.length > 0 && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  Detected {datasetPreview.parsedAnnotations.length} structured anatomical/microscopy annotations.
                </p>
              )}
            </div>
          )}

          {/* Core Editable Metadata (Strict no-fabrication, flags License Unverified) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Resource Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Author / Creator (leave blank if unknown)
              </label>
              <input
                type="text"
                value={creator}
                onChange={(e) => setCreator(e.target.value)}
                placeholder="Preserve original author or institution"
                className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>License Status</span>
                {licenseUnverified && (
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Flagged: License Unverified
                  </span>
                )}
              </label>
              <input
                type="text"
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                placeholder="e.g. CC BY 4.0 / CC0 / License Unverified"
                className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Description / Scientific Summary
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summary, staining protocol, specimen landmarks, or experimental applicability..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
          </div>

          {/* Type-Specific Destination & Histology Verification Toggle */}
          {(detectedFileKind === 'image' ||
            resolvedUrlResult?.universalCategory === 'images_diagrams' ||
            resolvedUrlResult?.universalCategory === 'microscopy_histology') && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Visual Library Classification
                  </label>
                  <select
                    value={visualCategory}
                    onChange={(e) => {
                      const next = e.target.value as VisualCategory;
                      setVisualCategory(next);
                      if (next === 'microscopy') setSubmitHistologyReview(true);
                    }}
                    className="w-full min-h-[38px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
                  >
                    {(Object.keys(CATEGORY_LABELS) as VisualCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                {visualCategory === 'microscopy' && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Target P6 Histology Organ System
                    </label>
                    <select
                      value={histologySystemId}
                      onChange={(e) => setHistologySystemId(e.target.value as HistologySystemId)}
                      className="w-full min-h-[38px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
                    >
                      {HISTOLOGY_SYSTEM_META.map((sys) => (
                        <option key={sys.id} value={sys.id}>
                          {sys.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {visualCategory === 'microscopy' && (
                <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={submitHistologyReview}
                      onChange={(e) => setSubmitHistologyReview(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600"
                    />
                    <span>
                      <strong>Submit to Histology Slide Review Queue:</strong> Imported microscopy slides enter{' '}
                      <span className="font-mono">Pending Review</span> so an instructor/reviewer can verify tissue identity &amp; license before promoting to the verified P6 Virtual Microscope library.
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 cursor-pointer font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                      <Microscope className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {annotationJsonFileText
                          ? `Annotations Loaded (${parsedCompanionAnnotations.length})`
                          : 'Optional: Attach Annotations (.json)'}
                      </span>
                      <input
                        type="file"
                        accept=".json"
                        className="hidden"
                        onChange={(e) => void handleCompanionAnnotationsUpload(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {(detectedFileKind === 'pdf' || resolvedUrlResult?.universalCategory === 'books_pdfs') && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Document Category (Knowledge Library)
              </label>
              <select
                value={pdfCategory}
                onChange={(e) => setPdfCategory(e.target.value as DocumentCategory)}
                className="w-full sm:max-w-xs min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
              >
                <option value="textbook">Textbook</option>
                <option value="manual">Practical / Lab Manual</option>
                <option value="notes">Lecture Notes</option>
                <option value="research">Research Paper</option>
              </select>
            </div>
          )}

          {(detectedFileKind === 'model_3d' || resolvedUrlResult?.universalCategory === 'models_3d') && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                3D Asset Category
              </label>
              <select
                value={model3dCategory}
                onChange={(e) => setModel3dCategory(e.target.value as Asset3DCategory)}
                className="w-full sm:max-w-xs min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
              >
                <option value="anatomy">Human Anatomy</option>
                <option value="apparatus">Laboratory Apparatus</option>
                <option value="chemistry_molecules">Chemical Molecules</option>
                <option value="pharmacology_targets">Pharmacology Targets</option>
                <option value="botany_pharmacognosy">Pharmacognosy &amp; Botany</option>
                <option value="dosage_form_tooling">Dosage Form Tooling</option>
              </select>
            </div>
          )}

          {/* B.Pharm Department Assignment */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Assign to B.Pharm Departments ({departments.length} selected)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DEPARTMENTS.map((dept) => {
                const active = departments.includes(dept);
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => toggleDept(dept)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {DEPARTMENT_LABELS[dept]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Topics / Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={topicsInput}
                onChange={(e) => setTopicsInput(e.target.value)}
                placeholder="e.g. BP104T, Nephron, Histopathology"
                className="w-full min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Practical / Academic Note (Optional)
              </label>
              <input
                type="text"
                value={practicalNote}
                onChange={(e) => setPracticalNote(e.target.value)}
                placeholder="Usage note for practical manual or revision..."
                className="w-full min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {pdfProgress && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
              <div className="flex justify-between font-mono">
                <span>{pdfProgress.message}</span>
                <span>{pdfProgress.percent}%</span>
              </div>
              <div className="w-full h-1.5 rounded bg-emerald-900/20 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all"
                  style={{ width: `${pdfProgress.percent}%` }}
                />
              </div>
            </div>
          )}

          {submitError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {licenseUnverified ? (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  License Unverified will be visibly preserved on this resource.
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Attribution &amp; license metadata preserved.
                </span>
              )}
            </span>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>
                {submitting
                  ? 'Processing & Saving...'
                  : intakeMode === 'upload'
                    ? 'Store in PharmaLab'
                    : resolvedUrlResult?.recommendedMethod === 'embed'
                      ? 'Save Video Embed'
                      : resolvedUrlResult?.corsFetchPermitted
                        ? 'Import & Store Locally'
                        : 'Save Reference Link'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
