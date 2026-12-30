import type {
  MultiplayerRoom,
  RoomConfig,
  RoomDifficulty,
  RoomEmoji,
  RoomPlayer,
  RoomSpeed,
  StudentTier,
} from '../types/holyVibe';

export const MULTIPLAYER_TOPICS: string[] = [
  'All Bible',
  'Old Testament',
  'New Testament',
  'Genesis',
  'Psalms & Proverbs',
  'The 4 Gospels',
  'Acts & Epistles',
  'Heroes of Faith',
  'Modern Christian Dilemmas',
];

export const ROOM_EMOJIS: RoomEmoji[] = ['🙏', '🔥', '⚔️', '👋'];

export const DIFFICULTY_OPTIONS: { id: RoomDifficulty; label: string; subtitle: string }[] = [
  { id: 'explorer', label: 'Explorer (Kids)', subtitle: 'Clear NIrV style' },
  { id: 'trailblazer', label: 'Trailblazer (Teens)', subtitle: 'Balanced NLT style' },
  { id: 'scholar', label: 'Scholar (University)', subtitle: 'Deep ESV style' },
  { id: 'adaptive', label: 'Adaptive (Mixed)', subtitle: 'Mixes all tiers' },
];

export const SPEED_OPTIONS: { value: RoomSpeed; label: string; tag: string }[] = [
  { value: 10, label: '10s', tag: 'Blitz' },
  { value: 20, label: '20s', tag: 'Standard' },
  { value: 30, label: '30s', tag: 'Study' },
];

export const MAX_DUEL_PLAYERS = 2;
export const MAX_GROUP_PLAYERS = 30;
export const COUNTDOWN_MS = 3000;
export const REVEAL_MS = 4000;
export const MATCHMAKING_BOT_DELAY_SECONDS = 15;
export const SELAH_BOT_UID = 'selah-bot';

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{4,8}$/.test(code);
}

