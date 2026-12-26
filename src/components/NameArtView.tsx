import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { triggerDownload } from '../utils/exportArtwork';

interface NameArtViewProps {
  onOpenInEditor: (title: string, outlineDataUrl: string) => void;
}

type NameStyle =
  | 'bubble'
  | '3d'
  | 'floral'
  | 'mandala'
  | 'heart'
  | 'crown'
  | 'cartoon'
  | 'graffiti'
  | 'traditional';

const NAME_STYLES: Array<{ id: NameStyle; label: string }> = [
  { id: 'bubble', label: 'Bubble Letters' },
  { id: '3d', label: '3D Block' },
  { id: 'floral', label: 'Floral Frame' },
  { id: 'mandala', label: 'Mandala Ring' },
  { id: 'heart', label: 'Heart Decor' },
  { id: 'crown', label: 'Royal Crown' },
  { id: 'cartoon', label: 'Playful Cartoon' },
  { id: 'graffiti', label: 'Bold Graffiti' },
  { id: 'traditional', label: 'Traditional Arch' },
];

const FONTS = [
  { id: 'Plus Jakarta Sans', label: 'Modern Rounded' },
  { id: 'Georgia', label: 'Classic Serif' },
  { id: 'Noto Sans Devanagari', label: 'Hindi / Devanagari' },
  { id: 'Trebuchet MS', label: 'Comic / Friendly' },
  { id: 'Impact', label: 'Heavy Display' },
];

