import type { DailyRhythm, StudentTier, UserProfile } from '../types/holyVibe';

export const RHYTHM_REWARDS: Record<keyof DailyRhythm, { xp: number; talents: number; minutes: number; label: string; subtitle: string }> = {
  read: {
    xp: 25,
    talents: 15,
    minutes: 2,
    label: 'Read Scripture',
    subtitle: 'Reflect on a short passage',
  },
  pray: {
    xp: 20,
    talents: 15,
    minutes: 2,
    label: 'Pause & Pray',
    subtitle: 'Bring today before God',
  },
  play: {
    xp: 35,
    talents: 25,
    minutes: 3,
    label: 'Play Trivia',
    subtitle: 'Test your Bible mastery',
  },
};

export const FULL_RHYTHM_BONUS = { xp: 40, talents: 30 };

export const VALID_TIERS: readonly StudentTier[] = ['explorer', 'trailblazer', 'scholar'];

export const MAX_DISPLAY_NAME_LENGTH = 40;
export const MAX_PRAYER_LENGTH = 400;

export function getTodayIsoDate(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function calculateLevelInfo(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  rankTitle: string;
} {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
  // Smooth RPG curve: 100 XP for Level 1 -> 2, +50 per subsequent level
  let level = 1;
  let remaining = safeXp;
  let needed = 100;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = 100 + (level - 1) * 50;
  }

  const progressPercent = Math.min(100, Math.round((remaining / needed) * 100));

  let rankTitle = 'Seeker';
  if (level >= 15) rankTitle = 'Beacon';
  else if (level >= 10) rankTitle = 'Steward';
  else if (level >= 6) rankTitle = 'Disciple';
  else if (level >= 3) rankTitle = 'Pilgrim';

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPercent,
    rankTitle,
  };
}

export function getRhythmProgress(rhythm: DailyRhythm): {
  completedCount: number;
  totalCount: number;
  percent: number;
  allComplete: boolean;
} {
  const steps = [rhythm.read, rhythm.pray, rhythm.play];
  const completedCount = steps.filter(Boolean).length;
  const totalCount = steps.length;
  return {
    completedCount,
    totalCount,
    percent: Math.round((completedCount / totalCount) * 100),
    allComplete: completedCount === totalCount,
  };
}

export function applyRhythmCompletion(
  profile: UserProfile,
  step: keyof DailyRhythm,
  todayIso: string = getTodayIsoDate()
): { updated: UserProfile; awardedXp: number; awardedTalents: number; completedAllNow: boolean } {
  const normalizedRhythm: DailyRhythm =
    profile.dailyRhythmDate === todayIso
      ? { ...profile.dailyRhythm }
      : { read: false, pray: false, play: false };

  if (normalizedRhythm[step]) {
    // Already completed today — no double reward
    return {
      updated: { ...profile, dailyRhythm: normalizedRhythm, dailyRhythmDate: todayIso },
      awardedXp: 0,
      awardedTalents: 0,
      completedAllNow: false,
    };
  }

  const wasAllDone = normalizedRhythm.read && normalizedRhythm.pray && normalizedRhythm.play;
  normalizedRhythm[step] = true;
  const isNowAllDone = normalizedRhythm.read && normalizedRhythm.pray && normalizedRhythm.play;

  let awardedXp = RHYTHM_REWARDS[step].xp;
  let awardedTalents = RHYTHM_REWARDS[step].talents;
  let streakCount = profile.streakCount;
  const completedAllNow = !wasAllDone && isNowAllDone;

  if (completedAllNow) {
    awardedXp += FULL_RHYTHM_BONUS.xp;
    awardedTalents += FULL_RHYTHM_BONUS.talents;
    if (profile.dailyRhythmDate !== todayIso) {
      streakCount = Math.max(1, streakCount + 1);
    }
  }

  return {
    updated: {
      ...profile,
      dailyRhythm: normalizedRhythm,
      dailyRhythmDate: todayIso,
      xp: profile.xp + awardedXp,
      weeklyXp: (profile.weeklyXp ?? profile.xp) + awardedXp,
      talents: profile.talents + awardedTalents,
      streakCount,
      updatedAt: new Date().toISOString(),
    },
    awardedXp,
    awardedTalents,
    completedAllNow,
  };
}

export function validateDisplayName(raw: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) {
    return { valid: false, cleaned, error: 'Please enter at least 2 characters for your name.' };
  }
  if (cleaned.length > MAX_DISPLAY_NAME_LENGTH) {
    return { valid: false, cleaned, error: `Keep your name under ${MAX_DISPLAY_NAME_LENGTH} characters.` };
  }
  return { valid: true, cleaned };
}

