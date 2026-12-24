export type ThemeId = 'day' | 'sepia' | 'night' | 'amoled';

export type QuranFontId = 'amiri' | 'scheherazade';

export type ReadingMode = 'list' | 'mushaf';

export type HifzMode = 'off' | 'hide-ayahs' | 'hide-words';

export type AppTab = 'reader' | 'index' | 'khatmah' | 'adhkar' | 'tools';

export interface SurahSummary {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: 'Meccan' | 'Medinan' | string;
  numberOfAyahs: number;
}

export interface AyahData {
  number: number; // global ayah number 1..6236
  numberInSurah: number;
  text: string; // pristine Uthmani script (never mutated)
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | { id: number; recommended: boolean; obligatory: boolean };
}

export interface SurahDetail extends SurahSummary {
  ayahs: AyahData[];
}

export interface TafsirAyah {
  numberInSurah: number;
  text: string;
}

export interface NormalizedSearchEntry {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  globalNumber: number;
  displayText: string; // pristine Uthmani text
  normalized: string; // diacritic-free normalized search string
}

export interface BookmarkItem {
  id: string;
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  globalNumber: number;
  textSnippet: string;
  createdAt: number;
}

export interface LastReadPosition {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  page?: number;
  juz?: number;
  updatedAt: number;
}

export interface ReadingSettings {
  theme: ThemeId;
  fontFamily: QuranFontId;
  fontSize: number; // px, 20..44
  lineHeight: number; // 1.9..2.9
  brightness: number; // 35..100 software overlay
  readingMode: ReadingMode;
  autoScrollSpeed: number; // 1..10
  reciterId: string;
  tafsirEdition: string;
  hifzMode: HifzMode;
  wakeLockEnabled: boolean;
  showTranslationMeta: boolean;
}

export interface KhatmahPlan {
  active: boolean;
  targetDays: number;
  startDate: string; // YYYY-MM-DD
  completedPages: number;
  totalPages: number; // 604
  dailyLog: Record<string, number>; // date -> pages read
}

export interface ReciterOption {
  id: string;
  name: string;
  style: string;
  bitrate: number;
}

export interface TafsirOption {
  id: string;
  name: string;
  author: string;
}

export interface JuzStart {
  juz: number;
  surah: number;
  ayah: number;
  label: string;
}

export interface AdhkarItem {
  id: string;
  category: 'morning' | 'evening' | 'after_prayer' | 'sleep' | 'quranic_dua';
  text: string;
  count: number;
  reference: string;
  virtue?: string;
}

export interface TasbihPreset {
  id: string;
  phrase: string;
  target: number;
}
