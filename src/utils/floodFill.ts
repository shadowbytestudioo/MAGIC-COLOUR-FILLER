export interface FloodFillOptions {
  tolerance?: number; // 0-100 color distance tolerance
  gapClose?: number; // 0-2 morphological outline barrier radius
  outlineThreshold?: number; // luminance below which outline pixels are treated as hard walls
  opacity?: number; // 0-1 fill opacity
  featherEdge?: boolean; // gentle 1px anti-alias bleed under black outline
}

export interface FloodFillResult {
  filledPixels: number;
  changed: boolean;
}

/**
 * Builds a binary barrier mask from the outline layer.
 * Any pixel with dark RGB and sufficient alpha is marked as a wall so fills never overwrite outlines.
 * Optional gapClose dilates the barrier slightly to seal micro-gaps in hand-drawn or scanned art.
 */
export function buildOutlineBarrier(
  outlineData: Uint8ClampedArray,
  width: number,
  height: number,
  outlineThreshold = 135,
  gapClose = 0
): Uint8Array {
  const total = width * height;
  const raw = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    const a = outlineData[idx + 3];
    if (a > 100) {
      const lum =
        0.2126 * outlineData[idx] +
        0.7152 * outlineData[idx + 1] +
        0.0722 * outlineData[idx + 2];
      if (lum <= outlineThreshold) {
        raw[i] = 1;
      }
    }
  }

  if (gapClose <= 0) return raw;

  const radius = Math.min(2, Math.round(gapClose));
  const dilated = new Uint8Array(total);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let hit = 0;
      const yMin = Math.max(0, y - radius);
      const yMax = Math.min(height - 1, y + radius);
      const xMin = Math.max(0, x - radius);
      const xMax = Math.min(width - 1, x + radius);
      for (let ny = yMin; ny <= yMax && !hit; ny++) {
        const row = ny * width;
        for (let nx = xMin; nx <= xMax; nx++) {
          if (raw[row + nx]) {
            hit = 1;
            break;
          }
        }
      }
      dilated[y * width + x] = hit;
    }
  }
  return dilated;
}

/**
 * Scanline flood-fill that fills an enclosed region on `colorData` while respecting `outlineData` walls.
 * Mutates `colorData` in place and returns pixel statistics.
 */
