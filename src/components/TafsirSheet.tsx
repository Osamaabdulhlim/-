import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { TAFSIR_EDITIONS } from '../data/quranMeta';
import { fetchSurahTafsir } from '../lib/alquranApi';
import { cleanSurahName, toArabicDigits } from '../lib/arabic';
import type { AyahData, SurahDetail, TafsirAyah } from '../types/quran';

interface TafsirSheetProps {
  open: boolean;
  onClose: () => void;
  surah: SurahDetail | null;
  ayah: AyahData | null;
  edition: string;
  onChangeEdition: (edition: string) => void;
  onSelectAyah: (ayah: AyahData) => void;
}

export function TafsirSheet({
  open,
  onClose,
  surah,
  ayah,
  edition,
  onChangeEdition,
  onSelectAyah,
}: TafsirSheetProps) {
  const [tafsirList, setTafsirList] = useState<TafsirAyah[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !surah) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchSurahTafsir(surah.number, edition)
      .then((list) => {
        if (!cancelled) setTafsirList(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'تعذر تحميل التفسير');
          setTafsirList([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, surah?.number, edition]);

  if (!open || !surah || !ayah) return null;

  const entry = tafsirList.find((t) => t.numberInSurah === ayah.numberInSurah);
  const currentEdition = TAFSIR_EDITIONS.find((e) => e.id === edition) ?? TAFSIR_EDITIONS[0];

  const goPrev = () => {
    if (ayah.numberInSurah > 1) {
      const prev = surah.ayahs.find((a) => a.numberInSurah === ayah.numberInSurah - 1);
      if (prev) onSelectAyah(prev);
    }
  };

  const goNext = () => {
    if (ayah.numberInSurah < surah.numberOfAyahs) {
      const next = surah.ayahs.find((a) => a.numberInSurah === ayah.numberInSurah + 1);
      if (next) onSelectAyah(next);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تفسير الآية"
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-t-3xl lg:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] shadow-xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-3 pb-4 border-b border-[var(--border)] shrink-0">
          <div className="w-10 h-1 rounded-full bg-[var(--border-strong)] mx-auto mb-3 lg:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                تفسير سورة {cleanSurahName(surah.name)} · الآية{' '}
                {toArabicDigits(ayah.numberInSurah)}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {currentEdition.name} · {currentEdition.author}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Edition switcher */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {TAFSIR_EDITIONS.map((ed) => (
              <button
                key={ed.id}
                type="button"
                onClick={() => onChangeEdition(ed.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  edition === ed.id
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {ed.name}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border)] p-4 sm:p-5">
            <p className="font-quran text-2xl sm:text-[26px] text-[var(--text-primary)] leading-[2.25] text-right">
              {ayah.text}
            </p>
          </div>

          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-sm text-[var(--text-secondary)]">
              <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
              <span>جاري تحميل التفسير...</span>
            </div>
          ) : error ? (
            <div className="py-8 text-center text-sm text-[var(--gold)]">{error}</div>
          ) : entry ? (
            <div className="text-[15px] sm:text-base text-[var(--text-primary)] leading-[2] whitespace-pre-wrap">
              {entry.text}
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-[var(--text-secondary)]">
              لا يتوفر تفسير لهذه الآية في النسخة المختارة.
            </div>
          )}
        </div>

        {/* Footer nav */}
        <div className="px-5 py-3 border-t border-[var(--border)] flex items-center justify-between gap-3 shrink-0 pb-safe">
          <button
            type="button"
            disabled={ayah.numberInSurah <= 1}
            onClick={goPrev}
            className="min-h-[42px] px-3.5 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 disabled:opacity-40 hover:bg-[var(--bg-surface-muted)]"
          >
            <ChevronRight className="w-4 h-4" />
            <span>الآية السابقة</span>
          </button>
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            {toArabicDigits(ayah.numberInSurah)} / {toArabicDigits(surah.numberOfAyahs)}
          </span>
          <button
            type="button"
            disabled={ayah.numberInSurah >= surah.numberOfAyahs}
            onClick={goNext}
            className="min-h-[42px] px-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 hover:bg-[var(--accent-hover)]"
          >
            <span>الآية التالية</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
