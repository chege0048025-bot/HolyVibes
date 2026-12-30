import {
  BookOpen,
  Check,
  Flame,
  HeartHandshake,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import type { UserProfile } from '../types/holyVibe';
import {
  formatMinutesRemaining,
  getStreakFreezeCount,
  getXpMultiplierStatus,
  MAX_STREAK_FREEZES,
  STREAK_FREEZE_COST,
  XP_BOOST_COST,
  type DailyQuestCategory,
  type DailyQuestState,
} from '../utils/dailyQuests';

interface DailyQuestsPanelProps {
  profile: UserProfile;
  quests: DailyQuestState[];
  onClaimQuest: (quest: DailyQuestState) => void;
  onQuestAction: (category: DailyQuestCategory) => void;
  onBuyStreakFreeze: () => void;
  onBuyXpBoost: () => void;
}

const CATEGORY_ICON: Record<DailyQuestCategory, typeof BookOpen> = {
  read: BookOpen,
  pray: HeartHandshake,
  play: Swords,
  grow: Sparkles,
};

const CATEGORY_TINT: Record<DailyQuestCategory, string> = {
  read: 'bg-[#F2E9FF] dark:bg-[#2A1B47] text-[#7515E8] dark:text-[#C79BFF]',
  pray: 'bg-[#FCE8F6] dark:bg-[#361B38] text-[#D62BEA] dark:text-[#F0ABFC]',
  play: 'bg-[#E9F1FF] dark:bg-[#1D2545] text-[#4F46E5] dark:text-[#A5B4FC]',
  grow: 'bg-[#FFF3E3] dark:bg-[#3A2717] text-[#D97706] dark:text-[#FCD34D]',
};

export function DailyQuestsPanel({
  profile,
  quests,
  onClaimQuest,
  onQuestAction,
  onBuyStreakFreeze,
  onBuyXpBoost,
}: DailyQuestsPanelProps) {
  const shields = getStreakFreezeCount(profile);
  const boost = getXpMultiplierStatus(profile);
  const claimedCount = quests.filter((q) => q.claimed).length;
  const readyToClaimCount = quests.filter((q) => q.completed && !q.claimed).length;

  return (
    <section
      aria-label="Daily Quests & Power-Ups"
      className="rounded-[28px] hv-card p-5 sm:p-6 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7515E8] dark:text-[#C79BFF]">
            <Flame className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
            Daily RPG Quests
          </p>
          <h2 className="mt-0.5 font-display text-lg sm:text-xl font-extrabold text-[#171321] dark:text-white">
            {claimedCount === quests.length
              ? 'All 4 Quests Claimed!'
              : readyToClaimCount > 0
              ? `${readyToClaimCount} reward${readyToClaimCount === 1 ? '' : 's'} ready to claim`
              : 'Today’s Quests'}
          </h2>
        </div>

        <span className="text-xs font-extrabold tabular-nums text-[#7515E8] dark:text-[#FFD97D]">
          {claimedCount} / {quests.length} claimed
        </span>
      </div>

      {/* Streak Freeze & 2x XP Boost Compact Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="rounded-[20px] border border-[#E6D7F3] dark:border-white/10 bg-[#FAF6FD] dark:bg-white/[0.04] p-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] bg-[#E0F2FE] dark:bg-[#0EA5E9]/20 text-[#0284C7] dark:text-[#7DD3FC]">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xs font-extrabold text-[#171321] dark:text-white truncate">
                Streak Freeze ({shields}/{MAX_STREAK_FREEZES})
              </p>
              <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] truncate">
                Auto-saves 1 missed day
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={shields >= MAX_STREAK_FREEZES || profile.talents < STREAK_FREEZE_COST}
            onClick={onBuyStreakFreeze}
            className="shrink-0 rounded-full bg-white dark:bg-[#1B142C] border border-[#D8E9F8] dark:border-white/15 px-3 py-1.5 min-h-[36px] text-[11px] font-bold text-[#0284C7] dark:text-[#7DD3FC] hover:bg-[#F0F9FF] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
          >
            {shields >= MAX_STREAK_FREEZES ? 'Full' : `+1 · ${STREAK_FREEZE_COST}T`}
          </button>
        </div>

        <div className="rounded-[20px] border border-[#E6D7F3] dark:border-white/10 bg-[#FAF6FD] dark:bg-white/[0.04] p-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] ${
                boost.active
                  ? 'bg-gradient-to-br from-[#F59E0B] to-[#F97316] text-white shadow-sm'
                  : 'bg-[#FFF3E3] dark:bg-[#F59E0B]/20 text-[#D97706] dark:text-[#FCD34D]'
              }`}
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xs font-extrabold text-[#171321] dark:text-white truncate">
                {boost.active ? '2× XP Boost Active' : '2× XP Multiplier'}
              </p>
              <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] truncate tabular-nums">
                {boost.active
                  ? `${formatMinutesRemaining(boost.minutesLeft)} remaining`
                  : 'Double XP for 24 hours'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={profile.talents < XP_BOOST_COST}
            onClick={onBuyXpBoost}
            className="shrink-0 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#F97316] text-white px-3 py-1.5 min-h-[36px] text-[11px] font-bold hover:brightness-105 disabled:opacity-45 transition-all cursor-pointer whitespace-nowrap"
          >
            {boost.active ? `+24h · ${XP_BOOST_COST}T` : `Boost · ${XP_BOOST_COST}T`}
          </button>
        </div>
      </div>

      {/* 4 Quest Rows */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {quests.map((quest) => {
          const Icon = CATEGORY_ICON[quest.category];
          const displayXp = quest.xpReward * boost.factor;
          const pct = Math.min(100, Math.round((quest.progress / quest.target) * 100));
          return (
            <div
              key={quest.id}
              className={`rounded-[20px] border p-3.5 flex flex-col justify-between gap-2.5 transition-all ${
                quest.claimed
                  ? 'border-[#10B981]/35 bg-[#E8FBF3]/70 dark:bg-[#10B981]/10'
                  : quest.completed
                  ? 'border-[#F59E0B]/60 bg-[#FFF9EC] dark:bg-[#F59E0B]/12'
                  : 'border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C]'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] ${CATEGORY_TINT[quest.category]}`}
                  >
                    {quest.claimed ? (
                      <Check className="h-4 w-4 text-[#10B981] stroke-[3]" />
                    ) : (
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-xs sm:text-sm font-bold text-[#171321] dark:text-white truncate">
                      {quest.title}
                    </p>
                    <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] leading-snug">
                      {quest.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="h-1.5 rounded-full bg-[#EFE5F8] dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      quest.completed
                        ? 'bg-gradient-to-r from-[#10B981] to-[#34D399]'
                        : 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tabular-nums text-[#6B617A] dark:text-[#D5C9E6]">
                    +{displayXp} XP{boost.active ? ' (2×)' : ''} · +{quest.talentReward}T
                  </span>
                  {quest.claimed ? (
                    <span className="text-[11px] font-bold text-[#059669] dark:text-[#6EE7B7]">
                      Claimed
                    </span>
                  ) : quest.completed ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(quest)}
                      className="rounded-full bg-gradient-to-r from-[#F59E0B] to-[#F97316] text-white px-3.5 py-1 min-h-[32px] text-[11px] font-extrabold shadow-xs hover:brightness-105 cursor-pointer"
                    >
                      Claim
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onQuestAction(quest.category)}
                      className="rounded-full bg-[#F5EEFF] dark:bg-white/10 px-3 py-1 min-h-[32px] text-[11px] font-bold text-[#4B168D] dark:text-[#E9D5FF] hover:bg-[#EBDDFD] transition-colors cursor-pointer"
                    >
                      {quest.ctaLabel}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {claimedCount < quests.length && (
        <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9]">
          Finish and claim all 4 daily quests to unlock a free 24-hour 2× XP Boost.
        </p>
      )}
    </section>
  );
}
