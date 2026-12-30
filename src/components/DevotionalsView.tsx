import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Bookmark, Check, Calendar, Heart, PenLine, Sparkles, X } from 'lucide-react';
import {
  DEVOTIONAL_CATEGORIES,
  DEVOTIONALS,
  getDailyDevotional,
  MONTHLY_DEVOTIONAL_PLAN,
  WEEKLY_DEVOTIONAL_PLAN,
  type DevotionalCategory,
  type DevotionalEntry,
} from '../data/devotionals';
import type { DevotionalJournalEntry } from '../types/holyVibe';

interface DevotionalsViewProps {
  bookmarkedIds: string[];
  completedIds: string[];
  journalEntries: DevotionalJournalEntry[];
  onToggleBookmark: (id: string) => void;
  onToggleCompleted: (id: string) => void;
  onSaveJournalEntry: (devotionalId: string, text: string) => void;
}

export function DevotionalsView({
  bookmarkedIds,
  completedIds,
  journalEntries,
  onToggleBookmark,
  onToggleCompleted,
  onSaveJournalEntry,
}: DevotionalsViewProps) {
  const [planTab, setPlanTab] = useState<'all' | 'weekly' | 'monthly' | 'saved'>('all');
  const [category, setCategory] = useState<'All' | DevotionalCategory>('All');
  const [activeDev, setActiveDev] = useState<DevotionalEntry | null>(null);
  const [journalDraft, setJournalDraft] = useState('');

  const todayDev = useMemo(() => getDailyDevotional(), []);

  const visibleList = useMemo(() => {
    const base =
      planTab === 'weekly'
        ? WEEKLY_DEVOTIONAL_PLAN
        : planTab === 'monthly'
        ? MONTHLY_DEVOTIONAL_PLAN
        : planTab === 'saved'
        ? DEVOTIONALS.filter((d) => bookmarkedIds.includes(d.id))
        : DEVOTIONALS;
    if (category === 'All') return base;
    return base.filter((d) => d.category === category);
  }, [planTab, category, bookmarkedIds]);

  const openDevotional = (dev: DevotionalEntry) => {
    const existing = journalEntries.find((j) => j.devotionalId === dev.id);
    setJournalDraft(existing?.text ?? '');
    setActiveDev(dev);
  };

  const completedCount = DEVOTIONALS.filter((d) => completedIds.includes(d.id)).length;

  return (
    <div className="space-y-5">
      {/* Today's Devotion Spotlight */}
      <div className="rounded-[28px] bg-gradient-to-br from-[#2B0C5E] via-[#6B18C9] to-[#D62BEA] p-5 sm:p-6 text-white shadow-[0_20px_44px_-18px_rgba(117,21,232,0.45)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FDE68A]">
            <Sparkles className="h-3.5 w-3.5" />
            Today’s Devotion · {todayDev.category}
          </p>
          <span className="rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold">
            {completedCount} / {DEVOTIONALS.length} completed
          </span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
          {todayDev.title}
        </h2>
        <blockquote className="rounded-[18px] bg-white/12 backdrop-blur-sm border border-white/15 p-3.5">
          <p className="font-scripture italic text-sm sm:text-base text-white/95">
            “{todayDev.scriptureText}”
          </p>
          <footer className="mt-1 text-[11px] font-bold text-[#FDE68A]">
            {todayDev.reference} ({todayDev.translation})
          </footer>
        </blockquote>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => openDevotional(todayDev)}
            className="rounded-full bg-white text-[#4B168D] px-5 py-2 text-xs font-extrabold cursor-pointer hover:bg-[#FAF6FD]"
          >
            Read &amp; Reflect →
          </button>
          <button
            type="button"
            onClick={() => onToggleBookmark(todayDev.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Bookmark className={`h-3.5 w-3.5 ${bookmarkedIds.includes(todayDev.id) ? 'fill-current' : ''}`} />
            {bookmarkedIds.includes(todayDev.id) ? 'Saved' : 'Bookmark'}
          </button>
        </div>
      </div>

      {/* Plan Tabs & Categories */}
      <div className="rounded-[26px] hv-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
              My Daily Devotion
            </p>
            <h3 className="font-display text-xl font-extrabold text-[#171321] dark:text-white">
              Devotional Library &amp; Plans
            </h3>
          </div>
          <div className="inline-flex flex-wrap rounded-full bg-[#FAF6FD] dark:bg-[#140E22] border border-[#EEE5F2] dark:border-white/10 p-1 gap-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'weekly', label: '7-Day' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'saved', label: `Saved (${bookmarkedIds.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlanTab(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition-all ${
                  planTab === tab.id
                    ? 'bg-[#7515E8] text-white'
                    : 'text-[#6B617A] dark:text-[#C8BCDC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory('All')}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
              category === 'All'
                ? 'bg-[#171321] dark:bg-[#F5BD43] text-white dark:text-[#171321] border-transparent'
                : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
            }`}
          >
            All Topics
          </button>
          {DEVOTIONAL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                category === cat
                  ? 'bg-[#171321] dark:bg-[#F5BD43] text-white dark:text-[#171321] border-transparent'
                  : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {visibleList.length === 0 ? (
        <div className="rounded-[26px] hv-card p-10 text-center space-y-2">
          <Calendar className="h-8 w-8 text-[#7515E8]/60 mx-auto" />
          <p className="font-display text-base font-bold text-[#171321] dark:text-white">
            No devotionals here yet
          </p>
          <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
            {planTab === 'saved'
              ? 'Bookmark your favorite devotionals to revisit them anytime.'
              : 'Try picking another topic filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleList.map((dev, idx) => {
            const done = completedIds.includes(dev.id);
            const saved = bookmarkedIds.includes(dev.id);
            const hasJournal = journalEntries.some((j) => j.devotionalId === dev.id && j.text.trim().length > 0);
            return (
              <article
                key={dev.id}
                onClick={() => openDevotional(dev)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openDevotional(dev);
                  }
                }}
                className="rounded-[24px] hv-card p-5 flex flex-col justify-between gap-3 cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(117,21,232,0.28)] transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#F5EEFF] dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#4B168D] dark:text-[#E9D5FF]">
                      {planTab === 'weekly' || planTab === 'monthly' ? `Day ${idx + 1} · ` : ''}
                      {dev.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {hasJournal && <PenLine className="h-3.5 w-3.5 text-[#7515E8] dark:text-[#F5BD43]" />}
                      {saved && <Bookmark className="h-3.5 w-3.5 fill-[#F5BD43] text-[#F5BD43]" />}
                      {done && (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981] text-white">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>
                  <h4 className="font-display text-base font-extrabold text-[#171321] dark:text-white leading-snug">
                    {dev.title}
                  </h4>
                  <p className="text-[11px] font-bold text-[#FF8A32]">
                    {dev.reference} ({dev.translation}) · {dev.readingMinutes}m
                  </p>
                  <p className="text-xs leading-relaxed text-[#6B617A] dark:text-[#C8BCDC] line-clamp-2">
                    {dev.message[0]}
                  </p>
                </div>
                <p className="pt-2 border-t border-[#EEE5F2] dark:border-white/8 text-xs font-bold text-[#7515E8] dark:text-[#F5BD43]">
                  Open Devotion →
                </p>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {activeDev && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeDev.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#110C1D]/76 backdrop-blur-sm overflow-y-auto"
        >
          <motion.article
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[30px] hv-card-elevated bg-white dark:bg-[#1B142C] text-[#171321] dark:text-[#F8F4FF] p-5 sm:p-7 space-y-5 relative"
          >
            <button
              type="button"
              onClick={() => setActiveDev(null)}
              aria-label="Close devotional"
              className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pr-10 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#F5BD43]">
                {activeDev.category} · {activeDev.readingMinutes} min read
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
                {activeDev.title}
              </h3>
            </div>

            <blockquote className="rounded-[20px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/12 p-4">
              <p className="font-scripture italic text-base text-[#171321] dark:text-[#F8F4FF]">
                “{activeDev.scriptureText}”
              </p>
              <footer className="mt-1.5 text-xs font-bold text-[#7515E8] dark:text-[#F5BD43]">
                {activeDev.reference} ({activeDev.translation})
              </footer>
            </blockquote>

            <div className="space-y-3 font-scripture text-[15px] sm:text-base leading-[1.82] text-[#282135] dark:text-[#F1EAFF]">
              {activeDev.message.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <div className="rounded-[20px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 p-4 space-y-1.5 text-xs sm:text-sm">
              <p className="font-display font-extrabold text-[#4B168D] dark:text-[#E9D5FF]">
                Reflection Question
              </p>
              <p className="text-[#4E4658] dark:text-[#D9CFE8]">{activeDev.reflectionQuestion}</p>
            </div>

            <div className="rounded-[20px] bg-[#E9FBF3] dark:bg-[#143328]/55 p-4 space-y-1.5 text-xs sm:text-sm">
              <p className="font-display font-extrabold text-[#047857] dark:text-[#6EE7B7] inline-flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5" /> Guided Prayer
              </p>
              <p className="italic text-[#065F46] dark:text-[#A7F3D0]">{activeDev.prayer}</p>
              <p className="pt-1 text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                Today’s Step: <span className="font-normal">{activeDev.practicalStep}</span>
              </p>
            </div>

            {/* Private Devotional Journal */}
            <div className="space-y-2">
              <label
                htmlFor="devotional-journal-note"
                className="font-display text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF] block"
              >
                Private Journal Note (Stored Only on Your Device)
              </label>
              <textarea
                id="devotional-journal-note"
                rows={3}
                value={journalDraft}
                onChange={(e) => setJournalDraft(e.target.value)}
                placeholder="Write a personal thought, prayer, or takeaway..."
                className="w-full rounded-[18px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] p-3 text-xs sm:text-sm text-[#171321] dark:text-white outline-none focus:ring-2 focus:ring-[#7515E8]"
              />
              <button
                type="button"
                onClick={() => onSaveJournalEntry(activeDev.id, journalDraft)}
                className="rounded-full bg-[#F5EEFF] dark:bg-white/10 px-4 py-1.5 text-xs font-bold text-[#4B168D] dark:text-[#E9D5FF] cursor-pointer hover:bg-[#EADBFB]"
              >
                Save Journal Entry
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#EEE5F2] dark:border-white/10">
              <button
                type="button"
                onClick={() => onToggleCompleted(activeDev.id)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold cursor-pointer ${
                  completedIds.includes(activeDev.id)
                    ? 'bg-[#10B981] text-white'
                    : 'hv-gradient-cta text-white'
                }`}
              >
                <Check className="h-4 w-4 stroke-[2.5]" />
                {completedIds.includes(activeDev.id) ? 'Completed ✓' : 'Mark Completed (+25 XP)'}
              </button>
              <button
                type="button"
                onClick={() => onToggleBookmark(activeDev.id)}
                className={`rounded-full px-4 py-2.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                  bookmarkedIds.includes(activeDev.id)
                    ? 'bg-[#7515E8] text-white'
                    : 'bg-[#FAF6FD] dark:bg-white/10 border border-[#EEE5F2] dark:border-white/10 text-[#171321] dark:text-white'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarkedIds.includes(activeDev.id) ? 'fill-current' : ''}`} />
                {bookmarkedIds.includes(activeDev.id) ? 'Saved' : 'Save'}
              </button>
            </div>
          </motion.article>
        </div>
      )}
    </div>
  );
}
