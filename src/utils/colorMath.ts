export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): RGB {
  const normalized = normalizeHex(hex) ?? '#4F46E5';
  const raw = normalized.slice(1);
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl(r: number, g: number, b: number): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const val = Math.round(ln * 255);
    return { r: val, g: val, b: val };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

export function hexToHsl(hex: string): HSL {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

export function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

export function getRelativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getReadableTextColor(hex: string): '#0F172A' | '#FFFFFF' {
  const { r, g, b } = hexToRgb(hex);
  return getRelativeLuminance(r, g, b) > 150 ? '#0F172A' : '#FFFFFF';
}

export const PRESET_PALETTES: Array<{ id: string; label: string; colors: string[]; minCompleted?: number }> = [
  {
    id: 'studio-core',
    label: 'Studio',
    colors: ['#4F46E5', '#7C3AED', '#E11D48', '#F59E0B', '#10B981', '#06B6D4', '#2563EB', '#0F172A'],
  },
  {
    id: 'pastel',
    label: 'Pastel',
    colors: ['#FBCFE8', '#DDD6FE', '#BAE6FD', '#BBF7D0', '#FEF08A', '#FED7AA', '#FECDD3', '#E2E8F0'],
  },
  {
    id: 'neon',
    label: 'Neon',
    colors: ['#FF2E93', '#A855F7', '#00E5FF', '#22FF88', '#FFE600', '#FF6B00', '#38BDF8', '#F43F5E'],
  },
  {
    id: 'metallic',
    label: 'Metallic',
    colors: ['#D4AF37', '#B8860B', '#C0C0C0', '#94A3B8', '#CD7F32', '#B76E79', '#64748B', '#475569'],
  },
  {
    id: 'skin-tones',
    label: 'Skin',
    colors: ['#FDE7D6', '#F4CFAF', '#E4B187', '#CE9367', '#AD7149', '#8B5434', '#693B22', '#472615'],
  },
  {
    id: 'dark',
    label: 'Deep',
    colors: ['#1E1B4B', '#3B0764', '#4C0519', '#064E3B', '#0C4A6E', '#451A03', '#1E293B', '#09090B'],
  },
  {
    id: 'rainbow',
    label: 'Rainbow',
    colors: ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#3B82F6', '#6366F1', '#D946EF'],
  },
  {
    id: 'festive-gold',
    label: 'Royal Gold',
    colors: ['#B91C1C', '#DC2626', '#D97706', '#FBBF24', '#065F46', '#7E22CE', '#9D174D', '#78350F'],
    minCompleted: 1,
  },
];

export const GRADIENT_PRESETS: Array<{ id: string; label: string; from: string; to: string }> = [
  { id: 'sunset', label: 'Sunset', from: '#F97316', to: '#EC4899' },
  { id: 'ocean', label: 'Ocean', from: '#06B6D4', to: '#4F46E5' },
  { id: 'meadow', label: 'Meadow', from: '#84CC16', to: '#0D9488' },
  { id: 'berry', label: 'Berry', from: '#9333EA', to: '#E11D48' },
  { id: 'gold', label: 'Gold', from: '#FDE047', to: '#D97706' },
  { id: 'aurora', label: 'Aurora', from: '#22D3EE', to: '#A855F7' },
];