export function pickUniqueRoomCode(
  existingCodes: Iterable<string>,
  rng: () => number = Math.random
): string {
  const taken = new Set<string>();
  for (const c of existingCodes) taken.add(c.toUpperCase());

  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[Math.floor(rng() * alphabet.length) % alphabet.length];
    }
    if (!taken.has(code)) return code;
  }
  return `HV${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

export function buildInviteUrl(origin: string, roomCode: string): string {
  const safeOrigin = origin.replace(/\/+$/, '');
  const cleanCode = normalizeRoomCode(roomCode);
  return `${safeOrigin}?room=${encodeURIComponent(cleanCode)}`;
}

export function extractRoomCodeFromSearch(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('room');
    if (!raw) return null;
    const cleaned = normalizeRoomCode(raw);
    return cleaned.length >= 4 ? cleaned : null;
  } catch {
    return null;
  }
}

export function canHostStartRoom(room: Pick<MultiplayerRoom, 'mode' | 'status'>, playerCount: number): boolean {
  if (room.status !== 'waiting') return false;
  if (room.mode === 'group') return playerCount >= 1;
  return playerCount >= 2;
}

export function resolveDifficultyToTier(difficulty: RoomDifficulty): StudentTier {
  if (difficulty === 'explorer' || difficulty === 'trailblazer' || difficulty === 'scholar') {
    return difficulty;
  }
  return 'trailblazer';
}

export function validateRoomConfig(raw: Partial<RoomConfig>): RoomConfig {
  const mode = raw.mode === 'group' ? 'group' : 'duel';
  const topic =
    raw.topic && MULTIPLAYER_TOPICS.includes(raw.topic) ? raw.topic : 'All Bible';
  const difficulty: RoomDifficulty =
    raw.difficulty && ['explorer', 'trailblazer', 'scholar', 'adaptive'].includes(raw.difficulty)
      ? raw.difficulty
      : 'trailblazer';
  const questionCount: 5 | 10 | 15 =
    raw.questionCount === 10 || raw.questionCount === 15 ? raw.questionCount : 5;
  const timePerQuestion: RoomSpeed =
    raw.timePerQuestion === 10 || raw.timePerQuestion === 30 ? raw.timePerQuestion : 20;

  return { mode, topic, difficulty, questionCount, timePerQuestion };
}

export function isAllowedEmoji(val: unknown): val is RoomEmoji {
  return typeof val === 'string' && (ROOM_EMOJIS as string[]).includes(val);
}

/**
 * Awards 100 base points + up to 50 speed bonus points for correct answers.
 */
export function calculateBattlePoints(params: {
  isCorrect: boolean;
  answerMs: number;
  timeLimitSeconds: number;
}): { basePoints: number; speedBonus: number; totalPoints: number } {
  if (!params.isCorrect) {
    return { basePoints: 0, speedBonus: 0, totalPoints: 0 };
  }
  const limitMs = Math.max(1000, params.timeLimitSeconds * 1000);
  const clampedMs = Math.max(0, Math.min(limitMs, params.answerMs));
  const speedRatio = 1 - clampedMs / limitMs;
  const speedBonus = Math.round(50 * speedRatio);
  return {
    basePoints: 100,
    speedBonus,
    totalPoints: 100 + speedBonus,
  };
}

/**
 * Sorts players descending by score, then descending by correctCount, then ascending by average answer time.
 */
export function rankPlayersByScore(players: RoomPlayer[]): RoomPlayer[] {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    const avgA = a.answeredCount > 0 ? a.totalAnswerMs / a.answeredCount : Number.MAX_SAFE_INTEGER;
    const avgB = b.answeredCount > 0 ? b.totalAnswerMs / b.answeredCount : Number.MAX_SAFE_INTEGER;
    return avgA - avgB;
  });
}

export function calculateAccuracyPercent(correctCount: number, totalQuestions: number): number {
  if (totalQuestions <= 0) return 0;
  return Math.round((Math.max(0, correctCount) / totalQuestions) * 100);
}

export function formatAverageSpeedSeconds(totalAnswerMs: number, answeredCount: number): string {
  if (answeredCount <= 0) return '—';
  return `${(totalAnswerMs / answeredCount / 1000).toFixed(1)}s`;
}

/**
 * Computes podium XP and Talents rewards based on placement (1-indexed) and score.
 */
export function calculatePodiumRewards(rank: number, score: number, correctCount: number): {
  xp: number;
  talents: number;
} {
  const scoreBonusXp = Math.round(Math.max(0, score) / 15);
  const baseXp = 30 + correctCount * 10 + scoreBonusXp;
  if (rank === 1) {
    return { xp: baseXp + 60, talents: 65 };
  }
  if (rank === 2) {
    return { xp: baseXp + 35, talents: 40 };
  }
  if (rank === 3) {
    return { xp: baseXp + 20, talents: 30 };
  }
  return { xp: baseXp + 10, talents: 20 };
}

export function findFastestCorrectPlayer(
  players: RoomPlayer[],
  questionIndex: number
): { uid: string; displayName: string; answerMs: number } | null {
  let fastest: { uid: string; displayName: string; answerMs: number } | null = null;
  for (const p of players) {
    if (
      p.lastAnsweredIndex === questionIndex &&
      p.lastAnswerCorrect === true &&
      typeof p.lastAnswerMs === 'number'
    ) {
      if (!fastest || p.lastAnswerMs < fastest.answerMs) {
        fastest = { uid: p.uid, displayName: p.displayName, answerMs: p.lastAnswerMs };
      }
    }
  }
  return fastest;
}

export function createInitialPlayerBattleStats(): Pick<
  RoomPlayer,
  | 'score'
  | 'correctCount'
  | 'answeredCount'
  | 'totalAnswerMs'
  | 'lastAnsweredIndex'
  | 'lastAnswerChoice'
  | 'lastAnswerCorrect'
  | 'lastAnswerMs'
  | 'lastPointsAwarded'
  | 'currentStreak'
  | 'bestStreak'
> {
  return {
    score: 0,
    correctCount: 0,
    answeredCount: 0,
    totalAnswerMs: 0,
    lastAnsweredIndex: -1,
    lastAnswerChoice: null,
    lastAnswerCorrect: null,
    lastAnswerMs: null,
    lastPointsAwarded: 0,
    currentStreak: 0,
    bestStreak: 0,
  };
}
