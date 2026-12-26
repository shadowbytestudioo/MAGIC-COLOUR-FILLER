import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'standalone');
const imagesDir = path.join(root, 'src', 'assets', 'images');

if (!fs.existsSync(distDir)) {
  console.error('dist/ not found. Run "npm run build" first.');
  process.exit(1);
}

// 1. Locate compiled Tailwind CSS produced by Vite
const assetsDir = path.join(distDir, 'assets');
const cssFile = fs.readdirSync(assetsDir).find((f) => f.endsWith('.css'));
if (!cssFile) {
  console.error('Compiled CSS file not found in dist/assets.');
  process.exit(1);
}
const cssContent = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

// 2. Bundle entire React app (including jsPDF + Lucide + SVGs) into ONE JS file with esbuild
const result = await build({
  entryPoints: [path.join(root, 'src', 'main.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  jsx: 'automatic',
  write: false,
  define: {
    'process.env.NODE_ENV': '"production"',
    'import.meta.env.MODE': '"production"',
    'import.meta.env.DEV': 'false',
    'import.meta.env.PROD': 'true',
    'import.meta.env.BASE_URL': '"/"',
  },
  plugins: [
    {
      name: 'ignore-css',
      setup(b) {
        b.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
      },
    },
    {
      name: 'stub-pwa-virtual',
      setup(b) {
        b.onResolve({ filter: /^virtual:pwa-register/ }, () => ({
          path: 'pwa-noop',
          namespace: 'pwa-noop',
        }));
        b.onLoad({ filter: /.*/, namespace: 'pwa-noop' }, () => ({
          contents: 'export function registerSW(){return ()=>{}}',
          loader: 'js',
        }));
      },
    },
  ],
});

let jsContent = result.outputFiles[0].text;

// 3. Inline all 4 local studio JPG assets as data URLs so the file works completely standalone
if (fs.existsSync(imagesDir)) {
  const imageFiles = fs.readdirSync(imagesDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  for (const file of imageFiles) {
    const ext = path.extname(file).slice(1).toLowerCase();
    const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
    const b64 = fs.readFileSync(path.join(imagesDir, file)).toString('base64');
    const dataUri = `data:${mime};base64,${b64}`;
    const targetRef = `/src/assets/images/${file}`;
    jsContent = jsContent.split(targetRef).join(dataUri);
  }
}

// Safely escape closing script tags inside inline JS payload
const safeJs = jsContent.replace(/<\/script/gi, '<\\/script');

// 4. Inline SVG favicon
const iconSvgPath = path.join(root, 'public', 'icon.svg');
const iconHref = fs.existsSync(iconSvgPath)
  ? `data:image/svg+xml;base64,${fs.readFileSync(iconSvgPath).toString('base64')}`
  : '';

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Magic Colour Filler — Digital Art & Colouring Studio</title>
    <meta name="description" content="Your Art. Your Colours. Your Imagination. Colour intricate designs, convert photos into colouring pages, craft Name Art, draw freely, and export print-ready artwork." />
    <meta property="og:title" content="Magic Colour Filler — Digital Art & Colouring Studio" />
    <meta property="og:description" content="Your Art. Your Colours. Your Imagination. Interactive digital colouring studio and photo-to-line-art creator." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#4f46e5" />
    ${iconHref ? `<link rel="icon" type="image/svg+xml" href="${iconHref}" />` : ''}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..600&family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+Devanagari:wght@400;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
    <style>${cssContent}</style>
  </head>
  <body class="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased selection:bg-indigo-200 selection:text-indigo-950 dark:selection:bg-indigo-500/40 dark:selection:text-white">
    <div id="root"></div>
    <script>${safeJs}</script>
  </body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'index.html');
fs.writeFileSync(outPath, html, 'utf8');
const stats = fs.statSync(outPath);
console.log(`Generated standalone/index.html (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`);
