import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { MEMORY_VERSES, type MemoryVerse } from '../data/memoryVerses';
import type { MemoryReviewRecord } from '../types/holyVibe';
import {
  buildHomeMemoryQueue,
  type HomeMemoryDeckMode,
  type MemoryRating,
} from '../utils/memoryLab';

const PREFS_STORAGE_KEY = 'holyvibe_home_memory_prefs_v1';
const GOAL_OPTIONS = [1, 2, 3, 5, 10] as const;

interface HomeMemoryPrefs {
  mode: HomeMemoryDeckMode;
  theme: string;
  compact: boolean;
}

const DEFAULT_PREFS: HomeMemoryPrefs = {
  mode: 'all',
  theme: 'All',
  compact: false,
};

function loadPrefs(): HomeMemoryPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<HomeMemoryPrefs>;
    return {
      mode:
        parsed.mode === 'overdue' || parsed.mode === 'saved' || parsed.mode === 'all'
          ? parsed.mode
          : 'all',
      theme: typeof parsed.theme === 'string' && parsed.theme.trim() ? parsed.theme : 'All',
      compact: Boolean(parsed.compact),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePrefs(prefs: HomeMemoryPrefs) {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

interface HomeMemoryWidgetProps {
  reviewRecords: Record<string, MemoryReviewRecord>;
  dailyGoal: number;
  savedVerseRefs: string[];
  memorizedIds: string[];
  onRateVerse: (verseId: string, rating: MemoryRating) => void;
  onChangeDailyGoal: (goal: number) => void;
  onOpenMemoryLab: () => void;
}

export function HomeMemoryWidget({
  reviewRecords,
  dailyGoal,
  savedVerseRefs,
  memorizedIds,
  onRateVerse,
  onChangeDailyGoal,
  onOpenMemoryLab,
}: HomeMemoryWidgetProps) {
  const [prefs, setPrefs] = useState<HomeMemoryPrefs>(() => loadPrefs());
  const [showCustomize, setShowCustomize] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [focusedVerseId, setFocusedVerseId] = useState<string | null>(null);

  const themes = useMemo(() => {
    const unique = Array.from(new Set(MEMORY_VERSES.map((v) => v.theme)));
    return ['All', ...unique];
  }, []);

  const queueData = useMemo(
    () =>
      buildHomeMemoryQueue(MEMORY_VERSES, reviewRecords, {
        mode: prefs.mode,
        theme: prefs.theme,
        savedVerseRefs,
      }),
    [prefs.mode, prefs.theme, reviewRecords, savedVerseRefs]
  );

  const updatePrefs = (patch: Partial<HomeMemoryPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
    setRevealed(false);
    setFocusedVerseId(null);
  };

  const activeItem =
    (focusedVerseId ? queueData.items.find((i) => i.verse.id === focusedVerseId) : undefined) ??
    queueData.items[0];

  const goalSafe = Math.max(1, dailyGoal);
  const goalPct = Math.min(100, Math.round((queueData.reviewedToday / goalSafe) * 100));
  const goalMet = queueData.reviewedToday >= goalSafe;
  const hasOverdue = queueData.overdueCount > 0;

  const upcomingItems = queueData.items
    .filter((i) => i.verse.id !== activeItem?.verse.id)
    .slice(0, 3);

  const handleRate = (verse: MemoryVerse, rating: MemoryRating) => {
    onRateVerse(verse.id, rating);
    setRevealed(false);
    setFocusedVerseId(null);
  };

  return (
    <section
      aria-label="Daily Scripture Memory Widget"
      data-testid="home-memory-widget"
      className={`scroll-mt-20 rounded-[28px] p-5 sm:p-6 transition-all border shadow-[0_14px_34px_-18px_rgba(75,22,141,0.22)] ${
        hasOverdue
          ? 'bg-gradient-to-br from-[#FFFBF6] via-white to-[#FFF3E6] dark:from-[#261923] dark:via-[#1C142B] dark:to-[#2C1D19] border-[#F59E0B]/45 dark:border-[#F59E0B]/40'
          : 'hv-card border-[#E9DDF5] dark:border-white/10'
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#10B981] to-[#059669] text-white shadow-xs">
              <Brain className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#171321] dark:text-white leading-tight whitespace-nowrap">
              Scripture Memory
            </h2>
            {hasOverdue && (
              <span
                data-testid="memory-overdue-badge"
                className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] dark:bg-[#F59E0B]/20 border border-[#F59E0B]/40 px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309] dark:text-[#FCD34D] tabular-nums whitespace-nowrap"
              >
                <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                {queueData.overdueCount} overdue
              </span>
            )}
            {!hasOverdue && goalMet && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] dark:bg-[#10B981]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#047857] dark:text-[#6EE7B7] whitespace-nowrap">
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                Goal met
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#6B617A] dark:text-[#C8BCDC] tabular-nums">
            {queueData.reviewedToday}/{goalSafe} reviewed today · {memorizedIds.length}/
            {MEMORY_VERSES.length} memorized
            {prefs.theme !== 'All' ? ` · ${prefs.theme}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowCustomize((v) => !v)}
            aria-expanded={showCustomize}
            aria-label="Customize Scripture Memory widget"
            className={`inline-flex items-center gap-1.5 rounded-full min-h-[38px] px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              showCustomize
                ? 'bg-[#7515E8] text-white'
                : 'bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-[#E2D4FA] hover:bg-[#EADBFB]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Customize</span>
          </button>
          <button
            type="button"
            onClick={onOpenMemoryLab}
            className="inline-flex items-center gap-1 rounded-full min-h-[38px] px-3 py-1.5 text-xs font-bold bg-white dark:bg-white/8 border border-[#E6D7F3] dark:border-white/12 text-[#171321] dark:text-white hover:bg-[#FAF6FD] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Lab</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Daily Progress Bar */}
      <div className="mt-3.5">
        <div
          className="h-2 w-full rounded-full bg-[#EEE5F2] dark:bg-white/10 overflow-hidden"
          role="progressbar"
          aria-valuenow={goalPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Daily Scripture memory progress"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              goalMet
                ? 'bg-gradient-to-r from-[#10B981] to-[#34D399]'
                : hasOverdue
                ? 'bg-gradient-to-r from-[#F59E0B] to-[#F97316]'
                : 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA]'
            }`}
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </div>

      {/* Customization Panel */}
      {showCustomize && (
        <div
          data-testid="memory-customize-panel"
          className="mt-4 rounded-[20px] bg-[#FAF6FD] dark:bg-[#160F24]/90 border border-[#E6D7F3] dark:border-white/10 p-4 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#171321] dark:text-white">
              Daily Review Goal
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Memory daily goal">
              {GOAL_OPTIONS.map((goal) => {
                const active = goalSafe === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeDailyGoal(goal)}
                    className={`min-h-[32px] min-w-[36px] rounded-full px-2.5 text-xs font-bold tabular-nums transition-all cursor-pointer ${
                      active
                        ? 'bg-[#10B981] text-white shadow-xs'
                        : 'bg-white dark:bg-white/8 text-[#5A5068] dark:text-[#D5C9E6] border border-[#E4D8EE] dark:border-white/10 hover:bg-[#ECFDF5]'
                    }`}
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#171321] dark:text-white">
              Queue Focus
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Memory queue focus">
              {(
                [
                  { id: 'all', label: 'Overdue First' },
                  { id: 'overdue', label: 'Overdue Only' },
                  { id: 'saved', label: 'Saved Only' },
                ] as const
              ).map((opt) => {
                const active = prefs.mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updatePrefs({ mode: opt.id })}
                    className={`min-h-[32px] rounded-full px-3 text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#7515E8] text-white shadow-xs'
                        : 'bg-white dark:bg-white/8 text-[#5A5068] dark:text-[#D5C9E6] border border-[#E4D8EE] dark:border-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="home-memory-theme"
              className="text-xs font-bold text-[#171321] dark:text-white"
            >
              Topic Filter
            </label>
            <select
              id="home-memory-theme"
              value={prefs.theme}
              onChange={(e) => updatePrefs({ theme: e.target.value })}
              className="min-h-[34px] rounded-full bg-white dark:bg-[#23193C] border border-[#E4D8EE] dark:border-white/15 px-3 text-xs font-semibold text-[#171321] dark:text-white outline-none focus:ring-2 focus:ring-[#7515E8]"
            >
              {themes.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? 'All Topics' : t}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EEE5F2] dark:border-white/10">
            <span className="text-xs font-bold text-[#171321] dark:text-white">
              Widget Layout
            </span>
            <button
              type="button"
              onClick={() => updatePrefs({ compact: !prefs.compact })}
              aria-pressed={prefs.compact}
              className="min-h-[32px] rounded-full bg-white dark:bg-white/10 border border-[#E4D8EE] dark:border-white/15 px-3 text-xs font-bold text-[#4B168D] dark:text-[#E2D4FA] cursor-pointer"
            >
              {prefs.compact ? 'Compact view' : 'Full card view'}
            </button>
          </div>
        </div>
      )}

      {/* Body: Compact vs Full Interactive Flashcard */}
      {!prefs.compact && (
        <div className="mt-4 space-y-3">
          {activeItem ? (
            <div
              className={`rounded-[22px] p-4 sm:p-5 border transition-colors ${
                activeItem.status === 'overdue'
                  ? 'bg-white dark:bg-[#1E1630] border-[#F59E0B]/45'
                  : 'bg-[#FAF6FD] dark:bg-[#171127] border-[#EEE5F2] dark:border-white/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm sm:text-base font-extrabold text-[#171321] dark:text-white">
                    {activeItem.verse.reference}
                  </span>
                  <span className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">
                    {activeItem.verse.translation} · {activeItem.verse.theme}
                  </span>
                </div>

                {activeItem.status === 'overdue' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] dark:bg-[#F97316]/20 border border-[#F97316]/35 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#C2410C] dark:text-[#FDBA74] tabular-nums">
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Overdue {activeItem.daysOverdue}d
                  </span>
                ) : activeItem.status === 'due_today' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EEFF] dark:bg-[#7515E8]/25 px-2.5 py-0.5 text-[10.5px] font-bold text-[#7515E8] dark:text-[#D8B4FE]">
                    Due today
                  </span>
                ) : activeItem.status === 'new' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] dark:bg-[#10B981]/20 px-2.5 py-0.5 text-[10.5px] font-bold text-[#047857] dark:text-[#6EE7B7]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    New verse
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-white/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#6B617A] dark:text-[#C8BCDC]">
                    Review early
                  </span>
                )}
              </div>

              {revealed ? (
                <div className="mt-3 space-y-3">
                  <blockquote className="font-scripture italic text-sm sm:text-base leading-relaxed text-[#171321] dark:text-[#F8F4FF]">
                    “{activeItem.verse.text}”
                  </blockquote>
                  <p className="text-xs text-[#6B617A] dark:text-[#C8BCDC]">
                    {activeItem.verse.takeaway}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRate(activeItem.verse, 'again')}
                      className="flex-1 min-w-[84px] min-h-[40px] rounded-full bg-[#FEF2F2] dark:bg-rose-500/20 border border-rose-200 dark:border-rose-400/30 px-3 py-2 text-xs font-extrabold text-rose-700 dark:text-rose-200 hover:brightness-95 transition-all cursor-pointer"
                    >
                      Again (1d)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate(activeItem.verse, 'good')}
                      className="flex-1 min-w-[84px] min-h-[40px] rounded-full bg-[#ECFDF5] dark:bg-[#10B981]/20 border border-[#10B981]/40 px-3 py-2 text-xs font-extrabold text-[#047857] dark:text-[#6EE7B7] hover:brightness-95 transition-all cursor-pointer"
                    >
                      Good
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate(activeItem.verse, 'easy')}
                      className="flex-1 min-w-[84px] min-h-[40px] rounded-full hv-gradient-cta px-3 py-2 text-xs font-extrabold text-white hover:brightness-105 transition-all cursor-pointer"
                    >
                      Easy
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-[#6B617A] dark:text-[#C8BCDC]">
                    Hint: Try reciting <strong>{activeItem.verse.reference}</strong> from memory
                    before revealing.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full min-h-[40px] px-4 py-2 text-xs font-extrabold bg-[#7515E8] hover:bg-[#6410CA] text-white transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Reveal Verse
                  </button>
                </div>
              )}

              {revealed && (
                <button
                  type="button"
                  onClick={() => setRevealed(false)}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9] hover:text-[#7515E8] cursor-pointer"
                >
                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                  Hide verse
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-[20px] bg-[#FAF6FD] dark:bg-[#171127] border border-[#EEE5F2] dark:border-white/10 p-4 text-center space-y-2">
              <CheckCircle2 className="h-6 w-6 text-[#10B981] mx-auto" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-[#171321] dark:text-white">
                {prefs.mode === 'overdue'
                  ? 'No overdue verses right now!'
                  : prefs.mode === 'saved'
                  ? 'Save a verse on Home to practice it here.'
                  : 'No verses match your filter.'}
              </p>
              <button
                type="button"
                onClick={() => updatePrefs({ mode: 'all', theme: 'All' })}
                className="text-xs font-bold text-[#7515E8] dark:text-[#C79BFF] hover:underline cursor-pointer"
              >
                Show all verses
              </button>
            </div>
          )}

          {/* Quick Up-Next Overdue/Due Queue */}
          {upcomingItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[#777180] dark:text-[#B8ADC9]">
                Up next:
              </span>
              {upcomingItems.map((item) => (
                <button
                  key={item.verse.id}
                  type="button"
                  onClick={() => {
                    setFocusedVerseId(item.verse.id);
                    setRevealed(false);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full min-h-[30px] px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    item.status === 'overdue'
                      ? 'bg-[#FFF7ED] dark:bg-[#F97316]/20 text-[#C2410C] dark:text-[#FDBA74] border border-[#F59E0B]/40'
                      : 'bg-[#F5EEFF] dark:bg-white/8 text-[#4B168D] dark:text-[#E2D4FA]'
                  }`}
                >
                  <span>{item.verse.reference}</span>
                  {item.status === 'overdue' && (
                    <span className="tabular-nums">· {item.daysOverdue}d</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
