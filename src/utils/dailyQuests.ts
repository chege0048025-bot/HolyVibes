import type { UserProfile } from '../types/holyVibe.ts';
import { getTodayIsoDate } from './progression.ts';

export const STREAK_FREEZE_COST = 60;
export const MAX_STREAK_FREEZES = 3;
export const XP_BOOST_COST = 75;
export const XP_BOOST_DURATION_HOURS = 24;

export type DailyQuestCategory = 'read' | 'pray' | 'play' | 'grow';

export interface DailyQuestDefinition {
  id: string;
  title: string;
  description: string;
  category: DailyQuestCategory;
  target: number;
  xpReward: number;
  talentReward: number;
  ctaLabel: string;
}

export interface DailyQuestSnapshotInput {
  profile: UserProfile;
  todayIso?: string;
  personalPrayerCount?: number;
  completedStoryCount?: number;
  completedDevotionalCount?: number;
  readingPlanDaysToday?: number;
  quizAttemptsToday?: number;
  savedVersesCount?: number;
  dailyInspirationDone?: boolean;
}

export interface DailyQuestState extends DailyQuestDefinition {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

const READ_QUESTS: Omit<DailyQuestDefinition, 'category'>[] = [
  {
    id: 'q-read-scripture',
    title: 'Word Anchored',
    description: 'Complete your daily Scripture reading step.',
    target: 1,
    xpReward: 40,
    talentReward: 20,
    ctaLabel: 'Open Bible',
  },
  {
    id: 'q-read-story',
    title: 'Story Explorer',
    description: 'Read a Bible chapter, devotional, or story today.',
    target: 1,
    xpReward: 40,
    talentReward: 20,
    ctaLabel: 'Read Now',
  },
];

const PRAY_QUESTS: Omit<DailyQuestDefinition, 'category'>[] = [
  {
    id: 'q-pray-pause',
    title: 'Quiet Sanctuary',
    description: 'Complete a daily prayer or breathing session.',
    target: 1,
    xpReward: 35,
    talentReward: 20,
    ctaLabel: 'Pray Now',
  },
  {
    id: 'q-pray-intercede',
    title: 'Heart of Stillness',
    description: 'Spend a calm moment in the Prayer Room.',
    target: 1,
    xpReward: 35,
    talentReward: 20,
    ctaLabel: 'Open Room',
  },
];

const PLAY_QUESTS: Omit<DailyQuestDefinition, 'category'>[] = [
  {
    id: 'q-play-arena',
    title: 'Arena Challenger',
    description: 'Play one Bible trivia round or mini-quiz today.',
    target: 1,
    xpReward: 50,
    talentReward: 25,
    ctaLabel: 'Play Quiz',
  },
  {
    id: 'q-play-master',
    title: 'Sharp Mind',
    description: 'Test your recall with a trivia duel or solo run.',
    target: 1,
    xpReward: 50,
    talentReward: 25,
    ctaLabel: 'Enter Arena',
  },
];

const GROW_QUESTS: Omit<DailyQuestDefinition, 'category'>[] = [
  {
    id: 'q-grow-memory',
    title: 'Verse Keeper',
    description: 'Save a verse, memorize one, or open Daily Inspiration.',
    target: 1,
    xpReward: 45,
    talentReward: 25,
    ctaLabel: 'Grow',
  },
  {
    id: 'q-grow-devotion',
    title: 'Daily Spark',
    description: 'Finish Daily Inspiration or reflect in your devotional.',
    target: 1,
    xpReward: 45,
    talentReward: 25,
    ctaLabel: 'Reflect',
  },
];

function dateHash(dateIso: string): number {
  let h = 0;
  for (let i = 0; i < dateIso.length; i += 1) {
    h = (h * 31 + dateIso.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getDailyQuestsForDate(dateIso: string = getTodayIsoDate()): DailyQuestDefinition[] {
  const seed = dateHash(dateIso);
  return [
    { ...READ_QUESTS[seed % READ_QUESTS.length], category: 'read' },
    { ...PRAY_QUESTS[(seed >> 1) % PRAY_QUESTS.length], category: 'pray' },
    { ...PLAY_QUESTS[(seed >> 2) % PLAY_QUESTS.length], category: 'play' },
    { ...GROW_QUESTS[(seed >> 3) % GROW_QUESTS.length], category: 'grow' },
  ];
}

export function evaluateDailyQuests(input: DailyQuestSnapshotInput): DailyQuestState[] {
  const todayIso = input.todayIso ?? getTodayIsoDate();
  const defs = getDailyQuestsForDate(todayIso);
  const claimedToday = new Set(input.profile.claimedQuestIdsByDate?.[todayIso] ?? []);
  const isTodayRhythm = input.profile.dailyRhythmDate === todayIso;
  const rhythm = isTodayRhythm
    ? input.profile.dailyRhythm
    : { read: false, pray: false, play: false };

  return defs.map((quest) => {
    let progress = 0;
    if (quest.category === 'read') {
      const done =
        rhythm.read ||
        (input.readingPlanDaysToday ?? 0) > 0 ||
        (input.completedDevotionalCount ?? 0) > 0 && quest.id === 'q-read-story' ||
        (input.completedStoryCount ?? 0) > 0 && quest.id === 'q-read-story';
      progress = done ? 1 : 0;
    } else if (quest.category === 'pray') {
      progress = rhythm.pray ? 1 : 0;
    } else if (quest.category === 'play') {
      progress = rhythm.play || (input.quizAttemptsToday ?? 0) > 0 ? 1 : 0;
    } else if (quest.category === 'grow') {
      const done = Boolean(
        input.dailyInspirationDone ||
          (input.profile.memorizedVerses?.length ?? 0) > 0 ||
          (input.savedVersesCount ?? 0) > 0 ||
          (input.completedDevotionalCount ?? 0) > 0
      );
      progress = done ? 1 : 0;
    }

    const completed = progress >= quest.target;
    return {
      ...quest,
      progress: Math.min(quest.target, progress),
      completed,
      claimed: claimedToday.has(quest.id),
    };
  });
}

export function getXpMultiplierStatus(
  profile: UserProfile,
  nowMs: number = Date.now()
): { active: boolean; factor: 1 | 2; minutesLeft: number } {
  const untilRaw = profile.activeMultiplierUntil;
  if (!untilRaw) return { active: false, factor: 1, minutesLeft: 0 };
  const untilMs = Date.parse(untilRaw);
  if (!Number.isFinite(untilMs) || untilMs <= nowMs) {
    return { active: false, factor: 1, minutesLeft: 0 };
  }
  const minutesLeft = Math.max(1, Math.ceil((untilMs - nowMs) / 60000));
  return { active: true, factor: 2, minutesLeft };
}

export function formatMinutesRemaining(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function applyXpBoostToReward(
  baseXp: number,
  profile: UserProfile,
  nowMs: number = Date.now()
): { finalXp: number; factor: 1 | 2 } {
  const status = getXpMultiplierStatus(profile, nowMs);
  const safeBase = Math.max(0, Math.round(baseXp));
  return {
    finalXp: safeBase * status.factor,
    factor: status.factor,
  };
}

export function getStreakFreezeCount(profile: UserProfile): number {
  if (typeof profile.streakFreezeCount !== 'number' || !Number.isFinite(profile.streakFreezeCount)) {
    return 1; // Every student starts with 1 complimentary Streak Freeze shield
  }
  return Math.max(0, Math.min(MAX_STREAK_FREEZES, Math.floor(profile.streakFreezeCount)));
}

export function claimDailyQuestReward(
  profile: UserProfile,
  quest: DailyQuestState,
  todayIso: string = getTodayIsoDate(),
  nowMs: number = Date.now()
): {
  updated: UserProfile;
  awardedXp: number;
  awardedTalents: number;
  bonusBoostUnlocked: boolean;
} {
  const existingMap = profile.claimedQuestIdsByDate ?? {};
  const claimedToday = existingMap[todayIso] ?? [];
  if (!quest.completed || claimedToday.includes(quest.id)) {
    return { updated: profile, awardedXp: 0, awardedTalents: 0, bonusBoostUnlocked: false };
  }

  const { finalXp } = applyXpBoostToReward(quest.xpReward, profile, nowMs);
  const nextClaimedToday = [...claimedToday, quest.id];

  // Keep only the last 14 dates to keep localStorage compact
  const trimmedMap: Record<string, string[]> = {};
  Object.keys(existingMap)
    .sort()
    .slice(-13)
    .forEach((k) => {
      trimmedMap[k] = existingMap[k];
    });
  trimmedMap[todayIso] = nextClaimedToday;

  // Completing all 4 quests unlocks a free 24h 2x XP boost!
  const allQuestsCount = getDailyQuestsForDate(todayIso).length;
  let nextMultiplierUntil = profile.activeMultiplierUntil ?? null;
  let bonusBoostUnlocked = false;
  if (nextClaimedToday.length >= allQuestsCount) {
    const boostEnd = new Date(nowMs + XP_BOOST_DURATION_HOURS * 3600 * 1000).toISOString();
    nextMultiplierUntil = boostEnd;
    bonusBoostUnlocked = true;
  }

  return {
    updated: {
      ...profile,
      xp: profile.xp + finalXp,
      weeklyXp: (profile.weeklyXp ?? profile.xp) + finalXp,
      talents: profile.talents + quest.talentReward,
      claimedQuestIdsByDate: trimmedMap,
      activeMultiplierUntil: nextMultiplierUntil,
      updatedAt: new Date(nowMs).toISOString(),
    },
    awardedXp: finalXp,
    awardedTalents: quest.talentReward,
    bonusBoostUnlocked,
  };
}

export function purchaseStreakFreeze(
  profile: UserProfile
): { ok: boolean; updated: UserProfile; reason?: string } {
  const current = getStreakFreezeCount(profile);
  if (current >= MAX_STREAK_FREEZES) {
    return { ok: false, updated: profile, reason: `You already hold the maximum ${MAX_STREAK_FREEZES} shields.` };
  }
  if (profile.talents < STREAK_FREEZE_COST) {
    return { ok: false, updated: profile, reason: `Need ${STREAK_FREEZE_COST} Talents for a Streak Freeze.` };
  }
  return {
    ok: true,
    updated: {
      ...profile,
      talents: profile.talents - STREAK_FREEZE_COST,
      streakFreezeCount: current + 1,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function purchaseXpBoost(
  profile: UserProfile,
  nowMs: number = Date.now()
): { ok: boolean; updated: UserProfile; reason?: string } {
  if (profile.talents < XP_BOOST_COST) {
    return { ok: false, updated: profile, reason: `Need ${XP_BOOST_COST} Talents for a 2× XP Boost.` };
  }
  const currentUntil = profile.activeMultiplierUntil ? Date.parse(profile.activeMultiplierUntil) : 0;
  const startFrom = Number.isFinite(currentUntil) && currentUntil > nowMs ? currentUntil : nowMs;
  const nextUntil = new Date(startFrom + XP_BOOST_DURATION_HOURS * 3600 * 1000).toISOString();
  return {
    ok: true,
    updated: {
      ...profile,
      talents: profile.talents - XP_BOOST_COST,
      activeMultiplierUntil: nextUntil,
      updatedAt: new Date(nowMs).toISOString(),
    },
  };
}

function diffUtcDays(earlierIso: string, laterIso: string): number {
  const a = Date.parse(`${earlierIso}T00:00:00Z`);
  const b = Date.parse(`${laterIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / (24 * 3600 * 1000));
}

/**
 * Evaluates whether a returning student's streak should be protected by a Streak Freeze shield.
 * - Gap <= 1 day: streak intact.
 * - Gap === 2 days (missed 1 calendar day) and shield available: auto-consumes 1 shield, keeps streak!
 * - Gap >= 2 days with no shield: gracefully resets streak to 1.
 */
export function evaluateStreakProtection(
  profile: UserProfile,
  todayIso: string = getTodayIsoDate()
): { updated: UserProfile; freezeUsed: boolean; streakReset: boolean } {
  const last = profile.lastActiveDate || profile.dailyRhythmDate;
  if (!last || last === todayIso) {
    return {
      updated: profile.lastActiveDate === todayIso ? profile : { ...profile, lastActiveDate: todayIso },
      freezeUsed: false,
      streakReset: false,
    };
  }

  const gap = diffUtcDays(last, todayIso);
  if (gap <= 1) {
    return {
      updated: { ...profile, lastActiveDate: todayIso },
      freezeUsed: false,
      streakReset: false,
    };
  }

  const shields = getStreakFreezeCount(profile);
  if (gap === 2 && shields > 0) {
    return {
      updated: {
        ...profile,
        streakFreezeCount: shields - 1,
        lastActiveDate: todayIso,
        updatedAt: new Date().toISOString(),
      },
      freezeUsed: true,
      streakReset: false,
    };
  }

  return {
    updated: {
      ...profile,
      streakCount: 1,
      lastActiveDate: todayIso,
      updatedAt: new Date().toISOString(),
    },
    freezeUsed: false,
    streakReset: true,
  };
}
