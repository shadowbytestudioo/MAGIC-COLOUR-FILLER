import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHex, hexToRgb, rgbToHex, hexToHsl, hslToHex, getReadableTextColor } from './colorMath';
import { scanlineFloodFill, calculateColourProgress } from './floodFill';
import { convertImageToLineArt, DEFAULT_CONVERSION_PARAMS } from './edgeDetection';
import { sanitizeSvg } from './svgSanitizer';
import { LIBRARY_CATEGORIES, queryLibraryDesigns } from './libraryCatalog';

test('colorMath normalizes HEX and round-trips RGB and HSL', () => {
  assert.equal(normalizeHex('#f0a'), '#FF00AA');
  assert.equal(normalizeHex('4f46e5'), '#4F46E5');
  assert.equal(normalizeHex('not-a-color'), null);

  const rgb = hexToRgb('#4F46E5');
  assert.deepEqual(rgb, { r: 79, g: 70, b: 229 });
  assert.equal(rgbToHex(rgb.r, rgb.g, rgb.b), '#4F46E5');

  const hsl = hexToHsl('#FF0000');
  assert.equal(hsl.h, 0);
  assert.equal(hsl.s, 100);
  assert.equal(hsl.l, 50);
  assert.equal(hslToHex(hsl.h, hsl.s, hsl.l), '#FF0000');

  assert.equal(getReadableTextColor('#FFFFFF'), '#0F172A');
  assert.equal(getReadableTextColor('#0F172A'), '#FFFFFF');
});

test('scanlineFloodFill respects black outline barriers and does not leak', () => {
  const width = 10;
  const height = 10;
  const colorData = new Uint8ClampedArray(width * height * 4);
  const outlineData = new Uint8ClampedArray(width * height * 4);

  // Fill color layer white
  for (let i = 0; i < width * height; i++) {
    colorData[i * 4] = 255;
    colorData[i * 4 + 1] = 255;
    colorData[i * 4 + 2] = 255;
    colorData[i * 4 + 3] = 255;
  }

  // Draw vertical black ink barrier at x = 5
  for (let y = 0; y < height; y++) {
    const idx = (y * width + 5) * 4;
    outlineData[idx] = 15;
    outlineData[idx + 1] = 23;
    outlineData[idx + 2] = 42;
    outlineData[idx + 3] = 255;
  }

  // Click on left side (x=2, y=5)
  const result = scanlineFloodFill(colorData, outlineData, width, height, 2, 5, [225, 29, 72, 255], {
    tolerance: 20,
    gapClose: 0,
  });

  assert.equal(result.changed, true);
  assert.equal(result.filledPixels, 50); // columns 0..4 * 10 rows

  // Left pixel is red
  assert.equal(colorData[(5 * width + 2) * 4], 225);
  // Right pixel (across barrier) stays white
  assert.equal(colorData[(5 * width + 7) * 4], 255);
  assert.equal(colorData[(5 * width + 7) * 4 + 1], 255);

  const progress = calculateColourProgress(colorData, outlineData, width, height, 1);
  assert.equal(progress > 45 && progress < 65, true);
});

test('convertImageToLineArt outputs crisp binary black-and-white pixels with frame', () => {
  const width = 20;
  const height = 20;
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const inSquare = x >= 6 && x <= 14 && y >= 6 && y <= 14;
      rgba[idx] = inSquare ? 20 : 240;
      rgba[idx + 1] = inSquare ? 20 : 240;
      rgba[idx + 2] = inSquare ? 20 : 240;
      rgba[idx + 3] = 255;
    }
  }

  const out = convertImageToLineArt(rgba, width, height, {
    ...DEFAULT_CONVERSION_PARAMS,
    noiseReduction: 0,
    gapClosing: 0,
    outlineThickness: 1,
  });

  assert.equal(out.length, rgba.length);
  // Frame pixel (0,0) must be black ink
  assert.equal(out[0], 15);
  // Interior flat white background pixel (3,3) must stay white
  const bgIdx = (3 * width + 3) * 4;
  assert.equal(out[bgIdx], 255);
});

test('sanitizeSvg strips dangerous scripts and event handlers', () => {
  const malicious = `
    <svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)">
      <script>alert('xss')</script>
      <foreignObject><div>bad</div></foreignObject>
      <a href="javascript:alert(2)"><rect width="10" height="10" onclick="hack()"/></a>
    </svg>
  `;
  const safe = sanitizeSvg(malicious);
  assert.ok(safe);
  assert.equal(/<script/i.test(safe), false);
  assert.equal(/onload=/i.test(safe), false);
  assert.equal(/onclick=/i.test(safe), false);
  assert.equal(/foreignObject/i.test(safe), false);
  assert.equal(/javascript:/i.test(safe), false);
  assert.equal(sanitizeSvg('<div>not an svg</div>'), null);
});

test('libraryCatalog contains all 46 categories and supports filtering and pagination', () => {
  assert.ok(LIBRARY_CATEGORIES.length >= 46);
  const mandalas = queryLibraryDesigns({ category: 'Mandala Art', page: 1, pageSize: 6 });
  assert.ok(mandalas.items.length === 6);
  assert.ok(mandalas.items.every((item) => item.category === 'Mandala Art'));

  const search = queryLibraryDesigns({ search: 'butterfly', page: 1, pageSize: 12 });
  assert.ok(search.items.some((item) => item.title.toLowerCase().includes('butterfly')));

  const page1 = queryLibraryDesigns({ tab: 'all', page: 1, pageSize: 8 });
  const page2 = queryLibraryDesigns({ tab: 'all', page: 2, pageSize: 8 });
  assert.equal(page1.items.length, 8);
  assert.equal(page2.items.length, 8);
  assert.notEqual(page1.items[0].id, page2.items[0].id);
});
