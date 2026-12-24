import { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  Download,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import { JUZ_STARTS } from '../data/quranMeta';
import {
  cleanSurahName,
  formatRevelationType,
  normalizeArabic,
  toArabicDigits,
} from '../lib/arabic';
import type { BookmarkItem, LastReadPosition, SurahSummary } from '../types/quran';

interface SurahIndexViewProps {
  surahs: SurahSummary[];
  loading: boolean;
  cachedSurahNumbers: Set<number>;
  lastRead: LastReadPosition | null;
  bookmarks: BookmarkItem[];
  onSelectSurah: (surahNumber: number, ayahNumber?: number) => void;
  onDeleteBookmark: (id: string) => void;
  onCacheSingleSurah: (surahNumber: number) => Promise<void>;
  onDownloadFullQuran: () => void;
  downloadingFull: boolean;
  downloadProgress: number;
  downloadMessage: string;
}

type IndexTab = 'surahs' | 'juz' | 'bookmarks';

export function SurahIndexView({
  surahs,
  loading,
  cachedSurahNumbers,
  lastRead,
  bookmarks,
  onSelectSurah,
  onDeleteBookmark,
  onCacheSingleSurah,
  onDownloadFullQuran,
  downloadingFull,
  downloadProgress,
  downloadMessage,
}: SurahIndexViewProps) {
  const [tab, setTab] = useState<IndexTab>('surahs');
  const [filterText, setFilterText] = useState('');
  const [cachingNum, setCachingNum] = useState<number | null>(null);

  const filteredSurahs = useMemo(() => {
    const q = normalizeArabic(filterText);
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        normalizeArabic(s.name).includes(q) ||
        s.englishName.toLowerCase().includes(filterText.trim().toLowerCase()) ||
        String(s.number) === filterText.trim(),
    );
  }, [surahs, filterText]);

  const handleCacheOne = async (num: number) => {
    setCachingNum(num);
    try {
      await onCacheSingleSurah(num);
    } finally {
      setCachingNum(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-32 lg:pb-16 space-y-6">
      {/* Resume Last Read Hero Card with measured scrim over architectural backdrop */}
      <div className="relative rounded-3xl overflow-hidden border border-[var(--border)] bg-[#125238] text-white">
        <img
          src="./share-backdrop.jpg"
          alt="خلفية إسلامية هادئة"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#0a2f20]/95 via-[#0f3d2b]/82 to-[#0a2f20]/70" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-[#d4b06a]">
              {lastRead ? 'متابعة القراءة' : 'ابدأ تلاوتك اليوم'}
            </p>
            <h1 className="font-quran text-3xl sm:text-4xl text-white mt-1.5 leading-relaxed">
              {lastRead
                ? `سورة ${cleanSurahName(lastRead.surahName)}`
                : 'سورة الفاتحة'}
            </h1>
            <p className="text-sm text-white/80 mt-1 tabular-nums">
              {lastRead
                ? `الآية ${toArabicDigits(lastRead.numberInSurah)}${
                    lastRead.page ? ` · صفحة ${toArabicDigits(lastRead.page)}` : ''
                  }${lastRead.juz ? ` · الجزء ${toArabicDigits(lastRead.juz)}` : ''}`
                : `${toArabicDigits(cachedSurahNumbers.size)} من ١١٤ سورة محفوظة للقراءة دون اتصال`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                lastRead
                  ? onSelectSurah(lastRead.surahNumber, lastRead.numberInSurah)
                  : onSelectSurah(1, 1)
              }
              className="min-h-[46px] px-5 rounded-xl bg-[#d4b06a] text-[#10291e] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#e1c181] transition-colors whitespace-nowrap"
            >
              <span>{lastRead ? 'استكمال القراءة' : 'فتح المصحف'}</span>
              <ChevronLeft className="w-4 h-4" />
            </button>

            {cachedSurahNumbers.size < 114 && !downloadingFull && (
              <button
                type="button"
                onClick={onDownloadFullQuran}
                className="min-h-[46px] px-4 rounded-xl bg-white/12 text-white border border-white/20 text-sm font-medium inline-flex items-center gap-2 hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>حفظ المصحف كاملاً</span>
              </button>
            )}
          </div>
        </div>

        {downloadingFull && (
          <div className="relative z-10 px-6 sm:px-8 pb-5">
            <div className="flex items-center justify-between text-xs text-white/90 mb-1.5">
              <span>{downloadMessage}</span>
              <span className="tabular-nums">{toArabicDigits(downloadProgress)}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-[#d4b06a] transition-all duration-300"
                style={{ width: `${downloadProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Tabs & filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] self-start">
          {(
            [
              { id: 'surahs', label: 'السور (١١٤)' },
              { id: 'juz', label: 'الأجزاء (٣٠)' },
              { id: 'bookmarks', label: `العلامات (${toArabicDigits(bookmarks.length)})` },
            ] as Array<{ id: IndexTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                tab === item.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'surahs' && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="ابحث باسم السورة أو رقمها..."
              className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] pr-10 pl-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'surahs' && (
        <>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 rounded-2xl bg-[var(--bg-surface-muted)] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSurahs.map((s) => {
                const isCached = cachedSurahNumbers.has(s.number);
                const isCaching = cachingNum === s.number;
                return (
                  <div
                    key={s.number}
                    className="group rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3.5 flex items-center justify-between gap-3 hover:border-[var(--accent)] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSurah(s.number, 1)}
                      className="flex items-center gap-3.5 min-w-0 flex-1 text-right"
                    >
                      <span className="w-10 h-10 rounded-xl bg-[var(--bg-surface-muted)] text-[var(--text-primary)] font-semibold text-sm tabular-nums flex items-center justify-center shrink-0 group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)] transition-colors">
                        {toArabicDigits(s.number)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-quran text-xl text-[var(--text-primary)] leading-snug truncate">
                          {cleanSurahName(s.name)}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] tabular-nums flex items-center gap-1.5 mt-0.5">
                          <span>{formatRevelationType(s.revelationType)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{toArabicDigits(s.numberOfAyahs)} آيات</span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={isCached || isCaching}
                      onClick={() => handleCacheOne(s.number)}
                      aria-label={isCached ? 'محفوظة دون اتصال' : `تحميل سورة ${s.name}`}
                      title={isCached ? 'محفوظة للعمل دون اتصال' : 'حفظ السورة دون اتصال'}
                      className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isCached
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isCaching ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isCached ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'juz' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {JUZ_STARTS.map((item) => (
            <button
              key={item.juz}
              type="button"
              onClick={() => onSelectSurah(item.surah, item.ayah)}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-4 flex items-center gap-3.5 text-right hover:border-[var(--accent)] transition-colors"
            >
              <span className="w-10 h-10 rounded-xl bg-[var(--gold-soft)] text-[var(--gold)] font-semibold text-sm tabular-nums flex items-center justify-center shrink-0">
                {toArabicDigits(item.juz)}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {item.label}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
                  سورة رقم {toArabicDigits(item.surah)} · آية {toArabicDigits(item.ayah)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === 'bookmarks' && (
        <>
          {bookmarks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-strong)] py-16 px-6 text-center space-y-2">
              <Bookmark className="w-8 h-8 mx-auto text-[var(--text-muted)]" />
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                لا توجد علامات مرجعية بعد
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">
                اضغط على أيقونة العلامة بجانب أي آية أثناء القراءة لحفظها هنا والعودة إليها سريعاً.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="px-4 sm:px-5 py-4 flex items-center justify-between gap-4 hover:bg-[var(--bg-surface-muted)]/50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectSurah(bm.surahNumber, bm.numberInSurah)}
                    className="min-w-0 flex-1 text-right"
                  >
                    <div className="text-xs text-[var(--gold)] font-medium tabular-nums">
                      سورة {cleanSurahName(bm.surahName)} · الآية{' '}
                      {toArabicDigits(bm.numberInSurah)}
                    </div>
                    <p className="font-quran text-xl text-[var(--text-primary)] leading-relaxed truncate mt-1">
                      {bm.textSnippet}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteBookmark(bm.id)}
                    aria-label="حذف العلامة"
                    className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
