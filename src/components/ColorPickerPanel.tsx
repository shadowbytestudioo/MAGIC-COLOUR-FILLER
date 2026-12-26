import { useEffect, useRef, useState } from 'react';
import { Heart, Plus, Lock, Trash2 } from 'lucide-react';
import type { CustomPalette, PatternType } from '../types';
import {
  GRADIENT_PRESETS,
  PRESET_PALETTES,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  rgbToHex,
} from '../utils/colorMath';

interface ColorPickerPanelProps {
  selectedColor: string;
  onSelectColor: (hex: string) => void;
  selectedGradient: { from: string; to: string };
  onSelectGradient: (grad: { from: string; to: string }) => void;
  selectedPattern: PatternType;
  onSelectPattern: (pat: PatternType) => void;
  recentColors: string[];
  favouriteColors: string[];
  onToggleFavouriteColor: (hex: string) => void;
  customPalettes: CustomPalette[];
  onAddCustomPalette: (name: string, colors: string[]) => void;
  onDeleteCustomPalette: (id: string) => void;
  completedCount: number;
}

const PATTERN_OPTIONS: Array<{ id: PatternType; label: string }> = [
  { id: 'dots', label: 'Polka Dots' },
  { id: 'stripes', label: 'Diagonal Stripes' },
  { id: 'grid', label: 'Soft Grid' },
  { id: 'stars', label: 'Twinkle Stars' },
  { id: 'glitter', label: 'Glitter Specks' },
  { id: 'waves', label: 'Ocean Waves' },
];

