import type {
  NormalizedSearchEntry,
  SurahDetail,
  SurahSummary,
  TafsirAyah,
} from '../types/quran';
import { RECITERS } from '../data/quranMeta';
import { normalizeArabic } from './arabic';
import {
  idbGetSurah,
  idbGetSurahList,
  idbGetTafsir,
  idbSaveManySurahs,
  idbSaveSearchEntries,
  idbSaveSurah,
  idbSaveSurahList,
  idbSaveTafsir,
  idbSetMeta,
} from './storage';

const API_BASE = 'https://api.alquran.cloud/v1';

function buildSearchEntries(surah: SurahDetail): NormalizedSearchEntry[] {
  return surah.ayahs.map((ayah) => ({
    surahNumber: surah.number,
    surahName: surah.name,
    numberInSurah: ayah.numberInSurah,
    globalNumber: ayah.number,
    displayText: ayah.text, // pristine Uthmani text preserved
    normalized: normalizeArabic(ayah.text),
  }));
}

export async function fetchSurahList(): Promise<SurahSummary[]> {
  const cached = await idbGetSurahList();
  if (cached && cached.length === 114) return cached;

  const res = await fetch(`${API_BASE}/surah`);
  if (!res.ok) throw new Error('تعذر تحميل فهرس السور');
  const json = await res.json();
  if (json.code !== 200 || !Array.isArray(json.data)) {
    throw new Error('استجابة غير صالحة من الخادم');
  }
  const list: SurahSummary[] = json.data.map((item: SurahSummary) => ({
    number: item.number,
    name: item.name,
    englishName: item.englishName,
    englishNameTranslation: item.englishNameTranslation,
    revelationType: item.revelationType,
    numberOfAyahs: item.numberOfAyahs,
  }));
  await idbSaveSurahList(list);
  return list;
}

export async function fetchSurahUthmani(surahNumber: number): Promise<SurahDetail> {
  const cached = await idbGetSurah(surahNumber);
  if (cached && cached.ayahs?.length > 0) return cached;

  const res = await fetch(`${API_BASE}/surah/${surahNumber}/quran-uthmani`);
  if (!res.ok) throw new Error('تعذر تحميل السورة، تحقق من الاتصال بالإنترنت');
  const json = await res.json();
  if (json.code !== 200 || !json.data) {
    throw new Error('بيانات السورة غير متوفرة حالياً');
  }
  const surah: SurahDetail = {
    number: json.data.number,
    name: json.data.name,
    englishName: json.data.englishName,
    englishNameTranslation: json.data.englishNameTranslation,
    revelationType: json.data.revelationType,
    numberOfAyahs: json.data.numberOfAyahs,
    ayahs: json.data.ayahs,
  };
  await idbSaveSurah(surah);
  await idbSaveSearchEntries(surah.number, buildSearchEntries(surah));
  return surah;
}

export async function fetchSurahTafsir(
  surahNumber: number,
  edition = 'ar.muyassar',
): Promise<TafsirAyah[]> {
  const cached = await idbGetTafsir(surahNumber, edition);
  if (cached && cached.length > 0) return cached;

  const res = await fetch(`${API_BASE}/surah/${surahNumber}/${edition}`);
  if (!res.ok) throw new Error('تعذر تحميل التفسير، تحقق من الاتصال بالإنترنت');
  const json = await res.json();
  if (json.code !== 200 || !json.data?.ayahs) {
    throw new Error('التفسير غير متوفر لهذه السورة');
  }
  const ayahs: TafsirAyah[] = json.data.ayahs.map(
    (a: { numberInSurah: number; text: string }) => ({
      numberInSurah: a.numberInSurah,
      text: a.text,
    }),
  );
  await idbSaveTafsir(surahNumber, edition, ayahs);
  return ayahs;
}

export async function downloadFullQuran(
  onProgress?: (percent: number, message: string) => void,
): Promise<SurahDetail[]> {
  onProgress?.(10, 'جاري الاتصال بخادم القرآن الكريم...');
  const res = await fetch(`${API_BASE}/quran/quran-uthmani`);
  if (!res.ok) throw new Error('تعذر تحميل المصحف الكامل، تحقق من الإنترنت');
  onProgress?.(45, 'جاري قراءة النص العثماني...');
  const json = await res.json();
  if (json.code !== 200 || !Array.isArray(json.data?.surahs)) {
    throw new Error('استجابة غير صالحة عند تحميل المصحف الكامل');
  }

  const surahs: SurahDetail[] = json.data.surahs.map((s: SurahDetail) => ({
    number: s.number,
    name: s.name,
    englishName: s.englishName,
    englishNameTranslation: s.englishNameTranslation,
    revelationType: s.revelationType,
    numberOfAyahs: s.ayahs.length,
    ayahs: s.ayahs,
  }));

  onProgress?.(68, 'جاري حفظ السور في التخزين المحلي (IndexedDB)...');
  await idbSaveManySurahs(surahs);

  const list: SurahSummary[] = surahs.map((s) => ({
    number: s.number,
    name: s.name,
    englishName: s.englishName,
    englishNameTranslation: s.englishNameTranslation,
    revelationType: s.revelationType,
    numberOfAyahs: s.numberOfAyahs,
  }));
  await idbSaveSurahList(list);

  onProgress?.(82, 'جاري بناء فهرس البحث العربي الذكي...');
  for (let i = 0; i < surahs.length; i += 1) {
    const s = surahs[i];
    await idbSaveSearchEntries(s.number, buildSearchEntries(s));
    if (i % 15 === 0) {
      onProgress?.(
        82 + Math.round((i / surahs.length) * 16),
        `جاري فهرسة السور (${i + 1} / 114)...`,
      );
    }
  }

  await idbSetMeta('full_quran_downloaded_at', Date.now());
  onProgress?.(100, 'تم حفظ المصحف الكامل للعمل دون اتصال');
  return surahs;
}

export async function searchRemoteQuran(query: string): Promise<NormalizedSearchEntry[]> {
  const cleaned = query.trim();
  if (cleaned.length < 2) return [];
  const res = await fetch(
    `${API_BASE}/search/${encodeURIComponent(cleaned)}/all/quran-simple-clean`,
  );
  if (!res.ok) return [];
  const json = await res.json();
  if (json.code !== 200 || !Array.isArray(json.data?.matches)) return [];
  return json.data.matches.slice(0, 60).map(
    (m: {
      number: number;
      numberInSurah: number;
      text: string;
      surah: { number: number; name: string };
    }) => ({
      surahNumber: m.surah.number,
      surahName: m.surah.name,
      numberInSurah: m.numberInSurah,
      globalNumber: m.number,
      displayText: m.text,
      normalized: normalizeArabic(m.text),
    }),
  );
}

export function getAyahAudioUrl(globalAyahNumber: number, reciterId: string): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  return `https://cdn.islamic.network/quran/audio/${reciter.bitrate}/${reciter.id}/${globalAyahNumber}.mp3`;
}
