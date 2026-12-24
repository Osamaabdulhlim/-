import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-[60px] left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-md whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />
      <span>وضع عدم الاتصال — يتم عرض السور المحفوظة محلياً</span>
    </div>
  );
}
