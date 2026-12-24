import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  Volume2,
  X,
} from 'lucide-react';
import { RECITERS } from '../data/quranMeta';
import { cleanSurahName, toArabicDigits } from '../lib/arabic';

interface AudioPlayerBarProps {
  visible: boolean;
  surahName: string;
  ayahNumberInSurah: number;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  reciterId: string;
  error: string | null;
  onTogglePlay: () => void;
  onPrevAyah: () => void;
  onNextAyah: () => void;
  onChangeReciter: (reciterId: string) => void;
  onSeek: (ratio: number) => void;
  onClose: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AudioPlayerBar({
  visible,
  surahName,
  ayahNumberInSurah,
  isPlaying,
  isBuffering,
  currentTime,
  duration,
  reciterId,
  error,
  onTogglePlay,
  onPrevAyah,
  onNextAyah,
  onChangeReciter,
  onSeek,
  onClose,
}: AudioPlayerBarProps) {
  if (!visible) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      role="region"
      aria-label="مشغل التلاوة"
      className="fixed left-0 right-0 bottom-[62px] lg:bottom-4 z-30 px-2 sm:px-4 pointer-events-none"
    >
      <div
        className="max-w-3xl mx-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-3 sm:px-4 py-2.5 pointer-events-auto"
        style={{ boxShadow: '0 8px 28px rgba(0,0,0,0.12)' }}
      >
        {/* Interactive seek line */}
        <div
          role="slider"
          aria-label="موضع التلاوة"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 1)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (rect.right - e.clientX) / rect.width));
            onSeek(ratio);
          }}
          className="h-1.5 w-full rounded-full bg-[var(--bg-surface-muted)] mb-2 cursor-pointer overflow-hidden"
        >
          <div
            className="h-full bg-[var(--accent)] transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Info & reciter */}
          <div className="min-w-0 flex items-center gap-2.5 flex-1">
            <Volume2 className="w-4 h-4 text-[var(--accent)] shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
                سورة {cleanSurahName(surahName)} · الآية {toArabicDigits(ayahNumberInSurah)}
              </div>
              {error ? (
                <div className="text-[11px] text-[var(--gold)] truncate">{error}</div>
              ) : (
                <div className="flex items-center gap-2 mt-0.5">
                  <select
                    aria-label="اختيار القارئ"
                    value={reciterId}
                    onChange={(e) => onChangeReciter(e.target.value)}
                    className="text-[11px] bg-transparent text-[var(--text-secondary)] border-none p-0 pr-0 focus:outline-none truncate max-w-[160px] cursor-pointer"
                  >
                    {RECITERS.map((r) => (
                      <option
                        key={r.id}
                        value={r.id}
                        className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                      >
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums hidden sm:inline">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onPrevAyah}
              aria-label="الآية السابقة"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors"
            >
              {isBuffering ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNextAyah}
              aria-label="الآية التالية"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المشغل"
              className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
