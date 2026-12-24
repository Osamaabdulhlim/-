import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Eye,
  EyeOff,
  Pause,
  Play,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { cleanSurahName, displayAyahText, toArabicDigits } from '../lib/arabic';
import type {
  AyahData,
  BookmarkItem,
  ReadingSettings,
  SurahDetail,
} from '../types/quran';
import { AyahMarker } from './AyahMarker';
import { SurahHeaderBanner } from './SurahHeaderBanner';

interface QuranReaderProps {
  surah: SurahDetail | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  settings: ReadingSettings;
  onUpdateSettings: (patch: Partial<ReadingSettings>) => void;
  onOpenControls: () => void;
  playingAyahGlobal: number | null;
  isPlaying: boolean;
  onPlayAyah: (ayah: AyahData) => void;
  onOpenTafsir: (ayah: AyahData) => void;
  onShareAyah: (ayah: AyahData) => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (ayah: AyahData) => void;
  onNavigateSurah: (surahNumber: number) => void;
  onSelectAyahRead: (ayah: AyahData) => void;
  highlightedAyahNumber: number | null;
  autoScrolling: boolean;
  onToggleAutoScroll: () => void;
}

export function QuranReader({
  surah,
  loading,
  error,
  onRetry,
  settings,
  onUpdateSettings,
  onOpenControls,
  playingAyahGlobal,
  isPlaying,
  onPlayAyah,
  onOpenTafsir,
  onShareAyah,
  bookmarks,
  onToggleBookmark,
  onNavigateSurah,
  onSelectAyahRead,
  highlightedAyahNumber,
  autoScrolling,
  onToggleAutoScroll,
}: QuranReaderProps) {
  const [revealedAyahs, setRevealedAyahs] = useState<Set<number>>(new Set());
  const [revealedWords, setRevealedWords] = useState<Set<string>>(new Set());
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);
  const [activeMenuAyah, setActiveMenuAyah] = useState<number | null>(null);

  // Reset hifz reveals whenever Surah or mode changes
  useEffect(() => {
    setRevealedAyahs(new Set());
    setRevealedWords(new Set());
    setActiveMenuAyah(null);
  }, [surah?.number, settings.hifzMode]);

  const toggleRevealAyah = (num: number) => {
    setRevealedAyahs((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const toggleRevealWord = (key: string) => {
    setRevealedWords((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleCopy = async (ayah: AyahData) => {
    if (!surah) return;
    const text = `﴿${ayah.text}﴾\n[سورة ${cleanSurahName(surah.name)}: ${ayah.numberInSurah}]`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAyah(ayah.numberInSurah);
      setTimeout(() => setCopiedAyah(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const fontClass =
    settings.fontFamily === 'scheherazade' ? 'font-display-quran' : 'font-quran';

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <div className="h-28 rounded-2xl bg-[var(--bg-surface-muted)] animate-pulse" />
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 rounded-xl bg-[var(--bg-surface-muted)] animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          تعذّر عرض السورة
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] px-6 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (!surah) return null;

  const isBookmarked = (ayahNum: number) =>
    bookmarks.some(
      (b) => b.surahNumber === surah.number && b.numberInSurah === ayahNum,
    );

  const renderHifzText = (ayah: AyahData) => {
    const cleanText = displayAyahText(ayah.text, surah.number, ayah.numberInSurah);

    if (settings.hifzMode === 'hide-ayahs') {
      const shown = revealedAyahs.has(ayah.numberInSurah);
      return (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            toggleRevealAyah(ayah.numberInSurah);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleRevealAyah(ayah.numberInSurah);
            }
          }}
          className={`cursor-pointer rounded-lg px-1 transition-all duration-200 ${
            shown ? '' : 'blur-[8px] opacity-40 select-none hover:opacity-60'
          }`}
          title={shown ? 'اضغط لإخفاء الآية' : 'اضغط لكشف الآية'}
        >
          {cleanText}
        </span>
      );
    }

    if (settings.hifzMode === 'hide-words') {
      const words = cleanText.split(/\s+/);
      return (
        <span>
          {words.map((word, idx) => {
            const key = `${ayah.numberInSurah}:${idx}`;
            const isFirst = idx === 0;
            const shown = isFirst || revealedWords.has(key);
            return (
              <span
                key={key}
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isFirst) toggleRevealWord(key);
                }}
                onKeyDown={(e) => {
                  if (!isFirst && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    toggleRevealWord(key);
                  }
                }}
                className={`inline-block mx-[0.1em] rounded px-0.5 transition-all duration-150 ${
                  shown
                    ? ''
                    : 'blur-[6px] opacity-35 bg-[var(--bg-surface-muted)] cursor-pointer select-none hover:opacity-60'
                }`}
              >
                {word}{' '}
              </span>
            );
          })}
        </span>
      );
    }

    return cleanText;
  };

  const revealAll = () => {
    setRevealedAyahs(new Set(surah.ayahs.map((a) => a.numberInSurah)));
    const allWords = new Set<string>();
    surah.ayahs.forEach((a) => {
      const count = displayAyahText(a.text, surah.number, a.numberInSurah).split(
        /\s+/,
      ).length;
      for (let i = 0; i < count; i += 1) allWords.add(`${a.numberInSurah}:${i}`);
    });
    setRevealedWords(allWords);
  };

  const hideAll = () => {
    setRevealedAyahs(new Set());
    setRevealedWords(new Set());
  };

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-36 lg:pb-28">
      {/* Compact quick toolbar inside reader workspace */}
      <div className="flex items-center justify-between gap-2 mb-5 flex-wrap">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)]">
          <button
            type="button"
            onClick={() => onUpdateSettings({ readingMode: 'list' })}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              settings.readingMode === 'list'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            آيات منفصلة
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ readingMode: 'mushaf' })}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              settings.readingMode === 'mushaf'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            مصحف متصل
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {settings.hifzMode !== 'off' && (
            <>
              <button
                type="button"
                onClick={revealAll}
                className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[var(--bg-surface-muted)]"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>كشف الكل</span>
              </button>
              <button
                type="button"
                onClick={hideAll}
                className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[var(--bg-surface-muted)]"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>إخفاء الكل</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleAutoScroll}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              autoScrolling
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
            }`}
          >
            {autoScrolling ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {autoScrolling ? 'إيقاف التمرير' : 'تمرير تلقائي'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenControls}
            aria-label="إعدادات القراءة"
            className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[var(--bg-surface-muted)]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>الراحة والخط</span>
          </button>
        </div>
      </div>

      {settings.hifzMode !== 'off' && (
        <div className="mb-5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/20 px-4 py-2.5 text-xs text-[var(--text-primary)] flex items-center justify-between gap-3">
          <span>
            {settings.hifzMode === 'hide-ayahs'
              ? 'وضع الحفظ نشط: اضغط على أي آية لكشفها أو إعادة إخفائها.'
              : 'وضع الحفظ بالكلمات نشط: تظهر الكلمة الأولى فقط، اضغط على الكلمات المخفية لاختبار حفظك.'}
          </span>
          <button
            type="button"
            onClick={() => onUpdateSettings({ hifzMode: 'off' })}
            className="text-[var(--accent)] font-semibold whitespace-nowrap hover:underline"
          >
            إنهاء
          </button>
        </div>
      )}

      <SurahHeaderBanner surah={surah} />

      {/* Quran Text Body */}
      {settings.readingMode === 'mushaf' ? (
        <div
          className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] px-5 sm:px-10 py-8 sm:py-10 text-justify"
          style={{ textAlignLast: 'center', boxShadow: 'var(--shadow-soft)' }}
        >
          <p
            className={`${fontClass} text-[var(--text-primary)]`}
            style={{
              fontSize: `${settings.fontSize}px`,
              lineHeight: settings.lineHeight,
            }}
          >
            {surah.ayahs.map((ayah) => {
              const isActive =
                playingAyahGlobal === ayah.number ||
                highlightedAyahNumber === ayah.numberInSurah;
              const bookmarked = isBookmarked(ayah.numberInSurah);

              return (
                <span
                  key={ayah.number}
                  id={`ayah-${surah.number}-${ayah.numberInSurah}`}
                  onClick={() => {
                    onSelectAyahRead(ayah);
                    setActiveMenuAyah(
                      activeMenuAyah === ayah.numberInSurah ? null : ayah.numberInSurah,
                    );
                  }}
                  className={`rounded-lg px-0.5 cursor-pointer transition-colors duration-200 ${
                    isActive
                      ? 'bg-[var(--highlight-ayah)] text-[var(--text-primary)]'
                      : 'hover:bg-[var(--bg-surface-muted)]/60'
                  }`}
                >
                  {renderHifzText(ayah)}
                  <AyahMarker
                    number={ayah.numberInSurah}
                    active={isActive}
                    bookmarked={bookmarked}
                  />
                </span>
              );
            })}
          </p>

          {/* Compact contextual action strip when an ayah is tapped in Mushaf mode */}
          {activeMenuAyah !== null && (() => {
            const ayah = surah.ayahs.find((a) => a.numberInSurah === activeMenuAyah);
            if (!ayah) return null;
            const bookmarked = isBookmarked(ayah.numberInSurah);
            const activeAudio = playingAyahGlobal === ayah.number && isPlaying;
            return (
              <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-center flex-wrap gap-2 animate-fade-in">
                <span className="text-xs font-medium text-[var(--text-secondary)] ml-2 tabular-nums">
                  الآية {toArabicDigits(ayah.numberInSurah)}
                </span>
                <button
                  type="button"
                  onClick={() => onPlayAyah(ayah)}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium inline-flex items-center gap-1.5"
                >
                  {activeAudio ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>{activeAudio ? 'إيقاف' : 'تلاوة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTafsir(ayah)}
                  className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:bg-[var(--bg-surface-muted)]"
                >
                  <BookOpenText className="w-3.5 h-3.5" />
                  <span>التفسير</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(ayah)}
                  className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:bg-[var(--bg-surface-muted)]"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      bookmarked ? 'fill-[var(--gold)] text-[var(--gold)]' : ''
                    }`}
                  />
                  <span>{bookmarked ? 'محفوظة' : 'علامة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShareAyah(ayah)}
                  className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:bg-[var(--bg-surface-muted)]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>صورة</span>
                </button>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)]">
          {surah.ayahs.map((ayah) => {
            const isActiveAudio = playingAyahGlobal === ayah.number;
            const isHighlighted = highlightedAyahNumber === ayah.numberInSurah;
            const active = isActiveAudio || isHighlighted;
            const bookmarked = isBookmarked(ayah.numberInSurah);

            return (
              <div
                key={ayah.number}
                id={`ayah-${surah.number}-${ayah.numberInSurah}`}
                onClick={() => onSelectAyahRead(ayah)}
                className={`py-6 px-3 sm:px-5 rounded-2xl transition-colors duration-200 ${
                  active ? 'bg-[var(--highlight-ayah)]' : 'hover:bg-[var(--bg-surface)]/70'
                }`}
              >
                <p
                  className={`${fontClass} text-[var(--text-primary)] text-right`}
                  style={{
                    fontSize: `${settings.fontSize}px`,
                    lineHeight: settings.lineHeight,
                  }}
                >
                  {renderHifzText(ayah)}
                  <AyahMarker
                    number={ayah.numberInSurah}
                    active={active}
                    bookmarked={bookmarked}
                  />
                </p>

                <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="text-xs text-[var(--text-muted)] tabular-nums flex items-center gap-2">
                    <span>صفحة {toArabicDigits(ayah.page)}</span>
                    <span aria-hidden="true">·</span>
                    <span>الجزء {toArabicDigits(ayah.juz)}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayAyah(ayah);
                      }}
                      aria-label={`تشغيل الآية ${ayah.numberInSurah}`}
                      className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                        isActiveAudio && isPlaying
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isActiveAudio && isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">
                        {isActiveAudio && isPlaying ? 'إيقاف' : 'استماع'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenTafsir(ayah);
                      }}
                      aria-label={`تفسير الآية ${ayah.numberInSurah}`}
                      className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <BookOpenText className="w-4 h-4" />
                      <span className="hidden sm:inline">تفسير</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBookmark(ayah);
                      }}
                      aria-label={bookmarked ? 'إزالة العلامة' : 'إضافة علامة'}
                      className={`min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center transition-colors hover:bg-[var(--bg-surface-muted)] ${
                        bookmarked
                          ? 'text-[var(--gold)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(ayah);
                      }}
                      aria-label="نسخ الآية"
                      className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      {copiedAyah === ayah.numberInSurah ? (
                        <Check className="w-4 h-4 text-[var(--accent)]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onShareAyah(ayah);
                      }}
                      aria-label="مشاركة الآية كصورة"
                      className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Surah Navigation Footer */}
      <nav
        aria-label="التنقل بين السور"
        className="mt-12 pt-6 border-t border-[var(--border)] flex items-center justify-between gap-3"
      >
        <button
          type="button"
          disabled={surah.number <= 1}
          onClick={() => onNavigateSurah(surah.number - 1)}
          className="min-h-[46px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-primary)] inline-flex items-center gap-2 disabled:opacity-40 disabled:pointer-events-none hover:bg-[var(--bg-surface-muted)] transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
          <span>السورة السابقة</span>
        </button>

        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
          {toArabicDigits(surah.number)} / {toArabicDigits(114)}
        </span>

        <button
          type="button"
          disabled={surah.number >= 114}
          onClick={() => onNavigateSurah(surah.number + 1)}
          className="min-h-[46px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium inline-flex items-center gap-2 disabled:opacity-40 disabled:pointer-events-none hover:bg-[var(--accent-hover)] transition-colors"
        >
          <span>السورة التالية</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </nav>
    </article>
  );
}
