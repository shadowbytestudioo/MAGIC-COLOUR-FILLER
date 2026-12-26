export type ConversionStyle =
  | 'simple'
  | 'detailed'
  | 'cartoon'
  | 'anime'
  | 'sketch'
  | 'portrait'
  | 'kids'
  | 'pro';

export interface ConversionParams {
  style: ConversionStyle;
  outlineThickness: number; // 1 - 4
  edgeSensitivity: number; // 10 - 100
  detailLevel: number; // 0 - 100
  backgroundRemoval: number; // 0 - 100
  noiseReduction: number; // 0 - 3
  gapClosing: number; // 0 - 2
  contrast: number; // 50 - 200
  brightness: number; // -60 - 60
}

export const STYLE_PRESETS: Record<
  ConversionStyle,
  { label: string; description: string; defaults: Partial<ConversionParams> }
> = {
  simple: {
    label: 'Simple Outline',
    description: 'Clean major contours with wide white regions',
    defaults: { outlineThickness: 2, edgeSensitivity: 38, detailLevel: 25, noiseReduction: 2, gapClosing: 1, backgroundRemoval: 65, contrast: 120 },
  },
  detailed: {
    label: 'Detailed Outline',
    description: 'Rich textures and fine internal shapes',
    defaults: { outlineThickness: 1, edgeSensitivity: 68, detailLevel: 80, noiseReduction: 1, gapClosing: 0, backgroundRemoval: 40, contrast: 130 },
  },
  cartoon: {
    label: 'Cartoon Style',
    description: 'Bold rounded ink contours and simplified shapes',
    defaults: { outlineThickness: 3, edgeSensitivity: 48, detailLevel: 35, noiseReduction: 2, gapClosing: 2, backgroundRemoval: 70, contrast: 145 },
  },
  anime: {
    label: 'Anime Style',
    description: 'Crisp high-contrast line work with sharp highlights',
    defaults: { outlineThickness: 2, edgeSensitivity: 58, detailLevel: 55, noiseReduction: 1, gapClosing: 1, backgroundRemoval: 75, contrast: 150 },
  },
  sketch: {
    label: 'Pencil Sketch',
    description: 'Soft tonal shading lines inspired by graphite drawing',
    defaults: { outlineThickness: 1, edgeSensitivity: 72, detailLevel: 85, noiseReduction: 0, gapClosing: 0, backgroundRemoval: 25, contrast: 115 },
  },
  portrait: {
    label: 'Portrait Outline',
    description: 'Balanced smoothing that keeps facial features clear',
    defaults: { outlineThickness: 1, edgeSensitivity: 52, detailLevel: 50, noiseReduction: 2, gapClosing: 1, backgroundRemoval: 60, contrast: 125 },
  },
  kids: {
    label: 'Kids Colouring',
    description: 'Extra thick borders and big simple enclosed shapes',
    defaults: { outlineThickness: 4, edgeSensitivity: 30, detailLevel: 15, noiseReduction: 3, gapClosing: 2, backgroundRemoval: 80, contrast: 150 },
  },
  pro: {
    label: 'Professional Line Art',
    description: 'Precision crisp black ink optimised for flood fill',
    defaults: { outlineThickness: 2, edgeSensitivity: 62, detailLevel: 65, noiseReduction: 1, gapClosing: 1, backgroundRemoval: 85, contrast: 160 },
  },
};

export const DEFAULT_CONVERSION_PARAMS: ConversionParams = {
  style: 'pro',
  outlineThickness: 2,
  edgeSensitivity: 55,
  detailLevel: 55,
  backgroundRemoval: 65,
  noiseReduction: 1,
  gapClosing: 1,
  contrast: 135,
  brightness: 0,
};

function boxBlur(src: Float32Array, width: number, height: number, passes: number): Float32Array {
  let current = src;
  for (let p = 0; p < passes; p++) {
    const next = new Float32Array(current.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let count = 0;
        const y0 = Math.max(0, y - 1);
        const y1 = Math.min(height - 1, y + 1);
        const x0 = Math.max(0, x - 1);
        const x1 = Math.min(width - 1, x + 1);
        for (let ny = y0; ny <= y1; ny++) {
          const row = ny * width;
          for (let nx = x0; nx <= x1; nx++) {
            sum += current[row + nx];
            count++;
          }
        }
        next[y * width + x] = sum / count;
      }
    }
    current = next;
  }
  return current;
}

function dilateBinary(src: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  if (radius <= 0) return src;
  const out = new Uint8Array(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let hit = 0;
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(height - 1, y + radius);
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      for (let ny = y0; ny <= y1 && !hit; ny++) {
        const row = ny * width;
        for (let nx = x0; nx <= x1; nx++) {
          if (src[row + nx]) {
            hit = 1;
            break;
          }
        }
      }
      out[y * width + x] = hit;
    }
  }
  return out;
}

