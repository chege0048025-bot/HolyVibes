import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BookMarked,
  BookOpen,
  Brain,
  CalendarDays,
  Check,
  ChevronRight,
  Crown,
  Flame,
  HeartHandshake,
  Pause,
  Play,
  Share2,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { ALL_BIBLE_STORIES } from '../data/bibleStoriesAll';
import { MOOD_VERSES, TIER_LIST, WELCOME_HERO_IMAGE } from '../data/content';
import type { DailyInspirationEntry } from '../data/dailyInspiration';
import { MEMORY_VERSES } from '../data/memoryVerses';
import { STUDENT_READING_PLANS } from '../data/readingPlans';
import { AmbientPrayerAudio } from '../lib/soundFX';
import type { DailyRhythm, MemoryReviewRecord, MoodType, NavTab, UserProfile } from '../types/holyVibe';
import {
  formatMinutesRemaining,
  getStreakFreezeCount,
  getXpMultiplierStatus,
  type DailyQuestCategory,
  type DailyQuestState,
} from '../utils/dailyQuests';
import type { MemoryRating } from '../utils/memoryLab';
import { getDailyChallengeInfo } from '../utils/prayerChallenges';
import { getRhythmProgress, RHYTHM_REWARDS } from '../utils/progression';
import type { BibleSubTab } from './BibleView';
import { DailyQuestsPanel } from './DailyQuestsPanel';
import { HomeMemoryWidget } from './HomeMemoryWidget';
import { RhythmRing } from './RhythmRing';

interface HomeSanctuaryViewProps {
  profile: UserProfile;
  dailyQuests: DailyQuestState[];
  personalPrayerCount: number;
  answeredPrayerCount: number;
  savedVerseRefs: string[];
  memoryReviewRecords: Record<string, MemoryReviewRecord>;
  memoryDailyGoal: number;
  prayerReminderEnabled: boolean;
  dailyInspiration?: DailyInspirationEntry;
  dailyInspirationDone?: boolean;
  onRateMemoryVerse: (verseId: string, rating: MemoryRating) => void;
  onChangeMemoryDailyGoal: (goal: number) => void;
  onClaimQuest: (quest: DailyQuestState) => void;
  onBuyStreakFreeze: () => void;
  onBuyXpBoost: () => void;
  onOpenDailyInspiration?: () => void;
  onOpenBibleSection?: (section: BibleSubTab) => void;
  onToggleSaveVerse: (reference: string) => void;
  onShareVerse: (reference: string, text: string) => void;
  onCompleteRhythmStep: (step: keyof DailyRhythm) => void;
  onNavigateTab: (tab: NavTab) => void;
  onStartDailyChallenge: (topic: string) => void;
  onOpenInviteModal: () => void;
}

const STEP_META: {
  key: keyof DailyRhythm;
  icon: typeof BookOpen;
}[] = [
  { key: 'read', icon: BookOpen },
  { key: 'pray', icon: HeartHandshake },
  { key: 'play', icon: Swords },
];

