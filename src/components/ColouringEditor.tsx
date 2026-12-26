import { useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import {
  ArrowLeft,
  PaintBucket,
  Paintbrush,
  Pencil,
  Highlighter,
  Wind,
  Eraser,
  Pipette,
  Sparkles,
  Grid2x2,
  Undo2,
  Redo2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Hand,
  Maximize2,
  Minimize2,
  Download,
  Printer,
  Share2,
  CheckCircle2,
  SlidersHorizontal,
  Save,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  ColouringTool,
  CreationRecord,
  CustomPalette,
  PatternType,
} from '../types';
import { hexToRgb, rgbToHex } from '../utils/colorMath';
import { calculateColourProgress, scanlineFloodFill } from '../utils/floodFill';
import {
  EXPORT_RESOLUTIONS,
  type ExportFormat,
  type ExportResolution,
  exportArtworkFile,
  printArtworkCanvas,
  shareArtworkCanvas,
} from '../utils/exportArtwork';
import { playFillPop } from '../utils/audio';
import { ColorPickerPanel } from './ColorPickerPanel';

interface ColouringEditorProps {
  creation: CreationRecord;
  settings: AppSettings;
  recentColors: string[];
  favouriteColors: string[];
  customPalettes: CustomPalette[];
  completedCount: number;
  onSelectRecentColor: (hex: string) => void;
  onToggleFavouriteColor: (hex: string) => void;
  onAddCustomPalette: (name: string, colors: string[]) => void;
  onDeleteCustomPalette: (id: string) => void;
  onSaveProgress: (updated: CreationRecord) => Promise<void>;
  onFinishArtwork: (updated: CreationRecord) => Promise<void>;
  onBack: () => void;
  footerAd?: ReactNode;
}

const CANVAS_SIZE = 900;
const MAX_HISTORY = 24;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function paintPatternOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseHex: string,
  pattern: PatternType
): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  const rgb = hexToRgb(baseHex);
  const softBg = `rgba(${rgb.r},${rgb.g},${rgb.b},0.18)`;
  ctx.fillStyle = softBg;
  ctx.fillRect(0, 0, w, h);

  if (pattern === 'dots') {
    ctx.fillStyle = baseHex;
    for (let y = 12; y < h; y += 26) {
      for (let x = ((y / 26) % 2 === 0 ? 12 : 25); x < w; x += 26) {
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'stripes') {
    ctx.strokeStyle = baseHex;
    ctx.lineWidth = 8;
    for (let i = -h; i < w + h; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - h, h);
      ctx.stroke();
    }
  } else if (pattern === 'grid') {
    ctx.strokeStyle = baseHex;
    ctx.lineWidth = 3;
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (pattern === 'stars') {
    ctx.fillStyle = baseHex;
    for (let y = 18; y < h; y += 36) {
      for (let x = ((y / 36) % 2 === 0 ? 18 : 36); x < w; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, y - 9);
        ctx.lineTo(x + 2.5, y - 2.5);
        ctx.lineTo(x + 9, y);
        ctx.lineTo(x + 2.5, y + 2.5);
        ctx.lineTo(x, y + 9);
        ctx.lineTo(x - 2.5, y + 2.5);
        ctx.lineTo(x - 9, y);
        ctx.lineTo(x - 2.5, y - 2.5);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (pattern === 'glitter') {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 4200; i++) {
      const gx = rand() * w;
      const gy = rand() * h;
      const size = 1 + rand() * 3.2;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.85)' : 'rgba(253,224,71,0.75)';
      ctx.beginPath();
      ctx.arc(gx, gy, size, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = baseHex;
    ctx.lineWidth = 4;
    for (let y = 12; y < h; y += 22) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const wy = y + Math.sin(x * 0.08) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  }
}

export function ColouringEditor({
  creation,
  settings,
  recentColors,
  favouriteColors,
  customPalettes,
  completedCount,
  onSelectRecentColor,
  onToggleFavouriteColor,
  onAddCustomPalette,
  onDeleteCustomPalette,
  onSaveProgress,
  onFinishArtwork,
  onBack,
  footerAd,
}: ColouringEditorProps) {
  const colorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const outlineCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const outlineDataRef = useRef<Uint8ClampedArray | null>(null);
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinchDistRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState(creation.title);
  const [tool, setTool] = useState<ColouringTool>('bucket');
  const [selectedColor, setSelectedColor] = useState('#4F46E5');
  const [selectedGradient, setSelectedGradient] = useState({ from: '#F97316', to: '#EC4899' });
  const [selectedPattern, setSelectedPattern] = useState<PatternType>('glitter');
  const [brushSize, setBrushSize] = useState(14);
  const [opacity, setOpacity] = useState(1);
  const [tolerance, setTolerance] = useState(settings.fillTolerance);
  const [gapClose, setGapClose] = useState(settings.gapClosing);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progress, setProgress] = useState(creation.progressPercent);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');
  const [showMobilePicker, setShowMobilePicker] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>(settings.defaultExportFormat);
  const [exportRes, setExportRes] = useState<ExportResolution>(settings.defaultExportResolution);

  const buildSnapshotRecord = useCallback(
    (status: 'in-progress' | 'completed'): CreationRecord => {
      const cCanvas = colorCanvasRef.current!;
      const oCanvas = outlineCanvasRef.current!;
      const thumb = document.createElement('canvas');
      thumb.width = 400;
      thumb.height = 400;
      const tCtx = thumb.getContext('2d')!;
      tCtx.fillStyle = '#FFFFFF';
      tCtx.fillRect(0, 0, 400, 400);
      tCtx.drawImage(cCanvas, 0, 0, 400, 400);
      tCtx.drawImage(oCanvas, 0, 0, 400, 400);

      const cCtx = cCanvas.getContext('2d')!;
      const cImg = cCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      const pct = calculateColourProgress(cImg.data, outlineDataRef.current, CANVAS_SIZE, CANVAS_SIZE, 6);
      setProgress(pct);

      const now = new Date().toISOString();
      return {
        ...creation,
        title: title.trim() || creation.title,
        status,
        progressPercent: pct,
        colorDataUrl: cCanvas.toDataURL('image/png'),
        thumbnailDataUrl: thumb.toDataURL('image/jpeg', 0.86),
        updatedAt: now,
        completedAt: status === 'completed' ? now : creation.completedAt,
      };
    },
    [creation, title]
  );

  const pushHistory = useCallback(() => {
    const cCanvas = colorCanvasRef.current;
    if (!cCanvas) return;
    const snap = cCanvas.toDataURL('image/png');
    const nextHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
    nextHistory.push(snap);
    if (nextHistory.length > MAX_HISTORY) {
      nextHistory.shift();
    }
    historyRef.current = nextHistory;
    historyIndexRef.current = nextHistory.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  }, []);

  const scheduleAutosave = useCallback(() => {
    if (!settings.autosaveEnabled) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      if (!colorCanvasRef.current || !outlineCanvasRef.current) return;
      const rec = buildSnapshotRecord(creation.status);
      await onSaveProgress(rec);
      setSaveLabel('Saved');
      window.setTimeout(() => setSaveLabel(''), 1800);
    }, 900);
  }, [settings.autosaveEnabled, buildSnapshotRecord, creation.status, onSaveProgress]);

  // Initialize outline + colour layers
  useEffect(() => {
    let active = true;
    const init = async () => {
      const cCanvas = colorCanvasRef.current;
      const oCanvas = outlineCanvasRef.current;
      if (!cCanvas || !oCanvas) return;

      cCanvas.width = CANVAS_SIZE;
      cCanvas.height = CANVAS_SIZE;
      oCanvas.width = CANVAS_SIZE;
      oCanvas.height = CANVAS_SIZE;

      const cCtx = cCanvas.getContext('2d', { willReadFrequently: true })!;
      const oCtx = oCanvas.getContext('2d', { willReadFrequently: true })!;

      // Solid white base on colour layer
      cCtx.fillStyle = '#FFFFFF';
      cCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Load outline and make white background pixels transparent so color layer shows cleanly underneath
      try {
        const outlineImg = await loadImage(creation.outlineDataUrl);
        if (!active) return;
        oCtx.fillStyle = '#FFFFFF';
        oCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        const scale = Math.min(CANVAS_SIZE / outlineImg.width, CANVAS_SIZE / outlineImg.height);
        const dw = outlineImg.width * scale;
        const dh = outlineImg.height * scale;
        oCtx.drawImage(outlineImg, (CANVAS_SIZE - dw) / 2, (CANVAS_SIZE - dh) / 2, dw, dh);

        // Convert bright white pixels to transparent ink-overlay mask while preserving crisp black lines
        const imgData = oCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          if (lum > 210) {
            d[i + 3] = 0;
          } else {
            // Sharpen dark line alpha so anti-aliased outlines stay velvety black
            const alpha = Math.max(0, Math.min(255, Math.round(((225 - lum) / 145) * 255)));
            d[i] = 15;
            d[i + 1] = 23;
            d[i + 2] = 42;
            d[i + 3] = Math.max(d[i + 3] > 20 ? alpha : 0, 0);
          }
        }
        oCtx.putImageData(imgData, 0, 0);
        outlineDataRef.current = new Uint8ClampedArray(d);
      } catch {
        outlineDataRef.current = null;
      }

      // Restore previous saved colours if present
      if (creation.colorDataUrl) {
        try {
          const colorImg = await loadImage(creation.colorDataUrl);
          if (!active) return;
          cCtx.drawImage(colorImg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
        } catch {
          // keep blank white layer
        }
      }

      const initialSnap = cCanvas.toDataURL('image/png');
      historyRef.current = [initialSnap];
      historyIndexRef.current = 0;
      setCanUndo(false);
      setCanRedo(false);
      setReady(true);
    };

    init();
    return () => {
      active = false;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [creation.id, creation.outlineDataUrl]);

  const applyColorSelect = (hex: string) => {
    setSelectedColor(hex);
    onSelectRecentColor(hex);
  };

  const getCanvasPoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = colorCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  };

  const restoreFromHistory = async (index: number) => {
    const snap = historyRef.current[index];
    const cCanvas = colorCanvasRef.current;
    if (!snap || !cCanvas) return;
    const img = await loadImage(snap);
    const ctx = cCanvas.getContext('2d', { willReadFrequently: true })!;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    historyIndexRef.current = index;
    setCanUndo(index > 0);
    setCanRedo(index < historyRef.current.length - 1);
    const imgData = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    setProgress(calculateColourProgress(imgData.data, outlineDataRef.current, CANVAS_SIZE, CANVAS_SIZE, 6));
    scheduleAutosave();
  };

  const handleUndo = () => {
    if (historyIndexRef.current > 0) restoreFromHistory(historyIndexRef.current - 1);
  };

  const handleRedo = () => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      restoreFromHistory(historyIndexRef.current + 1);
    }
  };

  const handleResetArtwork = () => {
    const cCanvas = colorCanvasRef.current;
    if (!cCanvas) return;
    const ctx = cCanvas.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    setProgress(0);
    pushHistory();
    scheduleAutosave();
  };

  const performFill = (x: number, y: number, mode: 'solid' | 'gradient' | 'pattern' | 'erase') => {
    const cCanvas = colorCanvasRef.current;
    if (!cCanvas) return;
    const ctx = cCanvas.getContext('2d', { willReadFrequently: true })!;
    const colorImg = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    if (mode === 'solid' || mode === 'erase') {
      const rgb = mode === 'erase' ? { r: 255, g: 255, b: 255 } : hexToRgb(selectedColor);
      const res = scanlineFloodFill(
        colorImg.data,
        outlineDataRef.current,
        CANVAS_SIZE,
        CANVAS_SIZE,
        x,
        y,
        [rgb.r, rgb.g, rgb.b, 255],
        { tolerance, gapClose, opacity: mode === 'erase' ? 1 : opacity, featherEdge: true }
      );
      if (res.changed) {
        ctx.putImageData(colorImg, 0, 0);
        playFillPop(settings.sfxEnabled);
        pushHistory();
        setProgress(calculateColourProgress(colorImg.data, outlineDataRef.current, CANVAS_SIZE, CANVAS_SIZE, 6));
        scheduleAutosave();
      }
      return;
    }

    const clone = new Uint8ClampedArray(colorImg.data);
    const hit = scanlineFloodFill(clone, outlineDataRef.current, CANVAS_SIZE, CANVAS_SIZE, x, y, [2, 253, 127, 255], {
      tolerance,
      gapClose,
      opacity: 1,
      featherEdge: true,
    });
    if (!hit.changed) return;

    const fxCanvas = document.createElement('canvas');
    fxCanvas.width = CANVAS_SIZE;
    fxCanvas.height = CANVAS_SIZE;
    const fxCtx = fxCanvas.getContext('2d')!;
    if (mode === 'gradient') {
      const grad = fxCtx.createLinearGradient(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      grad.addColorStop(0, selectedGradient.from);
      grad.addColorStop(1, selectedGradient.to);
      fxCtx.fillStyle = grad;
      fxCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    } else {
      paintPatternOnCanvas(fxCtx, CANVAS_SIZE, CANVAS_SIZE, selectedColor, selectedPattern);
    }
    const fxData = fxCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data;

    for (let i = 0; i < clone.length; i += 4) {
      if (clone[i] === 2 && clone[i + 1] === 253 && clone[i + 2] === 127 && clone[i + 3] === 255) {
        const inv = 1 - opacity;
        colorImg.data[i] = Math.round(fxData[i] * opacity + colorImg.data[i] * inv);
        colorImg.data[i + 1] = Math.round(fxData[i + 1] * opacity + colorImg.data[i + 1] * inv);
        colorImg.data[i + 2] = Math.round(fxData[i + 2] * opacity + colorImg.data[i + 2] * inv);
        colorImg.data[i + 3] = 255;
      }
    }

    ctx.putImageData(colorImg, 0, 0);
    playFillPop(settings.sfxEnabled);
    pushHistory();
    setProgress(calculateColourProgress(colorImg.data, outlineDataRef.current, CANVAS_SIZE, CANVAS_SIZE, 6));
    scheduleAutosave();
  };

  const paintStrokeSegment = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const cCanvas = colorCanvasRef.current;
    if (!cCanvas) return;
    const ctx = cCanvas.getContext('2d')!;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'eraser') {
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = 1;
      ctx.lineWidth = brushSize * 1.4;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    } else if (tool === 'airbrush') {
      const rgb = hexToRgb(selectedColor);
      ctx.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${opacity * 0.14})`;
      for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * brushSize * 1.5;
        ctx.beginPath();
        ctx.arc(to.x + Math.cos(angle) * r, to.y + Math.sin(angle) * r, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = selectedColor;
      ctx.globalAlpha = tool === 'marker' ? opacity * 0.45 : tool === 'pencil' ? opacity * 0.78 : opacity;
      ctx.lineWidth = tool === 'pencil' ? Math.max(2, brushSize * 0.4) : tool === 'marker' ? brushSize * 1.5 : brushSize;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!ready) return;
    if (panMode || e.button === 1) {
      isPanningRef.current = true;
      panStartRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const pt = getCanvasPoint(e.clientX, e.clientY);

    if (tool === 'eyedropper') {
      const ctx = colorCanvasRef.current?.getContext('2d');
      if (ctx) {
        const p = ctx.getImageData(Math.floor(pt.x), Math.floor(pt.y), 1, 1).data;
        applyColorSelect(rgbToHex(p[0], p[1], p[2]));
        setTool('bucket');
      }
      return;
    }

    if (tool === 'bucket') {
      performFill(pt.x, pt.y, e.shiftKey ? 'erase' : 'solid');
      return;
    }

    if (tool === 'gradient') {
      performFill(pt.x, pt.y, 'gradient');
      return;
    }

    if (tool === 'pattern') {
      performFill(pt.x, pt.y, 'pattern');
      return;
    }

    isDrawingRef.current = true;
    lastPointRef.current = pt;
    paintStrokeSegment(pt, pt);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPanningRef.current && panStartRef.current) {
      setPan({
        x: panStartRef.current.px + (e.clientX - panStartRef.current.x),
        y: panStartRef.current.py + (e.clientY - panStartRef.current.y),
      });
      return;
    }
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const pt = getCanvasPoint(e.clientX, e.clientY);
    paintStrokeSegment(lastPointRef.current, pt);
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      panStartRef.current = null;
      return;
    }
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPointRef.current = null;
      const cCanvas = colorCanvasRef.current;
      if (cCanvas) {
        const ctx = cCanvas.getContext('2d', { willReadFrequently: true })!;
        const img = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        setProgress(calculateColourProgress(img.data, outlineDataRef.current, CANVAS_SIZE, CANVAS_SIZE, 6));
      }
      pushHistory();
      scheduleAutosave();
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchDistRef.current !== null) {
        const delta = dist / pinchDistRef.current;
        setZoom((z) => Math.max(0.6, Math.min(3.5, z * delta)));
      }
      pinchDistRef.current = dist;
    }
  };

  const handleTouchEnd = () => {
    pinchDistRef.current = null;
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleManualSave = async () => {
    const rec = buildSnapshotRecord(creation.status);
    await onSaveProgress(rec);
    setSaveLabel('Saved to device');
    window.setTimeout(() => setSaveLabel(''), 2000);
  };

  const handleFinish = async () => {
    const rec = buildSnapshotRecord('completed');
    await onFinishArtwork(rec);
  };

  const tools: Array<{ id: ColouringTool; label: string; icon: typeof PaintBucket }> = [
    { id: 'bucket', label: 'Fill', icon: PaintBucket },
    { id: 'brush', label: 'Brush', icon: Paintbrush },
    { id: 'pencil', label: 'Pencil', icon: Pencil },
    { id: 'marker', label: 'Marker', icon: Highlighter },
    { id: 'airbrush', label: 'Airbrush', icon: Wind },
    { id: 'gradient', label: 'Gradient', icon: Sparkles },
    { id: 'pattern', label: 'Pattern', icon: Grid2x2 },
    { id: 'eraser', label: 'Eraser', icon: Eraser },
    { id: 'eyedropper', label: 'Pick', icon: Pipette },
  ];

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-40 flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      data-testid="colouring-editor"
    >
      {/* Top Studio Bar */}
      <header className="h-14 px-3 sm:px-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={async () => {
              if (colorCanvasRef.current && outlineCanvasRef.current) {
                await onSaveProgress(buildSnapshotRecord(creation.status));
              }
              onBack();
            }}
            aria-label="Back to studio"
            className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Artwork title"
            className="font-display text-sm font-semibold bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none truncate max-w-[140px] sm:max-w-[260px]"
          />
          <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {progress}% coloured{saveLabel ? ` · ${saveLabel}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="Undo"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleManualSave}
            aria-label="Save progress"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            aria-label="Export artwork"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="hidden sm:flex min-h-[36px] min-w-[36px] rounded-lg items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" aria-hidden="true" /> : <Maximize2 className="w-4 h-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={handleFinish}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-xs font-semibold hover:opacity-95 transition whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Finish</span>
          </button>
        </div>
      </header>

      {/* Main Editor Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Tools Rail (desktop) */}
        <aside className="hidden md:flex w-20 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col items-center py-3 gap-1 overflow-y-auto shrink-0">
          {tools.map((item) => {
            const Icon = item.icon;
            const active = !panMode && tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPanMode(false);
                  setTool(item.id);
                }}
                aria-label={item.label}
                className={`w-14 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <div className="w-10 h-px bg-slate-200 dark:bg-slate-800 my-1" />
          <button
            type="button"
            onClick={() => setPanMode((p) => !p)}
            aria-label="Pan canvas"
            className={`w-14 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-medium cursor-pointer ${
              panMode
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Hand className="w-4 h-4" aria-hidden="true" />
            <span>Pan</span>
          </button>
          <button
            type="button"
            onClick={handleResetArtwork}
            aria-label="Reset artwork"
            className="w-14 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-medium text-slate-600 dark:text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </aside>

        {/* Interactive Canvas Viewport */}
        <main
          ref={stageRef}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              setZoom((z) => Math.max(0.6, Math.min(3.5, z - e.deltaY * 0.0015)));
            }
          }}
          className="relative flex-1 min-w-0 flex items-center justify-center overflow-hidden p-3 sm:p-6 bg-slate-200/70 dark:bg-slate-950"
        >
          <div
            className="relative bg-white shadow-xl rounded-lg overflow-hidden select-none"
            style={{
              width: 'min(74vh, 100%, 720px)',
              aspectRatio: '1 / 1',
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <canvas
              ref={colorCanvasRef}
              data-testid="colouring-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`block w-full h-full touch-none ${
                panMode ? 'cursor-grab active:cursor-grabbing' : tool === 'bucket' ? 'cursor-pointer' : 'cursor-crosshair'
              }`}
            />
            <canvas
              ref={outlineCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full"
            />
          </div>

          {/* Floating Zoom Bar */}
          <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 px-1.5 py-1 shadow-sm">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
              aria-label="Zoom out"
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="px-2 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3.5, +(z + 0.2).toFixed(2)))}
              aria-label="Zoom in"
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </main>

        {/* Right Colour & Tool Settings Panel (desktop) */}
        <aside className="hidden lg:flex w-80 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex-col overflow-y-auto p-4 gap-5 shrink-0">
          <ColorPickerPanel
            selectedColor={selectedColor}
            onSelectColor={applyColorSelect}
            selectedGradient={selectedGradient}
            onSelectGradient={setSelectedGradient}
            selectedPattern={selectedPattern}
            onSelectPattern={setSelectedPattern}
            recentColors={recentColors}
            favouriteColors={favouriteColors}
            onToggleFavouriteColor={onToggleFavouriteColor}
            customPalettes={customPalettes}
            onAddCustomPalette={onAddCustomPalette}
            onDeleteCustomPalette={onDeleteCustomPalette}
            completedCount={completedCount}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Brush & Fill Controls
            </div>
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span>Brush Size</span>
                <span className="font-mono tabular-nums text-slate-500">{brushSize}px</span>
              </div>
              <input type="range" min={2} max={64} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span>Opacity</span>
                <span className="font-mono tabular-nums text-slate-500">{Math.round(opacity * 100)}%</span>
              </div>
              <input type="range" min={0.1} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span>Fill Tolerance</span>
                <span className="font-mono tabular-nums text-slate-500">{tolerance}</span>
              </div>
              <input type="range" min={0} max={80} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span>Gap Closing</span>
                <span className="font-mono tabular-nums text-slate-500">{gapClose}px</span>
              </div>
              <input type="range" min={0} max={2} step={1} value={gapClose} onChange={(e) => setGapClose(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tip: Hold Shift while clicking with Fill to clear a single region back to white.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Tool & Colour Bar */}
      <div className="lg:hidden bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center gap-2 shrink-0 overflow-x-auto">
        <button
          type="button"
          onClick={() => setShowMobilePicker(true)}
          aria-label="Open colour picker"
          className="w-10 h-10 rounded-xl border-2 border-white dark:border-slate-700 shadow-sm shrink-0 cursor-pointer"
          style={{ backgroundColor: selectedColor }}
        />
        <div className="flex items-center gap-1 flex-1 overflow-x-auto">
          {tools.slice(0, 6).map((item) => {
            const Icon = item.icon;
            const active = tool === item.id && !panMode;
            return (
              <button
                key={`mob-${item.id}`}
                type="button"
                onClick={() => {
                  setPanMode(false);
                  setTool(item.id);
                }}
                aria-label={item.label}
                className={`min-h-[40px] px-2.5 rounded-lg flex items-center gap-1 text-xs font-medium shrink-0 cursor-pointer ${
                  active ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowMobilePicker(true)}
            aria-label="Open tools and colours"
            className="min-h-[40px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Colour Sheet */}
      {showMobilePicker && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl max-h-[82vh] flex flex-col border-t border-slate-200 dark:border-slate-800">
            <div className="px-5 py-3 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display font-semibold text-sm">Colours & Brushes</span>
              <button
                type="button"
                onClick={() => setShowMobilePicker(false)}
                aria-label="Close colour sheet"
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-5">
              <ColorPickerPanel
                selectedColor={selectedColor}
                onSelectColor={applyColorSelect}
                selectedGradient={selectedGradient}
                onSelectGradient={setSelectedGradient}
                selectedPattern={selectedPattern}
                onSelectPattern={setSelectedPattern}
                recentColors={recentColors}
                favouriteColors={favouriteColors}
                onToggleFavouriteColor={onToggleFavouriteColor}
                customPalettes={customPalettes}
                onAddCustomPalette={onAddCustomPalette}
                onDeleteCustomPalette={onDeleteCustomPalette}
                completedCount={completedCount}
              />
            </div>
          </div>
        </div>
      )}

      {/* Export Artwork Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Export artwork">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold">Export Artwork</h3>
              <button type="button" onClick={() => setShowExportModal(false)} aria-label="Close export dialog" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Exports contain only your clean high-resolution artwork with zero advertisements or interface elements.
            </p>
            <div className="space-y-4">
              <div>
                <div className="text-xs font-medium mb-1.5">Format</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['png', 'jpeg', 'pdf'] as ExportFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setExportFormat(fmt)}
                      className={`py-2 rounded-lg border text-xs font-semibold uppercase cursor-pointer ${
                        exportFormat === fmt
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="export-resolution" className="block text-xs font-medium mb-1.5">
                  Resolution
                </label>
                <select
                  id="export-resolution"
                  value={exportRes}
                  onChange={(e) => setExportRes(e.target.value as ExportResolution)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {EXPORT_RESOLUTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (colorCanvasRef.current) {
                      exportArtworkFile(colorCanvasRef.current, outlineCanvasRef.current, title, exportFormat, exportRes);
                    }
                    setShowExportModal(false);
                  }}
                  className="col-span-2 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download {exportFormat.toUpperCase()}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (colorCanvasRef.current) {
                      printArtworkCanvas(colorCanvasRef.current, outlineCanvasRef.current, title);
                    }
                  }}
                  className="py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Print A4</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (colorCanvasRef.current) {
                      await shareArtworkCanvas(colorCanvasRef.current, outlineCanvasRef.current, title);
                    }
                  }}
                  className="py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {!isFullscreen && footerAd}
    </div>
  );
}
