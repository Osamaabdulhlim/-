import type { JuzStart, ReciterOption, TafsirOption } from '../types/quran';

export const BASMALA_UTHMANI = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export const RECITERS: ReciterOption[] = [
  { id: 'ar.alafasy', name: 'مشاري راشد العفاسي', style: 'مرتل', bitrate: 128 },
  { id: 'ar.husary', name: 'محمود خليل الحصري', style: 'مرتل', bitrate: 128 },
  { id: 'ar.abdulbasitmurattal', name: 'عبد الباسط عبد الصمد', style: 'مرتل', bitrate: 192 },
  { id: 'ar.minshawi', name: 'محمد صديق المنشاوي', style: 'مرتل', bitrate: 128 },
  { id: 'ar.abdurrahmaansudais', name: 'عبد الرحمن السديس', style: 'مرتل', bitrate: 192 },
  { id: 'ar.mahermuaiqly', name: 'ماهر المعيقلي', style: 'مرتل', bitrate: 128 },
  { id: 'ar.ahmedajamy', name: 'أحمد العجمي', style: 'مرتل', bitrate: 128 },
  { id: 'ar.saoodshuraym', name: 'سعود الشريم', style: 'مرتل', bitrate: 64 },
];

export const TAFSIR_EDITIONS: TafsirOption[] = [
  { id: 'ar.muyassar', name: 'التفسير الميسر', author: 'مجمع الملك فهد' },
  { id: 'ar.jalalayn', name: 'تفسير الجلالين', author: 'المحلي والسيوطي' },
  { id: 'ar.baghawi', name: 'تفسير البغوي', author: 'معالم التنزيل' },
  { id: 'ar.qurtubi', name: 'تفسير القرطبي', author: 'الجامع لأحكام القرآن' },
];

export const JUZ_STARTS: JuzStart[] = [
  { juz: 1, surah: 1, ayah: 1, label: 'الجزء الأول — الفاتحة' },
  { juz: 2, surah: 2, ayah: 142, label: 'الجزء الثاني — سيقول' },
  { juz: 3, surah: 2, ayah: 253, label: 'الجزء الثالث — تلك الرسل' },
  { juz: 4, surah: 3, ayah: 93, label: 'الجزء الرابع — لن تنالوا' },
  { juz: 5, surah: 4, ayah: 24, label: 'الجزء الخامس — والمحصنات' },
  { juz: 6, surah: 4, ayah: 148, label: 'الجزء السادس — لا يحب الله' },
  { juz: 7, surah: 5, ayah: 82, label: 'الجزء السابع — وإذا سمعوا' },
  { juz: 8, surah: 6, ayah: 111, label: 'الجزء الثامن — ولو أننا' },
  { juz: 9, surah: 7, ayah: 88, label: 'الجزء التاسع — قال الملأ' },
  { juz: 10, surah: 8, ayah: 41, label: 'الجزء العاشر — واعلموا' },
  { juz: 11, surah: 9, ayah: 93, label: 'الجزء الحادي عشر — يعتذرون' },
  { juz: 12, surah: 11, ayah: 6, label: 'الجزء الثاني عشر — وما من دابة' },
  { juz: 13, surah: 12, ayah: 53, label: 'الجزء الثالث عشر — وما أبرئ نفسي' },
  { juz: 14, surah: 15, ayah: 1, label: 'الجزء الرابع عشر — ربما' },
  { juz: 15, surah: 17, ayah: 1, label: 'الجزء الخامس عشر — سبحان الذي' },
  { juz: 16, surah: 18, ayah: 75, label: 'الجزء السادس عشر — قال ألم' },
  { juz: 17, surah: 21, ayah: 1, label: 'الجزء السابع عشر — اقترب للناس' },
  { juz: 18, surah: 23, ayah: 1, label: 'الجزء الثامن عشر — قد أفلح' },
  { juz: 19, surah: 25, ayah: 21, label: 'الجزء التاسع عشر — وقال الذين' },
  { juz: 20, surah: 27, ayah: 56, label: 'الجزء العشرون — أمن خلق' },
  { juz: 21, surah: 29, ayah: 46, label: 'الجزء الحادي والعشرون — اتل ما أوحي' },
  { juz: 22, surah: 33, ayah: 31, label: 'الجزء الثاني والعشرون — ومن يقنت' },
  { juz: 23, surah: 36, ayah: 28, label: 'الجزء الثالث والعشرون — وما أنزلنا' },
  { juz: 24, surah: 39, ayah: 32, label: 'الجزء الرابع والعشرون — فمن أظلم' },
  { juz: 25, surah: 41, ayah: 47, label: 'الجزء الخامس والعشرون — إليه يرد' },
  { juz: 26, surah: 46, ayah: 1, label: 'الجزء السادس والعشرون — حم' },
  { juz: 27, surah: 51, ayah: 31, label: 'الجزء السابع والعشرون — قال فما خطبكم' },
  { juz: 28, surah: 58, ayah: 1, label: 'الجزء الثامن والعشرون — قد سمع الله' },
  { juz: 29, surah: 67, ayah: 1, label: 'الجزء التاسع والعشرون — تبارك الذي' },
  { juz: 30, surah: 78, ayah: 1, label: 'الجزء الثلاثون — عم يتساءلون' },
];

export const QIBLA_CITIES: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'الرياض', lat: 24.7136, lng: 46.6753 },
  { name: 'جدة', lat: 21.4858, lng: 39.1925 },
  { name: 'المدينة المنورة', lat: 24.4672, lng: 39.6111 },
  { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
  { name: 'عمّان', lat: 31.9454, lng: 35.9284 },
  { name: 'القدس', lat: 31.7683, lng: 35.2137 },
  { name: 'دمشق', lat: 33.5138, lng: 36.2765 },
  { name: 'بغداد', lat: 33.3152, lng: 44.3661 },
  { name: 'الكويت', lat: 29.3759, lng: 47.9774 },
  { name: 'الدوحة', lat: 25.2854, lng: 51.531 },
  { name: 'دبي', lat: 25.2048, lng: 55.2708 },
  { name: 'مسقط', lat: 23.588, lng: 58.3829 },
  { name: 'الدار البيضاء', lat: 33.5731, lng: -7.5898 },
  { name: 'الجزائر', lat: 36.7538, lng: 3.0588 },
  { name: 'تونس', lat: 36.8065, lng: 10.1815 },
  { name: 'إسطنبول', lat: 41.0082, lng: 28.9784 },
  { name: 'لندن', lat: 51.5072, lng: -0.1276 },
  { name: 'كوالالمبور', lat: 3.139, lng: 101.6869 },
];
