import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { cleanSurahName, toArabicDigits } from '../lib/arabic';
import type { AyahData, SurahDetail } from '../types/quran';

interface AyahShareModalProps {
  open: boolean;
  onClose: () => void;
  surah: SurahDetail | null;
  ayah: AyahData | null;
}

type CardStyleId = 'emerald' | 'ivory' | 'sand' | 'obsidian';

const CARD_STYLES: Array<{
  id: CardStyleId;
  label: string;
  bg: string;
  bgEnd: string;
  text: string;
  accent: string;
  border: string;
}> = [
  {
    id: 'emerald',
    label: 'زمردي',
    bg: '#134d36',
    bgEnd: '#0a291d',
    text: '#f8f3e8',
    accent: '#d4b06a',
    border: 'rgba(212,176,106,0.45)',
  },
  {
    id: 'ivory',
    label: 'عاجي',
    bg: '#faf8f3',
    bgEnd: '#efebe0',
    text: '#1b211e',
    accent: '#14533c',
    border: 'rgba(20,83,60,0.28)',
  },
  {
    id: 'sand',
    label: 'دافئ',
    bg: '#f2e6cf',
    bgEnd: '#e5d2b0',
    text: '#2c2117',
    accent: '#8a6220',
    border: 'rgba(138,98,32,0.35)',
  },
  {
    id: 'obsidian',
    label: 'ليلي',
    bg: '#11161c',
    bgEnd: '#050709',
    text: '#ece8de',
    accent: '#d4b06a',
    border: 'rgba(212,176,106,0.35)',
  },
];

function wrapArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function AyahShareModal({ open, onClose, surah, ayah }: AyahShareModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [styleId, setStyleId] = useState<CardStyleId>('emerald');
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [canShareFile, setCanShareFile] = useState(false);

  useEffect(() => {
    setCanShareFile(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    );
  }, []);

  useEffect(() => {
    if (!open || !surah || !ayah || !canvasRef.current) return;
    let cancelled = false;

    const render = async () => {
      try {
        await document.fonts?.ready;
      } catch {
        // continue with available font
      }
      if (cancelled || !canvasRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = 1080;
      canvas.width = size;
      canvas.height = size;

      const st = CARD_STYLES.find((c) => c.id === styleId) ?? CARD_STYLES[0];

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, st.bg);
      grad.addColorStop(1, st.bgEnd);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Subtle architectural backdrop for emerald style
      if (styleId === 'emerald') {
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = './share-backdrop.jpg';
          });
          if (!cancelled) {
            ctx.save();
            ctx.globalAlpha = 0.14;
            const scale = Math.max(size / img.width, size / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
            ctx.restore();
          }
        } catch {
          // continue cleanly without texture
        }
      }

      if (cancelled) return;

      // Double ornamental frame
      ctx.strokeStyle = st.border;
      ctx.lineWidth = 3;
      ctx.strokeRect(52, 52, size - 104, size - 104);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(68, 68, size - 136, size - 136);

      // Top ornament diamond
      ctx.fillStyle = st.accent;
      ctx.beginPath();
      ctx.moveTo(size / 2, 118);
      ctx.lineTo(size / 2 + 12, 130);
      ctx.lineTo(size / 2, 142);
      ctx.lineTo(size / 2 - 12, 130);
      ctx.closePath();
      ctx.fill();

      // Surah name top label
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = st.accent;
      ctx.font = '600 32px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(
        `سورة ${cleanSurahName(surah.name)} · الآية ${toArabicDigits(ayah.numberInSurah)}`,
        size / 2,
        186,
      );

      // Adaptive ayah font size
      const len = ayah.text.length;
      const fontSize = len > 280 ? 38 : len > 180 ? 44 : len > 90 ? 52 : 60;
      const lineHeight = fontSize * 1.9;
      ctx.font = `400 ${fontSize}px "Amiri Quran", "Scheherazade New", serif`;
      ctx.fillStyle = st.text;

      const lines = wrapArabicText(ctx, `﴿ ${ayah.text} ﴾`, size - 210);
      const totalHeight = lines.length * lineHeight;
      let startY = size / 2 - totalHeight / 2 + lineHeight / 2 + 10;

      // Ensure text doesn't collide with top/bottom labels
      if (startY < 260) startY = 260;

      for (const line of lines.slice(0, 9)) {
        ctx.fillText(line, size / 2, startY);
        startY += lineHeight;
      }

      // Bottom hairline + app title
      ctx.strokeStyle = st.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(size / 2 - 110, size - 150);
      ctx.lineTo(size / 2 + 110, size - 150);
      ctx.stroke();

      ctx.fillStyle = st.accent;
      ctx.font = '600 28px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('نور المصحف', size / 2, size - 108);
    };

    render();
    return () => {
      cancelled = true;
    };
  }, [open, surah, ayah, styleId]);

  if (!open || !surah || !ayah) return null;

  const getBlob = (): Promise<Blob | null> =>
    new Promise((resolve) => {
      canvasRef.current?.toBlob((blob) => resolve(blob), 'image/png', 1);
    });

  const handleDownload = async () => {
    const blob = await getBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nour-mushaf-${surah.number}-${ayah.numberInSurah}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setShareNote('تم تنزيل البطاقة بنجاح.');
  };

  const handleShare = async () => {
    setShareNote(null);
    const blob = await getBlob();
    if (!blob) return;
    const file = new File(
      [blob],
      `nour-mushaf-${surah.number}-${ayah.numberInSurah}.png`,
      { type: 'image/png' },
    );

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `سورة ${cleanSurahName(surah.name)}`,
          text: `﴿${ayah.text}﴾ — سورة ${cleanSurahName(surah.name)}: ${ayah.numberInSurah}`,
          files: [file],
        });
        return;
      } catch {
        // user cancelled or unavailable
      }
    }
    await handleDownload();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="مشاركة الآية كصورة"
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] shadow-xl animate-sheet-up p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            بطاقة مشاركة الآية
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-h-[42px] min-w-[42px] -ml-2 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Canvas Preview */}
        <div className="rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--bg-canvas)] aspect-square">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>

        {/* Theme swatches */}
        <div className="grid grid-cols-4 gap-2">
          {CARD_STYLES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setStyleId(st.id);
                setShareNote(null);
              }}
              className={`min-h-[44px] rounded-xl text-xs font-medium border transition-colors ${
                styleId === st.id
                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/25'
                  : 'border-[var(--border)]'
              }`}
              style={{ backgroundColor: st.bg, color: st.text }}
            >
              {st.label}
            </button>
          ))}
        </div>

        {shareNote && (
          <p className="text-xs text-center text-[var(--accent)] font-medium">
            {shareNote}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 min-h-[46px] rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-hover)] transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>تنزيل PNG</span>
          </button>

          {canShareFile && (
            <button
              type="button"
              onClick={handleShare}
              className="flex-1 min-h-[46px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[var(--bg-surface-muted)] transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