export function scanlineFloodFill(
  colorData: Uint8ClampedArray,
  outlineData: Uint8ClampedArray | null,
  width: number,
  height: number,
  startX: number,
  startY: number,
  fillRgba: [number, number, number, number],
  options: FloodFillOptions = {}
): FloodFillResult {
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) {
    return { filledPixels: 0, changed: false };
  }

  const tolerance = options.tolerance ?? 24;
  const maxDist = Math.max(0, tolerance) * 2.55;
  const maxDistSq = maxDist * maxDist * 3;
  const alphaMix = Math.max(0, Math.min(1, options.opacity ?? 1));
  const outlineThreshold = options.outlineThreshold ?? 140;
  const gapClose = options.gapClose ?? 0;

  const barrier = outlineData
    ? buildOutlineBarrier(outlineData, width, height, outlineThreshold, gapClose)
    : null;

  const startPos = sy * width + sx;
  if (barrier && barrier[startPos]) {
    return { filledPixels: 0, changed: false };
  }

  const startIdx = startPos * 4;
  const tr = colorData[startIdx];
  const tg = colorData[startIdx + 1];
  const tb = colorData[startIdx + 2];
  const ta = colorData[startIdx + 3];

  const [fr, fg, fb, fa] = fillRgba;
  const targetAlpha = Math.round(fa * alphaMix);
  // Skip if clicking pixel that already has essentially the same color (full opacity only)
  if (
    alphaMix >= 0.99 &&
    Math.abs(tr - fr) <= 2 &&
    Math.abs(tg - fg) <= 2 &&
    Math.abs(tb - fb) <= 2 &&
    Math.abs(ta - targetAlpha) <= 2
  ) {
    return { filledPixels: 0, changed: false };
  }

  const visited = new Uint8Array(width * height);
  const stack: number[] = [sx, sy];
  let filledPixels = 0;

  const matches = (pos: number): boolean => {
    if (visited[pos]) return false;
    if (barrier && barrier[pos]) return false;
    const i = pos * 4;
    const dr = colorData[i] - tr;
    const dg = colorData[i + 1] - tg;
    const db = colorData[i + 2] - tb;
    const da = colorData[i + 3] - ta;
    return dr * dr + dg * dg + db * db <= maxDistSq && Math.abs(da) <= Math.max(40, maxDist);
  };

  const paint = (pos: number) => {
    const i = pos * 4;
    if (alphaMix >= 0.99 || targetAlpha === 255) {
      colorData[i] = fr;
      colorData[i + 1] = fg;
      colorData[i + 2] = fb;
      colorData[i + 3] = targetAlpha;
    } else {
      const inv = 1 - alphaMix;
      colorData[i] = Math.round(fr * alphaMix + colorData[i] * inv);
      colorData[i + 1] = Math.round(fg * alphaMix + colorData[i + 1] * inv);
      colorData[i + 2] = Math.round(fb * alphaMix + colorData[i + 2] * inv);
      colorData[i + 3] = Math.min(255, Math.round(colorData[i + 3] + targetAlpha * (1 - colorData[i + 3] / 255)));
    }
    visited[pos] = 1;
    filledPixels++;
  };

  while (stack.length > 0) {
    const y = stack.pop()!;
    let x = stack.pop()!;
    let pos = y * width + x;

    if (!matches(pos)) continue;

    while (x > 0 && matches(pos - 1)) {
      x--;
      pos--;
    }

    let spanUp = false;
    let spanDown = false;

    while (x < width && matches(pos)) {
      paint(pos);

      if (y > 0) {
        const up = pos - width;
        const canUp = matches(up);
        if (!spanUp && canUp) {
          stack.push(x, y - 1);
          spanUp = true;
        } else if (spanUp && !canUp) {
          spanUp = false;
        }
      }

      if (y < height - 1) {
        const down = pos + width;
        const canDown = matches(down);
        if (!spanDown && canDown) {
          stack.push(x, y + 1);
          spanDown = true;
        } else if (spanDown && !canDown) {
          spanDown = false;
        }
      }

      x++;
      pos++;
    }
  }

  // Gentle 1px under-outline bleed to prevent white halos along anti-aliased SVG edges
  if (options.featherEdge && barrier && filledPixels > 0) {
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const p = row + x;
        if (!visited[p] && barrier[p]) {
          if (visited[p - 1] || visited[p + 1] || visited[p - width] || visited[p + width]) {
            const idx = p * 4;
            colorData[idx] = fr;
            colorData[idx + 1] = fg;
            colorData[idx + 2] = fb;
            colorData[idx + 3] = Math.max(colorData[idx + 3], targetAlpha);
          }
        }
      }
    }
  }

  return { filledPixels, changed: filledPixels > 0 };
}

/**
 * Estimates percentage of non-white painted pixels relative to paintable (non-outline) pixels.
 */
export function calculateColourProgress(
  colorData: Uint8ClampedArray,
  outlineData: Uint8ClampedArray | null,
  width: number,
  height: number,
  sampleStep = 4
): number {
  let paintable = 0;
  let colored = 0;

  for (let y = 0; y < height; y += sampleStep) {
    const row = y * width;
    for (let x = 0; x < width; x += sampleStep) {
      const i = (row + x) * 4;
      if (outlineData && outlineData[i + 3] > 140) {
        const ol = 0.2126 * outlineData[i] + 0.7152 * outlineData[i + 1] + 0.0722 * outlineData[i + 2];
        if (ol < 140) continue; // skip black outline ink
      }
      paintable++;
      const a = colorData[i + 3];
      if (a > 12) {
        const r = colorData[i];
        const g = colorData[i + 1];
        const b = colorData[i + 2];
        // Consider pixel painted if not near-pure white
        if (r < 246 || g < 246 || b < 246) {
          colored++;
        }
      }
    }
  }

  if (paintable === 0) return 0;
  return Math.min(100, Math.round((colored / paintable) * 100));
}