export function NameArtView({ onOpenInEditor }: NameArtViewProps) {
  const [text, setText] = useState('AARAV');
  const [subtitle, setSubtitle] = useState('');
  const [style, setStyle] = useState<NameStyle>('mandala');
  const [font, setFont] = useState('Plus Jakarta Sans');
  const [fontSize, setFontSize] = useState(140);
  const [letterSpacing, setLetterSpacing] = useState(4);
  const [strokeWidth, setStrokeWidth] = useState(9);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 900;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Outer frame border
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.strokeRect(20, 20, size - 40, size - 40);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(36, 36, size - 72, size - 72);

    ctx.save();
    ctx.translate(size / 2, size / 2);

    // Style-specific enclosed black-and-white decorations
    if (style === 'mandala') {
      const petals = 16;
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / petals);
        ctx.beginPath();
        ctx.ellipse(0, -320, 32, 68, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -320, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 265, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.stroke();
    } else if (style === 'floral') {
      const corners = [
        [-330, -330],
        [330, -330],
        [-330, 330],
        [330, 330],
      ];
      corners.forEach(([cx, cy]) => {
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((i * Math.PI) / 3);
          ctx.beginPath();
          ctx.ellipse(0, -45, 22, 38, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.stroke();
      });
    } else if (style === 'heart') {
      const drawHeart = (hx: number, hy: number, s: number) => {
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(s, s);
        ctx.beginPath();
        ctx.moveTo(0, 35);
        ctx.bezierCurveTo(-55, -10, -55, -55, 0, -25);
        ctx.bezierCurveTo(55, -55, 55, -10, 0, 35);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 4 / s;
        ctx.stroke();
        ctx.restore();
      };
      drawHeart(0, -220, 1.5);
      drawHeart(-260, -180, 0.85);
      drawHeart(260, -180, 0.85);
      drawHeart(0, 240, 1.15);
    } else if (style === 'crown') {
      ctx.save();
      ctx.translate(0, -230);
      ctx.beginPath();
      ctx.moveTo(-130, 50);
      ctx.lineTo(-155, -55);
      ctx.lineTo(-65, 0);
      ctx.lineTo(0, -90);
      ctx.lineTo(65, 0);
      ctx.lineTo(155, -55);
      ctx.lineTo(130, 50);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeRect(-130, 50, 260, 30);
      [-155, 0, 155].forEach((cx, idx) => {
        ctx.beginPath();
        ctx.arc(cx, idx === 1 ? -102 : -66, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    } else if (style === 'traditional') {
      ctx.beginPath();
      ctx.arc(0, 0, 345, Math.PI, 0);
      ctx.lineTo(345, 290);
      ctx.lineTo(-345, 290);
      ctx.closePath();
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 315, Math.PI, 0);
      ctx.lineTo(315, 260);
      ctx.lineTo(-315, 260);
      ctx.closePath();
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (style === 'graffiti') {
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 320, Math.sin(ang) * 260, 26 + (i % 2) * 14, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    ctx.restore();

    // Render outlined name text with crisp white interiors ready for individual letter colouring!
    const displayText = text.trim() || 'YOUR NAME';
    ctx.save();
    ctx.translate(size / 2, size / 2 + (subtitle.trim() ? -28 : 10));
    if (style === 'cartoon' || style === 'graffiti') {
      ctx.rotate(-0.04);
    }

    const measureTrackedWidth = (str: string) => {
      if (letterSpacing === 0 || /[\u0900-\u097F]/.test(str)) {
        return ctx.measureText(str).width;
      }
      const chars = Array.from(str);
      return (
        chars.reduce((acc, ch) => acc + ctx.measureText(ch).width, 0) +
        letterSpacing * Math.max(0, chars.length - 1)
      );
    };

    const maxInnerWidth = style === 'mandala' ? 450 : style === 'traditional' ? 560 : 720;
    let effectiveSize = fontSize;
    ctx.font = `800 ${effectiveSize}px "${font}", "Noto Sans Devanagari", sans-serif`;
    const rawW = measureTrackedWidth(displayText);
    if (rawW > maxInnerWidth) {
      effectiveSize = Math.max(44, Math.floor((fontSize * maxInnerWidth) / rawW));
      ctx.font = `800 ${effectiveSize}px "${font}", "Noto Sans Devanagari", sans-serif`;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const drawTrackedText = (str: string, yOffset: number, mode: 'stroke' | 'fill', xOff = 0) => {
      if (letterSpacing === 0 || /[\u0900-\u097F]/.test(str)) {
        if (mode === 'stroke') ctx.strokeText(str, xOff, yOffset);
        else ctx.fillText(str, xOff, yOffset);
        return;
      }
      const chars = Array.from(str);
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      const totalW = widths.reduce((a, b) => a + b, 0) + letterSpacing * (chars.length - 1);
      let cursor = -totalW / 2 + xOff;
      chars.forEach((ch, idx) => {
        const cx = cursor + widths[idx] / 2;
        if (mode === 'stroke') ctx.strokeText(ch, cx, yOffset);
        else ctx.fillText(ch, cx, yOffset);
        cursor += widths[idx] + letterSpacing;
      });
    };

    // Crisp white knockout halo behind lettering so decorative lines never collide
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = (style === 'bubble' ? strokeWidth + 6 : strokeWidth) + 14;
    drawTrackedText(displayText, 0, 'stroke');

    if (style === '3d') {
      for (let d = 14; d >= 2; d -= 3) {
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = strokeWidth;
        drawTrackedText(displayText, d, 'stroke', d);
        ctx.fillStyle = '#FFFFFF';
        drawTrackedText(displayText, d, 'fill', d);
      }
    }

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = style === 'bubble' ? strokeWidth + 6 : strokeWidth;
    drawTrackedText(displayText, 0, 'stroke');
    ctx.fillStyle = '#FFFFFF';
    drawTrackedText(displayText, 0, 'fill');

    // Optional subtitle message
    if (subtitle.trim()) {
      const subFont = Math.min(44, Math.max(26, Math.round(effectiveSize * 0.42)));
      ctx.font = `700 ${subFont}px "${font}", "Noto Sans Devanagari", sans-serif`;
      const subText = subtitle.trim();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 14;
      ctx.strokeText(subText, 0, effectiveSize * 0.85);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 6;
      ctx.strokeText(subText, 0, effectiveSize * 0.85);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(subText, 0, effectiveSize * 0.85);
    }

    ctx.restore();
  }, [text, subtitle, style, font, fontSize, letterSpacing, strokeWidth]);

  const handleOpen = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onOpenInEditor(`Name Art: ${text.trim() || 'Untitled'}`, canvas.toDataURL('image/png'));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-studio-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Personalised Name Art
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Create outlined English or Hindi names, couple messages, numbers, and birthday banners ready for individual letter colouring.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <div className="aspect-square max-w-[580px] mx-auto rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white shadow-sm">
            <canvas
              ref={canvasRef}
              data-testid="name-art-canvas"
              className="w-full h-full object-contain block"
            />
          </div>
          <div className="max-w-[580px] mx-auto mt-4 flex flex-wrap gap-3 justify-end">
            <button
              type="button"
              onClick={() => canvasRef.current && triggerDownload(canvasRef.current.toDataURL('image/png'), `${(text || 'name-art').toLowerCase()}.png`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Outline</span>
            </button>
            <button
              type="button"
              onClick={handleOpen}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              <span>Open in Colouring Editor</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
          <div>
            <label htmlFor="name-art-text" className="block text-xs font-semibold mb-1.5">
              Name, Word, or Hindi Text
            </label>
            <input
              id="name-art-text"
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g., AARAV, आरव, HAPPY BIRTHDAY"
              maxLength={24}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div>
            <label htmlFor="name-art-sub" className="block text-xs font-semibold mb-1.5">
              Optional Second Line
            </label>
            <input
              id="name-art-sub"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g., Happy Birthday, 2026, Forever"
              maxLength={28}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div>
            <div className="text-xs font-semibold mb-2">Typography Style</div>
            <div className="grid grid-cols-3 gap-1.5">
              {NAME_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStyle(st.id)}
                  className={`px-2 py-2 rounded-lg border text-xs font-medium transition cursor-pointer ${
                    style === st.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="name-art-font" className="block text-xs font-semibold mb-1.5">
              Font Family
            </label>
            <select
              id="name-art-font"
              value={font}
              onChange={(e) => setFont(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {FONTS.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span>Text Size</span>
                <span className="font-mono tabular-nums text-slate-500">{fontSize}px</span>
              </div>
              <input type="range" min={60} max={220} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span>Letter Spacing</span>
                <span className="font-mono tabular-nums text-slate-500">{letterSpacing}px</span>
              </div>
              <input type="range" min={0} max={36} value={letterSpacing} onChange={(e) => setLetterSpacing(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <label className="block text-xs">
              <div className="flex justify-between mb-1">
                <span>Border Thickness</span>
                <span className="font-mono tabular-nums text-slate-500">{strokeWidth}px</span>
              </div>
              <input type="range" min={4} max={18} value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
