import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Box,
  CheckCircle2,
  Database,
  ExternalLink,
  Images,
  Microscope,
  ShieldAlert,
  ShieldCheck,
  Video,
  X,
  XCircle
} from 'lucide-react';
import { DEPARTMENT_LABELS } from '../visual-library/types';
import { getDatasetAssetById } from './resourceAssetDb';
import {
  StoredDatasetAsset,
  UnifiedResourceEntry,
  VerificationStatus
} from './types';
import {
  ACQUISITION_METHOD_LABELS,
  formatAuthorsLine,
  isAllowedEmbedIframeUrl,
  LICENSE_STATUS_LABELS,
  RESOURCE_TYPE_LABELS,
  sanitizeHttpUrl,
  UNIVERSAL_CATEGORY_LABEL_BY_ID,
  VERIFICATION_STATUS_LABELS
} from './utils';

interface ResourceDetailsDrawerProps {
  entry: UnifiedResourceEntry | null;
  onClose: () => void;
  onUpdateVerification?: (
    savedRecordId: string,
    nextStatus: VerificationStatus,
    reviewNote?: string
  ) => void;
  onOpenBook?: (bookId: string) => void;
  onOpenVisual?: (visualId: string) => void;
  onOpen3D?: (assetId: string) => void;
  onOpenHistology?: (specimenId: string) => void;
}

const STORAGE_LABELS: Record<UnifiedResourceEntry['storageLocation'], string> = {
  visual_library_idb: 'Visual Library (IndexedDB)',
  knowledge_library_idb: 'PDF Knowledge Library (IndexedDB)',
  assets_3d_idb: '3D Asset Engine (IndexedDB)',
  resource_hub_idb: 'Resource Hub Datasets (IndexedDB)',
  external_url: 'External Source Link',
  external_embed: 'Official Iframe Embed Player'
};

