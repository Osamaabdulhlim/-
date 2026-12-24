import type {
  BookmarkItem,
  KhatmahPlan,
  LastReadPosition,
  NormalizedSearchEntry,
  ReadingSettings,
  SurahDetail,
  SurahSummary,
  TafsirAyah,
} from '../types/quran';
import { getTodayKey } from './arabic';

const DB_NAME = 'nour-mushaf-db';
const DB_VERSION = 1;

const STORE_SURAHS = 'surahs';
const STORE_TAFSIRS = 'tafsirs';
const STORE_SEARCH = 'searchIndex';
const STORE_META = 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_SURAHS)) {
        db.createObjectStore(STORE_SURAHS, { keyPath: 'number' });
      }
      if (!db.objectStoreNames.contains(STORE_TAFSIRS)) {
        db.createObjectStore(STORE_TAFSIRS);
      }
      if (!db.objectStoreNames.contains(STORE_SEARCH)) {
        db.createObjectStore(STORE_SEARCH);
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

export async function idbGetSurah(surahNumber: number): Promise<SurahDetail | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).get(surahNumber);
      req.onsuccess = () => resolve((req.result as SurahDetail) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function idbSaveSurah(surah: SurahDetail): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SURAHS, 'readwrite');
      tx.objectStore(STORE_SURAHS).put(surah);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful no-op when storage quota is unavailable
  }
}

export async function idbSaveManySurahs(surahs: SurahDetail[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SURAHS, 'readwrite');
      const store = tx.objectStore(STORE_SURAHS);
      for (const s of surahs) store.put(s);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function idbGetCachedSurahNumbers(): Promise<number[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).getAllKeys();
      req.onsuccess = () =>
        resolve(((req.result as number[]) ?? []).sort((a, b) => a - b));
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function idbDeleteSurah(surahNumber: number): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_SURAHS, STORE_SEARCH], 'readwrite');
      tx.objectStore(STORE_SURAHS).delete(surahNumber);
      tx.objectStore(STORE_SEARCH).delete(surahNumber);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function idbSaveSearchEntries(
  surahNumber: number,
  entries: NormalizedSearchEntry[],
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_SEARCH, 'readwrite');
      tx.objectStore(STORE_SEARCH).put(entries, surahNumber);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function idbGetAllSearchEntries(): Promise<NormalizedSearchEntry[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SEARCH, 'readonly');
      const req = tx.objectStore(STORE_SEARCH).getAll();
      req.onsuccess = () => {
        const groups = (req.result as NormalizedSearchEntry[][]) ?? [];
        resolve(groups.flat());
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function idbGetTafsir(
  surahNumber: number,
  edition: string,
): Promise<TafsirAyah[] | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_TAFSIRS, 'readonly');
      const req = tx.objectStore(STORE_TAFSIRS).get(`${edition}:${surahNumber}`);
      req.onsuccess = () => resolve((req.result as TafsirAyah[]) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function idbSaveTafsir(
  surahNumber: number,
  edition: string,
  ayahs: TafsirAyah[],
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_TAFSIRS, 'readwrite');
      tx.objectStore(STORE_TAFSIRS).put(ayahs, `${edition}:${surahNumber}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function idbGetMeta<T>(key: string): Promise<T | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function idbSetMeta<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function idbClearAllOfflineData(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(
        [STORE_SURAHS, STORE_TAFSIRS, STORE_SEARCH, STORE_META],
        'readwrite',
      );
      tx.objectStore(STORE_SURAHS).clear();
      tx.objectStore(STORE_TAFSIRS).clear();
      tx.objectStore(STORE_SEARCH).clear();
      tx.objectStore(STORE_META).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export async function idbGetSurahList(): Promise<SurahSummary[] | null> {
  return idbGetMeta<SurahSummary[]>('surah_list');
}

export async function idbSaveSurahList(list: SurahSummary[]): Promise<void> {
  return idbSetMeta('surah_list', list);
}

/* ---------------- localStorage user preferences & progress ---------------- */

const KEYS = {
  settings: 'nour_mushaf_settings_v1',
  bookmarks: 'nour_mushaf_bookmarks_v1',
  lastRead: 'nour_mushaf_last_read_v1',
  khatmah: 'nour_mushaf_khatmah_v1',
  tasbih: 'nour_mushaf_tasbih_v1',
};

export const DEFAULT_SETTINGS: ReadingSettings = {
  theme: 'day',
  fontFamily: 'amiri',
  fontSize: 30,
  lineHeight: 2.35,
  brightness: 100,
  readingMode: 'list',
  autoScrollSpeed: 3,
  reciterId: 'ar.alafasy',
  tafsirEdition: 'ar.muyassar',
  hifzMode: 'off',
  wakeLockEnabled: false,
  showTranslationMeta: true,
};

export function loadSettings(): ReadingSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ReadingSettings): void {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadBookmarks(): BookmarkItem[] {
  try {
    const raw = localStorage.getItem(KEYS.bookmarks);
    return raw ? (JSON.parse(raw) as BookmarkItem[]) : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(items: BookmarkItem[]): void {
  try {
    localStorage.setItem(KEYS.bookmarks, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function loadLastRead(): LastReadPosition | null {
  try {
    const raw = localStorage.getItem(KEYS.lastRead);
    return raw ? (JSON.parse(raw) as LastReadPosition) : null;
  } catch {
    return null;
  }
}

export function saveLastRead(pos: LastReadPosition): void {
  try {
    localStorage.setItem(KEYS.lastRead, JSON.stringify(pos));
  } catch {
    // ignore
  }
}

export const DEFAULT_KHATMAH: KhatmahPlan = {
  active: true,
  targetDays: 30,
  startDate: getTodayKey(),
  completedPages: 0,
  totalPages: 604,
  dailyLog: {},
};

export function loadKhatmah(): KhatmahPlan {
  try {
    const raw = localStorage.getItem(KEYS.khatmah);
    if (!raw) return DEFAULT_KHATMAH;
    return { ...DEFAULT_KHATMAH, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_KHATMAH;
  }
}

export function saveKhatmah(plan: KhatmahPlan): void {
  try {
    localStorage.setItem(KEYS.khatmah, JSON.stringify(plan));
  } catch {
    // ignore
  }
}

export function loadTasbihState(): { counts: Record<string, number>; total: number } {
  try {
    const raw = localStorage.getItem(KEYS.tasbih);
    if (!raw) return { counts: {}, total: 0 };
    return JSON.parse(raw);
  } catch {
    return { counts: {}, total: 0 };
  }
}

export function saveTasbihState(state: { counts: Record<string, number>; total: number }): void {
  try {
    localStorage.setItem(KEYS.tasbih, JSON.stringify(state));
  } catch {
    // ignore
  }
}
