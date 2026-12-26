import { useEffect, useRef, useState } from 'react';
import {
  Pencil,
  Paintbrush,
  Eraser,
  Minus,
  Circle,
  Square,
  Triangle,
  Heart,
  Star,
  Type,
  Layers,
  Plus,
  Trash2,
  ArrowRight,
  RotateCcw,
  Eye,
  EyeOff,
} from 'lucide-react';

interface CustomDrawingViewProps {
  onSendToEditor: (title: string, outlineDataUrl: string) => void;
}

type DrawTool =
  | 'pencil'
  | 'brush'
  | 'eraser'
  | 'line'
  | 'circle'
  | 'square'
  | 'rect'
  | 'triangle'
  | 'heart'
  | 'star'
  | 'text';

interface LayerItem {
  id: string;
  name: string;
  visible: boolean;
  dataUrl: string;
}

const SIZE = 800;

export function CustomDrawingView({ onSendToEditor }: CustomDrawingViewProps) {
  const [title, setTitle] = useState('My Custom Sketch');
  const [tool, setTool] = useState<DrawTool>('brush');
  const [strokeColor, setStrokeColor] = useState('#0F172A');
  const [outlineMode, setOutlineMode] = useState(true);
  const [lineWidth, setLineWidth] = useState(6);
  const [textStamp, setTextStamp] = useState('ART');
  const [layers, setLayers] = useState<LayerItem[]>([
    { id: 'layer-1', name: 'Outline Layer 1', visible: true, dataUrl: '' },
  ]);
  const [activeLayerId, setActiveLayerId] = useState('layer-1');

  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const snapshotRef = useRef<ImageData | null>(null);

  // Create offscreen layer canvas on mount
  useEffect(() => {
    const wc = document.createElement('canvas');
    wc.width = SIZE;
    wc.height = SIZE;
    workCanvasRef.current = wc;
    renderComposite();
  }, []);

  useEffect(() => {
    renderComposite();
  }, [layers, activeLayerId]);

  const renderComposite = () => {
    const disp = displayCanvasRef.current;
    if (!disp) return;
    disp.width = SIZE;
    disp.height = SIZE;
    const ctx = disp.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Draw saved layers underneath/above
    const drawLayer = (idx: number) => {
      if (idx >= layers.length) return;
      const l = layers[idx];
      if (!l.visible) {
        drawLayer(idx + 1);
        return;
      }
      if (l.id === activeLayerId && workCanvasRef.current) {
        ctx.drawImage(workCanvasRef.current, 0, 0);
        drawLayer(idx + 1);
      } else if (l.dataUrl) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
          drawLayer(idx + 1);
        };
        img.src = l.dataUrl;
      } else {
        drawLayer(idx + 1);
      }
    };
    drawLayer(0);
  };

  const commitActiveLayer = () => {
    const wc = workCanvasRef.current;
    if (!wc) return;
    const url = wc.toDataURL('image/png');
    setLayers((prev) => prev.map((l) => (l.id === activeLayerId ? { ...l, dataUrl: url } : l)));
  };

  const switchLayer = (targetId: string) => {
    if (targetId === activeLayerId) return;
    const wc = workCanvasRef.current;
    if (!wc) return;
    const savedCurrent = wc.toDataURL('image/png');
    const nextLayers = layers.map((l) => (l.id === activeLayerId ? { ...l, dataUrl: savedCurrent } : l));
    setLayers(nextLayers);
    setActiveLayerId(targetId);

    const target = nextLayers.find((l) => l.id === targetId);
    const ctx = wc.getContext('2d')!;
    ctx.clearRect(0, 0, SIZE, SIZE);
    if (target?.dataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0);
        renderComposite();
      };
      img.src = target.dataUrl;
    }
  };

  const addLayer = () => {
    const id = `layer-${Date.now()}`;
    const wc = workCanvasRef.current;
    const currentUrl = wc ? wc.toDataURL('image/png') : '';
    const updated = layers.map((l) => (l.id === activeLayerId ? { ...l, dataUrl: currentUrl } : l));
    setLayers([...updated, { id, name: `Layer ${updated.length + 1}`, visible: true, dataUrl: '' }]);
    setActiveLayerId(id);
    wc?.getContext('2d')?.clearRect(0, 0, SIZE, SIZE);
  };

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * SIZE,
      y: ((e.clientY - rect.top) / rect.height) * SIZE,
    };
  };

  const drawShape = (
    ctx: CanvasRenderingContext2D,
    t: DrawTool,
    p0: { x: number; y: number },
    p1: { x: number; y: number }
  ) => {
    const color = outlineMode ? '#0F172A' : strokeColor;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = outlineMode ? '#FFFFFF' : color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const cx = (p0.x + p1.x) / 2;
    const cy = (p0.y + p1.y) / 2;
    const rx = Math.abs(p1.x - p0.x) / 2;
    const ry = Math.abs(p1.y - p0.y) / 2;

    if (t === 'line') {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    } else if (t === 'circle') {
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(4, rx), Math.max(4, ry), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (t === 'square' || t === 'rect') {
      const side = Math.max(Math.abs(p1.x - p0.x), Math.abs(p1.y - p0.y));
      const w = t === 'square' ? side * Math.sign(p1.x - p0.x || 1) : p1.x - p0.x;
      const h = t === 'square' ? side * Math.sign(p1.y - p0.y || 1) : p1.y - p0.y;
      ctx.fillRect(p0.x, p0.y, w, h);
      ctx.strokeRect(p0.x, p0.y, w, h);
    } else if (t === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(cx, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p0.x, p1.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (t === 'heart') {
      ctx.beginPath();
      ctx.moveTo(cx, p1.y);
      ctx.bezierCurveTo(p0.x - rx * 0.2, cy + ry * 0.4, p0.x, p0.y, cx, p0.y + ry * 0.55);
      ctx.bezierCurveTo(p1.x, p0.y, p1.x + rx * 0.2, cy + ry * 0.4, cx, p1.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (t === 'star') {
      const rOuter = Math.max(12, Math.hypot(p1.x - cx, p1.y - cy));
      const rInner = rOuter * 0.45;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? rOuter : rInner;
        const sx = cx + Math.cos(ang) * r;
        const sy = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wc = workCanvasRef.current;
    if (!wc) return;
    const ctx = wc.getContext('2d', { willReadFrequently: true })!;
    const pt = getPt(e);

    if (tool === 'text') {
      ctx.save();
      ctx.font = `800 ${Math.max(42, lineWidth * 10)}px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(4, lineWidth * 0.7);
      ctx.strokeStyle = outlineMode ? '#0F172A' : strokeColor;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeText(textStamp || 'ART', pt.x, pt.y);
      ctx.fillText(textStamp || 'ART', pt.x, pt.y);
      ctx.restore();
      commitActiveLayer();
      renderComposite();
      return;
    }

    isDrawingRef.current = true;
    startPtRef.current = pt;
    e.currentTarget.setPointerCapture(e.pointerId);

    if (['pencil', 'brush', 'eraser'].includes(tool)) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : outlineMode ? '#0F172A' : strokeColor;
      ctx.lineWidth = tool === 'pencil' ? Math.max(2, lineWidth * 0.5) : tool === 'eraser' ? lineWidth * 2 : lineWidth;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
      ctx.stroke();
      ctx.restore();
      renderComposite();
    } else {
      snapshotRef.current = ctx.getImageData(0, 0, SIZE, SIZE);
    }
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !startPtRef.current || !workCanvasRef.current) return;
    const ctx = workCanvasRef.current.getContext('2d')!;
    const pt = getPt(e);

    if (['pencil', 'brush', 'eraser'].includes(tool)) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : outlineMode ? '#0F172A' : strokeColor;
      ctx.lineWidth = tool === 'pencil' ? Math.max(2, lineWidth * 0.5) : tool === 'eraser' ? lineWidth * 2 : lineWidth;
      ctx.beginPath();
      ctx.moveTo(startPtRef.current.x, startPtRef.current.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      startPtRef.current = pt;
      renderComposite();
    } else if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
      drawShape(ctx, tool, startPtRef.current, pt);
      renderComposite();
    }
  };

  const handleUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    startPtRef.current = null;
    snapshotRef.current = null;
    commitActiveLayer();
  };

  const clearCanvas = () => {
    workCanvasRef.current?.getContext('2d')?.clearRect(0, 0, SIZE, SIZE);
    commitActiveLayer();
    renderComposite();
  };

  const handleSend = () => {
    const disp = displayCanvasRef.current;
    if (!disp) return;
    onSendToEditor(title.trim() || 'Custom Sketch', disp.toDataURL('image/png'));
  };

  const toolsList: Array<{ id: DrawTool; label: string; icon: typeof Pencil }> = [
    { id: 'brush', label: 'Brush', icon: Paintbrush },
    { id: 'pencil', label: 'Pencil', icon: Pencil },
    { id: 'eraser', label: 'Eraser', icon: Eraser },
    { id: 'line', label: 'Line', icon: Minus },
    { id: 'circle', label: 'Circle', icon: Circle },
    { id: 'square', label: 'Square', icon: Square },
    { id: 'rect', label: 'Rect', icon: Square },
    { id: 'triangle', label: 'Triangle', icon: Triangle },
    { id: 'heart', label: 'Heart', icon: Heart },
    { id: 'star', label: 'Star', icon: Star },
    { id: 'text', label: 'Text', icon: Type },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-studio-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Custom Drawing Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Draw black outlines with shapes, text, and layers—then send your sketch straight into the Colouring Editor to flood-fill.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSend}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition whitespace-nowrap cursor-pointer self-start"
        >
          <span>Colour This Drawing</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Canvas */}
        <div className="lg:col-span-8">
          <div className="aspect-square max-w-[640px] mx-auto rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-white shadow-sm">
            <canvas
              ref={displayCanvasRef}
              data-testid="custom-draw-canvas"
              onPointerDown={handleDown}
              onPointerMove={handleMove}
              onPointerUp={handleUp}
              onPointerCancel={handleUp}
              className="w-full h-full block touch-none cursor-crosshair"
            />
          </div>
        </div>

        {/* Right Studio Panel */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
          <div>
            <label htmlFor="custom-draw-title" className="block text-xs font-semibold mb-1.5">
              Drawing Title
            </label>
            <input
              id="custom-draw-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold">Drawing Tools</div>
            <div className="grid grid-cols-3 gap-1.5">
              {toolsList.map((item) => {
                const Icon = item.icon;
                const active = tool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTool(item.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {tool === 'text' && (
            <div>
              <label htmlFor="stamp-text" className="block text-xs font-semibold mb-1">
                Text Stamp (tap canvas to place)
              </label>
              <input
                id="stamp-text"
                type="text"
                value={textStamp}
                onChange={(e) => setTextStamp(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          )}

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="font-semibold">Black Outline Mode</span>
              <input
                type="checkbox"
                checked={outlineMode}
                onChange={(e) => setOutlineMode(e.target.checked)}
                className="accent-indigo-600 w-4 h-4"
              />
            </label>
            {!outlineMode && (
              <label className="flex items-center justify-between text-xs">
                <span>Stroke Colour</span>
                <input
                  type="color"
                  value={strokeColor}
                  onChange={(e) => setStrokeColor(e.target.value)}
                  className="w-9 h-7 rounded cursor-pointer"
                />
              </label>
            )}
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span>Line Weight</span>
                <span className="font-mono tabular-nums text-slate-500">{lineWidth}px</span>
              </div>
              <input type="range" min={2} max={24} value={lineWidth} onChange={(e) => setLineWidth(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
          </div>

          {/* Layer Management */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Layers
              </span>
              <button
                type="button"
                onClick={addLayer}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add
              </button>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs ${
                    activeLayerId === layer.id
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => switchLayer(layer.id)}
                    className="flex-1 text-left font-medium truncate cursor-pointer"
                  >
                    {layer.name}
                  </button>
                  <button
                    type="button"
                    aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                    onClick={() =>
                      setLayers((prev) =>
                        prev.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l))
                      )
                    }
                    className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {layer.visible ? <Eye className="w-3.5 h-3.5" aria-hidden="true" /> : <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />}
                  </button>
                  {layers.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Delete ${layer.name}`}
                      onClick={() => {
                        const rest = layers.filter((l) => l.id !== layer.id);
                        setLayers(rest);
                        if (activeLayerId === layer.id && rest[0]) switchLayer(rest[0].id);
                      }}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={clearCanvas}
            className="w-full py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear Active Layer</span>
          </button>
        </div>
      </div>
    </div>
  );
}