export default function ResourceDetailsDrawer({
  entry,
  onClose,
  onUpdateVerification,
  onOpenBook,
  onOpenVisual,
  onOpen3D,
  onOpenHistology
}: ResourceDetailsDrawerProps) {
  const [datasetDetail, setDatasetDetail] = useState<StoredDatasetAsset | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setDatasetDetail(null);
    if (entry?.linkedDatasetId) {
      getDatasetAssetById(entry.linkedDatasetId)
        .then((ds) => setDatasetDetail(ds))
        .catch(() => setDatasetDetail(null));
    }
  }, [entry?.id, entry?.linkedDatasetId]);

  if (!entry) return null;

  const safeSourceUrl = sanitizeHttpUrl(entry.sourceUrl);
  const safeEmbedUrl =
    entry.embedUrl && isAllowedEmbedIframeUrl(entry.embedUrl) ? entry.embedUrl : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Resource details"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
              {UNIVERSAL_CATEGORY_LABEL_BY_ID[entry.universalCategory]} · {RESOURCE_TYPE_LABELS[entry.resourceType]}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
              {entry.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {entry.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center justify-center shrink-0"
            aria-label="Close resource details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Embedded Video Player */}
          {safeEmbedUrl && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Video className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Embedded Video Stream</span>
              </p>
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                <iframe
                  src={safeEmbedUrl}
                  title={entry.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {/* Image / Histology Preview */}
          {!safeEmbedUrl && entry.previewImageUrl && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-center max-h-72 overflow-hidden">
              {imgFailed ? (
                <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1">
                  <Images className="w-6 h-6 mx-auto text-slate-400" />
                  <p>Remote image preview unavailable; inspect inside Visual Library or Source link.</p>
                </div>
              ) : (
                <img
                  src={entry.previewImageUrl}
                  alt={entry.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="max-h-64 max-w-full object-contain"
                />
              )}
            </div>
          )}

          {/* Dataset / Annotations Table */}
          {datasetDetail && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Stored Dataset: {datasetDetail.fileName}</span>
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {datasetDetail.rowCount ?? 0} rows
                </span>
              </div>

              {datasetDetail.headers && datasetDetail.previewRows && datasetDetail.previewRows.length > 0 && (
                <div className="overflow-x-auto max-h-56 border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        {datasetDetail.headers.map((h) => (
                          <th key={h} className="px-2.5 py-1.5 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {datasetDetail.previewRows.map((r, idx) => (
                        <tr key={idx}>
                          {datasetDetail.headers!.map((h) => (
                            <td key={h} className="px-2.5 py-1.5 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {r[h] ?? ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {datasetDetail.parsedAnnotations && datasetDetail.parsedAnnotations.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Parsed Annotations ({datasetDetail.parsedAnnotations.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {datasetDetail.parsedAnnotations.slice(0, 8).map((a) => (
                      <div key={a.id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                        <p className="font-bold text-slate-900 dark:text-white">{a.label}</p>
                        {a.definition && <p className="text-slate-500 dark:text-slate-400 line-clamp-2">{a.definition}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {entry.description}
          </p>

          {/* Scientific Governance Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Acquisition Method</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {ACQUISITION_METHOD_LABELS[entry.acquisitionMethod]}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Storage Location</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {STORAGE_LABELS[entry.storageLocation]}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Verification Status</p>
              <p
                className={`font-semibold mt-0.5 inline-flex items-center gap-1 ${
                  entry.verificationStatus === 'verified_academic'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : entry.verificationStatus === 'pending_review'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {entry.verificationStatus === 'verified_academic' ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5" />
                )}
                <span>{VERIFICATION_STATUS_LABELS[entry.verificationStatus]}</span>
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">License &amp; Copyright Status</p>
              <p
                className={`font-semibold mt-0.5 ${
                  entry.licenseStatus === 'license_unverified'
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {entry.license} ({LICENSE_STATUS_LABELS[entry.licenseStatus]})
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-slate-500 dark:text-slate-400">Attribution &amp; Creators</p>
              <p className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                {entry.attribution} · {formatAuthorsLine(entry.authors)}
              </p>
            </div>
            {(entry.width || entry.pageCount || entry.modelFormat || entry.byteSize) && (
              <div className="sm:col-span-2 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                {entry.width && entry.height ? `Dimensions: ${entry.width}×${entry.height} px · ` : ''}
                {entry.pageCount ? `Pages: ${entry.pageCount} · ` : ''}
                {entry.modelFormat ? `Format: ${entry.modelFormat.toUpperCase()} · ` : ''}
                {entry.byteSize ? `Size: ${(entry.byteSize / 1024).toFixed(1)} KB` : ''}
              </div>
            )}
          </div>

          {/* Assigned Departments */}
          {entry.departments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-400">Departments:</span>
              {entry.departments.map((d) => (
                <span
                  key={d}
                  className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                >
                  {DEPARTMENT_LABELS[d] || d}
                </span>
              ))}
            </div>
          )}

          {/* Histology Verification Review Actions (for Pending Review / User Uploaded items) */}
          {entry.savedRecordId && onUpdateVerification && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-bold text-slate-900 dark:text-white">
                  Academic &amp; Histology Slide Verification Controls
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Verify source integrity &amp; licensing before promoting slides into P6 Histology Learning Mode.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {entry.verificationStatus !== 'verified_academic' && (
                  <button
                    type="button"
                    onClick={() => onUpdateVerification(entry.savedRecordId!, 'verified_academic')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve / Mark Verified</span>
                  </button>
                )}
                {entry.verificationStatus !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => onUpdateVerification(entry.savedRecordId!, 'rejected')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Action Launchers */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            {entry.linkedBookId && onOpenBook && (
              <button
                type="button"
                onClick={() => onOpenBook(entry.linkedBookId!)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                <span>Open in PDF Library</span>
              </button>
            )}
            {entry.linkedVisualId && onOpenVisual && (
              <button
                type="button"
                onClick={() => onOpenVisual(entry.linkedVisualId!)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Images className="w-4 h-4" />
                <span>Inspect in Visual Library</span>
              </button>
            )}
            {entry.universalCategory === 'microscopy_histology' &&
              entry.linkedVisualId &&
              entry.verificationStatus === 'verified_academic' &&
              onOpenHistology && (
                <button
                  type="button"
                  onClick={() => onOpenHistology(`custom_${entry.linkedVisualId}`)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Microscope className="w-4 h-4" />
                  <span>Open in Virtual Microscope</span>
                </button>
              )}
            {entry.linkedAsset3dId && onOpen3D && (
              <button
                type="button"
                onClick={() => onOpen3D(entry.linkedAsset3dId!)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Box className="w-4 h-4" />
                <span>Inspect in 3D Engine</span>
              </button>
            )}
            {safeSourceUrl && (
              <a
                href={safeSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Original Source</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
