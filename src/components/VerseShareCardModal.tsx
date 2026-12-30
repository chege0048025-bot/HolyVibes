import { useState } from 'react';
import { Check, Copy, Download, Flame, Share2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

type CardThemeId = 'midnight-gold' | 'warm-parchment' | 'olive-sanctuary' | 'royal-amethyst';

interface CardTheme {
  id: CardThemeId;
  label: string;
  swatch: string;
  bgClass: string;
  textClass: string;
  mutedClass: string;
  accentClass: string;
  canvasBgTop: string;
  canvasBgBottom: string;
  canvasText: string;
  canvasMuted: string;
  canvasAccent: string;
}

const CARD_THEMES: CardTheme[] = [
  {
    id: 'midnight-gold',
    label: 'Midnight Gold',
    swatch: 'bg-[#0F172A] ring-amber-400',
    bgClass: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] border-amber-400/35',
    textClass: 'text-amber-50',
    mutedClass: 'text-amber-300/90',
    accentClass: 'text-amber-400',
    canvasBgTop: '#0F172A',
    canvasBgBottom: '#1E293B',
    canvasText: '#FFFBEB',
    canvasMuted: '#FCD34D',
    canvasAccent: '#F59E0B',
  },
  {
    id: 'warm-parchment',
    label: 'Warm Parchment',
    swatch: 'bg-[#FAF8F5] ring-amber-600',
    bgClass: 'bg-gradient-to-br from-[#FAF8F5] via-[#F5EFE4] to-[#EFE6D5] border-amber-700/25',
    textClass: 'text-slate-900',
    mutedClass: 'text-amber-800',
    accentClass: 'text-amber-600',
    canvasBgTop: '#FAF8F5',
    canvasBgBottom: '#EFE6D5',
    canvasText: '#0F172A',
    canvasMuted: '#92400E',
    canvasAccent: '#D97706',
  },
  {
    id: 'olive-sanctuary',
    label: 'Olive Sanctuary',
    swatch: 'bg-emerald-900 ring-emerald-400',
    bgClass: 'bg-gradient-to-br from-[#064E3B] via-[#065F46] to-[#022C22] border-emerald-400/35',
    textClass: 'text-emerald-50',
    mutedClass: 'text-emerald-200',
    accentClass: 'text-emerald-300',
    canvasBgTop: '#064E3B',
    canvasBgBottom: '#022C22',
    canvasText: '#ECFDF5',
    canvasMuted: '#A7F3D0',
    canvasAccent: '#10B981',
  },
  {
    id: 'royal-amethyst',
    label: 'Royal Amethyst',
    swatch: 'bg-indigo-950 ring-indigo-400',
    bgClass: 'bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#17153B] border-indigo-300/35',
    textClass: 'text-indigo-50',
    mutedClass: 'text-indigo-200',
    accentClass: 'text-amber-300',
    canvasBgTop: '#1E1B4B',
    canvasBgBottom: '#312E81',
    canvasText: '#EEF2FF',
    canvasMuted: '#C7D2FE',
    canvasAccent: '#F59E0B',
  },
];

interface VerseShareCardModalProps {
  open: boolean;
  reference: string;
  translation: string;
  verseText: string;
  onClose: () => void;
  onNotify: (message: string) => void;
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function VerseShareCardModal({
  open,
  reference,
  translation,
  verseText,
  onClose,
  onNotify,
}: VerseShareCardModalProps) {
  const [themeId, setThemeId] = useState<CardThemeId>('midnight-gold');
  const [copied, setCopied] = useState(false);

  const activeTheme = CARD_THEMES.find((t) => t.id === themeId) ?? CARD_THEMES[0];
  const shareText = `“${verseText}” — ${reference} (${translation}) · Holy Vibe`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onNotify('Verse copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Could not copy automatically — select the text above.');
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${reference} · Holy Vibe`,
          text: shareText,
        });
        return;
      } catch {
        // User canceled share sheet; fall through quietly
      }
    }
    await handleCopy();
  };

  const handleDownloadPng = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Gradient background
      const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
      grad.addColorStop(0, activeTheme.canvasBgTop);
      grad.addColorStop(1, activeTheme.canvasBgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1080);

      // Soft ambient glow
      const glow = ctx.createRadialGradient(540, 260, 40, 540, 260, 520);
      glow.addColorStop(0, `${activeTheme.canvasAccent}33`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1080, 1080);

      // Subtle inner border
      ctx.strokeStyle = `${activeTheme.canvasAccent}55`;
      ctx.lineWidth = 3;
      ctx.strokeRect(56, 56, 968, 968);

      // Header emblem text
      ctx.textAlign = 'center';
      ctx.fillStyle = activeTheme.canvasAccent;
      ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('HOLY VIBE', 540, 150);

      // Decorative rule
      ctx.fillStyle = activeTheme.canvasAccent;
      ctx.fillRect(490, 180, 100, 4);

      // Main Scripture quote
      const quoted = `“${verseText}”`;
      const fontSize = verseText.length > 210 ? 38 : verseText.length > 130 ? 44 : 52;
      ctx.fillStyle = activeTheme.canvasText;
      ctx.font = `500 ${fontSize}px Lora, Georgia, serif`;
      const lines = wrapCanvasLines(ctx, quoted, 820);
      const lineHeight = Math.round(fontSize * 1.48);
      const totalHeight = lines.length * lineHeight;
      let startY = 520 - totalHeight / 2 + lineHeight / 2;

      lines.forEach((line) => {
        ctx.fillText(line, 540, startY);
        startY += lineHeight;
      });

      // Reference & Translation
      ctx.fillStyle = activeTheme.canvasMuted;
      ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`${reference} · ${translation}`, 540, 910);

      ctx.fillStyle = `${activeTheme.canvasText}99`;
      ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Scripture for every student journey', 540, 960);

      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reference.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-holy-vibe.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onNotify('Verse card image downloaded!');
    } catch {
      onNotify('Could not export image in this browser.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Share Verse Card"
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Share Verse Card
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Customize style, copy, or download as an image
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share verse modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Graphic card preview */}
            <div
              className={`relative overflow-hidden rounded-2xl border p-7 sm:p-9 min-h-[260px] flex flex-col items-center justify-between text-center shadow-lg transition-all ${activeTheme.bgClass}`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] uppercase opacity-90">
                <Flame className={`h-4 w-4 ${activeTheme.accentClass}`} />
                <span className={activeTheme.accentClass}>Holy Vibe</span>
              </div>

              <blockquote
                className={`my-6 font-scripture text-xl sm:text-2xl leading-relaxed ${activeTheme.textClass}`}
              >
                “{verseText}”
              </blockquote>

              <div className="space-y-0.5">
                <p className={`text-sm font-bold ${activeTheme.mutedClass}`}>
                  {reference} · {translation}
                </p>
              </div>
            </div>

            {/* Theme switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Card Style
              </span>
              <div className="flex items-center gap-2">
                {CARD_THEMES.map((theme) => {
                  const selected = theme.id === themeId;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setThemeId(theme.id)}
                      aria-label={theme.label}
                      title={theme.label}
                      className={`h-7 w-7 rounded-full border border-white/20 transition-transform cursor-pointer ${theme.swatch} ${
                        selected ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#1E293B] scale-110' : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-white/5 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Save PNG
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500 px-3 py-2.5 text-xs font-bold text-white hover:bg-indigo-400 transition-colors cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
