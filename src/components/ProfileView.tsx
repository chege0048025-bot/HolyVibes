import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  HardDrive,
  Heart,
  LogOut,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { AVATAR_OPTIONS, LEAGUE_STANDINGS, TIER_LIST } from '../data/content';
import { fetchServerLeague } from '../lib/communityApi';
import type {
  DailyGoalsConfig,
  NotificationPreferences,
  Squad,
  SquadMember,
  StudentTier,
  UserProfile,
} from '../types/holyVibe';
import {
  evaluateAchievements,
  FAITH_IMPACT_MILESTONES,
  getFaithImpactProgress,
  getLeagueDivision,
  type AchievementDefinition,
} from '../utils/journey';
import { calculateLevelInfo } from '../utils/progression';
import { AvatarBadge } from './AvatarBadge';
import { BackupIntegrityPanel } from './BackupIntegrityPanel';
import { FaithJourneyDashboard } from './FaithJourneyDashboard';
import { RemindersPanel } from './RemindersPanel';
import { SquadSection } from './SquadSection';

export type ProfileSubTab = 'overview' | 'squad' | 'league' | 'badges' | 'reminders' | 'backup';

interface ProfileViewProps {
  profile: UserProfile;
  squad: Squad | null;
  wallPrayedCount: number;
  answeredPrayersCount: number;
  completedStoriesCount?: number;
  exploredBooksCount?: number;
  memorizedVersesCount?: number;
  completedDevotionalsCount?: number;
  triviaQuestionsAnswered?: number;
  triviaAccuracyPct?: number;
  livingActionsCount?: number;
  dailyGoals?: DailyGoalsConfig;
  onUpdateDailyGoals?: (next: DailyGoalsConfig) => void;
  soundMuted: boolean;
  initialSection?: ProfileSubTab;
  notificationPrefs?: NotificationPreferences;
  onUpdateNotificationPrefs?: (next: NotificationPreferences) => void;
  onNotify?: (msg: string) => void;
  onUpdateProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'avatarEmoji' | 'tier'>>) => void;
  onCreateSquad: (name: string) => Promise<string | undefined>;
  onJoinSquad: (code: string) => Promise<string | undefined>;
  onLeaveSquad: () => void;
  onSendSquadNudge: (message: string) => void;
  onSignOut: () => void;
}

const ACHIEVEMENT_ICONS: Record<AchievementDefinition['icon'], typeof Trophy> = {
  flame: Flame,
  book: BookOpen,
  heart: Heart,
  swords: Swords,
  sparkles: Sparkles,
  shield: Shield,
  crown: Crown,
  sun: Sun,
};

const ACHIEVEMENT_STYLES: Record<AchievementDefinition['accent'], string> = {
  gold: 'bg-amber-500/15 text-amber-500 border-amber-500/35',
  sage: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35',
  coral: 'bg-orange-500/15 text-orange-500 border-orange-500/35',
  amethyst: 'bg-indigo-500/15 text-indigo-500 border-indigo-500/35',
};

