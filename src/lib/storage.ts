import { INITIAL_PRAYERS } from '../data/content';
import type {
  PersonalPrayer,
  PrayerCategory,
  PrayerRequest,
  Squad,
  UserProfile,
} from '../types/holyVibe';
import type { HighlightRecord } from '../utils/bible';
import { getTodayIsoDate } from '../utils/progression';

const PROFILE_KEY = 'holy_vibe_user_profile_v1';
const PRAYERS_KEY = 'holy_vibe_prayer_wall_v1';
const HIGHLIGHTS_KEY = 'holy_vibe_highlights_v1';
const PERSONAL_PRAYERS_KEY = 'holy_vibe_personal_prayers_v1';
const PRAYED_IDS_KEY = 'holy_vibe_prayed_ids_v1';
const SQUADS_KEY = 'holy_vibe_squads_v1';

export function normalizePrayerCategory(raw: string): PrayerCategory {
  if (raw === 'Exams' || raw === 'Exams & Study') return 'Exams';
  if (raw === 'Family') return 'Family';
  if (raw === 'Faith' || raw === 'Gratitude') return 'Faith';
  if (raw === 'Healing' || raw === 'Peace') return 'Healing';
  if (raw === 'Guidance') return 'Guidance';
  return 'Faith';
}

export function loadLocalProfile(): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (!parsed || typeof parsed.uid !== 'string') return null;

    // Reset daily rhythm automatically if date rolled over
    const today = getTodayIsoDate();
    if (parsed.dailyRhythmDate !== today) {
      return {
        ...parsed,
        dailyRhythm: { read: false, pray: false, play: false },
        dailyRhythmDate: today,
      };
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalProfile(profile: UserProfile | null): void {
  try {
    if (!profile) {
      window.localStorage.removeItem(PROFILE_KEY);
      return;
    }
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function loadLocalPrayers(): PrayerRequest[] {
  try {
    const raw = window.localStorage.getItem(PRAYERS_KEY);
    if (!raw) return INITIAL_PRAYERS;
    const parsed = JSON.parse(raw) as PrayerRequest[];
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_PRAYERS;
    return parsed.map((p) => ({
      ...p,
      category: normalizePrayerCategory(String(p.category || '')),
      prayedCount: typeof p.prayedCount === 'number' ? p.prayedCount : p.amenCount ?? 0,
      amenCount: typeof p.amenCount === 'number' ? p.amenCount : p.prayedCount ?? 0,
      prayedBy: Array.isArray(p.prayedBy) ? p.prayedBy : [],
    }));
  } catch {
    return INITIAL_PRAYERS;
  }
}

export function saveLocalPrayers(prayers: PrayerRequest[]): void {
  try {
    window.localStorage.setItem(PRAYERS_KEY, JSON.stringify(prayers.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalPrayedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(PRAYED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveLocalPrayedIds(ids: string[]): void {
  try {
    window.localStorage.setItem(PRAYED_IDS_KEY, JSON.stringify(Array.from(new Set(ids)).slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalPersonalPrayers(): PersonalPrayer[] {
  try {
    const raw = window.localStorage.getItem(PERSONAL_PRAYERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PersonalPrayer[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => ({
      ...p,
      category: normalizePrayerCategory(String(p.category || '')),
      status: p.status === 'answered' ? 'answered' : 'praying',
    }));
  } catch {
    return [];
  }
}

export function saveLocalPersonalPrayers(items: PersonalPrayer[]): void {
  try {
    window.localStorage.setItem(PERSONAL_PRAYERS_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalSquads(): Record<string, Squad> {
  try {
    const raw = window.localStorage.getItem(SQUADS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Squad>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalSquads(squads: Record<string, Squad>): void {
  try {
    window.localStorage.setItem(SQUADS_KEY, JSON.stringify(squads));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalHighlights(): Record<string, HighlightRecord> {
  try {
    const raw = window.localStorage.getItem(HIGHLIGHTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, HighlightRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalHighlights(highlights: Record<string, HighlightRecord>): void {
  try {
    window.localStorage.setItem(HIGHLIGHTS_KEY, JSON.stringify(highlights));
  } catch {
    // Ignore storage quota errors
  }
}

const SAVED_VERSES_KEY = 'holy_vibe_saved_verses_v1';
const PRAYER_CHALLENGES_KEY = 'holy_vibe_prayer_challenges_v1';
const PRAYER_REMINDER_KEY = 'holy_vibe_prayer_reminder_v1';

export function loadSavedVerseRefs(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_VERSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSavedVerseRefs(refs: string[]): void {
  try {
    window.localStorage.setItem(SAVED_VERSES_KEY, JSON.stringify(Array.from(new Set(refs)).slice(0, 100)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPrayerChallengeProgress(): Record<string, number[]> {
  try {
    const raw = window.localStorage.getItem(PRAYER_CHALLENGES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number[]>) : {};
  } catch {
    return {};
  }
}

export function savePrayerChallengeProgress(progress: Record<string, number[]>): void {
  try {
    window.localStorage.setItem(PRAYER_CHALLENGES_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPrayerReminderEnabled(): boolean {
  try {
    return window.localStorage.getItem(PRAYER_REMINDER_KEY) === 'true';
  } catch {
    return false;
  }
}

export function savePrayerReminderEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(PRAYER_REMINDER_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

const SAVED_STORIES_KEY = 'holy_vibe_saved_stories_v1';
const MEMORIZED_VERSES_KEY = 'holy_vibe_memorized_verses_v1';
const QUIZ_HISTORY_KEY = 'holy_vibe_quiz_history_v1';
const NOTIFICATION_PREFS_KEY = 'holy_vibe_notification_prefs_v1';
const HIDDEN_PRAYER_IDS_KEY = 'holy_vibe_hidden_prayer_ids_v1';
const REWARDED_SESSIONS_KEY = 'holy_vibe_rewarded_sessions_v1';
const DAILY_INSPIRATION_DONE_KEY = 'holy_vibe_daily_inspiration_done_v1';

export function loadLocalStringList(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function saveLocalStringList(key: string, items: string[], limit = 200): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(new Set(items)).slice(0, limit)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedStories(): string[] {
  return loadLocalStringList(SAVED_STORIES_KEY);
}

export function saveSavedStories(ids: string[]): void {
  saveLocalStringList(SAVED_STORIES_KEY, ids, 50);
}

export function loadMemorizedVerses(): string[] {
  return loadLocalStringList(MEMORIZED_VERSES_KEY);
}

export function saveMemorizedVerses(ids: string[]): void {
  saveLocalStringList(MEMORIZED_VERSES_KEY, ids, 100);
}

export function loadHiddenPrayerIds(): string[] {
  return loadLocalStringList(HIDDEN_PRAYER_IDS_KEY);
}

export function saveHiddenPrayerIds(ids: string[]): void {
  saveLocalStringList(HIDDEN_PRAYER_IDS_KEY, ids, 200);
}

export function loadRewardedSessionIds(): string[] {
  return loadLocalStringList(REWARDED_SESSIONS_KEY);
}

export function saveRewardedSessionIds(ids: string[]): void {
  saveLocalStringList(REWARDED_SESSIONS_KEY, ids, 250);
}

export function loadDailyInspirationDoneDate(): string {
  try {
    return window.localStorage.getItem(DAILY_INSPIRATION_DONE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveDailyInspirationDoneDate(isoDate: string): void {
  try {
    window.localStorage.setItem(DAILY_INSPIRATION_DONE_KEY, isoDate);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadQuizHistory<T>(): T[] {
  try {
    const raw = window.localStorage.getItem(QUIZ_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function saveQuizHistory<T>(history: T[]): void {
  try {
    window.localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(history.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadNotificationPrefs<T>(): T | null {
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveNotificationPrefs<T>(prefs: T): void {
  try {
    window.localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

const COMPLETED_STORIES_KEY = 'holy_vibe_completed_stories_v1';
const EXPLORED_BOOKS_KEY = 'holy_vibe_explored_books_v1';
const BOOKMARKED_DEVOTIONALS_KEY = 'holy_vibe_bookmarked_devotionals_v1';
const COMPLETED_DEVOTIONALS_KEY = 'holy_vibe_completed_devotionals_v1';
const DEVOTIONAL_JOURNAL_KEY = 'holy_vibe_devotional_journal_v1';
const MEMORY_REVIEWS_KEY = 'holy_vibe_memory_reviews_v1';
const MEMORY_DAILY_GOAL_KEY = 'holy_vibe_memory_daily_goal_v1';
const PRAYER_REFLECTIONS_KEY = 'holy_vibe_prayer_reflections_v1';
const LIVING_ACTIONS_KEY = 'holy_vibe_living_actions_v1';
const DAILY_GOALS_KEY = 'holy_vibe_daily_goals_v1';

export function loadLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveLocalJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export const loadCompletedStories = (): string[] => loadLocalStringList(COMPLETED_STORIES_KEY);
export const saveCompletedStories = (ids: string[]): void => saveLocalStringList(COMPLETED_STORIES_KEY, ids, 100);

export const loadExploredBooks = (): string[] => loadLocalStringList(EXPLORED_BOOKS_KEY);
export const saveExploredBooks = (ids: string[]): void => saveLocalStringList(EXPLORED_BOOKS_KEY, ids, 66);

export const loadBookmarkedDevotionals = (): string[] => loadLocalStringList(BOOKMARKED_DEVOTIONALS_KEY);
export const saveBookmarkedDevotionals = (ids: string[]): void => saveLocalStringList(BOOKMARKED_DEVOTIONALS_KEY, ids, 100);

export const loadCompletedDevotionals = (): string[] => loadLocalStringList(COMPLETED_DEVOTIONALS_KEY);
export const saveCompletedDevotionals = (ids: string[]): void => saveLocalStringList(COMPLETED_DEVOTIONALS_KEY, ids, 200);

export const loadDevotionalJournal = <T>(): Record<string, T> => loadLocalJson<Record<string, T>>(DEVOTIONAL_JOURNAL_KEY, {});
export const saveDevotionalJournal = <T>(entries: Record<string, T>): void => saveLocalJson(DEVOTIONAL_JOURNAL_KEY, entries);

export const loadMemoryReviews = <T>(): Record<string, T> => loadLocalJson<Record<string, T>>(MEMORY_REVIEWS_KEY, {});
export const saveMemoryReviews = <T>(reviews: Record<string, T>): void => saveLocalJson(MEMORY_REVIEWS_KEY, reviews);

export const loadMemoryDailyGoal = (): number => {
  const val = loadLocalJson<number>(MEMORY_DAILY_GOAL_KEY, 2);
  return typeof val === 'number' && val >= 1 && val <= 10 ? val : 2;
};
export const saveMemoryDailyGoal = (goal: number): void => saveLocalJson(MEMORY_DAILY_GOAL_KEY, Math.min(10, Math.max(1, Math.round(goal))));

export const loadPrayerReflections = <T>(): T[] => loadLocalJson<T[]>(PRAYER_REFLECTIONS_KEY, []);
export const savePrayerReflections = <T>(items: T[]): void => saveLocalJson(PRAYER_REFLECTIONS_KEY, items.slice(0, 100));

export const loadCompletedLivingActions = (): string[] => loadLocalStringList(LIVING_ACTIONS_KEY);
export const saveCompletedLivingActions = (ids: string[]): void => saveLocalStringList(LIVING_ACTIONS_KEY, ids, 100);

export const loadDailyGoals = <T>(fallback: T): T => loadLocalJson<T>(DAILY_GOALS_KEY, fallback);
export const saveDailyGoals = <T>(goals: T): void => saveLocalJson(DAILY_GOALS_KEY, goals);
