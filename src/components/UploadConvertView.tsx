import { useEffect, useRef, useState } from 'react';
import { Upload, RotateCw, Wand2, ArrowRight, RefreshCw, AlertCircle, Crop } from 'lucide-react';
import {
  DEFAULT_CONVERSION_PARAMS,
  STYLE_PRESETS,
  type ConversionParams,
  type ConversionStyle,
  convertImageToLineArt,
} from '../utils/edgeDetection';

interface UploadConvertViewProps {
  aiPhotoConsent: boolean;
  onUpdateAiConsent: (consent: boolean) => void;
  onOpenConverted: (title: string, outlineDataUrl: string) => void;
}

const SAMPLE_PHOTOS = [
  { id: 'cat', label: 'Tabby Cat Portrait', url: '/src/assets/images/sample_photo_cat_1798282005878.jpg' },
  { id: 'lotus', label: 'Pink Lotus Flower', url: '/src/assets/images/sample_photo_lotus_1798282006024.jpg' },
  { id: 'car', label: 'Luxury Sports Car', url: '/src/assets/images/sample_photo_sportscar_1798282005753.jpg' },
];

export function UploadConvertView({
  aiPhotoConsent,
  onUpdateAiConsent,
  onOpenConverted,
}: UploadConvertViewProps) {
  const [sourceUrl, setSourceUrl] = useState<string>(SAMPLE_PHOTOS[1].url);
  const [sourceTitle, setSourceTitle] = useState<string>('Pink Lotus Colouring Page');
  const [params, setParams] = useState<ConversionParams>(DEFAULT_CONVERSION_PARAMS);
  const [rotation, setRotation] = useState(0);
  const [squareCrop, setSquareCrop] = useState(true);
  const [comparePos, setComparePos] = useState(50);
  const [convertedUrl, setConvertedUrl] = useState<string>('');
  const [processing, setProcessing] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const runLocalConversion = () => {
    if (!sourceUrl) return;
    setProcessing(true);
    setAiError('');

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 640;
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = size;
      srcCanvas.height = size;
      const sCtx = srcCanvas.getContext('2d')!;
      sCtx.fillStyle = '#FFFFFF';
      sCtx.fillRect(0, 0, size, size);

      sCtx.save();
      sCtx.translate(size / 2, size / 2);
      sCtx.rotate((rotation * Math.PI) / 180);
      const iw = img.width;
      const ih = img.height;
      if (squareCrop) {
        const scale = Math.max(size / iw, size / ih);
        sCtx.drawImage(img, (-iw * scale) / 2, (-ih * scale) / 2, iw * scale, ih * scale);
      } else {
        const scale = Math.min(size / iw, size / ih);
        sCtx.drawImage(img, (-iw * scale) / 2, (-ih * scale) / 2, iw * scale, ih * scale);
      }
      sCtx.restore();

      const srcData = sCtx.getImageData(0, 0, size, size);
      const lineArt = convertImageToLineArt(srcData.data, size, size, params);

      const outCanvas = document.createElement('canvas');
      outCanvas.width = size;
      outCanvas.height = size;
      const oCtx = outCanvas.getContext('2d')!;
      oCtx.putImageData(new ImageData(new Uint8ClampedArray(lineArt), size, size), 0, 0);
      setConvertedUrl(outCanvas.toDataURL('image/png'));
      setProcessing(false);
    };
    img.onerror = () => {
      setProcessing(false);
      setUploadError('Could not load image preview. Try another PNG, JPEG, or WebP image.');
    };
    img.src = sourceUrl;
  };

  useEffect(() => {
    const id = window.setTimeout(runLocalConversion, 90);
    return () => window.clearTimeout(id);
  }, [sourceUrl, params, rotation, squareCrop]);

  const handleFile = (file: File) => {
    setUploadError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Please upload a PNG, JPEG, or WebP photograph.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError('Please keep images under 8 MB for smooth processing.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
        setSourceTitle(file.name.replace(/\.[^.]+$/, '') || 'Uploaded Photo');
        setRotation(0);
      }
    };
    reader.readAsDataURL(file);
  };

  const applyStyle = (style: ConversionStyle) => {
    setParams((prev) => ({
      ...prev,
      ...STYLE_PRESETS[style].defaults,
      style,
    }));
  };

  const handleAiConvert = async () => {
    setAiError('');
    if (!aiPhotoConsent) {
      setAiError('Please confirm consent below before sending your image to Gemini AI.');
      return;
    }
    setAiLoading(true);
    try {
      // Ensure we send a PNG/JPEG data URL even if a sample image path was chosen
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('Failed to load source photo'));
        img.src = sourceUrl;
      });
      const c = document.createElement('canvas');
      c.width = Math.min(800, img.width);
      c.height = Math.round((img.height / img.width) * c.width);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      const imageDataUrl = c.toDataURL('image/jpeg', 0.88);

      const response = await fetch('/api/ai/convert-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl,
          style: STYLE_PRESETS[params.style].label,
          consent: true,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setAiError(data.error || 'AI conversion failed. Local outline preview remains ready.');
      } else if (data.imageDataUrl) {
        setConvertedUrl(data.imageDataUrl);
      }
    } catch {
      setAiError('Could not reach the server AI converter. You can colour the local line-art preview right away.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-studio-in">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Upload & Colour Converter
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Transform photographs into crisp, enclosed black-and-white colouring pages right on your device. Optional AI enhancement runs server-side only with your consent.
        </p>
      </div>

      {/* Upload Dropzone & Samples */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Preview & Compare */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-square max-w-[600px] mx-auto rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white select-none">
            {/* After (Line Art) */}
            {convertedUrl ? (
              <img
                src={convertedUrl}
                alt="Converted black-and-white colouring page preview"
                className="absolute inset-0 w-full h-full object-contain bg-white"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
                Generating outlines...
              </div>
            )}

            {/* Before (Original Photo clipped left) */}
            {sourceUrl && (
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ width: `${comparePos}%` }}
              >
                <img
                  src={sourceUrl}
                  alt="Original uploaded photo"
                  className="w-full h-full object-cover max-w-none"
                  style={{
                    width: '100%',
                    minWidth: '100%',
                    transform: `rotate(${rotation}deg)`,
                  }}
                />
              </div>
            )}

            {/* Split Divider Line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-indigo-600 shadow pointer-events-none"
              style={{ left: `${comparePos}%` }}
            />
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-900/75 text-white text-[11px] font-medium">
              Before
            </div>
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-slate-900/75 text-white text-[11px] font-medium">
              {processing ? 'Updating...' : 'After'}
            </div>
          </div>

          <div className="max-w-[600px] mx-auto space-y-3">
            <label className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span className="whitespace-nowrap">Before / After</span>
              <input
                type="range"
                min={0}
                max={100}
                value={comparePos}
                onChange={(e) => setComparePos(Number(e.target.value))}
                className="flex-1 accent-indigo-600"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Rotate 90°</span>
              </button>
              <button
                type="button"
                onClick={() => setSquareCrop((c) => !c)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Crop className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{squareCrop ? 'Crop: Fill Square' : 'Crop: Fit Full'}</span>
              </button>
              <button
                type="button"
                onClick={runLocalConversion}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Regenerate</span>
              </button>
              <button
                type="button"
                onClick={() => convertedUrl && onOpenConverted(sourceTitle, convertedUrl)}
                disabled={!convertedUrl}
                className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition disabled:opacity-40 cursor-pointer"
              >
                <span>Start Colouring</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="lg:col-span-5 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          {/* File Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-4 text-center space-y-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
              className="hidden"
            />
            <Upload className="w-6 h-6 mx-auto text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Drop any photo here (PNG, JPEG, WebP up to 8 MB)
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              Choose Photo
            </button>
            {uploadError && <p className="text-xs text-rose-600">{uploadError}</p>}
          </div>

          {/* Sample Photos */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Try a Studio Sample Photo
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SAMPLE_PHOTOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSourceUrl(s.url);
                    setSourceTitle(s.label);
                    setRotation(0);
                  }}
                  className={`rounded-lg overflow-hidden border text-left cursor-pointer ${
                    sourceUrl === s.url ? 'border-indigo-600 ring-1 ring-indigo-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <img src={s.url} alt={s.label} referrerPolicy="no-referrer" className="w-full h-14 object-cover" />
                  <div className="px-1.5 py-1 text-[10px] font-medium truncate text-slate-700 dark:text-slate-300">{s.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 8 Style Presets */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Conversion Style</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(STYLE_PRESETS) as ConversionStyle[]).map((styleKey) => (
                <button
                  key={styleKey}
                  type="button"
                  onClick={() => applyStyle(styleKey)}
                  className={`px-2.5 py-2 rounded-lg border text-xs font-medium text-left transition cursor-pointer ${
                    params.style === styleKey
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {STYLE_PRESETS[styleKey].label}
                </button>
              ))}
            </div>
          </div>

          {/* 8 Live Adjustment Sliders */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Outline Controls</div>
            {([
              { key: 'outlineThickness', label: 'Outline Thickness', min: 1, max: 4, step: 1 },
              { key: 'edgeSensitivity', label: 'Edge Sensitivity', min: 10, max: 100, step: 1 },
              { key: 'detailLevel', label: 'Detail Level', min: 0, max: 100, step: 1 },
              { key: 'backgroundRemoval', label: 'Background Removal', min: 0, max: 100, step: 1 },
              { key: 'noiseReduction', label: 'Noise Reduction', min: 0, max: 3, step: 1 },
              { key: 'gapClosing', label: 'Gap Closing', min: 0, max: 2, step: 1 },
              { key: 'contrast', label: 'Contrast', min: 50, max: 200, step: 5 },
              { key: 'brightness', label: 'Brightness', min: -60, max: 60, step: 2 },
            ] as const).map((ctrl) => (
              <label key={ctrl.key} className="block text-xs">
                <div className="flex justify-between mb-0.5 text-slate-600 dark:text-slate-400">
                  <span>{ctrl.label}</span>
                  <span className="font-mono tabular-nums">{params[ctrl.key]}</span>
                </div>
                <input
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={params[ctrl.key]}
                  onChange={(e) => setParams((p) => ({ ...p, [ctrl.key]: Number(e.target.value) }))}
                  className="w-full accent-indigo-600"
                />
              </label>
            ))}
          </div>

          {/* Optional Consent-Gated Gemini AI Enhancement */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={aiPhotoConsent}
                onChange={(e) => onUpdateAiConsent(e.target.checked)}
                className="mt-0.5 accent-indigo-600"
              />
              <span>
                I consent to sending this image to the server-side Gemini AI service for optional line-art enhancement. (Local conversion stays completely on your device.)
              </span>
            </label>
            <button
              type="button"
              onClick={handleAiConvert}
              disabled={aiLoading}
              className="w-full py-2.5 rounded-lg border border-indigo-600 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-500/10 inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Wand2 className="w-4 h-4" aria-hidden="true" />
              <span>{aiLoading ? 'Enhancing with Gemini AI...' : 'Enhance with Gemini AI'}</span>
            </button>
            {aiError && (
              <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{aiError}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
