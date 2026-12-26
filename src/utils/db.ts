import type { AppSettings, CreationRecord, CustomPalette, UserStats } from '../types';

const DB_NAME = 'MagicColourFillerDB';
const DB_VERSION = 1;
const STORE_CREATIONS = 'creations';
const STORE_META = 'meta';

const SETTINGS_KEY = 'mcf_settings_v1';
const FAVS_KEY = 'mcf_favourites_v1';
const RECENT_COLORS_KEY = 'mcf_recent_colors_v1';
const FAV_COLORS_KEY = 'mcf_fav_colors_v1';
const CUSTOM_PALETTES_KEY = 'mcf_palettes_v1';
const STATS_KEY = 'mcf_stats_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  language: 'en',
  musicEnabled: false,
  sfxEnabled: true,
  fillTolerance: 24,
  gapClosing: 1,
  defaultExportFormat: 'png',
  defaultExportResolution: '1080x1080',
  autosaveEnabled: true,
  childSafeMode: false,
  consentGiven: false,
  aiPhotoConsent: false,
};

export const DEFAULT_STATS: UserStats = {
  xp: 120,
  streakDays: 1,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  completedCount: 0,
  completedChallengeDates: [],
  unlockedBadges: ['first-brush'],
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CREATIONS)) {
        const store = db.createObjectStore(STORE_CREATIONS, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCreation(record: CreationRecord): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CREATIONS, 'readwrite');
      tx.objectStore(STORE_CREATIONS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful fallback if private browsing blocks IndexedDB
  }
}

export async function getAllCreations(): Promise<CreationRecord[]> {
  try {
    const db = await openDB();
    const rows = await new Promise<CreationRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_CREATIONS, 'readonly');
      const req = tx.objectStore(STORE_CREATIONS).getAll();
      req.onsuccess = () => resolve((req.result as CreationRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export async function deleteCreation(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CREATIONS, 'readwrite');
      tx.objectStore(STORE_CREATIONS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function clearAllLocalData(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CREATIONS, 'readwrite');
      tx.objectStore(STORE_CREATIONS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  localStorage.removeItem(SETTINGS_KEY);
  localStorage.removeItem(FAVS_KEY);
  localStorage.removeItem(RECENT_COLORS_KEY);
  localStorage.removeItem(FAV_COLORS_KEY);
  localStorage.removeItem(CUSTOM_PALETTES_KEY);
  localStorage.removeItem(STATS_KEY);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<AppSettings>>(SETTINGS_KEY, {}) };
}

export function persistSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export function loadFavourites(): string[] {
  return readJson<string[]>(FAVS_KEY, ['royal-lotus-mandala', 'garden-butterfly']);
}

export function persistFavourites(ids: string[]): void {
  try {
    localStorage.setItem(FAVS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadRecentColors(): string[] {
  return readJson<string[]>(RECENT_COLORS_KEY, ['#4F46E5', '#E11D48', '#F59E0B', '#10B981', '#06B6D4', '#7C3AED']);
}

export function persistRecentColors(colors: string[]): void {
  try {
    localStorage.setItem(RECENT_COLORS_KEY, JSON.stringify(colors.slice(0, 16)));
  } catch {
    // ignore
  }
}

export function loadFavouriteColors(): string[] {
  return readJson<string[]>(FAV_COLORS_KEY, ['#4F46E5', '#EC4899', '#F59E0B']);
}

export function persistFavouriteColors(colors: string[]): void {
  try {
    localStorage.setItem(FAV_COLORS_KEY, JSON.stringify(colors.slice(0, 24)));
  } catch {
    // ignore
  }
}

export function loadCustomPalettes(): CustomPalette[] {
  return readJson<CustomPalette[]>(CUSTOM_PALETTES_KEY, []);
}

export function persistCustomPalettes(palettes: CustomPalette[]): void {
  try {
    localStorage.setItem(CUSTOM_PALETTES_KEY, JSON.stringify(palettes));
  } catch {
    // ignore
  }
}

export function loadStats(): UserStats {
  return { ...DEFAULT_STATS, ...readJson<Partial<UserStats>>(STATS_KEY, {}) };
}

export function persistStats(stats: UserStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}
