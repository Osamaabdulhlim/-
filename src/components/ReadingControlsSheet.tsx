import {
  BookOpen,
  Check,
  Download,
  EyeOff,
  Pause,
  Play,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { RECITERS, TAFSIR_EDITIONS } from '../data/quranMeta';
import type {
  HifzMode,
  QuranFontId,
  ReadingMode,
  ReadingSettings,
  ThemeId,
} from '../types/quran';
import { toArabicDigits } from '../lib/arabic';

interface ReadingControlsSheetProps {
  open: boolean;
  onClose: () => void;
  settings: ReadingSettings;
  onUpdateSettings: (patch: Partial<ReadingSettings>) => void;
  autoScrolling: boolean;
  onToggleAutoScroll: () => void;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  onToggleWakeLock: () => void;
  currentSurahNumber: number;
  currentSurahName: string;
  cachedCount: number;
  isCurrentSurahCached: boolean;
  downloading: boolean;
  downloadProgress: number;
  downloadMessage: string;
  onDownloadFullQuran: () => void;
  onClearOfflineCache: () => void;
}

const THEMES: Array<{ id: ThemeId; label: string; swatch: string; ink: string }> = [
  { id: 'day', label: 'نهاري', swatch: '#f7f6f2', ink: '#1b211e' },
  { id: 'sepia', label: 'دافئ', swatch: '#f2e7d3', ink: '#2c2117' },
  { id: 'night', label: 'ليلي', swatch: '#11161c', ink: '#ebe7de' },
  { id: 'amoled', label: 'AMOLED', swatch: '#000000', ink: '#e4e0d5' },
];

const HIFZ_OPTIONS: Array<{ id: HifzMode; label: string }> = [
  { id: 'off', label: 'قراءة عادية' },
  { id: 'hide-ayahs', label: 'إخفاء الآيات' },
  { id: 'hide-words', label: 'إخفاء الكلمات' },
];

export function ReadingControlsSheet({
  open,
  onClose,
  settings,
  onUpdateSettings,
  autoScrolling,
  onToggleAutoScroll,
  wakeLockSupported,
  wakeLockActive,
  onToggleWakeLock,
  cachedCount,
  isCurrentSurahCached,
  downloading,
  downloadProgress,
  downloadMessage,
  onDownloadFullQuran,
  onClearOfflineCache,
}: ReadingControlsSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="إعدادات القراءة والراحة"
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl lg:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] shadow-xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border)] px-5 pt-3 pb-4">
          <div className="w-10 h-1 rounded-full bg-[var(--border-strong)] mx-auto mb-3 lg:hidden" />
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              إعدادات القراءة والراحة
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-6 pb-8">
          {/* Theme */}
          <section>
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
              مظهر القراءة
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {THEMES.map((t) => {
                const selected = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: t.id })}
                    className={`min-h-[58px] rounded-2xl border flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/25'
                        : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                    }`}
                    style={{ backgroundColor: t.swatch, color: t.ink }}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Layout & Font */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2.5">
                نمط العرض
              </h3>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)]">
                {(
                  [
                    { id: 'list', label: 'آيات منفصلة' },
                    { id: 'mushaf', label: 'مصحف متصل' },
                  ] as Array<{ id: ReadingMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdateSettings({ readingMode: mode.id })}
                    className={`min-h-[40px] rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      settings.readingMode === mode.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2.5">
                الخط العثماني
              </h3>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)]">
                {(
                  [
                    { id: 'amiri', label: 'Amiri Quran' },
                    { id: 'scheherazade', label: 'Scheherazade' },
                  ] as Array<{ id: QuranFontId; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onUpdateSettings({ fontFamily: f.id })}
                    className={`min-h-[40px] rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      settings.fontFamily === f.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Font size & line height */}
          <section className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-semibold text-[var(--text-primary)]">حجم الخط</span>
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {toArabicDigits(settings.fontSize)}
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={46}
                step={1}
                value={settings.fontSize}
                onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
                className="w-full theme-range cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-semibold text-[var(--text-primary)]">
                  تباعد الأسطر
                </span>
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {settings.lineHeight.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={1.9}
                max={3.0}
                step={0.1}
                value={settings.lineHeight}
                onChange={(e) => onUpdateSettings({ lineHeight: Number(e.target.value) })}
                className="w-full theme-range cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <Sun className="w-4 h-4 text-[var(--gold)]" />
                  إضاءة القراءة (تعتيم برمجي)
                </span>
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {toArabicDigits(settings.brightness)}%
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={100}
                step={5}
                value={settings.brightness}
                onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
                className="w-full theme-range cursor-pointer"
              />
            </div>
          </section>

          {/* Auto Scroll & Wake Lock */}
          <section className="border-t border-[var(--border)] pt-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  التمرير التلقائي السلس
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  تمرير هادئ أثناء القراءة مع تحكم في السرعة
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleAutoScroll}
                className={`min-h-[44px] px-4 rounded-xl text-sm font-medium inline-flex items-center gap-2 shrink-0 whitespace-nowrap transition-colors ${
                  autoScrolling
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {autoScrolling ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>تشغيل</span>
                  </>
                )}
              </button>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1.5">
                <span>سرعة التمرير</span>
                <span className="tabular-nums">{toArabicDigits(settings.autoScrollSpeed)} / ١٠</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={settings.autoScrollSpeed}
                onChange={(e) =>
                  onUpdateSettings({ autoScrollSpeed: Number(e.target.value) })
                }
                className="w-full theme-range cursor-pointer"
              />
            </div>

            {wakeLockSupported && (
              <div className="flex items-center justify-between gap-4 pt-2">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    إبقاء الشاشة مضاءة
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    منع انطفاء الشاشة أثناء القراءة
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleWakeLock}
                  aria-pressed={wakeLockActive}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    wakeLockActive
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                  }`}
                >
                  {wakeLockActive ? 'مفعّل' : 'تفعيل'}
                </button>
              </div>
            )}
          </section>

          {/* Hifz mode */}
          <section className="border-t border-[var(--border)] pt-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2.5 inline-flex items-center gap-1.5">
              <EyeOff className="w-4 h-4 text-[var(--accent)]" />
              وضع الحفظ والمراجعة
            </h3>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)]">
              {HIFZ_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ hifzMode: opt.id })}
                  className={`min-h-[42px] px-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    settings.hifzMode === opt.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* Reciter & Tafsir */}
          <section className="border-t border-[var(--border)] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-semibold text-[var(--text-primary)] block mb-2">
                القارئ المفضّل
              </span>
              <select
                value={settings.reciterId}
                onChange={(e) => onUpdateSettings({ reciterId: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-[var(--text-primary)] block mb-2">
                كتاب التفسير
              </span>
              <select
                value={settings.tafsirEdition}
                onChange={(e) => onUpdateSettings({ tafsirEdition: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              >
                {TAFSIR_EDITIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          </section>

          {/* Offline IndexedDB storage */}
          <section className="border-t border-[var(--border)] pt-5 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[var(--accent)]" />
                  التخزين المحلي (دون اتصال)
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
                  {toArabicDigits(cachedCount)} من ١١٤ سورة محفوظة محلياً
                  {isCurrentSurahCached ? ' · السورة الحالية جاهزة دون إنترنت' : ''}
                </p>
              </div>
            </div>

            {downloading ? (
              <div className="rounded-2xl bg-[var(--bg-surface-muted)] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--text-primary)]">
                  <span>{downloadMessage}</span>
                  <span className="tabular-nums font-semibold">
                    {toArabicDigits(downloadProgress)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${downloadProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onDownloadFullQuran}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {cachedCount === 114 ? 'تحديث المصحف المحفوظ' : 'تحميل المصحف الكامل'}
                  </span>
                </button>
                {cachedCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearOfflineCache}
                    aria-label="مسح البيانات المحفوظة محلياً"
                    className="min-h-[44px] px-3.5 rounded-xl border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] inline-flex items-center gap-1.5 text-sm whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>مسح</span>
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