export function ColorPickerPanel({
  selectedColor,
  onSelectColor,
  selectedGradient,
  onSelectGradient,
  selectedPattern,
  onSelectPattern,
  recentColors,
  favouriteColors,
  onToggleFavouriteColor,
  customPalettes,
  onAddCustomPalette,
  onDeleteCustomPalette,
  completedCount,
}: ColorPickerPanelProps) {
  const [tab, setTab] = useState<'palettes' | 'custom' | 'fx'>('palettes');
  const [hexInput, setHexInput] = useState(selectedColor);
  const [newPaletteName, setNewPaletteName] = useState('');
  const [draftColors, setDraftColors] = useState<string[]>([selectedColor, '#E11D48', '#F59E0B', '#10B981']);
  const wheelRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setHexInput(selectedColor);
  }, [selectedColor]);

  // Draw interactive HSL colour wheel when custom tab opens
  useEffect(() => {
    if (tab !== 'custom') return;
    const canvas = wheelRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const radius = size / 2;
    const image = ctx.createImageData(size, size);
    const data = image.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - radius;
        const dy = y - radius;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= radius) {
          const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          const sat = Math.min(100, (dist / radius) * 100);
          const hex = hslToHex(angle, sat, 50);
          const { r, g, b } = hexToRgb(hex);
          const idx = (y * size + x) * 4;
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        }
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [tab]);

  const handleWheelPick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const radius = canvas.width / 2;
    const dx = x - radius;
    const dy = y - radius;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > radius) return;
    const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    const sat = Math.min(100, (dist / radius) * 100);
    const currentL = hexToHsl(selectedColor).l;
    onSelectColor(hslToHex(angle, sat, Math.max(15, Math.min(85, currentL))));
  };

  const rgb = hexToRgb(selectedColor);
  const hsl = hexToHsl(selectedColor);
  const isFav = favouriteColors.includes(selectedColor.toUpperCase());

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const norm = normalizeHex(val);
    if (norm) onSelectColor(norm);
  };

  const handleCreatePalette = () => {
    const name = newPaletteName.trim();
    if (!name || draftColors.length === 0) return;
    onAddCustomPalette(name, draftColors);
    setNewPaletteName('');
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Active Colour Header + Direct HEX Entry */}
      <div className="flex items-center gap-3">
        <label className="relative w-12 h-12 rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden shrink-0 cursor-pointer shadow-xs" style={{ backgroundColor: selectedColor }}>
          <input
            type="color"
            value={selectedColor}
            onChange={(e) => onSelectColor(e.target.value.toUpperCase())}
            aria-label="System colour picker"
            className="opacity-0 w-full h-full cursor-pointer"
          />
        </label>
        <div className="flex-1 min-w-0">
          <label htmlFor="mcf-hex-input" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
            HEX Colour
          </label>
          <input
            id="mcf-hex-input"
            type="text"
            value={hexInput}
            onChange={(e) => handleHexChange(e.target.value)}
            maxLength={7}
            className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 uppercase tabular-nums"
          />
        </div>
        <button
          type="button"
          onClick={() => onToggleFavouriteColor(selectedColor)}
          aria-label={isFav ? 'Remove colour from favourites' : 'Save colour to favourites'}
          className={`min-h-[40px] min-w-[40px] rounded-lg border flex items-center justify-center transition cursor-pointer ${
            isFav
              ? 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-400'
              : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
        {([
          { id: 'palettes', label: 'Palettes' },
          { id: 'custom', label: 'Wheel & RGB' },
          { id: 'fx', label: 'FX & Fill' },
        ] as const).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition whitespace-nowrap cursor-pointer ${
              tab === item.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'palettes' && (
        <div className="space-y-4">
          {/* Recent Colours */}
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
              Recent Colours
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {recentColors.slice(0, 8).map((c) => (
                <button
                  key={`recent-${c}`}
                  type="button"
                  aria-label={`Select colour ${c}`}
                  onClick={() => onSelectColor(c)}
                  className={`aspect-square rounded-lg border cursor-pointer transition-transform hover:scale-105 ${
                    selectedColor.toUpperCase() === c.toUpperCase()
                      ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900 border-white'
                      : 'border-black/10 dark:border-white/10'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Favourite Colours */}
          {favouriteColors.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                Favourite Colours
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {favouriteColors.slice(0, 16).map((c) => (
                  <button
                    key={`fav-${c}`}
                    type="button"
                    aria-label={`Select favourite colour ${c}`}
                    onClick={() => onSelectColor(c)}
                    className={`aspect-square rounded-lg border cursor-pointer transition-transform hover:scale-105 ${
                      selectedColor.toUpperCase() === c.toUpperCase()
                        ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900 border-white'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Preset Collections */}
          <div className="space-y-3">
            {PRESET_PALETTES.map((pal) => {
              const locked = Boolean(pal.minCompleted && completedCount < pal.minCompleted);
              return (
                <div key={pal.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      {pal.label}
                    </span>
                    {locked && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        Finish 1 artwork
                      </span>
                    )}
                  </div>
                  <div className={`grid grid-cols-8 gap-1.5 ${locked ? 'opacity-45 pointer-events-none' : ''}`}>
                    {pal.colors.map((c) => (
                      <button
                        key={`${pal.id}-${c}`}
                        type="button"
                        disabled={locked}
                        aria-label={`Select ${pal.label} colour ${c}`}
                        onClick={() => onSelectColor(c)}
                        className={`aspect-square rounded-lg border cursor-pointer transition-transform hover:scale-105 ${
                          selectedColor.toUpperCase() === c.toUpperCase()
                            ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900 border-white'
                            : 'border-black/10 dark:border-white/10'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Custom User Palettes */}
          {customPalettes.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              {customPalettes.map((pal) => (
                <div key={pal.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {pal.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomPalette(pal.id)}
                      aria-label={`Delete palette ${pal.name}`}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="grid grid-cols-8 gap-1.5">
                    {pal.colors.map((c, idx) => (
                      <button
                        key={`${pal.id}-${idx}`}
                        type="button"
                        onClick={() => onSelectColor(c)}
                        aria-label={`Select colour ${c}`}
                        className="aspect-square rounded-lg border border-black/10 dark:border-white/10 cursor-pointer hover:scale-105 transition-transform"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Create New Palette */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Create Custom Palette
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {draftColors.map((c, idx) => (
                <button
                  key={`draft-${idx}`}
                  type="button"
                  onClick={() => setDraftColors(draftColors.filter((_, i) => i !== idx))}
                  aria-label={`Remove draft colour ${c}`}
                  className="w-6 h-6 rounded-md border border-black/10 cursor-pointer"
                  style={{ backgroundColor: c }}
                />
              ))}
              <button
                type="button"
                onClick={() => setDraftColors([...draftColors.slice(0, 7), selectedColor])}
                aria-label="Add current colour to palette draft"
                className="w-6 h-6 rounded-md border border-dashed border-slate-400 flex items-center justify-center text-slate-500 hover:text-indigo-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Palette name"
                value={newPaletteName}
                onChange={(e) => setNewPaletteName(e.target.value)}
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleCreatePalette}
                disabled={!newPaletteName.trim() || draftColors.length === 0}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'custom' && (
        <div className="space-y-4">
          {/* Interactive Colour Wheel */}
          <div className="flex justify-center">
            <canvas
              ref={wheelRef}
              width={180}
              height={180}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                handleWheelPick(e);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) handleWheelPick(e);
              }}
              aria-label="Interactive colour wheel"
              className="w-[180px] h-[180px] rounded-full cursor-crosshair border border-slate-200 dark:border-slate-700 shadow-inner"
            />
          </div>

          {/* RGB Sliders */}
          <div className="space-y-2">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">RGB</div>
            {([
              { key: 'r', label: 'R', val: rgb.r, max: 255, accent: 'accent-rose-500' },
              { key: 'g', label: 'G', val: rgb.g, max: 255, accent: 'accent-emerald-500' },
              { key: 'b', label: 'B', val: rgb.b, max: 255, accent: 'accent-blue-500' },
            ] as const).map((ch) => (
              <label key={ch.key} className="flex items-center gap-2 text-xs">
                <span className="w-4 font-mono text-slate-600 dark:text-slate-400">{ch.label}</span>
                <input
                  type="range"
                  min={0}
                  max={ch.max}
                  value={ch.val}
                  onChange={(e) => {
                    const next = { ...rgb, [ch.key]: Number(e.target.value) };
                    onSelectColor(rgbToHex(next.r, next.g, next.b));
                  }}
                  className={`flex-1 ${ch.accent}`}
                />
                <span className="w-8 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{ch.val}</span>
              </label>
            ))}
          </div>

          {/* HSL Sliders */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">HSL</div>
            {([
              { key: 'h', label: 'H', val: hsl.h, max: 360, unit: '°' },
              { key: 's', label: 'S', val: hsl.s, max: 100, unit: '%' },
              { key: 'l', label: 'L', val: hsl.l, max: 100, unit: '%' },
            ] as const).map((ch) => (
              <label key={ch.key} className="flex items-center gap-2 text-xs">
                <span className="w-4 font-mono text-slate-600 dark:text-slate-400">{ch.label}</span>
                <input
                  type="range"
                  min={0}
                  max={ch.max}
                  value={ch.val}
                  onChange={(e) => {
                    const next = { ...hsl, [ch.key]: Number(e.target.value) };
                    onSelectColor(hslToHex(next.h, next.s, next.l));
                  }}
                  className="flex-1 accent-indigo-600"
                />
                <span className="w-9 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {ch.val}{ch.unit}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'fx' && (
        <div className="space-y-4">
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
              Gradient Fills
            </div>
            <div className="grid grid-cols-2 gap-2">
              {GRADIENT_PRESETS.map((g) => {
                const active = selectedGradient.from === g.from && selectedGradient.to === g.to;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSelectGradient({ from: g.from, to: g.to })}
                    className={`rounded-lg p-2 border text-left transition cursor-pointer ${
                      active
                        ? 'border-indigo-500 ring-1 ring-indigo-500'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div
                      className="h-6 rounded-md mb-1"
                      style={{ background: `linear-gradient(135deg, ${g.from}, ${g.to})` }}
                    />
                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {g.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
              Pattern & Glitter Fills
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PATTERN_OPTIONS.map((pat) => {
                const active = selectedPattern === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => onSelectPattern(pat.id)}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-medium text-left transition cursor-pointer ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {pat.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Select the Gradient or Pattern tool from the left toolbar to fill any enclosed area.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
