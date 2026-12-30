import {
  BookOpen,
  CheckCircle2,
  HeartHandshake,
  Lightbulb,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { DailyInspirationEntry } from '../data/dailyInspiration';

interface DailyInspirationModalProps {
  entry: DailyInspirationEntry;
  completedToday: boolean;
  onClose: () => void;
  onMarkComplete: () => void;
  onOpenMemory: () => void;
  onOpenPrayer: () => void;
  onShare: (reference: string, text: string) => void;
}

export function DailyInspirationModal({
  entry,
  completedToday,
  onClose,
  onMarkComplete,
  onOpenMemory,
  onOpenPrayer,
  onShare,
}: DailyInspirationModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140B24]/65 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-inspiration-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-2xl rounded-[30px] hv-card-elevated overflow-hidden my-auto max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="relative hv-gradient-hero text-white p-6 sm:p-7 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFE29A]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Daily Inspiration · {entry.theme}
              </p>
              <h2
                id="daily-inspiration-title"
                className="mt-2.5 font-display text-2xl font-extrabold leading-tight"
              >
                Today’s Word
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-white/80">
                {entry.reference} ({entry.translation})
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Daily Inspiration"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18 hover:bg-white/28 text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Devotional Content */}
        <div className="p-5 sm:p-7 space-y-5 overflow-y-auto">
          {/* TODAY'S WORD */}
          <section className="rounded-[22px] bg-[#F5EEFF] dark:bg-[#7515E8]/15 border border-[#E6D7F3] dark:border-[#9E5CFF]/25 p-5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
              Today’s Word
            </p>
            <blockquote className="mt-2 font-scripture italic text-lg sm:text-xl leading-relaxed text-[#171321] dark:text-[#F8F4FF]">
              “{entry.verseText}”
            </blockquote>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#4B168D] dark:text-[#D8B4FE]">
                {entry.reference} · {entry.translation} (Public Domain)
              </span>
              <button
                type="button"
                onClick={() => onShare(entry.reference, entry.verseText)}
                className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#23193C] px-3 py-1 text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] border border-[#E6D7F3] dark:border-white/12 hover:bg-[#FAF6FD] transition-colors cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            </div>
          </section>

          {/* WHAT IT TEACHES */}
          <section className="space-y-1.5">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
              <BookOpen className="h-3.5 w-3.5" />
              What It Teaches
            </h3>
            <p className="text-sm leading-relaxed text-[#383142] dark:text-[#DDD4EC]">
              {entry.whatItTeaches}
            </p>
          </section>

          {/* REFLECT & PRACTICE */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <section className="rounded-[20px] border border-[#EEE5F2] dark:border-white/10 bg-[#FFF9F6] dark:bg-white/[0.03] p-4 space-y-1.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#D62BEA] dark:text-[#F0ABFC]">
                Reflect
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-[#4E4658] dark:text-[#CFC5DF]">
                {entry.reflect}
              </p>
            </section>
            <section className="rounded-[20px] border border-[#EEE5F2] dark:border-white/10 bg-[#FFF7ED] dark:bg-[#3A2717]/35 p-4 space-y-1.5">
              <h3 className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#C27803] dark:text-[#FCD34D]">
                <Lightbulb className="h-3.5 w-3.5" />
                Put It Into Practice
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-[#4E4658] dark:text-[#E5D8CA]">
                {entry.practice}
              </p>
            </section>
          </div>

          {/* PRAY */}
          <section className="rounded-[20px] border border-[#E6D7F3] dark:border-white/10 bg-[#FAF6FD] dark:bg-white/[0.04] p-4 space-y-1.5">
            <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#4B168D] dark:text-[#C79BFF]">
              <HeartHandshake className="h-3.5 w-3.5" />
              Pray (Devotional Reflection)
            </h3>
            <p className="font-scripture italic text-sm leading-relaxed text-[#383142] dark:text-[#E6DDF3]">
              {entry.prayer}
            </p>
          </section>

          {/* Footer actions */}
          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={onMarkComplete}
              disabled={completedToday}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                completedToday
                  ? 'bg-[#E8FBF3] dark:bg-[#10B981]/20 text-[#047857] dark:text-[#6EE7B7] cursor-default'
                  : 'hv-gradient-cta text-white hover:opacity-95'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {completedToday ? 'Completed Today' : 'Mark Read (+20 XP)'}
            </button>
            <button
              type="button"
              onClick={onOpenMemory}
              className="inline-flex items-center justify-center gap-1.5 rounded-full hv-pill-secondary px-4 py-3 text-xs font-bold hover:bg-[#F5EEFF] dark:hover:bg-[#2A1F47] transition-colors cursor-pointer whitespace-nowrap"
            >
              Memorise Verse
            </button>
            <button
              type="button"
              onClick={onOpenPrayer}
              className="inline-flex items-center justify-center gap-1.5 rounded-full hv-pill-secondary px-4 py-3 text-xs font-bold hover:bg-[#F5EEFF] dark:hover:bg-[#2A1F47] transition-colors cursor-pointer whitespace-nowrap"
            >
              Pray Now
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
