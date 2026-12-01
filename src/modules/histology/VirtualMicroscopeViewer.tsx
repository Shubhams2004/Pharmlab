import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Contrast,
  Crosshair,
  ExternalLink,
  ImageOff,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Ruler,
  Tag,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  DigestiveHistologySpecimen,
  HistologyMicroscopicStructure,
  HistologySecondaryView,
  HistologyStructureLayer
} from './types';

interface VirtualMicroscopeViewerProps {
  specimen: DigestiveHistologySpecimen;
  activeViewId: string;
  onSelectViewId: (viewId: string) => void;
  selectedStructureId: string | null;
  onSelectStructureId: (structureId: string | null) => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  /** When true, specimen name, structure labels, and attribution hints are masked */
  maskIdentity: boolean;
  specimenLabelForSpotting?: string;
  compact?: boolean;
  onPrevSpecimen?: () => void;
  onNextSpecimen?: () => void;
  canGoPrev?: boolean;
  canGoNext?: boolean;
  externalZoom?: number;
  onZoomChange?: (nextZoom: number) => void;
}

type StageBackdrop = 'brightfield' | 'neutral' | 'darkfield';
type LayerFilter = 'all' | HistologyStructureLayer;

const DIGITAL_ZOOM_PRESETS: Array<{ id: string; label: string; zoom: number; title: string }> = [
  { id: 'fit', label: 'Fit', zoom: 1.0, title: 'Fit full plate to viewport (1.0× digital scale)' },
  { id: '1.5x', label: '1.5×', zoom: 1.5, title: '1.5× Digital viewport zoom' },
  { id: '2.5x', label: '2.5×', zoom: 2.5, title: '2.5× Digital viewport zoom' },
  { id: '4x', label: '4.0×', zoom: 4.0, title: '4.0× Digital viewport zoom' },
  { id: '5.5x', label: '5.5×', zoom: 5.5, title: '5.5× Maximum digital detail zoom' }
];

const LAYER_LABELS: Record<LayerFilter, string> = {
  all: 'All Layers',
  epithelium_parenchyma: 'Parenchyma / Epith.',
  stroma_connective: 'Stroma / Conn.',
  vascular_muscular: 'Vascular / Muscle',
  specialized: 'Specialized'
};

function clampZoom(value: number): number {
  return Math.max(0.5, Math.min(6.0, Number(value.toFixed(2))));
}

function clampPan(
  nextPan: { x: number; y: number },
  zoom: number,
  stageEl: HTMLElement | null
): { x: number; y: number } {
  if (zoom <= 1.02) return { x: 0, y: 0 };
  const w = stageEl?.clientWidth || 640;
  const h = stageEl?.clientHeight || 480;
  const maxX = Math.max(160, (w * (zoom - 1)) / 2 + 160);
  const maxY = Math.max(160, (h * (zoom - 1)) / 2 + 160);
  return {
    x: Math.max(-maxX, Math.min(maxX, nextPan.x)),
    y: Math.max(-maxY, Math.min(maxY, nextPan.y))
  };
}

