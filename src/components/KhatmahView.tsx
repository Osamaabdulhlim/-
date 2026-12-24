import { useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { daysBetween, getTodayKey, toArabicDigits } from '../lib/arabic';
import type { KhatmahPlan } from '../types/quran';

interface KhatmahViewProps {
  plan: KhatmahPlan;
  onUpdatePlan: (next: KhatmahPlan) => void;
}

const PRESET_DAYS = [10, 15, 30, 60];

export function KhatmahView({ plan, onUpdatePlan }: KhatmahViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const todayKey = getTodayKey();
  const todayPages = plan.dailyLog[todayKey] ?? 0;
  const dailyGoal = Math.max(1, Math.ceil(plan.totalPages / Math.max(1, plan.targetDays)));
  const progressPct = Math.min(
    100,
    Math.round((plan.completedPages / plan.totalPages) * 100),
  );
  const remainingPages = Math.max(0, plan.totalPages - plan.completedPages);
  const daysElapsed = daysBetween(plan.startDate, todayKey);
  const remainingDays = Math.max(0, plan.targetDays - daysElapsed);

  const adjustPages = (delta: number) => {
    const nextCompleted = Math.max(
      0,
      Math.min(plan.totalPages, plan.completedPages + delta),
    );
    const actualDelta = nextCompleted - plan.completedPages;
    const nextToday = Math.max(0, todayPages + actualDelta);
    onUpdatePlan({
      ...plan,
      completedPages: nextCompleted,
      dailyLog: {
        ...plan.dailyLog,
        [todayKey]: nextToday,
      },
    });
  };

  const setTargetDays = (days: number) => {
    const safeDays = Math.max(1, Math.min(365, days));
    onUpdatePlan({ ...plan, targetDays: safeDays });
  };

  const handleReset = () => {
    onUpdatePlan({
      active: true,
      targetDays: plan.targetDays,
      startDate: todayKey,
      completedPages: 0,
      totalPages: 604,
      dailyLog: {},
    });
    setConfirmReset(false);
  };

  // Build last 7 days strip
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`;
    const label = d.toLocaleDateString('ar', { weekday: 'short' });
    return { key, label, pages: plan.dailyLog[key] ?? 0, isToday: key === todayKey };
  });

  const ringRadius = 62;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-32 lg:pb-16 space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          خطة الختمة
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          تابع وردك اليومي بسهولة حتى إتمام ختم القرآن الكريم (٦٠٤ صفحات).
        </p>
      </header>

      {/* Main Summary Card */}
      <div
        className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] p-6 sm:p-8 flex flex-col md:flex-row items-center gap-8"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        {/* SVG Progress Ring */}
        <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
            <circle
              cx="75"
              cy="75"
              r={ringRadius}
              fill="none"
              stroke="var(--bg-surface-muted)"
              strokeWidth="11"
            />
            <circle
              cx="75"
              cy="75"
              r={ringRadius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {toArabicDigits(progressPct)}%
            </span>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
              {toArabicDigits(plan.completedPages)} / {toArabicDigits(plan.totalPages)} صفحة
            </span>
          </div>
        </div>

        {/* Metrics & Quick Logging */}
        <div className="flex-1 w-full space-y-5">
          <div className="grid grid-cols-3 gap-4 border-b border-[var(--border)] pb-5">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">الورد اليومي</p>
              <p className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums mt-1">
                {toArabicDigits(dailyGoal)}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">صفحة / يوم</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)]">قرأت اليوم</p>
              <p className="text-xl sm:text-2xl font-bold text-[var(--accent)] tabular-nums mt-1">
                {toArabicDigits(todayPages)}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {todayPages >= dailyGoal ? 'تم إنجاز الورد' : 'متبقٍ للهدف'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)]">المتبقي</p>
              <p className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums mt-1">
                {toArabicDigits(remainingPages)}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {toArabicDigits(remainingDays)} يوم متبقٍ
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--text-secondary)] mb-2.5">
              تسجيل قراءتك الآن
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => adjustPages(1)}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[var(--accent-hover)] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>صفحة</span>
              </button>
              <button
                type="button"
                onClick={() => adjustPages(4)}
                className="min-h-[44px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
              >
                + ٤ صفحات (ربع)
              </button>
              <button
                type="button"
                onClick={() => adjustPages(20)}
                className="min-h-[44px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
              >
                + ٢٠ صفحة (جزء)
              </button>
              <button
                type="button"
                onClick={() => adjustPages(-1)}
                aria-label="إنقاص صفحة"
                disabled={plan.completedPages <= 0}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border)] text-[var(--text-secondary)] inline-flex items-center justify-center disabled:opacity-40 hover:bg-[var(--bg-surface-muted)]"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Last 7 days bar */}
      <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] p-5 sm:p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)] mb-4">
          نشاط آخر ٧ أيام
        </h2>
        <div className="grid grid-cols-7 gap-2">
          {last7Days.map((day) => {
            const pct = Math.min(100, Math.round((day.pages / dailyGoal) * 100));
            return (
              <div key={day.key} className="flex flex-col items-center gap-2">
                <div className="w-full h-24 rounded-xl bg-[var(--bg-surface-muted)] relative overflow-hidden flex items-end">
                  <div
                    className="w-full transition-all duration-300 rounded-t-lg"
                    style={{
                      height: `${day.pages > 0 ? Math.max(12, pct) : 0}%`,
                      backgroundColor:
                        day.pages >= dailyGoal ? 'var(--accent)' : 'var(--gold)',
                    }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-[var(--text-primary)] tabular-nums">
                  {toArabicDigits(day.pages)}
                </span>
                <span
                  className={`text-[10px] whitespace-nowrap ${
                    day.isToday
                      ? 'text-[var(--accent)] font-semibold'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Duration Settings & Reset */}
      <section className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-3">
            المدة المستهدفة للختمة
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_DAYS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setTargetDays(d)}
                className={`min-h-[42px] px-4 rounded-xl text-sm font-medium transition-colors tabular-nums ${
                  plan.targetDays === d
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {toArabicDigits(d)} يوماً
              </button>
            ))}
            <label className="inline-flex items-center gap-2 mr-auto">
              <span className="text-xs text-[var(--text-secondary)]">مخصص:</span>
              <input
                type="number"
                min={1}
                max={365}
                value={plan.targetDays}
                onChange={(e) => setTargetDays(Number(e.target.value) || 30)}
                className="w-20 min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-sm text-center text-[var(--text-primary)] tabular-nums"
              />
            </label>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs text-[var(--text-secondary)]">
            تاريخ بداية الخطة: {plan.startDate}
          </span>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-primary)]">
                تأكيد بدء ختمة جديدة؟
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[38px] px-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium"
              >
                نعم، ابدأ
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[38px] px-3 rounded-xl border border-[var(--border)] text-xs text-[var(--text-secondary)]"
              >
                إلغاء
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-3.5 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بدء ختمة جديدة</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
