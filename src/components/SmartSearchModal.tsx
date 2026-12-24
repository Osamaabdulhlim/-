import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { searchRemoteQuran } from '../lib/alquranApi';
import { cleanSurahName, normalizeArabic, toArabicDigits } from '../lib/arabic';
import { idbGetAllSearchEntries } from '../lib/storage';
import type { NormalizedSearchEntry } from '../types/quran';

interface SmartSearchModalProps {
  open: boolean;
  onClose: () => void;
  cachedSurahCount: number;
  onSelectResult: (surahNumber: number, ayahNumber: number) => void;
  onRequestFullDownload: () => void;
}

export function SmartSearchModal({
  open,
  onClose,
  cachedSurahCount,
  onSelectResult,
  onRequestFullDownload,
}: SmartSearchModalProps) {
  const [query, setQuery] = useState('');
  const [localEntries, setLocalEntries] = useState<NormalizedSearchEntry[]>([]);
  const [remoteResults, setRemoteResults] = useState<NormalizedSearchEntry[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [usedRemote, setUsedRemote] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    idbGetAllSearchEntries().then(setLocalEntries);
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [open, cachedSurahCount]);

  const normalizedQuery = useMemo(() => normalizeArabic(query), [query]);

  const localMatches = useMemo(() => {
    if (normalizedQuery.length < 2) return [];
    const terms = normalizedQuery.split(' ').filter(Boolean);
    const hits: NormalizedSearchEntry[] = [];
    for (const entry of localEntries) {
      if (terms.every((term) => entry.normalized.includes(term))) {
        hits.push(entry);
        if (hits.length >= 60) break;
      }
    }
    return hits;
  }, [localEntries, normalizedQuery]);

  // If full Quran is not cached locally yet, query AlQuran Cloud cleanly as a fallback
  useEffect(() => {
    if (!open || normalizedQuery.length < 2) {
      setRemoteResults([]);
      setUsedRemote(false);
      return;
    }
    if (cachedSurahCount === 114) {
      setUsedRemote(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearchingRemote(true);
      try {
        const res = await searchRemoteQuran(normalizedQuery);
        setRemoteResults(res);
        setUsedRemote(true);
      } catch {
        setRemoteResults([]);
      } finally {
        setSearchingRemote(false);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [open, normalizedQuery, cachedSurahCount]);

  if (!open) return null;

  const displayResults =
    cachedSurahCount === 114
      ? localMatches
      : remoteResults.length > 0
        ? remoteResults
        : localMatches;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-xs p-3 sm:pt-16 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="البحث الذكي في القرآن الكريم"
        className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] shadow-xl animate-sheet-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="p-4 border-b border-[var(--border)] flex items-center gap-3">
          <Search className="w-5 h-5 text-[var(--accent)] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بدون تشكيل: مثال (الحمد لله، آية الكرسي، الصبر)..."
            className="flex-1 bg-transparent text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none min-h-[40px]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Helper note */}
        <div className="px-4 py-2 bg-[var(--bg-canvas)] border-b border-[var(--border)] text-xs text-[var(--text-secondary)] flex items-center justify-between gap-3 flex-wrap">
          <span>
            {cachedSurahCount === 114
              ? 'بحث محلي فوري (يتجاهل التشكيل ويوحّد الهمزات والتاء المربوطة والياء).'
              : `الفهرس المحلي يحتوي على ${toArabicDigits(cachedSurahCount)} سورة${
                  usedRemote ? ' · يتم البحث أيضاً عبر الإنترنت' : ''
                }.`}
          </span>
          {cachedSurahCount < 114 && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestFullDownload();
              }}
              className="text-[var(--accent)] font-semibold whitespace-nowrap hover:underline"
            >
              تحميل المصحف للبحث الكامل دون اتصال
            </button>
          )}
        </div>

        {/* Results */}
        <div className="overflow-y-auto flex-1 divide-y divide-[var(--border)]">
          {normalizedQuery.length < 2 ? (
            <div className="p-8 text-center space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                اكتب كلمتين أو أكثر للبحث في آيات القرآن الكريم، مع عرض النص العثماني الأصلي دون تعديل.
              </p>
              <div className="flex items-center justify-center flex-wrap gap-2">
                {['الرحمن الرحيم', 'لا يكلف الله', 'وبشر الصابرين', 'نور على نور'].map(
                  (sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setQuery(sample)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[var(--bg-surface-muted)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] transition-colors"
                    >
                      {sample}
                    </button>
                  ),
                )}
              </div>
            </div>
          ) : searchingRemote && displayResults.length === 0 ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--accent)]" />
              <span>جاري البحث في آيات القرآن...</span>
            </div>
          ) : displayResults.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-[var(--text-secondary)]">
              لم يتم العثور على آيات مطابقة لعبارة «{query}».
            </div>
          ) : (
            displayResults.map((hit) => (
              <button
                key={`${hit.surahNumber}-${hit.numberInSurah}`}
                type="button"
                onClick={() => {
                  onSelectResult(hit.surahNumber, hit.numberInSurah);
                  onClose();
                }}
                className="w-full px-5 py-4 text-right hover:bg-[var(--bg-surface-muted)]/60 transition-colors block"
              >
                <div className="text-xs font-medium text-[var(--gold)] tabular-nums mb-1.5">
                  سورة {cleanSurahName(hit.surahName)} · الآية{' '}
                  {toArabicDigits(hit.numberInSurah)}
                </div>
                <p className="font-quran text-xl text-[var(--text-primary)] leading-[2.1]">
                  {hit.displayText}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
