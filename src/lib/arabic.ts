/**
 * Arabic text utilities.
 * IMPORTANT: normalizeArabic is strictly for the separate search index and queries.
 * Displayed Uthmani Quran text is NEVER modified by normalization.
 */

const ARABIC_DIACRITICS_REGEX =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u08D3-\u08FF]/g;

export function normalizeArabic(input: string): string {
  if (!input) return '';
  return input
    // Remove tatweel/kashida
    .replace(/\u0640/g, '')
    // Remove diacritics, tashkeel, Quranic annotation signs & superscript alef
    .replace(ARABIC_DIACRITICS_REGEX, '')
    // Unify Alef forms including Alef Wasla (ٱ)
    .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673\u0675]/g, '\u0627')
    // Unify Hamza on waw/yaa when appropriate
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    // Unify Alif Maqsura -> Yaa
    .replace(/\u0649/g, '\u064A')
    // Unify Taa Marbuta -> Haa
    .replace(/\u0629/g, '\u0647')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

/**
 * Strips the leading Basmala from ayah 1 of surahs other than Al-Fatihah (1) and At-Tawbah (9),
 * because AlQuran Cloud returns it prefixed to the first ayah of those surahs and we display
 * a dedicated ornate Basmala header above the verses.
 * Original Uthmani characters inside the ayah are completely preserved.
 */
export function displayAyahText(
  text: string,
  surahNumber: number,
  numberInSurah: number,
): string {
  if (surahNumber === 1 || surahNumber === 9 || numberInSurah !== 1) {
    return text;
  }
  const basmalaVariants = [
    'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
    'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    'بِسْمِ اللهِ الرَّحْمنِ الرَّحِيمِ',
    '﻿بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
  ];
  const cleaned = text.replace(/^\uFEFF/, '');
  for (const variant of basmalaVariants) {
    if (cleaned.startsWith(variant)) {
      const rest = cleaned.slice(variant.length).trim();
      return rest.length > 0 ? rest : text;
    }
  }
  // Fallback: match the first 4 whitespace-separated tokens if they normalize to Basmala
  const tokens = cleaned.split(/\s+/);
  if (tokens.length > 4) {
    const firstFour = normalizeArabic(tokens.slice(0, 4).join(' '));
    if (firstFour === 'بسم الله الرحمن الرحيم') {
      return tokens.slice(4).join(' ').trim();
    }
  }
  return text;
}

export function cleanSurahName(name: string): string {
  return name.replace(/^سُورَةُ\s+|^سورة\s+/, '').trim();
}

export function formatRevelationType(type: string): string {
  return type === 'Meccan' ? 'مكية' : 'مدنية';
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetween(startDate: string, endDate: string): number {
  const a = new Date(startDate + 'T00:00:00');
  const b = new Date(endDate + 'T00:00:00');
  return Math.max(0, Math.floor((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24)));
}