export function validatePrayerText(raw: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = raw.trim();
  if (cleaned.length < 5) {
    return { valid: false, cleaned, error: 'Share a short sentence (at least 5 characters).' };
  }
  if (cleaned.length > MAX_PRAYER_LENGTH) {
    return { valid: false, cleaned, error: `Please keep your request under ${MAX_PRAYER_LENGTH} characters.` };
  }
  return { valid: true, cleaned };
}

export function generateRoomCode(length: number = 6, seedRandom?: () => number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = seedRandom ?? Math.random;
  let code = '';
  for (let i = 0; i < length; i += 1) {
    const idx = Math.floor(rand() * alphabet.length);
    code += alphabet[idx % alphabet.length];
  }
  return code;
}

export function createDefaultProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  const today = getTodayIsoDate();
  const safeUid = overrides.uid && /^[a-zA-Z0-9_-]+$/.test(overrides.uid)
    ? overrides.uid.slice(0, 128)
    : `guest_${Math.random().toString(36).slice(2, 10)}`;

  return {
    uid: safeUid,
    displayName: overrides.displayName?.trim().slice(0, MAX_DISPLAY_NAME_LENGTH) || 'Student Pilgrim',
    ...(overrides.email ? { email: overrides.email.trim().slice(0, 120) } : {}),
    ...(overrides.photoURL ? { photoURL: overrides.photoURL.trim().slice(0, 400) } : {}),
    avatarEmoji: overrides.avatarEmoji?.slice(0, 16) || 'flame',
    tier: overrides.tier && VALID_TIERS.includes(overrides.tier) ? overrides.tier : 'trailblazer',
    xp: typeof overrides.xp === 'number' && overrides.xp >= 0 ? Math.floor(overrides.xp) : 0,
    talents: typeof overrides.talents === 'number' && overrides.talents >= 0 ? Math.floor(overrides.talents) : 100,
    streakCount: typeof overrides.streakCount === 'number' && overrides.streakCount >= 1 ? Math.floor(overrides.streakCount) : 1,
    weeklyStreak: typeof overrides.weeklyStreak === 'number' && overrides.weeklyStreak >= 1 ? Math.floor(overrides.weeklyStreak) : 1,
    completedBooks: Array.isArray(overrides.completedBooks) ? overrides.completedBooks.slice(0, 66) : [],
    completedQuests: Array.isArray(overrides.completedQuests) ? overrides.completedQuests.slice(0, 50) : [],
    completedChapters: Array.isArray(overrides.completedChapters) ? overrides.completedChapters.slice(0, 200) : [],
    savedStories: Array.isArray(overrides.savedStories) ? overrides.savedStories.slice(0, 50) : [],
    memorizedVerses: Array.isArray(overrides.memorizedVerses) ? overrides.memorizedVerses.slice(0, 100) : [],
    dailyRhythm: overrides.dailyRhythm
      ? {
          read: Boolean(overrides.dailyRhythm.read),
          pray: Boolean(overrides.dailyRhythm.pray),
          play: Boolean(overrides.dailyRhythm.play),
        }
      : { read: false, pray: false, play: false },
    dailyRhythmDate: overrides.dailyRhythmDate || today,
    darkMode: overrides.darkMode !== undefined ? Boolean(overrides.darkMode) : false,
    streakFreezeCount:
      typeof overrides.streakFreezeCount === 'number'
        ? Math.max(0, Math.min(3, Math.floor(overrides.streakFreezeCount)))
        : 1,
    activeMultiplierUntil: overrides.activeMultiplierUntil ?? null,
    claimedQuestIdsByDate: overrides.claimedQuestIdsByDate ?? {},
    lastActiveDate: overrides.lastActiveDate || today,
    onboarded: overrides.onboarded !== undefined ? Boolean(overrides.onboarded) : false,
    authMode: overrides.authMode ?? 'guest',
    createdAt: overrides.createdAt || new Date().toISOString(),
    updatedAt: overrides.updatedAt || new Date().toISOString(),
  };
}

export function sanitizeRoomCodeInput(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function calculateTriviaReward(
  baseXp: number,
  baseTalents: number,
  isCorrect: boolean,
  comboStreak: number
): { xp: number; talents: number; nextCombo: number } {
  if (!isCorrect) {
    return { xp: 5, talents: 0, nextCombo: 0 };
  }
  const nextCombo = comboStreak + 1;
  const bonusMultiplier = nextCombo >= 3 ? 1.5 : nextCombo === 2 ? 1.25 : 1;
  return {
    xp: Math.round(baseXp * bonusMultiplier),
    talents: Math.round(baseTalents * bonusMultiplier),
    nextCombo,
  };
}