export function ProfileView({
  profile,
  squad,
  wallPrayedCount,
  answeredPrayersCount,
  completedStoriesCount = 0,
  exploredBooksCount = 0,
  memorizedVersesCount,
  completedDevotionalsCount = 0,
  triviaQuestionsAnswered = 0,
  triviaAccuracyPct = 0,
  livingActionsCount = 0,
  dailyGoals = { storiesPerDay: 1, devotionalsPerDay: 1, versesPerDay: 2, prayersPerDay: 1 },
  onUpdateDailyGoals,
  soundMuted,
  initialSection = 'overview',
  notificationPrefs,
  onUpdateNotificationPrefs,
  onNotify,
  onUpdateProfile,
  onCreateSquad,
  onJoinSquad,
  onLeaveSquad,
  onSendSquadNudge,
  onSignOut,
}: ProfileViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<ProfileSubTab>(initialSection);
  const [photoError, setPhotoError] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [tierFilter, setTierFilter] = useState<StudentTier | 'all'>(profile.tier);
  const [serverStandings, setServerStandings] = useState<SquadMember[] | null>(null);

  useEffect(() => {
    setActiveSubTab(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (activeSubTab !== 'league') return;
    let active = true;
    void fetchServerLeague().then((rows) => {
      if (active && rows && rows.length > 0) {
        setServerStandings(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [activeSubTab, profile.xp, profile.weeklyXp]);

  const resolvedMemorizedCount = memorizedVersesCount ?? profile.memorizedVerses?.length ?? 0;
  const levelInfo = calculateLevelInfo(profile.xp);
  const weeklyXp = profile.weeklyXp ?? profile.xp;
  const division = getLeagueDivision(weeklyXp);
  const impact = getFaithImpactProgress(profile.talents);

  const achievements = useMemo(
    () =>
      evaluateAchievements({
        streakCount: profile.streakCount,
        completedBooks: profile.completedBooks,
        completedQuests: profile.completedQuests ?? [],
        completedChapters: profile.completedChapters ?? [],
        prayersOffered: profile.prayersOffered ?? wallPrayedCount,
        answeredPrayersCount: profile.answeredPrayersCount ?? answeredPrayersCount,
        wallPrayedCount,
        duelWins: profile.duelWins ?? 0,
        weeklyXp,
        completedStoriesCount,
        exploredBooksCount,
        memorizedVersesCount: resolvedMemorizedCount,
        completedDevotionalsCount,
        triviaQuestionsAnswered,
        livingActionsCount,
      }),
    [
      answeredPrayersCount,
      completedDevotionalsCount,
      completedStoriesCount,
      exploredBooksCount,
      livingActionsCount,
      profile,
      resolvedMemorizedCount,
      triviaQuestionsAnswered,
      wallPrayedCount,
      weeklyXp,
    ]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const standings = useMemo(() => {
    const sourceRows = serverStandings ?? LEAGUE_STANDINGS;
    const withoutSelf = sourceRows.filter((m) => m.id !== profile.uid);
    const base = [
      ...withoutSelf.map((m) => ({
        ...m,
        weeklyXp: m.weeklyXp ?? m.xp,
        isCurrentUser: false,
      })),
      {
        id: profile.uid,
        name: profile.displayName,
        tier: profile.tier,
        xp: profile.xp,
        weeklyXp,
        streak: profile.streakCount,
        avatarBadge: profile.avatarEmoji,
        isCurrentUser: true,
      },
    ];
    const filtered = tierFilter === 'all' ? base : base.filter((m) => m.tier === tierFilter);
    return filtered.sort((a, b) => b.weeklyXp - a.weeklyXp);
  }, [profile, serverStandings, tierFilter, weeklyXp]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim().slice(0, 32);
    if (cleaned.length < 2) return;
    onUpdateProfile({ displayName: cleaned });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const divisionProgressPct =
    division.nextDivisionXp === null
      ? 100
      : Math.min(
          100,
          Math.round(
            ((weeklyXp - division.minWeeklyXp) /
              Math.max(1, division.nextDivisionXp - division.minWeeklyXp)) *
              100
          )
        );

  return (
    <div className="space-y-6">
      {/* Header + Sub-tab Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
            Your Spiritual Growth
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171321] dark:text-white">
            My Journey
          </h1>
          <p className="mt-1 text-sm text-[#777180] dark:text-[#B8ADC9]">
            Track your progress, connect with your Squad, climb Weekly Leagues, and see your impact.
          </p>
        </div>

        <div
          className="grid grid-cols-2 sm:grid-cols-3 xl:inline-flex xl:flex-nowrap rounded-[20px] border border-[#EEE5F2] dark:border-white/10 bg-white/90 dark:bg-[#1B142C] p-1 gap-1 self-stretch sm:self-start lg:self-auto shrink-0 shadow-xs"
          role="tablist"
          aria-label="Profile sections"
        >
          {[
            { id: 'overview' as const, label: 'Overview', icon: Shield },
            { id: 'squad' as const, label: 'My Squad', icon: Users },
            { id: 'league' as const, label: 'Weekly League', icon: Trophy },
            { id: 'badges' as const, label: 'Badges & Impact', icon: Award },
            { id: 'reminders' as const, label: 'Reminders', icon: Bell },
            { id: 'backup' as const, label: 'Data & Backup', icon: HardDrive },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSubTab(tab.id)}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[15px] px-3 py-2 text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white shadow-sm'
                    : 'text-[#777180] dark:text-[#B8ADC9] hover:bg-[#F5EEFF] dark:hover:bg-white/5'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW & CUSTOMIZE */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          <section className="rounded-[30px] hv-gradient-hero text-white p-6 sm:p-8 shadow-[0_22px_46px_-18px_rgba(117,21,232,0.48)] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="ring-4 ring-white/25 rounded-[20px] overflow-hidden shrink-0">
                {profile.photoURL && !photoError ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoError(true)}
                    className="h-14 w-14 sm:h-16 sm:w-16 object-cover rounded-[16px]"
                  />
                ) : (
                  <AvatarBadge avatarId={profile.avatarEmoji} size="lg" />
                )}
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                  {profile.displayName}
                </h2>
                <p className="text-sm text-white/82">
                  Level {levelInfo.level} {levelInfo.rankTitle} · {division.label} League
                </p>
                <p className="mt-1 text-xs font-semibold text-[#F5BD43]">
                  {unlockedCount}/{achievements.length} Badges · {answeredPrayersCount} Answered Prayers
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 sm:gap-8 text-center sm:text-right border-t sm:border-t-0 pt-4 sm:pt-0 border-white/18">
              <div>
                <p className="text-xs text-white/75">Total XP</p>
                <p className="font-display text-xl font-extrabold tabular-nums text-white">
                  {profile.xp}
                </p>
              </div>
              <div>
                <p className="text-xs text-white/75">Talents</p>
                <p className="font-display text-xl font-extrabold tabular-nums text-[#F5BD43]">
                  {profile.talents}
                </p>
              </div>
              <div>
                <p className="text-xs text-white/75">Streak</p>
                <p className="font-display text-xl font-extrabold tabular-nums text-[#FFB37A]">
                  {profile.streakCount}d
                </p>
              </div>
            </div>
          </section>

          {/* Compact Faith Impact teaser + Squad quick link */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setActiveSubTab('badges')}
              className="rounded-[24px] hv-card p-5 text-left hover:border-[#F5BD43]/60 transition-colors cursor-pointer space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C27803] dark:text-[#FFD97D]">
                  <Coins className="h-4 w-4 text-[#F5BD43]" />
                  Faith Impact
                </span>
                <span className="text-xs font-semibold tabular-nums text-[#777180] dark:text-[#B8ADC9]">
                  {impact.progressPct}% to next
                </span>
              </div>
              <p className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                {impact.nextMilestone.title}
              </p>
              <div className="h-2.5 w-full rounded-full bg-[#EFE5F8] dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full hv-gradient-gold transition-all duration-500"
                  style={{ width: `${impact.progressPct}%` }}
                />
              </div>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                {impact.talentsToNext > 0
                  ? `${impact.talentsToNext} more Talents to unlock`
                  : 'All current impact milestones unlocked!'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('squad')}
              className="rounded-[24px] hv-card p-5 text-left hover:border-[#7515E8]/45 transition-colors cursor-pointer space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7515E8] dark:text-[#C79BFF]">
                  <Users className="h-4 w-4" />
                  Accountability Squad
                </span>
                <span className="text-xs font-semibold text-[#777180] dark:text-[#B8ADC9]">
                  {squad ? squad.code : 'Not joined'}
                </span>
              </div>
              <p className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                {squad ? squad.name : 'Create or Join a Campus Squad'}
              </p>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                {squad
                  ? `${squad.members.length} members growing together · Tap to send an encouragement nudge`
                  : 'Track combined weekly XP, streaks, and encourage friends every day.'}
              </p>
            </button>
          </div>

          <FaithJourneyDashboard
            completedStoriesCount={completedStoriesCount}
            completedDevotionalsCount={completedDevotionalsCount}
            exploredBooksCount={exploredBooksCount}
            chaptersReadCount={profile.completedChapters?.length ?? 0}
            memorizedVersesCount={resolvedMemorizedCount}
            prayersOfferedCount={(profile.prayersOffered ?? 0) + wallPrayedCount}
            triviaAnsweredCount={triviaQuestionsAnswered}
            triviaAccuracyPct={triviaAccuracyPct}
            livingActionsCount={livingActionsCount}
            streakCount={profile.streakCount}
            badgesUnlockedCount={unlockedCount}
            totalBadgesCount={achievements.length}
            dailyGoals={dailyGoals}
            onUpdateDailyGoals={(next) => onUpdateDailyGoals?.(next)}
          />

          <section className="rounded-[28px] hv-card p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
              Customize Your Journey
            </h2>

            <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={32}
                aria-label="Display name"
                className="flex-1 rounded-[16px] border border-[#E6D7F3] dark:border-white/12 bg-[#F5EEFF]/55 dark:bg-white/[0.04] px-4 py-2.5 text-sm text-[#171321] dark:text-white outline-none focus:ring-2 focus:ring-[#7515E8]"
              />
              <button
                type="submit"
                className="hv-gradient-cta rounded-full px-5 py-2.5 text-sm font-extrabold text-white transition-all hover:opacity-95 cursor-pointer whitespace-nowrap"
              >
                {savedNotice ? 'Saved' : 'Update Name'}
              </button>
            </form>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#777180] dark:text-[#B8ADC9] mb-3">
                Student Tier &amp; Bible Translation
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TIER_LIST.map((tier) => {
                  const selected = profile.tier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => onUpdateProfile({ tier: tier.id })}
                      className={`rounded-[18px] border p-3.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/20 ring-1 ring-[#7515E8]/30'
                          : 'border-[#EEE5F2] dark:border-white/10 hover:border-[#7515E8]/40'
                      }`}
                    >
                      <p className="font-display text-sm font-bold text-[#171321] dark:text-white">
                        {tier.name}
                      </p>
                      <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                        {tier.audience} · {tier.translation}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#777180] dark:text-[#B8ADC9] mb-3">
                Avatar Badge
              </p>
              <div className="flex flex-wrap gap-3">
                {AVATAR_OPTIONS.map((opt) => {
                  const active = profile.avatarEmoji === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateProfile({ avatarEmoji: opt.id })}
                      aria-label={opt.label}
                      className={`rounded-[18px] p-1.5 border transition-all cursor-pointer ${
                        active
                          ? 'border-[#7515E8] ring-2 ring-[#7515E8]/30 bg-[#F5EEFF] dark:bg-[#7515E8]/20'
                          : 'border-transparent hover:border-[#E6D7F3] dark:hover:border-white/20'
                      }`}
                    >
                      <AvatarBadge avatarId={opt.id} size="md" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#EEE5F2] dark:border-white/8 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                  {profile.authMode === 'google'
                    ? `Synced with Google${profile.email ? ` (${profile.email})` : ''}`
                    : profile.authMode === 'email'
                    ? `Synced with your email account${profile.email ? ` (${profile.email})` : ''}`
                    : 'Saved locally & ready for automatic server backup (Guest Mode)'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('backup')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7515E8] dark:text-[#C79BFF] hover:underline cursor-pointer"
                >
                  <HardDrive className="h-3.5 w-3.5" />
                  Manage Backup
                </button>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-[#E6D7F3] dark:border-white/15 px-4 py-2 text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: MY SQUAD */}
      {activeSubTab === 'squad' && (
        <SquadSection
          profile={profile}
          squad={squad}
          soundMuted={soundMuted}
          onCreateSquad={onCreateSquad}
          onJoinSquad={onJoinSquad}
          onLeaveSquad={onLeaveSquad}
          onSendNudge={onSendSquadNudge}
        />
      )}

      {/* TAB 3: WEEKLY STUDENT LEAGUES */}
      {activeSubTab === 'league' && (
        <div className="space-y-5">
          {/* Division Banner */}
          <section className="rounded-[28px] hv-card p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`inline-flex h-14 w-14 items-center justify-center rounded-[18px] border ${division.badgeBgClass} ${division.colorClass}`}
                >
                  <Crown className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#777180] dark:text-[#B8ADC9]">
                    Current Weekly Division
                  </p>
                  <h2 className="font-display text-2xl font-extrabold text-[#171321] dark:text-white">
                    {division.label} League
                  </h2>
                </div>
              </div>

              <div className="text-right tabular-nums">
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">Your Weekly XP</p>
                <p className="font-display text-2xl font-extrabold text-[#7515E8] dark:text-[#C79BFF]">
                  {weeklyXp.toLocaleString()} XP
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-[#777180] dark:text-[#B8ADC9] tabular-nums">
                <span>Division Progress</span>
                <span>
                  {division.nextDivisionXp !== null
                    ? `${Math.max(0, division.nextDivisionXp - weeklyXp)} XP to next division`
                    : 'Top tier reached!'}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#EFE5F8] dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full hv-gradient-cta transition-all duration-500"
                  style={{ width: `${divisionProgressPct}%` }}
                />
              </div>
            </div>

            {/* Tier filter pills */}
            <div className="flex flex-wrap gap-2 pt-2">
              {(
                [
                  { id: 'all', label: 'All Tiers' },
                  { id: 'explorer', label: 'Explorers' },
                  { id: 'trailblazer', label: 'Trailblazers' },
                  { id: 'scholar', label: 'Scholars' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTierFilter(opt.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                    tierFilter === opt.id
                      ? 'hv-gradient-purple text-white border-transparent shadow-sm'
                      : 'border-[#EEE5F2] dark:border-white/10 text-[#6A5A7E] dark:text-[#C8BEDA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* Standings List */}
          <section className="rounded-[28px] hv-card p-6 space-y-3">
            <h3 className="font-display text-base font-extrabold text-[#171321] dark:text-white">
              Leaderboard Standings
            </h3>
            <div className="divide-y divide-[#EEE5F2] dark:divide-white/8">
              {standings.map((member, index) => {
                const mDiv = getLeagueDivision(member.weeklyXp);
                return (
                  <div
                    key={member.id}
                    className={`py-3.5 flex items-center justify-between gap-3 ${
                      member.isCurrentUser ? 'bg-[#F5EEFF] dark:bg-[#7515E8]/18 -mx-3 px-3 rounded-[16px]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 text-sm font-black tabular-nums ${
                          index === 0
                            ? 'text-[#F5BD43]'
                            : index === 1
                            ? 'text-[#7515E8] dark:text-[#C79BFF]'
                            : index === 2
                            ? 'text-[#FF8A32]'
                            : 'text-[#777180] dark:text-[#B8ADC9]'
                        }`}
                      >
                        #{index + 1}
                      </span>
                      <AvatarBadge avatarId={member.avatarBadge} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate text-[#171321] dark:text-white">
                          {member.name} {member.isCurrentUser ? '(You)' : ''}
                        </p>
                        <p className="text-xs text-[#777180] dark:text-[#B8ADC9] capitalize">
                          {member.tier} ·{' '}
                          <span className={mDiv.colorClass}>{mDiv.label}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-extrabold text-[#7515E8] dark:text-[#C79BFF]">
                        {member.weeklyXp.toLocaleString()} XP
                      </p>
                      <p className="text-[11px] font-semibold text-[#FF8A32]">
                        {member.streak}d streak
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: ACHIEVEMENTS & FAITH IMPACT */}
      {activeSubTab === 'badges' && (
        <div className="space-y-6">
          {/* Faith Impact Tracker */}
          <section className="rounded-[28px] hv-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#C27803] dark:text-[#FFD97D]">
                  <Coins className="h-4 w-4 text-[#F5BD43]" />
                  Faith Impact Tracker
                </p>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-[#171321] dark:text-white">
                  Turn Talents into Real-World Hope
                </h2>
                <p className="mt-1 text-xs text-[#777180] dark:text-[#B8ADC9]">
                  Every 1,000 Talents earned represents 1 Youth Bible Sponsored toward student ministry goals.
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0 tabular-nums">
                <p className="font-display text-3xl font-extrabold text-[#FF8A32]">{profile.talents.toLocaleString()}</p>
                <p className="text-xs font-semibold text-[#777180] dark:text-[#B8ADC9]">
                  {impact.biblesSponsored} {impact.biblesSponsored === 1 ? 'Bible' : 'Bibles'} milestone reached
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF]">
                <span>Next: {impact.nextMilestone.title}</span>
                <span className="tabular-nums">{impact.progressPct}%</span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#EFE5F8] dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7515E8] via-[#D62BEA] to-[#FF8A32] transition-all duration-500"
                  style={{ width: `${impact.progressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {FAITH_IMPACT_MILESTONES.map((milestone) => {
                const reached = profile.talents >= milestone.talentsRequired;
                return (
                  <div
                    key={milestone.id}
                    className={`rounded-[20px] border p-4 space-y-1.5 ${
                      reached
                        ? 'border-[#10B981]/40 bg-[#E8FBF3] dark:bg-[#10B981]/14'
                        : 'border-[#EEE5F2] dark:border-white/10 bg-[#FFF9F6] dark:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="tabular-nums text-[#C27803] dark:text-[#FFD97D]">
                        {milestone.talentsRequired.toLocaleString()} Talents
                      </span>
                      {reached && <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />}
                    </div>
                    <p className="font-display text-sm font-extrabold text-[#171321] dark:text-white leading-snug">
                      {milestone.title}
                    </p>
                    <p className="text-[11px] leading-relaxed text-[#777180] dark:text-[#B8ADC9]">
                      {milestone.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Achievements Grid */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
                Achievements &amp; Badges ({unlockedCount}/{achievements.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map((badge) => {
                const Icon = ACHIEVEMENT_ICONS[badge.icon];
                return (
                  <article
                    key={badge.id}
                    className={`rounded-[24px] border p-5 space-y-3 transition-all ${
                      badge.unlocked
                        ? 'hv-card ring-1 ring-[#F5BD43]/40'
                        : 'border-[#EEE5F2] dark:border-white/8 bg-[#FAF5FF]/70 dark:bg-white/[0.02] opacity-85'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-[15px] ${
                          badge.unlocked
                            ? 'bg-gradient-to-br from-[#F5BD43] to-[#FF8A32] text-white shadow-[0_8px_18px_-8px_rgba(255,138,50,0.6)]'
                            : 'bg-[#F0E8F8] dark:bg-white/6 border border-[#E6D7F3] dark:border-white/10 text-[#9689A8]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      {badge.unlocked && (
                        <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0" />
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                        {badge.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#777180] dark:text-[#B8ADC9]">
                        {badge.description}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold tabular-nums text-[#777180] dark:text-[#B8ADC9]">
                        <span>
                          {badge.current} / {badge.target}
                        </span>
                        <span>{badge.progressPct}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#EFE5F8] dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            badge.unlocked ? 'bg-[#10B981]' : 'hv-gradient-purple'
                          }`}
                          style={{ width: `${badge.progressPct}%` }}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: REMINDERS */}
      {activeSubTab === 'reminders' && notificationPrefs && onUpdateNotificationPrefs && (
        <RemindersPanel
          prefs={notificationPrefs}
          onUpdatePrefs={onUpdateNotificationPrefs}
          onNotify={onNotify ?? (() => {})}
        />
      )}

      {/* TAB 6: DATA & BACKUP */}
      {activeSubTab === 'backup' && <BackupIntegrityPanel onNotify={onNotify} />}
    </div>
  );
}
