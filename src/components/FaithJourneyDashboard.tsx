import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Flame,
  Heart,
  SlidersHorizontal,
  Sparkles,
  Swords,
} from 'lucide-react';
import { ALL_BIBLE_STORIES } from '../data/bibleStoriesAll';
import { BIBLE_BOOKS_META } from '../data/bibleBooksMeta';
import { DEVOTIONALS } from '../data/devotionals';
import { LIVING_WORD_TOPICS } from '../data/livingWord';
import { MEMORY_VERSES } from '../data/memoryVerses';
import type { DailyGoalsConfig } from '../types/holyVibe';

interface FaithJourneyDashboardProps {
  completedStoriesCount: number;
  completedDevotionalsCount: number;
  exploredBooksCount: number;
  chaptersReadCount: number;
  memorizedVersesCount: number;
  prayersOfferedCount: number;
  triviaAnsweredCount: number;
  triviaAccuracyPct: number;
  livingActionsCount: number;
  streakCount: number;
  badgesUnlockedCount: number;
  totalBadgesCount: number;
  dailyGoals: DailyGoalsConfig;
  onUpdateDailyGoals: (next: DailyGoalsConfig) => void;
}

export function FaithJourneyDashboard({
  completedStoriesCount,
  completedDevotionalsCount,
  exploredBooksCount,
  chaptersReadCount,
  memorizedVersesCount,
  prayersOfferedCount,
  triviaAnsweredCount,
  triviaAccuracyPct,
  livingActionsCount,
  streakCount,
  badgesUnlockedCount,
  totalBadgesCount,
  dailyGoals,
  onUpdateDailyGoals,
}: FaithJourneyDashboardProps) {
  const totalStories = ALL_BIBLE_STORIES.length;
  const totalDevotionals = DEVOTIONALS.length;
  const totalBooks = BIBLE_BOOKS_META.length;
  const totalVerses = MEMORY_VERSES.length;
  const totalLiving = LIVING_WORD_TOPICS.length;

  const overallMilestones = [
    { label: 'Stories', value: completedStoriesCount, total: totalStories, barClass: 'from-[#D62BEA] to-[#FF6BB5]' },
    { label: 'Devotionals', value: completedDevotionalsCount, total: totalDevotionals, barClass: 'from-[#7515E8] to-[#D62BEA]' },
    { label: '66 Books', value: exploredBooksCount, total: totalBooks, barClass: 'from-[#4F46E5] to-[#7515E8]' },
    { label: 'Memory Lab', value: memorizedVersesCount, total: totalVerses, barClass: 'from-[#F5BD43] to-[#FF8A32]' },
    { label: 'Living Word', value: livingActionsCount, total: totalLiving, barClass: 'from-[#10B981] to-[#34D399]' },
  ];

  const aggregatePct = Math.min(
    100,
    Math.round(
      (overallMilestones.reduce((sum, item) => sum + Math.min(1, item.value / Math.max(1, item.total)), 0) /
        overallMilestones.length) *
        100
    )
  );

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - aggregatePct / 100);

  const statCards = [
    {
      label: 'Stories Completed',
      value: `${completedStoriesCount}/${totalStories}`,
      icon: BookOpen,
      tone: 'bg-[#FCE8F6] dark:bg-[#361B38] text-[#D62BEA] dark:text-[#F0ABFC]',
    },
    {
      label: 'Devotionals',
      value: `${completedDevotionalsCount}/${totalDevotionals}`,
      icon: Sparkles,
      tone: 'bg-[#F2E9FF] dark:bg-[#2A1B47] text-[#7515E8] dark:text-[#C79BFF]',
    },
    {
      label: 'Verses Memorised',
      value: `${memorizedVersesCount}/${totalVerses}`,
      icon: Brain,
      tone: 'bg-[#FFF3E3] dark:bg-[#3A2717] text-[#C27803] dark:text-[#FFD97D]',
    },
    {
      label: 'Prayer Moments',
      value: String(prayersOfferedCount),
      icon: Heart,
      tone: 'bg-[#FFEAF0] dark:bg-[#3B1C28] text-[#E11D48] dark:text-[#FDA4AF]',
    },
    {
      label: 'Trivia Answered',
      value: triviaAnsweredCount > 0 ? `${triviaAnsweredCount} (${triviaAccuracyPct}%)` : '0',
      icon: Swords,
      tone: 'bg-[#E9F1FF] dark:bg-[#1D2545] text-[#4F46E5] dark:text-[#A5B4FC]',
    },
    {
      label: 'Chapters Read',
      value: String(chaptersReadCount),
      icon: Compass,
      tone: 'bg-[#E8FBF3] dark:bg-[#10B981]/18 text-[#059669] dark:text-[#6EE7B7]',
    },
    {
      label: 'Living Actions',
      value: `${livingActionsCount}/${totalLiving}`,
      icon: CheckCircle2,
      tone: 'bg-[#E8FBF3] dark:bg-[#10B981]/18 text-[#059669] dark:text-[#6EE7B7]',
    },
    {
      label: 'Badges & Streak',
      value: `${badgesUnlockedCount}/${totalBadgesCount} · ${streakCount}d`,
      icon: Award,
      tone: 'bg-[#FFF3E3] dark:bg-[#3A2717] text-[#FF8A32]',
    },
  ];

  const adjustGoal = (key: keyof DailyGoalsConfig, delta: number, min: number, max: number) => {
    const nextValue = Math.min(max, Math.max(min, dailyGoals[key] + delta));
    onUpdateDailyGoals({ ...dailyGoals, [key]: nextValue });
  };

  return (
    <section className="rounded-[28px] hv-card p-6 sm:p-7 space-y-6" aria-label="My Faith Journey dashboard">
      {/* Header + SVG Exploration Ring */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-lg">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
            <Flame className="h-3.5 w-3.5 text-[#FF8A32]" />
            My Faith Journey Dashboard
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
            Steady Habits, Growing Roots
          </h2>
          <p className="text-xs sm:text-sm text-[#777180] dark:text-[#B8ADC9] leading-relaxed">
            Your app usage helps build steady habits—it never measures your holiness, faith, or worth before God.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0 self-center sm:self-auto">
          <div className="relative h-24 w-24">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                strokeWidth="8"
                className="stroke-[#EFE5F8] dark:stroke-white/10"
              />
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="stroke-[#7515E8] dark:stroke-[#F5BD43] transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-lg font-extrabold text-[#171321] dark:text-white tabular-nums">
                {aggregatePct}%
              </span>
              <span className="text-[10px] font-semibold text-[#777180] dark:text-[#B8ADC9]">
                explored
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-[20px] border border-[#EEE5F2] dark:border-white/10 bg-[#FAF6FD]/75 dark:bg-white/[0.03] p-3.5 space-y-2"
            >
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-[11px] ${card.tone}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-base sm:text-lg font-extrabold text-[#171321] dark:text-white tabular-nums">
                  {card.value}
                </p>
                <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9] leading-tight">
                  {card.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Visual Progress Bars Across Bible World */}
      <div className="rounded-[22px] border border-[#EEE5F2] dark:border-white/10 bg-white/80 dark:bg-white/[0.02] p-4 sm:p-5 space-y-3">
        <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#4B168D] dark:text-[#E9D5FF]">
          Library Progress by Area
        </p>
        <div className="space-y-3">
          {overallMilestones.map((item) => {
            const pct = Math.min(100, Math.round((item.value / Math.max(1, item.total)) * 100));
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#171321] dark:text-white">{item.label}</span>
                  <span className="tabular-nums text-[#777180] dark:text-[#B8ADC9]">
                    {item.value} / {item.total} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFE5F8] dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${item.barClass} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Editable Daily Goals */}
      <div className="rounded-[22px] border border-[#E6D7F3] dark:border-white/12 bg-gradient-to-br from-[#FBF6FF] to-[#FFF6EC] dark:from-[#211636] dark:to-[#271C2E] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#7515E8] dark:text-[#C79BFF]" />
          <h3 className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
            Customize Your Gentle Daily Goals
          </h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              { key: 'storiesPerDay', label: 'Stories / day', min: 1, max: 5 },
              { key: 'devotionalsPerDay', label: 'Devotionals / day', min: 1, max: 3 },
              { key: 'versesPerDay', label: 'Memory verses / day', min: 1, max: 5 },
              { key: 'prayersPerDay', label: 'Prayers / day', min: 1, max: 5 },
            ] as const
          ).map((goal) => (
            <div
              key={goal.key}
              className="rounded-[16px] bg-white/90 dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/10 px-3 py-2.5 flex items-center justify-between gap-2"
            >
              <span className="text-[11px] font-bold text-[#4E4658] dark:text-[#D9CFE8] leading-tight">
                {goal.label}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label={`Decrease ${goal.label}`}
                  onClick={() => adjustGoal(goal.key, -1, goal.min, goal.max)}
                  className="h-6 w-6 rounded-full bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-white text-xs font-extrabold hover:bg-[#EADBFB] cursor-pointer"
                >
                  −
                </button>
                <span className="w-4 text-center font-display text-xs font-extrabold tabular-nums text-[#171321] dark:text-white">
                  {dailyGoals[goal.key]}
                </span>
                <button
                  type="button"
                  aria-label={`Increase ${goal.label}`}
                  onClick={() => adjustGoal(goal.key, 1, goal.min, goal.max)}
                  className="h-6 w-6 rounded-full bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-white text-xs font-extrabold hover:bg-[#EADBFB] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
