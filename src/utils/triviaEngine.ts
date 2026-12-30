import { FALLBACK_TRIVIA_BANK, QUEST_REGIONS } from '../data/triviaBank.ts';
import type { ArenaQuestion, PowerUpType, StudentTier } from '../types/holyVibe';

export const QUESTION_TIMER_SECONDS = 20;

export interface PowerUpMeta {
  id: PowerUpType;
  label: string;
  shortDesc: string;
  talentCost: number;
}

export const POWER_UPS: PowerUpMeta[] = [
  {
    id: 'wisdom_scroll',
    label: 'Wisdom Scroll',
    shortDesc: 'Removes 2 wrong answers',
    talentCost: 25,
  },
  {
    id: 'shield_of_faith',
    label: 'Shield of Faith',
    shortDesc: 'Protects streak on a miss',
    talentCost: 30,
  },
  {
    id: 'double_talents',
    label: 'Double Talents',
    shortDesc: '2x rewards this question',
    talentCost: 35,
  },
];

function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normalizeTriviaCount(count: unknown): 5 | 10 | 15 {
  const n = Number(count);
  if (n === 10) return 10;
  if (n === 15) return 15;
  return 5;
}

export function selectFallbackQuestions(
  topic: string,
  tier: StudentTier,
  count: 5 | 10 | 15,
  bank: ArenaQuestion[] = FALLBACK_TRIVIA_BANK,
  rng: () => number = Math.random
): ArenaQuestion[] {
  const cleanTopic = topic.trim().toLowerCase();
  const isFullBible = !cleanTopic || cleanTopic === 'full bible';

  const sameTierTopic = isFullBible
    ? []
    : bank.filter(
        (q) =>
          q.tier === tier &&
          (q.topic.toLowerCase().includes(cleanTopic) ||
            cleanTopic.includes(q.topic.toLowerCase()) ||
            q.scriptureRef.toLowerCase().includes(cleanTopic))
      );

  const sameTierOther = bank.filter(
    (q) => q.tier === tier && !sameTierTopic.some((t) => t.id === q.id)
  );

  const otherTiersTopic = isFullBible
    ? []
    : bank.filter(
        (q) =>
          q.tier !== tier &&
          !sameTierTopic.some((t) => t.id === q.id) &&
          (q.topic.toLowerCase().includes(cleanTopic) ||
            cleanTopic.includes(q.topic.toLowerCase()))
      );

  const rest = bank.filter(
    (q) =>
      !sameTierTopic.some((t) => t.id === q.id) &&
      !sameTierOther.some((t) => t.id === q.id) &&
      !otherTiersTopic.some((t) => t.id === q.id)
  );

  const ordered = [
    ...shuffleArray(sameTierTopic, rng),
    ...shuffleArray(sameTierOther, rng),
    ...shuffleArray(otherTiersTopic, rng),
    ...shuffleArray(rest, rng),
  ];

  const picked: ArenaQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = ordered[i % ordered.length];
    picked.push({
      ...base,
      id: `${base.id}-${i}`,
    });
  }
  return picked;
}

export function getWisdomScrollEliminations(
  correctIndex: number,
  totalOptions: number = 4,
  rng: () => number = Math.random
): number[] {
  const wrongIndices: number[] = [];
  for (let i = 0; i < totalOptions; i += 1) {
    if (i !== correctIndex) wrongIndices.push(i);
  }
  return shuffleArray(wrongIndices, rng).slice(0, 2);
}

export interface AnswerResolution {
  isCorrect: boolean;
  xpEarned: number;
  talentsEarned: number;
  nextStreak: number;
  shieldConsumed: boolean;
  doubleApplied: boolean;
}

export function resolveTriviaAnswer(params: {
  selectedIndex: number | null; // null = timeout
  correctIndex: number;
  baseXp: number;
  baseTalents: number;
  currentStreak: number;
  shieldActive: boolean;
  doubleActive: boolean;
  timeRemainingSeconds: number;
}): AnswerResolution {
  const isCorrect =
    params.selectedIndex !== null && params.selectedIndex === params.correctIndex;

  if (isCorrect) {
    const nextStreak = params.currentStreak + 1;
    const streakMultiplier = nextStreak >= 4 ? 1.5 : nextStreak >= 2 ? 1.25 : 1;
    const speedBonus = params.timeRemainingSeconds >= 12 ? 5 : 0;
    const doubleFactor = params.doubleActive ? 2 : 1;

    return {
      isCorrect: true,
      xpEarned: Math.round((params.baseXp * streakMultiplier + speedBonus) * doubleFactor),
      talentsEarned: Math.round(params.baseTalents * streakMultiplier * doubleFactor),
      nextStreak,
      shieldConsumed: false,
      doubleApplied: params.doubleActive,
    };
  }

  // Wrong answer or timeout
  if (params.shieldActive) {
    return {
      isCorrect: false,
      xpEarned: 5,
      talentsEarned: 0,
      nextStreak: params.currentStreak, // Shield protects combo streak!
      shieldConsumed: true,
      doubleApplied: false,
    };
  }

  return {
    isCorrect: false,
    xpEarned: 5,
    talentsEarned: 0,
    nextStreak: 0,
    shieldConsumed: false,
    doubleApplied: false,
  };
}

export function isRegionUnlocked(regionIndex: number, completedQuestIds: string[] = []): boolean {
  if (regionIndex <= 0) return true;
  const previous = QUEST_REGIONS[regionIndex - 1];
  if (!previous) return false;
  return completedQuestIds.includes(previous.id);
}

export function getNextUnlockedRegion(
  completedRegionId: string,
  completedQuestIds: string[]
): { id: string; title: string } | null {
  const idx = QUEST_REGIONS.findIndex((r) => r.id === completedRegionId);
  if (idx < 0 || idx + 1 >= QUEST_REGIONS.length) return null;
  const next = QUEST_REGIONS[idx + 1];
  if (completedQuestIds.includes(next.id)) return null;
  return { id: next.id, title: next.title };
}
