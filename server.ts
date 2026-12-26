import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { sanitizeSvg } from './src/utils/svgSanitizer.ts';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client (API key remains exclusively on the server)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ---------- In-Memory Admin Auth (Env override or one-time first-run claim) ----------
interface AdminCredentialHash {
  salt: string;
  hash: string;
}

let claimedAdminCredential: AdminCredentialHash | null = null;
const activeAdminSessions = new Map<string, number>(); // token -> expiresAt ms
const SESSION_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

function hashPasscode(passcode: string, saltHex?: string): AdminCredentialHash {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasscode(candidate: string): boolean {
  const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
  if (envPasscode.length > 0) {
    const a = Buffer.from(candidate);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  if (!claimedAdminCredential) return false;
  const candidateHash = hashPasscode(candidate, claimedAdminCredential.salt);
  const a = Buffer.from(candidateHash.hash, 'hex');
  const b = Buffer.from(claimedAdminCredential.hash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization ?? '';
  if (!auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = auth.slice(7).trim();
  const expiresAt = activeAdminSessions.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    activeAdminSessions.delete(token);
    res.status(401).json({ error: 'Admin session expired. Please sign in again.' });
    return;
  }
  next();
}

// ---------- In-Memory Application Config & Stats ----------
interface ServerDesign {
  id: string;
  title: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Advanced';
  regionCount: number;
  addedAt: string;
  svgContent?: string;
  imageDataUrl?: string;
  source: 'admin';
  trending?: boolean;
  isNew?: boolean;
}

const DEFAULT_FOOTER_BANNER_CODE = `<script>
  atOptions = {
    'key' : '292ec25b07e3cc43ff3f56c72f1f591a',
    'format' : 'iframe',
    'height' : 90,
    'width' : 728,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/292ec25b07e3cc43ff3f56c72f1f591a"></script>`;

const DEFAULT_MOBILE_BANNER_CODE = `<script>
  atOptions = {
    'key' : '820838c159dabb56d0c52a091aa66cce',
    'format' : 'iframe',
    'height' : 50,
    'width' : 320,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/820838c159dabb56d0c52a091aa66cce"></script>`;

const DEFAULT_COMPLETION_AD_CODE = `<script>
  atOptions = {
    'key' : '74dbafb69d04e58a911c729e2e4132de',
    'format' : 'iframe',
    'height' : 250,
    'width' : 300,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/74dbafb69d04e58a911c729e2e4132de"></script>`;

const INITIAL_FOOTER_BANNER =
  process.env.ADSTERRA_FOOTER_BANNER_CODE || DEFAULT_FOOTER_BANNER_CODE;
const INITIAL_MOBILE_BANNER =
  process.env.ADSTERRA_MOBILE_BANNER_CODE || DEFAULT_MOBILE_BANNER_CODE;
const INITIAL_COMPLETION_AD =
  process.env.ADSTERRA_COMPLETION_AD_CODE || DEFAULT_COMPLETION_AD_CODE;

const appState = {
  ads: {
    enabled: true,
    mode: (
      INITIAL_FOOTER_BANNER.trim() ||
      INITIAL_MOBILE_BANNER.trim() ||
      INITIAL_COMPLETION_AD.trim()
        ? 'production'
        : 'test'
    ) as 'test' | 'production',
    footerEnabled: true,
    completionEnabled: true,
    desktopEnabled: true,
    mobileEnabled: true,
    completionFrequency: 1,
    footerBannerCode: INITIAL_FOOTER_BANNER,
    mobileBannerCode: INITIAL_MOBILE_BANNER,
    completionAdCode: INITIAL_COMPLETION_AD,
    footerPlaceholderActive: !INITIAL_FOOTER_BANNER.trim(),
    mobilePlaceholderActive: !INITIAL_MOBILE_BANNER.trim(),
    completionPlaceholderActive: !INITIAL_COMPLETION_AD.trim(),
  },
  dailyChallenge: {
    date: new Date().toISOString().slice(0, 10),
    designId: 'diwali-diya-glow',
    title: 'Festive Diya Rangoli',
    themeLabel: 'Festival of Lights Special',
    bonusXp: 150,
    weeklyFestivalTitle: 'Royal Lotus Mandala Week',
    weeklyFestivalDesignId: 'royal-lotus-mandala',
  },
  customDesigns: [] as ServerDesign[],
  aiLimitPerHour: 20,
  usageStats: {
    aiGenerations: 0,
    photoConversions: 0,
    artworksCompleted: 0,
    adminUploads: 0,
    reportedItems: [] as Array<{ id: string; reason: string; createdAt: string }>,
  },
};

// Simple per-IP sliding window rate limiter
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) return false;
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const VALID_DIFFICULTIES = new Set(['Easy', 'Medium', 'Advanced']);

function mapGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (/PERMISSION_DENIED|API_KEY_INVALID|403/i.test(msg)) {
    return {
      status: 403,
      message: 'Please check your Gemini API key in Settings > Secrets and ensure it is valid.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    return {
      status: 429,
      message:
        'AI image generation requires a billing-enabled Gemini API key or your quota is currently full. Check Settings > Secrets.',
    };
  }
  if (/NOT_FOUND|404/i.test(msg)) {
    return {
      status: 404,
      message: 'The configured AI image model is unavailable in this environment.',
    };
  }
  return { status: 500, message: `AI request failed: ${msg.slice(0, 180)}` };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // ---------- Public Config & Telemetry ----------
  app.get('/api/config/public', (_req, res) => {
    res.json({
      ads: {
        ...appState.ads,
        // Never send raw script tags to unauthorized clients while in placeholder mode;
        // expose configured status flags cleanly.
        footerBannerCode: appState.ads.mode === 'production' ? appState.ads.footerBannerCode : '',
        mobileBannerCode: appState.ads.mode === 'production' ? appState.ads.mobileBannerCode : '',
        completionAdCode: appState.ads.mode === 'production' ? appState.ads.completionAdCode : '',
        footerPlaceholderActive: !appState.ads.footerBannerCode.trim(),
        mobilePlaceholderActive: !appState.ads.mobileBannerCode.trim(),
        completionPlaceholderActive: !appState.ads.completionAdCode.trim(),
      },
      dailyChallenge: appState.dailyChallenge,
      customDesigns: appState.customDesigns,
      aiAvailable: Boolean(getGeminiClient()),
      aiLimitPerHour: appState.aiLimitPerHour,
    });
  });

  app.post('/api/stats/artwork-completed', (req, res) => {
    const ip = req.ip || 'anon';
    if (!checkRateLimit(`complete:${ip}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many requests.' });
      return;
    }
    appState.usageStats.artworksCompleted += 1;
    res.json({ ok: true });
  });

  app.post('/api/reports', (req, res) => {
    const ip = req.ip || 'anon';
    if (!checkRateLimit(`report:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many reports submitted.' });
      return;
    }
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 300) : '';
    const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim().slice(0, 120) : 'general';
    if (!reason) {
      res.status(400).json({ error: 'Report reason is required.' });
      return;
    }
    appState.usageStats.reportedItems.unshift({
      id: itemId,
      reason,
      createdAt: new Date().toISOString(),
    });
    res.json({ ok: true });
  });

  // ---------- Server-Side Gemini AI Routes ----------
  app.post('/api/ai/generate-lineart', async (req, res) => {
    const ip = req.ip || 'anon';
    if (!checkRateLimit(`ai:${ip}`, appState.aiLimitPerHour, 3_600_000)) {
      res.status(429).json({ error: 'Hourly AI generation limit reached. Please try again later.' });
      return;
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const complexity = typeof req.body?.complexity === 'string' ? req.body.complexity : 'Medium';
    if (prompt.length < 3 || prompt.length > 400) {
      res.status(400).json({ error: 'Please describe your drawing in 3 to 400 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const complexityGuide =
      complexity === 'Easy'
        ? 'thick bold outlines, very simple large enclosed shapes suitable for young children, minimal background'
        : complexity === 'Advanced'
          ? 'intricate detailed botanical and ornamental line work with crisp enclosed shapes for adult colouring'
          : 'clean balanced outlines with clear enclosed regions suitable for all ages';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.1-flash-lite-image',
        input: `Create a high-resolution black-and-white colouring book page of: ${prompt}. Pure crisp #FFFFFF white background, smooth solid #0F172A black ink outlines forming completely closed colourable regions, zero shading, zero gray tones, zero colour, zero text or watermarks, centered inside a clean rectangular frame. Style: ${complexityGuide}.`,
        response_format: {
          type: 'image',
          aspect_ratio: '1:1',
        },
        store: false,
      });

      const img = interaction.output_image;
      if (!img?.data) {
        res.status(502).json({ error: 'AI model did not return an image. Try rephrasing your prompt.' });
        return;
      }

      appState.usageStats.aiGenerations += 1;
      const mimeType = img.mime_type || 'image/png';
      res.json({
        imageDataUrl: `data:${mimeType};base64,${img.data}`,
        mimeType,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ai/convert-photo', async (req, res) => {
    const ip = req.ip || 'anon';
    if (!checkRateLimit(`ai:${ip}`, appState.aiLimitPerHour, 3_600_000)) {
      res.status(429).json({ error: 'Hourly AI conversion limit reached.' });
      return;
    }

    const consent = req.body?.consent === true;
    if (!consent) {
      res.status(400).json({ error: 'Explicit consent is required before sending a photograph to AI.' });
      return;
    }

    const dataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';
    const style = typeof req.body?.style === 'string' ? req.body.style.slice(0, 60) : 'Professional Line Art';
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Invalid image format. Upload a PNG, JPEG, or WebP photograph.' });
      return;
    }
    const mimeType = match[1];
    const base64Data = match[2];
    if (!ALLOWED_IMAGE_MIME.has(mimeType) || base64Data.length > 8_000_000) {
      res.status(400).json({ error: 'Image exceeds allowed size or format limits.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Use the instant local edge-detection converter instead.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.1-flash-lite-image',
        input: [
          { type: 'image', mime_type: mimeType, data: base64Data },
          {
            type: 'text',
            text: `Convert this photograph into a clean black-and-white interactive colouring book page in "${style}" style. Keep recognizable subject proportions and facial features, remove background clutter to pure solid white, produce smooth closed black ink outlines with zero shading, zero gray fills, and zero text.`,
          },
        ],
        response_format: {
          type: 'image',
        },
        store: false,
      });

      const img = interaction.output_image;
      if (!img?.data) {
        res.status(502).json({ error: 'AI conversion did not return a line-art image.' });
        return;
      }

      appState.usageStats.photoConversions += 1;
      res.json({
        imageDataUrl: `data:${img.mime_type || 'image/png'};base64,${img.data}`,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // ---------- Admin Authentication ----------
  app.get('/api/admin/status', (_req, res) => {
    const envOverride = Boolean((process.env.ADMIN_PASSCODE ?? '').trim());
    res.json({
      configured: envOverride || Boolean(claimedAdminCredential),
      claimed: Boolean(claimedAdminCredential),
      envOverride,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envOverride = Boolean((process.env.ADMIN_PASSCODE ?? '').trim());
    if (envOverride || claimedAdminCredential) {
      res.status(409).json({ error: 'Admin passcode is already configured.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Choose an admin passcode between 8 and 128 characters.' });
      return;
    }
    claimedAdminCredential = hashPasscode(passcode);
    const token = crypto.randomBytes(32).toString('hex');
    activeAdminSessions.set(token, Date.now() + SESSION_TTL_MS);
    res.json({ token, claimed: true });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'anon';
    if (!checkRateLimit(`admin-login:${ip}`, 12, 60_000)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Wait a minute and try again.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!passcode || !verifyPasscode(passcode)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    activeAdminSessions.set(token, Date.now() + SESSION_TTL_MS);
    res.json({ token });
  });

  app.post('/api/admin/logout', (req, res) => {
    const auth = req.headers.authorization ?? '';
    if (auth.startsWith('Bearer ')) {
      activeAdminSessions.delete(auth.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // ---------- Protected Admin Routes ----------
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    res.json({
      ads: appState.ads,
      dailyChallenge: appState.dailyChallenge,
      customDesigns: appState.customDesigns,
      aiLimitPerHour: appState.aiLimitPerHour,
      usageStats: appState.usageStats,
      aiConfigured: Boolean(getGeminiClient()),
    });
  });

  app.put('/api/admin/ads', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    appState.ads = {
      enabled: Boolean(body.enabled),
      mode: body.mode === 'production' ? 'production' : 'test',
      footerEnabled: Boolean(body.footerEnabled),
      completionEnabled: Boolean(body.completionEnabled),
      desktopEnabled: Boolean(body.desktopEnabled),
      mobileEnabled: Boolean(body.mobileEnabled),
      completionFrequency: Math.max(1, Math.min(20, Number(body.completionFrequency) || 1)),
      footerBannerCode: typeof body.footerBannerCode === 'string' ? body.footerBannerCode.slice(0, 8000) : '',
      mobileBannerCode: typeof body.mobileBannerCode === 'string' ? body.mobileBannerCode.slice(0, 8000) : '',
      completionAdCode: typeof body.completionAdCode === 'string' ? body.completionAdCode.slice(0, 8000) : '',
      footerPlaceholderActive: !(typeof body.footerBannerCode === 'string' && body.footerBannerCode.trim()),
      mobilePlaceholderActive: !(typeof body.mobileBannerCode === 'string' && body.mobileBannerCode.trim()),
      completionPlaceholderActive: !(typeof body.completionAdCode === 'string' && body.completionAdCode.trim()),
    };
    res.json({ ads: appState.ads });
  });

  app.put('/api/admin/daily-challenge', requireAdmin, (req, res) => {
    const b = req.body ?? {};
    appState.dailyChallenge = {
      date: typeof b.date === 'string' ? b.date.slice(0, 20) : appState.dailyChallenge.date,
      designId: typeof b.designId === 'string' ? b.designId.slice(0, 80) : appState.dailyChallenge.designId,
      title: typeof b.title === 'string' ? b.title.trim().slice(0, 80) : appState.dailyChallenge.title,
      themeLabel: typeof b.themeLabel === 'string' ? b.themeLabel.trim().slice(0, 80) : appState.dailyChallenge.themeLabel,
      bonusXp: Math.max(25, Math.min(1000, Number(b.bonusXp) || 150)),
      weeklyFestivalTitle:
        typeof b.weeklyFestivalTitle === 'string'
          ? b.weeklyFestivalTitle.trim().slice(0, 80)
          : appState.dailyChallenge.weeklyFestivalTitle,
      weeklyFestivalDesignId:
        typeof b.weeklyFestivalDesignId === 'string'
          ? b.weeklyFestivalDesignId.slice(0, 80)
          : appState.dailyChallenge.weeklyFestivalDesignId,
    };
    res.json({ dailyChallenge: appState.dailyChallenge });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const limit = Number(req.body?.aiLimitPerHour);
    if (Number.isFinite(limit)) {
      appState.aiLimitPerHour = Math.max(1, Math.min(200, Math.round(limit)));
    }
    res.json({ aiLimitPerHour: appState.aiLimitPerHour });
  });

  app.post('/api/admin/designs', requireAdmin, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 60) : '';
    const difficulty = VALID_DIFFICULTIES.has(req.body?.difficulty) ? req.body.difficulty : 'Medium';
    const rawSvg = typeof req.body?.svgContent === 'string' ? req.body.svgContent : '';
    const imageDataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';

    if (!title || !category) {
      res.status(400).json({ error: 'Design title and category are required.' });
      return;
    }

    let safeSvg: string | undefined;
    let safeImage: string | undefined;

    if (rawSvg.trim()) {
      const cleaned = sanitizeSvg(rawSvg);
      if (!cleaned) {
        res.status(400).json({ error: 'Uploaded SVG could not be validated. Please upload a clean SVG file.' });
        return;
      }
      safeSvg = cleaned;
    } else if (imageDataUrl) {
      if (!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(imageDataUrl) || imageDataUrl.length > 6_000_000) {
        res.status(400).json({ error: 'Image must be a valid PNG, JPEG, or WebP under 4 MB.' });
        return;
      }
      safeImage = imageDataUrl;
    } else {
      res.status(400).json({ error: 'Provide either an SVG or PNG colouring design.' });
      return;
    }

    const design: ServerDesign = {
      id: `admin-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      title,
      category,
      difficulty,
      regionCount: Math.max(5, Math.min(500, Number(req.body?.regionCount) || 24)),
      addedAt: new Date().toISOString().slice(0, 10),
      svgContent: safeSvg,
      imageDataUrl: safeImage,
      source: 'admin',
      isNew: true,
    };

    appState.customDesigns.unshift(design);
    appState.usageStats.adminUploads += 1;
    res.status(201).json({ design });
  });

  app.delete('/api/admin/designs/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const before = appState.customDesigns.length;
    appState.customDesigns = appState.customDesigns.filter((d) => d.id !== id);
    if (appState.customDesigns.length === before) {
      res.status(404).json({ error: 'Design not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/reports/:index', requireAdmin, (req, res) => {
    const idx = Number(req.params.index);
    if (Number.isInteger(idx) && idx >= 0 && idx < appState.usageStats.reportedItems.length) {
      appState.usageStats.reportedItems.splice(idx, 1);
    }
    res.json({ reportedItems: appState.usageStats.reportedItems });
  });

  // ---------- Vite Middleware (Dev) or Static Dist (Prod) ----------
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 middlewareMode still emits transport.connect() to port 24678 even when hmr/ws are false;
    // neutralise only the WebSocket connect call while keeping all @vite/client helper exports intact.
    app.get('/@vite/client', async (req, res, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl);
        if (!result) {
          next();
          return;
        }
        const code = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in middleware preview */'
          )
          .replace(
            'this.transport.send(payload).catch((err) => {',
            'Promise.resolve().catch((err) => {'
          );
        res.type('application/javascript').send(code);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Magic Colour Filler server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