function erodeBinary(src: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  if (radius <= 0) return src;
  const out = new Uint8Array(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let keep = 1;
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(height - 1, y + radius);
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      for (let ny = y0; ny <= y1 && keep; ny++) {
        const row = ny * width;
        for (let nx = x0; nx <= x1; nx++) {
          if (!src[row + nx]) {
            keep = 0;
            break;
          }
        }
      }
      out[y * width + x] = keep;
    }
  }
  return out;
}

/**
 * Pure deterministic converter from RGBA photo pixels to clean black-and-white colouring page RGBA pixels.
 * White background (255,255,255,255) + crisp black ink lines (15,23,42,255) suitable for flood-fill.
 */
export function convertImageToLineArt(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  params: ConversionParams
): Uint8ClampedArray {
  const total = width * height;
  const gray = new Float32Array(total);
  const contrastFactor = params.contrast / 100;

  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    let lum = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
    lum = (lum - 128) * contrastFactor + 128 + params.brightness;
    gray[i] = Math.max(0, Math.min(255, lum));
  }

  const smoothed = params.noiseReduction > 0 ? boxBlur(gray, width, height, Math.round(params.noiseReduction)) : gray;

  // Estimate border background luminance for soft background suppression
  let borderSum = 0;
  let borderCount = 0;
  for (let x = 0; x < width; x += 2) {
    borderSum += smoothed[x] + smoothed[(height - 1) * width + x];
    borderCount += 2;
  }
  for (let y = 0; y < height; y += 2) {
    borderSum += smoothed[y * width] + smoothed[y * width + (width - 1)];
    borderCount += 2;
  }
  const bgLum = borderCount > 0 ? borderSum / borderCount : 240;

  // Sobel edge magnitude + gentle XDoG-like local contrast for sketch/portrait fidelity
  const edgeThreshold = 135 - (params.edgeSensitivity / 100) * 105; // higher sensitivity => lower threshold
  const detailBoost = params.detailLevel / 100;
  const bgSuppress = (params.backgroundRemoval / 100) * 30;
  const binary = new Uint8Array(total);

  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const p = row + x;
      const tl = smoothed[p - width - 1];
      const tc = smoothed[p - width];
      const tr = smoothed[p - width + 1];
      const ml = smoothed[p - 1];
      const mc = smoothed[p];
      const mr = smoothed[p + 1];
      const bl = smoothed[p + width - 1];
      const bc = smoothed[p + width];
      const br = smoothed[p + width + 1];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.sqrt(gx * gx + gy * gy);

      // Local mean difference captures crisp facial creases & delicate lines
      const localMean = (tl + tc + tr + ml + mr + bl + bc + br) / 8;
      const darkDetail = localMean - mc;

      // Suppress flat background speckles near border luminance
      const distFromBg = Math.abs(mc - bgLum);
      const isFlatBackground = params.backgroundRemoval > 10 && distFromBg < bgSuppress && mag < edgeThreshold * 1.45;

      if (isFlatBackground) {
        binary[p] = 0;
        continue;
      }

      const isEdge = mag > edgeThreshold || (params.style === 'sketch' ? darkDetail > 5.5 - detailBoost * 3 : darkDetail > 18 - detailBoost * 11);
      binary[p] = isEdge ? 1 : 0;
    }
  }

  // Remove isolated 1-2 pixel noise specks when noiseReduction >= 1
  if (params.noiseReduction >= 1 && params.style !== 'sketch') {
    const cleaned = new Uint8Array(binary);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        if (binary[p]) {
          const n =
            binary[p - 1] +
            binary[p + 1] +
            binary[p - width] +
            binary[p + width] +
            binary[p - width - 1] +
            binary[p - width + 1] +
            binary[p + width - 1] +
            binary[p + width + 1];
          if (n <= 1) cleaned[p] = 0;
        }
      }
    }
    binary.set(cleaned);
  }

  // Morphological closing to seal small gaps before colouring
  let result: Uint8Array = binary;
  if (params.gapClosing > 0) {
    const r = Math.min(2, Math.round(params.gapClosing));
    result = erodeBinary(dilateBinary(result, width, height, r), width, height, r);
  }

  // Expand outline thickness
  const thickRadius = Math.max(0, Math.min(3, Math.round(params.outlineThickness - 1)));
  if (thickRadius > 0) {
    result = dilateBinary(result, width, height, thickRadius);
  }

  // Add subtle clean black border frame so regions touching the canvas edge stay enclosed
  for (let x = 0; x < width; x++) {
    result[x] = 1;
    result[(height - 1) * width + x] = 1;
  }
  for (let y = 0; y < height; y++) {
    result[y * width] = 1;
    result[y * width + (width - 1)] = 1;
  }

  const out = new Uint8ClampedArray(total * 4);
  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    if (result[i]) {
      out[idx] = 15;
      out[idx + 1] = 23;
      out[idx + 2] = 42;
      out[idx + 3] = 255;
    } else {
      out[idx] = 255;
      out[idx + 1] = 255;
      out[idx + 2] = 255;
      out[idx + 3] = 255;
    }
  }
  return out;
}
