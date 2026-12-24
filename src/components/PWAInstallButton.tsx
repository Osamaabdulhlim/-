import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--accent-hover)] min-h-[44px] ${
          compact ? 'px-3.5 text-sm' : 'px-5 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>تثبيت التطبيق</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--bg-surface-muted)] min-h-[44px] ${
            compact ? 'px-3 text-sm' : 'px-4 text-sm'
          }`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>تثبيت</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="تثبيت التطبيق على iPhone"
              className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] p-6 shadow-xl animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  تثبيت نور المصحف على الآيفون
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed list-decimal list-inside">
                <li>
                  اضغط على زر{' '}
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                    المشاركة <Share className="w-3.5 h-3.5" />
                  </span>{' '}
                  في أسفل متصفح Safari.
                </li>
                <li>
                  مرّر للأسفل واختر{' '}
                  <strong className="text-[var(--text-primary)]">
                    إضافة إلى الشاشة الرئيسية
                  </strong>
                  .
                </li>
                <li>
                  اضغط <strong className="text-[var(--text-primary)]">إضافة</strong>{' '}
                  ليظهر التطبيق على شاشتك ويعمل دون اتصال.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] font-medium text-sm hover:bg-[var(--accent-hover)] transition-colors"
              >
                فهمت
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
