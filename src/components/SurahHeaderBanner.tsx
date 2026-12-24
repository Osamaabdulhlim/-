import { BASMALA_UTHMANI } from '../data/quranMeta';
import { cleanSurahName, formatRevelationType, toArabicDigits } from '../lib/arabic';
import type { SurahDetail } from '../types/quran';

interface SurahHeaderBannerProps {
  surah: SurahDetail;
}

export function SurahHeaderBanner({ surah }: SurahHeaderBannerProps) {
  const showBasmala = surah.number !== 1 && surah.number !== 9;
  const firstJuz = surah.ayahs[0]?.juz;

  return (
    <div className="mb-8">
      <div className="relative rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-6 sm:py-7 text-center overflow-hidden">
        {/* Subtle geometric corner accents */}
        <svg
          aria-hidden="true"
          viewBox="0 0 60 60"
          className="absolute top-2 right-2 w-9 h-9 text-[var(--gold)] opacity-45 pointer-events-none"
        >
          <path d="M56 4 L22 4 M56 4 L56 38 M56 14 L34 14 L46 26 L46 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="46" cy="14" r="2" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 60 60"
          className="absolute top-2 left-2 w-9 h-9 text-[var(--gold)] opacity-45 pointer-events-none -scale-x-100"
        >
          <path d="M56 4 L22 4 M56 4 L56 38 M56 14 L34 14 L46 26 L46 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="46" cy="14" r="2" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 60 60"
          className="absolute bottom-2 right-2 w-9 h-9 text-[var(--gold)] opacity-45 pointer-events-none -scale-y-100"
        >
          <path d="M56 4 L22 4 M56 4 L56 38 M56 14 L34 14 L46 26 L46 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="46" cy="14" r="2" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 60 60"
          className="absolute bottom-2 left-2 w-9 h-9 text-[var(--gold)] opacity-45 pointer-events-none scale-x-[-1] scale-y-[-1]"
        >
          <path d="M56 4 L22 4 M56 4 L56 38 M56 14 L34 14 L46 26 L46 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="46" cy="14" r="2" fill="currentColor" />
        </svg>

        <h1 className="font-quran text-3xl sm:text-4xl text-[var(--text-primary)] leading-relaxed">
          سُورَةُ {cleanSurahName(surah.name)}
        </h1>

        {/* Zero-pill unboxed metadata separated by typographic dots */}
        <p className="mt-2 text-xs sm:text-sm text-[var(--text-secondary)] tabular-nums flex items-center justify-center flex-wrap gap-2">
          <span>{formatRevelationType(surah.revelationType)}</span>
          <span aria-hidden="true">·</span>
          <span>{toArabicDigits(surah.numberOfAyahs)} آيات</span>
          <span aria-hidden="true">·</span>
          <span>ترتيبها {toArabicDigits(surah.number)}</span>
          {firstJuz ? (
            <>
              <span aria-hidden="true">·</span>
              <span>الجزء {toArabicDigits(firstJuz)}</span>
            </>
          ) : null}
        </p>
      </div>

      {showBasmala && (
        <p className="font-quran text-center text-2xl sm:text-3xl text-[var(--text-primary)] mt-8 mb-4 leading-[2.1] select-none">
          {BASMALA_UTHMANI}
        </p>
      )}
    </div>
  );
}