export function HomeSanctuaryView({
  profile,
  dailyQuests,
  personalPrayerCount,
  answeredPrayerCount,
  savedVerseRefs,
  memoryReviewRecords,
  memoryDailyGoal,
  prayerReminderEnabled,
  dailyInspiration,
  dailyInspirationDone = false,
  onRateMemoryVerse,
  onChangeMemoryDailyGoal,
  onClaimQuest,
  onBuyStreakFreeze,
  onBuyXpBoost,
  onOpenDailyInspiration,
  onOpenBibleSection,
  onToggleSaveVerse,
  onShareVerse,
  onCompleteRhythmStep,
  onNavigateTab,
  onStartDailyChallenge,
  onOpenInviteModal,
}: HomeSanctuaryViewProps) {
  const [selectedMood, setSelectedMood] = useState<MoodType>('grateful');
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const ambientRef = useRef<AmbientPrayerAudio | null>(null);
  const tierMeta = TIER_LIST.find((t) => t.id === profile.tier) ?? TIER_LIST[1];
  const moodEntry = MOOD_VERSES.find((m) => m.mood === selectedMood) ?? MOOD_VERSES[0];
  const rhythmStats = getRhythmProgress(profile.dailyRhythm);
  const dailyChallenge = getDailyChallengeInfo();
  const isVerseSaved = savedVerseRefs.includes(moodEntry.reference);
  const shields = getStreakFreezeCount(profile);
  const boost = getXpMultiplierStatus(profile);

  useEffect(() => {
    return () => {
      ambientRef.current?.stop();
    };
  }, []);

  const handleToggleAmbient = () => {
    if (!ambientRef.current) {
      ambientRef.current = new AmbientPrayerAudio();
    }
    if (ambientPlaying) {
      ambientRef.current.stop();
      setAmbientPlaying(false);
    } else {
      ambientRef.current.start(false, 'pad');
      setAmbientPlaying(true);
    }
  };

  const handleQuestAction = (category: DailyQuestCategory) => {
    if (category === 'read') {
      if (onOpenBibleSection) onOpenBibleSection('plans');
      else onNavigateTab('bible');
    } else if (category === 'pray') {
      onNavigateTab('pray');
    } else if (category === 'play') {
      onStartDailyChallenge(dailyChallenge.topic);
    } else {
      if (onOpenDailyInspiration) onOpenDailyInspiration();
      else if (onOpenBibleSection) onOpenBibleSection('memory');
      else onNavigateTab('bible');
    }
  };

  const firstName = profile.displayName.split(' ')[0];
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const quickTiles = [
    {
      label: 'Bible Trivia',
      icon: Swords,
      bgClass: 'bg-[#E9F1FF] dark:bg-[#1D2545]',
      iconClass: 'text-[#4F46E5] dark:text-[#A5B4FC]',
      onClick: () => onStartDailyChallenge(dailyChallenge.topic),
    },
    {
      label: 'Prayer Room',
      icon: HeartHandshake,
      bgClass: 'bg-[#FCE8F6] dark:bg-[#361B38]',
      iconClass: 'text-[#D62BEA] dark:text-[#F0ABFC]',
      onClick: () => onNavigateTab('pray'),
    },
    {
      label: 'Reading Plans',
      icon: CalendarDays,
      bgClass: 'bg-[#F2E9FF] dark:bg-[#2A1B47]',
      iconClass: 'text-[#7515E8] dark:text-[#C79BFF]',
      onClick: () => (onOpenBibleSection ? onOpenBibleSection('plans') : onNavigateTab('bible')),
    },
    {
      label: 'Challenges',
      icon: Trophy,
      bgClass: 'bg-[#FFF3E3] dark:bg-[#3A2717]',
      iconClass: 'text-[#F59E0B] dark:text-[#FCD34D]',
      onClick: () => onNavigateTab('arena'),
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6 max-w-4xl mx-auto">
      {/* 1. FOCUSED DAILY HABIT HERO */}
      <section className="relative pt-1 pb-1 flex flex-col items-center text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[320px] sm:w-[440px] h-[170px] -z-10"
        >
          <div className="absolute -left-6 top-4 h-36 w-36 rounded-full bg-gradient-to-br from-[#FF8E34]/42 via-[#F0359B]/28 to-transparent blur-2xl" />
          <div className="absolute -right-6 top-2 h-40 w-40 rounded-full bg-gradient-to-bl from-[#7B1CFA]/38 via-[#D62BEA]/26 to-transparent blur-2xl" />
        </div>

        <div className="relative w-full max-w-[296px] sm:max-w-[348px] h-[138px] sm:h-[164px] mb-3.5 flex items-center justify-center">
          <div className="absolute left-3 sm:left-5 top-4 h-[102px] w-[92px] sm:h-[120px] sm:w-[110px] rounded-[22px] overflow-hidden border-[3px] border-white dark:border-[#241A3D] shadow-[0_12px_24px_-10px_rgba(123,28,250,0.28)] -rotate-8 bg-[#F2E9FF]">
            <img
              src={profile.tier === 'scholar' ? TIER_LIST[1].imagePath : TIER_LIST[0].imagePath}
              alt="Bible study discovery"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="absolute right-3 sm:right-5 top-4 h-[102px] w-[92px] sm:h-[120px] sm:w-[110px] rounded-[22px] overflow-hidden border-[3px] border-white dark:border-[#241A3D] shadow-[0_12px_24px_-10px_rgba(255,138,50,0.34)] rotate-8 bg-[#FFF0E5]">
            <img
              src={TIER_LIST[2].imagePath}
              alt="Student faith journey"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div
            aria-hidden="true"
            className="absolute -top-1 right-10 sm:right-12 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-[#23193C] border border-[#EEE5F2] dark:border-white/15 shadow-sm rotate-12"
          >
            <Crown className="h-3.5 w-3.5 text-[#F5BD43] fill-[#F5BD43]/25" />
          </div>

          <div className="relative z-10 h-[126px] w-[132px] sm:h-[148px] sm:w-[158px] rounded-[26px] overflow-hidden border-[4px] border-white dark:border-[#241A3D] shadow-[0_20px_40px_-14px_rgba(117,21,232,0.44)] bg-gradient-to-br from-[#7515E8] via-[#D62BEA] to-[#FF8A32] -rotate-2">
            <img
              src={WELCOME_HERO_IMAGE}
              alt="HolyVibe morning sanctuary"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2B0C5E]/72 via-transparent to-transparent" />
            <div className="absolute bottom-2 inset-x-0 flex justify-center">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/95 dark:bg-[#1B142C]/92 px-2.5 py-0.5 text-[10px] font-bold text-[#4B168D] dark:text-[#E9D5FF] shadow-xs">
                <Flame className="h-3 w-3 text-[#FF8A32] fill-[#FF8A32]/25" />
                {profile.streakCount}d streak
              </span>
            </div>
          </div>
        </div>

        <h1 className="font-display text-[26px] sm:text-4xl font-extrabold tracking-tight text-[#171321] dark:text-white inline-flex items-center justify-center gap-1.5 flex-wrap">
          <span>
            {timeGreeting}, {firstName}.
          </span>
          <BadgeCheck
            className="h-5 w-5 sm:h-7 sm:w-7 text-[#7515E8] dark:text-[#C79BFF] shrink-0"
            aria-hidden="true"
          />
        </h1>

        {/* Compact RPG Status Row */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold text-[#6B617A] dark:text-[#C8BCDC]">
          <span>
            {tierMeta.name} · {tierMeta.translation}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-[#0284C7] dark:text-[#7DD3FC] tabular-nums">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            {shields} freeze{shields === 1 ? '' : 's'}
          </span>
          {boost.active && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#D97706] dark:text-[#FCD34D] tabular-nums font-bold">
                <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                2× XP ({formatMinutesRemaining(boost.minutesLeft)})
              </span>
            </>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 w-full max-w-[430px]">
          <button
            type="button"
            onClick={() =>
              profile.dailyRhythm.read
                ? onNavigateTab('arena')
                : onOpenBibleSection
                ? onOpenBibleSection('plans')
                : onNavigateTab('bible')
            }
            className="inline-flex items-center justify-center gap-2 rounded-full hv-gradient-cta min-h-[46px] px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-bold text-white active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <span>{profile.dailyRhythm.read ? 'Play Arena' : 'Continue Today'}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('pray')}
            className="inline-flex items-center justify-center gap-2 rounded-full hv-pill-secondary min-h-[46px] px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-bold hover:bg-[#F5EEFF] dark:hover:bg-[#2A1F47] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <HeartHandshake className="h-4 w-4 text-[#7515E8] dark:text-[#C79BFF] shrink-0" />
            <span>Prayer Room</span>
          </button>
        </div>
      </section>

      {/* 2. QUICK HABIT SHORTCUT TILES */}
      <section aria-label="Quick navigation tiles" className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
        {quickTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.label}
              type="button"
              onClick={tile.onClick}
              className={`group rounded-[20px] sm:rounded-[24px] ${tile.bgClass} border border-white/85 dark:border-white/10 shadow-[0_8px_22px_-12px_rgba(75,22,141,0.16)] p-3 sm:p-4 flex flex-col items-center justify-center text-center min-h-[82px] sm:min-h-[96px] hover:-translate-y-0.5 active:scale-[0.97] transition-all cursor-pointer`}
            >
              <Icon
                className={`h-6 w-6 sm:h-7 sm:w-7 ${tile.iconClass} transition-transform group-hover:scale-110`}
                strokeWidth={2.1}
                aria-hidden="true"
              />
              <span className="mt-2 font-display text-[10.5px] sm:text-xs font-bold text-[#171321] dark:text-[#F8F4FF] leading-tight">
                {tile.label}
              </span>
            </button>
          );
        })}
      </section>

      {/* 3. DAILY RPG QUESTS + STREAK FREEZE & 2× XP BOOST */}
      <DailyQuestsPanel
        profile={profile}
        quests={dailyQuests}
        onClaimQuest={onClaimQuest}
        onQuestAction={handleQuestAction}
        onBuyStreakFreeze={onBuyStreakFreeze}
        onBuyXpBoost={onBuyXpBoost}
      />

      {/* 4. DAILY RHYTHM RING CARD */}
      <section className="rounded-[28px] sm:rounded-[30px] hv-gradient-hero text-white p-5 sm:p-6 shadow-[0_20px_44px_-18px_rgba(117,21,232,0.46)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#F5BD43]">3-Step Daily Habit</p>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold leading-tight">
              Daily Rhythm
            </h2>
            <p className="mt-1 text-xs text-white/80 tabular-nums">
              {rhythmStats.completedCount} of {rhythmStats.totalCount} done today · Complete all 3 for a bonus
            </p>
          </div>
          <RhythmRing
            completed={rhythmStats.completedCount}
            total={rhythmStats.totalCount}
            size={78}
            onDarkSurface
          />
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {STEP_META.map((step, idx) => {
            const info = RHYTHM_REWARDS[step.key];
            const done = profile.dailyRhythm[step.key];
            const Icon = step.icon;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => onCompleteRhythmStep(step.key)}
                aria-pressed={done}
                className={`flex items-center gap-3 rounded-[18px] p-3 min-h-[52px] text-left transition-all cursor-pointer border ${
                  done
                    ? 'bg-white/20 border-white/35'
                    : 'bg-white/10 border-white/15 hover:bg-white/18'
                }`}
              >
                <span
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] ${
                    done ? 'bg-[#10B981] text-white' : 'bg-white/18 text-white'
                  }`}
                >
                  {done ? <Check className="h-4 w-4 stroke-[3]" /> : <Icon className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">
                    {idx + 1}. {info.label}
                  </p>
                  <p className="text-[11px] text-white/75 tabular-nums">
                    {done ? 'Completed' : `+${info.xp * boost.factor} XP · ${info.minutes}m`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4B. CUSTOMIZABLE DAILY SCRIPTURE MEMORY WIDGET */}
      <HomeMemoryWidget
        reviewRecords={memoryReviewRecords}
        dailyGoal={memoryDailyGoal}
        savedVerseRefs={savedVerseRefs}
        memorizedIds={profile.memorizedVerses ?? []}
        onRateVerse={onRateMemoryVerse}
        onChangeDailyGoal={onChangeMemoryDailyGoal}
        onOpenMemoryLab={() =>
          onOpenBibleSection ? onOpenBibleSection('memory') : onNavigateTab('bible')
        }
      />

      {/* 5. DAILY INSPIRATION + AMBIENT PRAYER BAR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {dailyInspiration && onOpenDailyInspiration && (
          <div
            role="button"
            tabIndex={0}
            onClick={onOpenDailyInspiration}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenDailyInspiration();
              }
            }}
            className="lg:col-span-7 group rounded-[26px] border border-[#E6D7F3] dark:border-[#9E5CFF]/25 bg-gradient-to-br from-white via-[#FBF6FF] to-[#FFF4E8] dark:from-[#1D1531] dark:via-[#23183A] dark:to-[#2C1F2E] p-5 shadow-[0_14px_32px_-16px_rgba(117,21,232,0.22)] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1 text-[#7515E8] dark:text-[#D8B4FE]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Daily Inspiration
                </span>
                <span className="text-[#C7BAD6] dark:text-white/25" aria-hidden="true">·</span>
                <span className="text-[#777180] dark:text-[#B8ADC9]">{dailyInspiration.theme}</span>
                {dailyInspirationDone && (
                  <span className="inline-flex items-center gap-1 text-[#10B981]">
                    <Check className="h-3 w-3 stroke-[3]" /> Done
                  </span>
                )}
              </div>
              <p className="font-scripture italic text-sm sm:text-base text-[#171321] dark:text-[#F8F4FF] line-clamp-2">
                “{dailyInspiration.verseText}”
              </p>
              <p className="text-xs font-semibold text-[#777180] dark:text-[#B8ADC9]">
                {dailyInspiration.reference} ({dailyInspiration.translation})
              </p>
            </div>
            <span className="inline-flex self-start items-center gap-1.5 text-xs font-bold text-[#7515E8] dark:text-[#D8B4FE]">
              {dailyInspirationDone ? 'Read Again' : 'Open Devotional'}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        )}

        <section
          aria-label="Ambient Prayer Audio Sanctuary"
          className={`${dailyInspiration && onOpenDailyInspiration ? 'lg:col-span-5' : 'lg:col-span-12'} rounded-[26px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/14 p-4 sm:p-5 shadow-[0_14px_30px_-14px_rgba(123,28,250,0.26)] flex items-center justify-between gap-3`}
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] font-semibold text-[#7515E8] dark:text-[#D8B4FE] truncate">
              {ambientPlaying ? 'Playing Calm Pad' : 'Offline Sanctuary'}
            </p>
            <p className="font-display text-sm sm:text-base font-bold text-[#171321] dark:text-white truncate">
              Peace &amp; Stillness
            </p>
            <p className="text-[11px] text-[#6B617A] dark:text-[#C8BCDC] tabular-nums truncate">
              {personalPrayerCount} saved · {answeredPrayerCount} answered
              {prayerReminderEnabled ? ' · Reminder on' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleAmbient}
            aria-label={ambientPlaying ? 'Pause ambient prayer chords' : 'Play ambient prayer chords'}
            aria-pressed={ambientPlaying}
            className="inline-flex h-12 w-12 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7515E8] to-[#B720EE] hover:brightness-105 text-white shadow-[0_10px_22px_-8px_rgba(117,21,232,0.58)] active:scale-95 transition-all cursor-pointer"
          >
            {ambientPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current ml-0.5" />
            )}
          </button>
        </section>
      </div>

      {/* 6. MOOD VERSE CHECK-IN */}
      <section className="rounded-[28px] hv-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">Daily Scripture</p>
            <h2 className="mt-0.5 font-display text-lg sm:text-xl font-bold text-[#171321] dark:text-white">
              A verse for how you feel today
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSaveVerse(moodEntry.reference)}
              aria-pressed={isVerseSaved}
              aria-label={isVerseSaved ? 'Remove saved verse' : 'Save verse'}
              className={`inline-flex items-center gap-1.5 rounded-full min-h-[38px] px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                isVerseSaved
                  ? 'bg-[#7515E8] text-white'
                  : 'bg-[#F5EEFF] dark:bg-white/8 text-[#4B168D] dark:text-[#D8B4FE] hover:bg-[#EADBFB]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isVerseSaved ? 'fill-current' : ''}`} />
              {isVerseSaved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => onShareVerse(moodEntry.reference, moodEntry.texts[profile.tier])}
              aria-label="Share verse"
              className="inline-flex items-center gap-1.5 rounded-full min-h-[38px] bg-[#FAF6FD] dark:bg-white/8 border border-[#EEE5F2] dark:border-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#171321] dark:text-[#F8F4FF] hover:bg-[#F5EEFF] transition-colors cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-2" role="group" aria-label="Daily mood check-in">
          {MOOD_VERSES.map((m) => {
            const active = selectedMood === m.mood;
            return (
              <button
                key={m.mood}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedMood(m.mood)}
                className={`rounded-full px-4 py-1.5 min-h-[36px] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white shadow-sm'
                    : 'bg-[#F7F2FA] dark:bg-white/6 text-[#6B617A] dark:text-[#C8BCDC] hover:bg-[#EFE5F8] dark:hover:bg-white/12'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 pt-4 border-t border-[#EEE5F2] dark:border-white/10">
          <blockquote className="font-scripture italic text-base sm:text-lg leading-relaxed text-[#171321] dark:text-[#F8F4FF]">
            “{moodEntry.texts[profile.tier]}”
          </blockquote>
          <p className="mt-2.5 text-xs font-bold text-[#7515E8] dark:text-[#C79BFF]">
            {moodEntry.reference} · {tierMeta.translation}
          </p>
        </div>
      </section>

      {/* 7. BIBLE WORLD EXPLORER + FRIEND INVITE */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {onOpenBibleSection && (
          <>
            <button
              type="button"
              onClick={() => onOpenBibleSection('plans')}
              className="rounded-[22px] hv-card p-4 flex items-center justify-between gap-2 text-left hover:border-[#7515E8]/45 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <CalendarDays className="h-5 w-5 text-[#7515E8] dark:text-[#C79BFF] mb-1.5" />
                <p className="font-display text-sm font-bold text-[#171321] dark:text-white truncate">
                  Reading Plans
                </p>
                <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] truncate">
                  {STUDENT_READING_PLANS.length} multi-day guides
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#7515E8] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onOpenBibleSection('stories')}
              className="rounded-[22px] hv-card p-4 flex items-center justify-between gap-2 text-left hover:border-[#D62BEA]/45 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <BookMarked className="h-5 w-5 text-[#D62BEA] dark:text-[#F0ABFC] mb-1.5" />
                <p className="font-display text-sm font-bold text-[#171321] dark:text-white truncate">
                  Story Theatre
                </p>
                <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] truncate">
                  {ALL_BIBLE_STORIES.length} stories + audio
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#D62BEA] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onOpenBibleSection('memory')}
              className="rounded-[22px] hv-card p-4 flex items-center justify-between gap-2 text-left hover:border-[#10B981]/45 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <Brain className="h-5 w-5 text-[#059669] dark:text-[#6EE7B7] mb-1.5" />
                <p className="font-display text-sm font-bold text-[#171321] dark:text-white truncate">
                  Memory Lab
                </p>
                <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] truncate">
                  {profile.memorizedVerses?.length ?? 0}/{MEMORY_VERSES.length} verses
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#10B981] shrink-0" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onOpenInviteModal}
          className="rounded-[22px] hv-card p-4 flex items-center justify-between gap-2 text-left hover:border-[#FF8A32]/55 transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <Users className="h-5 w-5 text-[#FF8A32] mb-1.5" />
            <p className="font-display text-sm font-bold text-[#171321] dark:text-white truncate">
              Play With Friends
            </p>
            <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] truncate">
              6-char duel invite
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-[#FF8A32] shrink-0" />
        </button>
      </div>
    </div>
  );
}
