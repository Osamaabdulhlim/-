import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { ADHKAR_CATEGORIES, ADHKAR_LIST, TASBIH_PRESETS } from '../data/adhkar';
import { toArabicDigits } from '../lib/arabic';
import { loadTasbihState, saveTasbihState } from '../lib/storage';
import type { AdhkarItem } from '../types/quran';

export function AdhkarView() {
  const [section, setSection] = useState<'adhkar' | 'tasbih'>('adhkar');
  const [category, setCategory] = useState<AdhkarItem['category']>('morning');
  const [adhkarProgress, setAdhkarProgress] = useState<Record<string, number>>({});

  // Persistent Tasbih state
  const [tasbihState, setTasbihState] = useState(() => loadTasbihState());
  const [selectedPresetId, setSelectedPresetId] = useState(TASBIH_PRESETS[0].id);

  const activePreset =
    TASBIH_PRESETS.find((p) => p.id === selectedPresetId) ?? TASBIH_PRESETS[0];
  const currentCount = tasbihState.counts[activePreset.id] ?? 0;

  const incrementAdhkar = (item: AdhkarItem) => {
    setAdhkarProgress((prev) => {
      const curr = prev[item.id] ?? 0;
      if (curr >= item.count) return prev;
      try {
        navigator.vibrate?.(12);
      } catch {
        // ignore
      }
      return { ...prev, [item.id]: curr + 1 };
    });
  };

  const resetCategory = () => {
    setAdhkarProgress((prev) => {
      const next = { ...prev };
      ADHKAR_LIST.filter((a) => a.category === category).forEach((a) => {
        delete next[a.id];
      });
      return next;
    });
  };

  const tapTasbih = () => {
    try {
      navigator.vibrate?.(15);
    } catch {
      // ignore
    }
    setTasbihState((prev) => {
      const next = {
        counts: {
          ...prev.counts,
          [activePreset.id]: (prev.counts[activePreset.id] ?? 0) + 1,
        },
        total: prev.total + 1,
      };
      saveTasbihState(next);
      return next;
    });
  };

  const resetTasbihCurrent = () => {
    setTasbihState((prev) => {
      const next = {
        ...prev,
        counts: {
          ...prev.counts,
          [activePreset.id]: 0,
        },
      };
      saveTasbihState(next);
      return next;
    });
  };

  const filteredAdhkar = ADHKAR_LIST.filter((a) => a.category === category);
  const completedInCat = filteredAdhkar.filter(
    (a) => (adhkarProgress[a.id] ?? 0) >= a.count,
  ).length;

  const ringRadius = 102;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const cycleProgress = (currentCount % activePreset.target) / activePreset.target;
  const ringOffset =
    ringCircumference * (1 - (currentCount > 0 && cycleProgress === 0 ? 1 : cycleProgress));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-32 lg:pb-16 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            الأذكار والمسبحة
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            متاحة بالكامل دون اتصال بالإنترنت.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] self-start">
          <button
            type="button"
            onClick={() => setSection('adhkar')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              section === 'adhkar'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            الأذكار اليومية
          </button>
          <button
            type="button"
            onClick={() => setSection('tasbih')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              section === 'tasbih'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            المسبحة
          </button>
        </div>
      </div>

      {section === 'adhkar' ? (
        <div className="space-y-5">
          {/* Categories */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {ADHKAR_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    category === cat.id
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)] tabular-nums">
              <span>
                أُنجز {toArabicDigits(completedInCat)} /{' '}
                {toArabicDigits(filteredAdhkar.length)}
              </span>
              {completedInCat > 0 && (
                <button
                  type="button"
                  onClick={resetCategory}
                  className="text-[var(--accent)] font-medium hover:underline"
                >
                  إعادة
                </button>
              )}
            </div>
          </div>

          {/* Cards */}
          <div className="space-y-3">
            {filteredAdhkar.map((item) => {
              const doneCount = adhkarProgress[item.id] ?? 0;
              const isComplete = doneCount >= item.count;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-5 transition-colors ${
                    isComplete
                      ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)]/50'
                      : 'border-[var(--border)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <p className="font-display-quran text-2xl sm:text-[26px] text-[var(--text-primary)] leading-[2.05]">
                    {item.text}
                  </p>

                  {item.virtue && (
                    <p className="mt-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                      {item.virtue}
                    </p>
                  )}

                  <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                    <span className="text-xs text-[var(--text-muted)]">
                      {item.reference}
                    </span>
                    <button
                      type="button"
                      onClick={() => incrementAdhkar(item)}
                      disabled={isComplete}
                      className={`min-h-[42px] min-w-[96px] px-4 rounded-xl text-xs sm:text-sm font-semibold tabular-nums inline-flex items-center justify-center gap-1.5 transition-colors ${
                        isComplete
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]'
                      }`}
                    >
                      {isComplete ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>تم</span>
                        </>
                      ) : (
                        <span>
                          {toArabicDigits(doneCount)} / {toArabicDigits(item.count)}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] p-6 sm:p-10 text-center space-y-6"
          style={{ boxShadow: 'var(--shadow-soft)' }}
        >
          {/* Phrase selector */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {TASBIH_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPresetId(preset.id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                  selectedPresetId === preset.id
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {preset.phrase}
              </button>
            ))}
          </div>

          <p className="font-display-quran text-2xl sm:text-3xl text-[var(--text-primary)] pt-2">
            {activePreset.phrase}
          </p>

          {/* Tactile circular tap area */}
          <div className="flex justify-center py-2">
            <button
              type="button"
              onClick={tapTasbih}
              aria-label={`تسبيح: ${activePreset.phrase}`}
              className="relative w-56 h-56 rounded-full flex items-center justify-center active:scale-[0.96] transition-transform cursor-pointer select-none focus-visible:outline-[var(--accent)]"
            >
              <svg viewBox="0 0 230 230" className="w-full h-full -rotate-90">
                <circle
                  cx="115"
                  cy="115"
                  r={ringRadius}
                  fill="var(--bg-canvas)"
                  stroke="var(--bg-surface-muted)"
                  strokeWidth="12"
                />
                <circle
                  cx="115"
                  cy="115"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-150"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-bold text-[var(--text-primary)] tabular-nums">
                  {toArabicDigits(currentCount)}
                </span>
                <span className="text-xs text-[var(--text-secondary)] mt-2 tabular-nums">
                  الهدف {toArabicDigits(activePreset.target)}
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center justify-center gap-6 text-xs text-[var(--text-secondary)] tabular-nums pt-2">
            <span>إجمالي التسبيحات: {toArabicDigits(tasbihState.total)}</span>
            <button
              type="button"
              onClick={resetTasbihCurrent}
              className="inline-flex items-center gap-1.5 text-[var(--text-primary)] font-medium hover:text-[var(--accent)] min-h-[38px] px-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>تصفير العداد</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
