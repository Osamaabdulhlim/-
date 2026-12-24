import { toArabicDigits } from '../lib/arabic';

interface AyahMarkerProps {
  number: number;
  active?: boolean;
  bookmarked?: boolean;
}

export function AyahMarker({ number, active = false, bookmarked = false }: AyahMarkerProps) {
  const strokeColor = active
    ? 'var(--accent)'
    : bookmarked
      ? 'var(--gold)'
      : 'var(--gold)';

  return (
    <span
      aria-label={`آية ${number}`}
      className="inline-flex items-center justify-center relative align-middle mx-1.5 select-none shrink-0"
      style={{ width: '1.35em', height: '1.35em', fontSize: '0.72em' }}
    >
      <svg
        viewBox="0 0 40 40"
        className="w-full h-full"
        aria-hidden="true"
      >
        <path
          d="M20 2 L24.5 7.5 L31.5 6.5 L32.5 13.5 L38 18 L35 24 L37.5 30 L30.5 32.5 L27 38 L20 35.5 L13 38 L9.5 32.5 L2.5 30 L5 24 L2 18 L7.5 13.5 L8.5 6.5 L15.5 7.5 Z"
          fill={active ? 'var(--accent-soft)' : bookmarked ? 'var(--gold-soft)' : 'transparent'}
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <circle
          cx="20"
          cy="20"
          r="11.8"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1"
          opacity="0.65"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-sans font-semibold tabular-nums leading-none"
        style={{
          fontSize: number >= 100 ? '0.46em' : '0.56em',
          color: active ? 'var(--accent)' : 'var(--text-primary)',
          paddingTop: '1px',
        }}
      >
        {toArabicDigits(number)}
      </span>
    </span>
  );
}