function getTouchDistance(t1: React.Touch | Touch, t2: React.Touch | Touch): number {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

export default function VirtualMicroscopeViewer({
  specimen,
  activeViewId,
  onSelectViewId,
  selectedStructureId,
  onSelectStructureId,
  showLabels,
  onToggleLabels,
  maskIdentity,
  specimenLabelForSpotting = 'Unidentified Specimen',
  compact = false,
  onPrevSpecimen,
  onNextSpecimen,
  canGoPrev = true,
  canGoNext = true,
  externalZoom,
  onZoomChange
}: VirtualMicroscopeViewerProps) {
  const visibleSecondaryViews = useMemo(
    () => (specimen.secondaryViews || []).filter((sv) => (maskIdentity ? !sv.hideInSpotting : true)),
    [specimen.secondaryViews, maskIdentity]
  );

  const activeSecondary: HistologySecondaryView | undefined = useMemo(
    () => visibleSecondaryViews.find((v) => v.id === activeViewId),
    [visibleSecondaryViews, activeViewId]
  );

  const isPrimaryActive = !activeSecondary;
  const activeImageUrl = activeSecondary?.imageUrl || specimen.imageUrl;
  const activeSourceUrl = activeSecondary?.sourceUrl || specimen.sourceUrl;
  const activeStructures: HistologyMicroscopicStructure[] = useMemo(
    () => activeSecondary?.structures || specimen.structures,
    [activeSecondary, specimen.structures]
  );
  const activeWidth = activeSecondary?.width || specimen.width;
  const activeHeight = activeSecondary?.height || specimen.height;
  const activeScaleBar =
    activeSecondary?.hasPrintedScaleBar || (isPrimaryActive ? specimen.hasPrintedScaleBar : undefined);
  const activeOpticalCapture =
    activeSecondary?.opticalMagnificationLabel ||
    (isPrimaryActive ? specimen.opticalMagnificationLabel : undefined);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [backdrop, setBackdrop] = useState<StageBackdrop>('darkfield');
  const [showReticle, setShowReticle] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [layerFilter, setLayerFilter] = useState<LayerFilter>('all');
  const [guidedIdActive, setGuidedIdActive] = useState(false);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number }>({
    w: activeWidth || 1280,
    h: activeHeight || 960
  });
  const [stageDims, setStageDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const touchPinchRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 0,
    startZoom: 1
  });
  const touchPanRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    panX: number;
    panY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, panX: 0, panY: 0, moved: false });
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });

  const updateZoom = useCallback(
    (nextRaw: number, notifyParent = true) => {
      const next = clampZoom(nextRaw);
      setZoom(next);
      setPan((prev) => clampPan(prev, next, stageRef.current));
      if (notifyParent && onZoomChange) {
        onZoomChange(next);
      }
      return next;
    },
    [onZoomChange]
  );

  // If spotting hides an active secondary view (e.g. legend slide), fall back to primary
  useEffect(() => {
    if (activeViewId !== 'primary' && !visibleSecondaryViews.some((v) => v.id === activeViewId)) {
      onSelectViewId('primary');
    }
  }, [activeViewId, visibleSecondaryViews, onSelectViewId]);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setImgLoaded(false);
    setLoadError(false);
    setLayerFilter('all');
    setGuidedIdActive(false);
    setNaturalDims({ w: activeWidth || 1280, h: activeHeight || 960 });
  }, [specimen.id, activeViewId, activeWidth, activeHeight, retryNonce]);

  useEffect(() => {
    if (typeof externalZoom === 'number' && Math.abs(externalZoom - zoom) > 0.02) {
      const clamped = clampZoom(externalZoom);
      setZoom(clamped);
      setPan((prev) => clampPan(prev, clamped, stageRef.current));
    }
  }, [externalZoom, zoom]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const style = window.getComputedStyle(el);
      const padX = parseFloat(style.paddingLeft || '0') + parseFloat(style.paddingRight || '0');
      const padY = parseFloat(style.paddingTop || '0') + parseFloat(style.paddingBottom || '0');
      setStageDims({
        w: Math.max(0, el.clientWidth - padX),
        h: Math.max(0, el.clientHeight - padY)
      });
    };
    measure();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(el);
    }
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isFullscreen, specimen.id, activeViewId, compact]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onWheel = (e: WheelEvent) => {
      if (loadError) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.24 : -0.24;
      setZoom((prevZoom) => {
        const nextZoom = clampZoom(prevZoom + delta);
        setPan((prevPan) => clampPan(prevPan, nextZoom, stage));
        onZoomChange?.(nextZoom);
        return nextZoom;
      });
    };

    const onTouchMoveNative = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };

    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('touchmove', onTouchMoveNative, { passive: false });
    return () => {
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('touchmove', onTouchMoveNative);
    };
  }, [loadError, onZoomChange]);

  const handleReset = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onZoomChange?.(1);
  }, [onZoomChange]);

  useEffect(() => {
    if (compact) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'Escape' && isFullscreen) {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        setIsFullscreen(false);
      } else if (e.key === '+' || e.key === '=') {
        updateZoom(zoom + 0.35);
      } else if (e.key === '-') {
        updateZoom(zoom - 0.35);
      } else if (e.key === '0') {
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compact, isFullscreen, handleReset, updateZoom, zoom]);

  const availableLayerFilters = useMemo(() => {
    const present = new Set<HistologyStructureLayer>();
    for (const st of activeStructures) {
      if (st.layerGroup) present.add(st.layerGroup);
    }
    const order: HistologyStructureLayer[] = [
      'epithelium_parenchyma',
      'stroma_connective',
      'vascular_muscular',
      'specialized'
    ];
    return order.filter((l) => present.has(l));
  }, [activeStructures]);

  const filteredStructures = useMemo(() => {
    if (layerFilter === 'all') return activeStructures;
    return activeStructures.filter((s) => s.layerGroup === layerFilter);
  }, [activeStructures, layerFilter]);

  const selectedStructure = useMemo(
    () => activeStructures.find((s) => s.id === selectedStructureId) || null,
    [activeStructures, selectedStructureId]
  );

  const fittedBox = useMemo(() => {
    if (naturalDims.w <= 0 || naturalDims.h <= 0 || stageDims.w <= 0 || stageDims.h <= 0) {
      return null;
    }
    const scale = Math.min(stageDims.w / naturalDims.w, stageDims.h / naturalDims.h);
    return {
      width: Math.max(96, Math.floor(naturalDims.w * scale)),
      height: Math.max(96, Math.floor(naturalDims.h * scale))
    };
  }, [naturalDims, stageDims]);

  const centerOnStructure = useCallback(
    (structure: HistologyMicroscopicStructure, targetZoom = 2.2) => {
      onSelectStructureId(structure.id);
      const nextZoom = Math.max(zoom, targetZoom);
      setZoom(nextZoom);
      onZoomChange?.(nextZoom);
      if (fittedBox) {
        const dx = ((50 - structure.xPercent) / 100) * fittedBox.width * nextZoom;
        const dy = ((50 - structure.yPercent) / 100) * fittedBox.height * nextZoom;
        setPan(clampPan({ x: dx, y: dy }, nextZoom, stageRef.current));
      }
    },
    [onSelectStructureId, zoom, onZoomChange, fittedBox]
  );

  const guidedIndex = useMemo(() => {
    if (filteredStructures.length === 0) return -1;
    const idx = filteredStructures.findIndex((s) => s.id === selectedStructureId);
    return idx >= 0 ? idx : 0;
  }, [filteredStructures, selectedStructureId]);

  const handleToggleGuidedId = () => {
    if (guidedIdActive) {
      setGuidedIdActive(false);
      return;
    }
    if (filteredStructures.length === 0) return;
    if (!showLabels) onToggleLabels();
    setGuidedIdActive(true);
    const target = filteredStructures[Math.max(0, guidedIndex)] || filteredStructures[0];
    centerOnStructure(target, 2.0);
  };

  const stepGuidedId = (dir: -1 | 1) => {
    if (filteredStructures.length === 0) return;
    const nextIdx = (guidedIndex + dir + filteredStructures.length) % filteredStructures.length;
    centerOnStructure(filteredStructures[nextIdx], Math.max(zoom, 2.0));
  };

  const toggleZoomAtPoint = (clientX: number, clientY: number) => {
    if (zoom > 1.15) {
      handleReset();
      return;
    }
    const stage = stageRef.current;
    if (!stage) {
      updateZoom(2.4);
      return;
    }
    const rect = stage.getBoundingClientRect();
    const offsetX = clientX - (rect.left + rect.width / 2);
    const offsetY = clientY - (rect.top + rect.height / 2);
    const nextZoom = 2.4;
    setZoom(nextZoom);
    onZoomChange?.(nextZoom);
    setPan(clampPan({ x: -offsetX * 0.95, y: -offsetY * 0.95 }, nextZoom, stage));
  };

  const handleToggleFullscreen = async () => {
    const el = rootRef.current;
    if (!el) return;
    if (!isFullscreen) {
      if (el.requestFullscreen) {
        try {
          await el.requestFullscreen();
          setIsFullscreen(true);
          return;
        } catch {
          // Iframe fallback below
        }
      }
      setIsFullscreen(true);
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }
      setIsFullscreen(false);
    }
  };

  const handleCycleBackdrop = () => {
    setBackdrop((prev) =>
      prev === 'darkfield' ? 'brightfield' : prev === 'brightfield' ? 'neutral' : 'darkfield'
    );
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (loadError) return;
    if (e.touches.length === 2) {
      touchPanRef.current.active = false;
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      if (dist > 10) {
        touchPinchRef.current = { active: true, startDist: dist, startZoom: zoom };
      }
      return;
    }
    if (e.touches.length === 1) {
      const t = e.touches[0];
      touchPanRef.current = {
        active: true,
        startX: t.clientX,
        startY: t.clientY,
        panX: pan.x,
        panY: pan.y,
        moved: false
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (loadError) return;
    if (e.touches.length === 2 && touchPinchRef.current.active) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      if (touchPinchRef.current.startDist > 0) {
        updateZoom(touchPinchRef.current.startZoom * (dist / touchPinchRef.current.startDist));
      }
      return;
    }
    if (e.touches.length === 1 && touchPanRef.current.active) {
      const t = e.touches[0];
      const dx = t.clientX - touchPanRef.current.startX;
      const dy = t.clientY - touchPanRef.current.startY;
      if (Math.hypot(dx, dy) > 5) touchPanRef.current.moved = true;
      if (zoom > 1.02) {
        setPan(
          clampPan(
            { x: touchPanRef.current.panX + dx, y: touchPanRef.current.panY + dy },
            zoom,
            stageRef.current
          )
        );
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchPinchRef.current.active && e.touches.length < 2) {
      touchPinchRef.current.active = false;
      if (zoom <= 1.02) setPan({ x: 0, y: 0 });
      return;
    }
    if (e.changedTouches.length === 1 && e.touches.length === 0) {
      const t = e.changedTouches[0];
      if (!touchPanRef.current.moved) {
        const now = Date.now();
        const dt = now - lastTapRef.current.time;
        const dist = Math.hypot(t.clientX - lastTapRef.current.x, t.clientY - lastTapRef.current.y);
        if (dt > 40 && dt < 290 && dist < 30) {
          lastTapRef.current = { time: 0, x: 0, y: 0 };
          toggleZoomAtPoint(t.clientX, t.clientY);
        } else {
          lastTapRef.current = { time: now, x: t.clientX, y: t.clientY };
        }
      }
      touchPanRef.current.active = false;
    }
  };

  const stageBgClass =
    backdrop === 'brightfield'
      ? 'bg-white'
      : backdrop === 'neutral'
        ? 'bg-slate-200 dark:bg-slate-800'
        : 'bg-[#07090E]';

  const backdropLabel =
    backdrop === 'brightfield' ? 'Brightfield' : backdrop === 'neutral' ? 'Neutral' : 'Darkfield';

  const activePresetId = useMemo(() => {
    if (zoom <= 1.08) return 'fit';
    let best = DIGITAL_ZOOM_PRESETS[0];
    let bestDiff = Infinity;
    for (const preset of DIGITAL_ZOOM_PRESETS) {
      const diff = Math.abs(preset.zoom - zoom);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = preset;
      }
    }
    return bestDiff < 0.35 ? best.id : '';
  }, [zoom]);

  const nativeDetailZoomLimit = useMemo(() => {
    if (!fittedBox || fittedBox.width <= 0) return 2.0;
    return Math.max(1.0, Number((naturalDims.w / fittedBox.width).toFixed(2)));
  }, [fittedBox, naturalDims.w]);

  const zoomFidelityLabel =
    zoom <= 1.05
      ? 'Full Field'
      : zoom <= nativeDetailZoomLimit + 0.08
        ? 'Native Pixel Detail'
        : 'Digital Magnification';

  const hasOpticalCaptureSeries = useMemo(() => {
    if (specimen.opticalMagnificationLabel) return true;
    return visibleSecondaryViews.some((sv) => Boolean(sv.opticalMagnificationLabel));
  }, [specimen.opticalMagnificationLabel, visibleSecondaryViews]);

  const sliderInputId = `microscope-zoom-slider-${specimen.id}-${compact ? 'cmp' : 'main'}`;

  return (
    <div
      ref={rootRef}
      className={`flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-[100dvh]' : 'rounded-2xl'
      }`}
    >
      {/* Top Optical & Viewport Control Bar */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Specimen Stepper + Honest Digital Zoom Presets */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
          {(onPrevSpecimen || onNextSpecimen) && !compact && (
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mr-1">
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={onPrevSpecimen}
                className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                title="Previous slide in current view"
                aria-label="Previous specimen slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!canGoNext}
                onClick={onNextSpecimen}
                className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                title="Next slide in current view"
                aria-label="Next specimen slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1 hidden sm:inline whitespace-nowrap">
            Digital Zoom
          </span>
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {DIGITAL_ZOOM_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.title}
                  onClick={() => updateZoom(preset.zoom)}
                  className={`min-h-[30px] px-2 rounded-md text-xs font-mono tabular-nums font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Fine Zoom, Labels, Guided ID, Reticle, Backdrop & Fullscreen */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => updateZoom(zoom - 0.35)}
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Zoom out"
              title="Zoom out (-)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200 min-w-[46px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => updateZoom(zoom + 0.35)}
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Zoom in"
              title="Zoom in (+)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Reset view"
              title="Reset zoom & pan (0)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {!maskIdentity && (
            <button
              type="button"
              onClick={onToggleLabels}
              className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showLabels
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
              title="Toggle structure label pins on the micrograph"
            >
              <Tag className="w-3.5 h-3.5 shrink-0" />
              <span>Labels {showLabels ? 'On' : 'Off'}</span>
            </button>
          )}

          {!maskIdentity && !compact && filteredStructures.length > 0 && (
            <button
              type="button"
              onClick={handleToggleGuidedId}
              className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                guidedIdActive
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
              title="Step sequentially through annotated microscopic structures"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Guided ID</span>
            </button>
          )}

          {!compact && (
            <button
              type="button"
              onClick={() => setShowReticle((v) => !v)}
              className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showReticle
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
              title="Toggle optical ocular crosshair reticle"
              aria-label="Toggle optical crosshair reticle"
            >
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Reticle</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCycleBackdrop}
            className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 whitespace-nowrap"
            title="Switch illumination stage backdrop"
          >
            <Contrast className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">{backdropLabel}</span>
          </button>

          {!compact && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 shrink-0"
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen view'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Multi-field / Real Optical Objective Capture Strip */}
      {visibleSecondaryViews.length > 0 && (
        <div className="px-3 sm:px-4 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1.5 overflow-x-auto text-xs">
          <span className="font-mono uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400 mr-1 whitespace-nowrap">
            {hasOpticalCaptureSeries ? 'Optical Capture / Field' : 'Slide Field'}
          </span>
          <button
            type="button"
            onClick={() => onSelectViewId('primary')}
            className={`min-h-[28px] px-2.5 rounded-md border font-medium transition-colors whitespace-nowrap ${
              activeViewId === 'primary'
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {maskIdentity
              ? specimen.opticalMagnificationLabel
                ? `Field A (${specimen.opticalMagnificationLabel})`
                : 'Field A (Primary)'
              : specimen.opticalMagnificationLabel
                ? `${specimen.opticalMagnificationLabel} · Primary`
                : `Primary (${specimen.stain.split('(')[0].trim()})`}
          </button>
          {visibleSecondaryViews.map((sv, idx) => (
            <button
              key={sv.id}
              type="button"
              onClick={() => onSelectViewId(sv.id)}
              className={`min-h-[28px] px-2.5 rounded-md border font-medium transition-colors whitespace-nowrap ${
                activeViewId === sv.id
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {maskIdentity
                ? sv.opticalMagnificationLabel
                  ? `Field ${String.fromCharCode(66 + idx)} (${sv.opticalMagnificationLabel})`
                  : `Field ${String.fromCharCode(66 + idx)} (Alternate)`
                : sv.label}
            </button>
          ))}
        </div>
      )}

      {/* Layered Labels Filter Strip (when labels visible & unmasked) */}
      {!maskIdentity && showLabels && !compact && availableLayerFilters.length > 0 && (
        <div className="px-3 sm:px-4 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 flex items-center gap-1.5 overflow-x-auto text-xs">
          <span className="inline-flex items-center gap-1 font-mono uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400 mr-1 whitespace-nowrap">
            <Layers className="w-3 h-3" />
            <span>Layer Filter</span>
          </span>
          <button
            type="button"
            onClick={() => setLayerFilter('all')}
            className={`min-h-[26px] px-2 rounded-md border text-[11px] font-medium whitespace-nowrap transition-colors ${
              layerFilter === 'all'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            All ({activeStructures.length})
          </button>
          {availableLayerFilters.map((lf) => {
            const count = activeStructures.filter((s) => s.layerGroup === lf).length;
            return (
              <button
                key={lf}
                type="button"
                onClick={() => setLayerFilter(lf)}
                className={`min-h-[26px] px-2 rounded-md border text-[11px] font-medium whitespace-nowrap transition-colors ${
                  layerFilter === lf
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {LAYER_LABELS[lf]} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Guided Identification Walkthrough Bar */}
      {guidedIdActive && !maskIdentity && !compact && filteredStructures.length > 0 && (
        <div className="px-3 sm:px-4 py-2 border-b border-cyan-500/30 bg-cyan-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono tabular-nums font-semibold text-cyan-800 dark:text-cyan-300 whitespace-nowrap">
              Guided ID · Step {guidedIndex + 1}/{filteredStructures.length}
            </span>
            <span className="font-semibold text-slate-900 dark:text-white truncate">
              {filteredStructures[guidedIndex]?.label}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepGuidedId(-1)}
              className="min-h-[26px] px-2 rounded-md border border-cyan-500/40 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={() => stepGuidedId(1)}
              className="min-h-[26px] px-2 rounded-md border border-cyan-500/40 bg-cyan-600 text-white font-semibold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Next Landmark</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Optical Stage Canvas */}
      <div
        className={`relative overflow-hidden transition-colors flex-1 ${stageBgClass} ${
          isFullscreen
            ? 'min-h-0'
            : compact
              ? 'h-[310px] sm:h-[360px] lg:h-[400px]'
              : 'h-[400px] sm:h-[490px] lg:h-[540px]'
        }`}
      >
        <div
          ref={stageRef}
          className={`w-full h-full flex items-center justify-center overflow-hidden relative select-none touch-none p-2 sm:p-4 ${
            zoom > 1.02 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
          }`}
          onDoubleClick={(e) => {
            if (loadError) return;
            toggleZoomAtPoint(e.clientX, e.clientY);
          }}
          onMouseDown={(e) => {
            if (zoom <= 1.02) return;
            setDragging(true);
            dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
          }}
          onMouseMove={(e) => {
            if (!dragging || !dragStartRef.current) return;
            setPan(
              clampPan(
                {
                  x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
                  y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y)
                },
                zoom,
                stageRef.current
              )
            );
          }}
          onMouseUp={() => {
            setDragging(false);
            dragStartRef.current = null;
          }}
          onMouseLeave={() => {
            setDragging(false);
            dragStartRef.current = null;
          }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {loadError ? (
            <div className="text-center space-y-3 p-6 max-w-sm bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-xl">
              <ImageOff className="w-9 h-9 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Micrograph could not load
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Check network access to Wikimedia Commons or retry loading this specimen plate.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRetryNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Image</span>
                </button>
                {!maskIdentity && activeSourceUrl && (
                  <a
                    href={activeSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Source</span>
                  </a>
                )}
              </div>
            </div>
          ) : (
            <>
              {!imgLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 z-10 pointer-events-none">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
                  <span className="text-xs font-mono text-slate-400">
                    Loading authentic micrograph...
                  </span>
                </div>
              )}

              <div
                className={`relative shrink-0 flex items-center justify-center ${
                  dragging || touchPinchRef.current.active ? '' : 'transition-transform duration-150'
                }`}
                style={{
                  width: fittedBox ? `${fittedBox.width}px` : undefined,
                  height: fittedBox ? `${fittedBox.height}px` : undefined,
                  maxWidth: fittedBox ? undefined : '100%',
                  maxHeight: fittedBox ? undefined : '100%',
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
                }}
              >
                <img
                  src={activeImageUrl}
                  alt={maskIdentity ? specimenLabelForSpotting : `${specimen.organName} histology slide`}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onLoad={(e) => {
                    setImgLoaded(true);
                    const el = e.currentTarget;
                    if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                      setNaturalDims({ w: el.naturalWidth, h: el.naturalHeight });
                    }
                  }}
                  onError={() => setLoadError(true)}
                  className={`w-full h-full object-contain block transition-opacity duration-150 ${
                    imgLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {/* Calibrated Tissue Structure Pins & Region Box Overlay (masked cleanly in Spotting Mode before reveal) */}
                {imgLoaded && !maskIdentity && showLabels && filteredStructures.length > 0 && (
                  <div className="absolute inset-0 pointer-events-none">
                    {selectedStructure?.regionBox && (
                      <div
                        className="absolute rounded-md border-2 border-emerald-400 bg-emerald-400/15 shadow-[0_0_0_2px_rgba(15,23,42,0.45)] transition-all"
                        style={{
                          left: `${selectedStructure.regionBox.x}%`,
                          top: `${selectedStructure.regionBox.y}%`,
                          width: `${selectedStructure.regionBox.width}%`,
                          height: `${selectedStructure.regionBox.height}%`
                        }}
                      />
                    )}

                    {filteredStructures.map((st, idx) => {
                      const isSelected = selectedStructureId === st.id;
                      const pinNumber = st.shortCode || String(idx + 1);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onMouseDown={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isSelected) {
                              onSelectStructureId(null);
                            } else {
                              centerOnStructure(st, Math.max(zoom, 2.0));
                            }
                          }}
                          style={{
                            left: `${st.xPercent}%`,
                            top: `${st.yPercent}%`,
                            transform: `translate(-50%, -50%) scale(${Math.max(
                              0.6,
                              1 / Math.sqrt(Math.max(1, zoom))
                            )})`
                          }}
                          className={`pointer-events-auto absolute group flex items-center justify-center rounded-full border-2 font-mono font-bold tabular-nums shadow-md transition-all focus:outline-none ${
                            isSelected
                              ? 'w-7 h-7 text-xs bg-emerald-500 border-white text-white ring-4 ring-emerald-400/40 z-20'
                              : 'w-6 h-6 text-[11px] bg-slate-900/90 border-emerald-400 text-white hover:bg-emerald-600 hover:border-white hover:scale-110 z-10'
                          }`}
                          title={st.label}
                          aria-label={`Inspect microscopic structure ${pinNumber}: ${st.label}`}
                        >
                          {pinNumber}
                          <span
                            className={`hidden sm:block pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 px-2 py-0.5 rounded text-xs font-sans font-semibold whitespace-nowrap bg-slate-900/95 text-white border border-slate-700 shadow-lg transition-opacity ${
                              isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            {st.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Optional Ocular Reticle Crosshair Overlay */}
          {showReticle && imgLoaded && !loadError && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
              <div className="w-full h-px bg-cyan-400/35" />
              <div className="h-full w-px bg-cyan-400/35 absolute" />
              <div className="w-20 h-20 rounded-full border border-cyan-400/45 absolute" />
            </div>
          )}
        </div>

        {/* Authentic Plate Scale Bar Badge — displayed ONLY when verified on source plate */}
        {activeScaleBar && imgLoaded && !loadError && (
          <div className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-white text-[11px] font-mono tabular-nums inline-flex items-center gap-1.5 pointer-events-none">
            <Ruler className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>Verified Plate Scale: {activeScaleBar.label}</span>
          </div>
        )}

        {/* Selected Structure Compact Readout Overlay inside stage bottom-left */}
        {!maskIdentity && selectedStructure && imgLoaded && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-3 z-20 max-w-sm w-[calc(100%-24px)] sm:w-80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-emerald-500/45 rounded-xl p-3 shadow-xl space-y-1"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  #{selectedStructure.shortCode || '1'} · {selectedStructure.tissueLayer}
                </p>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  {selectedStructure.label}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => onSelectStructureId(null)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white px-1.5 py-0.5 rounded"
                aria-label="Close structure callout"
              >
                ×
              </button>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {selectedStructure.diagnosticAppearance}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Fine Slider & Honest Optical / Digital Readout Strip */}
      <div className="px-3 sm:px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 flex-1 min-w-[160px] max-w-xs">
          <label
            htmlFor={sliderInputId}
            className="font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            Focus Zoom
          </label>
          <input
            id={sliderInputId}
            type="range"
            min={0.5}
            max={6.0}
            step={0.1}
            value={zoom}
            onChange={(e) => updateZoom(Number(e.target.value))}
            className="w-full accent-emerald-600 cursor-pointer"
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
          {activeOpticalCapture && (
            <>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                Capture: {activeOpticalCapture}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>
            {zoomFidelityLabel} ({zoom.toFixed(2)}×)
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {naturalDims.w}×{naturalDims.h} px
          </span>
          {!compact && (
            <>
              <span className="hidden md:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden md:inline font-sans">
                Scroll/pinch to zoom · Drag to pan · Double-click to inspect
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
