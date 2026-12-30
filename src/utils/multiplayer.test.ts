import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildInviteUrl,
  calculateAccuracyPercent,
  calculateBattlePoints,
  calculatePodiumRewards,
  canHostStartRoom,
  createInitialPlayerBattleStats,
  extractRoomCodeFromSearch,
  findFastestCorrectPlayer,
  formatAverageSpeedSeconds,
  isAllowedEmoji,
  normalizeRoomCode,
  pickUniqueRoomCode,
  rankPlayersByScore,
  validateRoomConfig,
} from './multiplayer.ts';
import type { RoomPlayer } from '../types/holyVibe.ts';

function makePlayer(overrides: Partial<RoomPlayer>): RoomPlayer {
  return {
    uid: 'p1',
    displayName: 'Player',
    avatarEmoji: 'flame',
    tier: 'trailblazer',
    ready: true,
    isHost: false,
    joinedAt: new Date().toISOString(),
    ...createInitialPlayerBattleStats(),
    ...overrides,
  };
}

test('buildInviteUrl and extractRoomCodeFromSearch round-trip cleanly', () => {
  const url = buildInviteUrl('https://holyvibe.app/', 'vibe42');
  assert.equal(url, 'https://holyvibe.app?room=VIBE42');
  assert.equal(extractRoomCodeFromSearch('?room=vibe42'), 'VIBE42');
  assert.equal(extractRoomCodeFromSearch('?foo=bar'), null);
});

test('normalizeRoomCode strips invalid characters and uppercases', () => {
  assert.equal(normalizeRoomCode('ab-12!cd99'), 'AB12CD');
});

test('pickUniqueRoomCode avoids existing room codes', () => {
  const seq = [0, 0, 0, 0, 0, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
  let idx = 0;
  const code = pickUniqueRoomCode(['AAAAAA'], () => seq[idx++] ?? 0.7);
  assert.equal(code.length, 6);
  assert.notEqual(code, 'AAAAAA');
});

test('canHostStartRoom requires 2+ players for 1v1 duel and allows anytime for group', () => {
  assert.equal(canHostStartRoom({ mode: 'duel', status: 'waiting' }, 1), false);
  assert.equal(canHostStartRoom({ mode: 'duel', status: 'waiting' }, 2), true);
  assert.equal(canHostStartRoom({ mode: 'group', status: 'waiting' }, 1), true);
  assert.equal(canHostStartRoom({ mode: 'group', status: 'playing' }, 4), false);
});

test('validateRoomConfig and isAllowedEmoji enforce strict values', () => {
  const cfg = validateRoomConfig({
    mode: 'group',
    topic: 'Genesis',
    difficulty: 'scholar',
    questionCount: 15,
    timePerQuestion: 10,
  });
  assert.equal(cfg.mode, 'group');
  assert.equal(cfg.topic, 'Genesis');
  assert.equal(cfg.difficulty, 'scholar');
  assert.equal(cfg.questionCount, 15);
  assert.equal(cfg.timePerQuestion, 10);

  assert.equal(isAllowedEmoji('🔥'), true);
  assert.equal(isAllowedEmoji('🚀'), false);
});

test('calculateBattlePoints awards 100 base + up to 50 speed bonus', () => {
  const instant = calculateBattlePoints({ isCorrect: true, answerMs: 0, timeLimitSeconds: 20 });
  assert.deepEqual(instant, { basePoints: 100, speedBonus: 50, totalPoints: 150 });

  const halfway = calculateBattlePoints({ isCorrect: true, answerMs: 10000, timeLimitSeconds: 20 });
  assert.deepEqual(halfway, { basePoints: 100, speedBonus: 25, totalPoints: 125 });

  const slow = calculateBattlePoints({ isCorrect: true, answerMs: 25000, timeLimitSeconds: 20 });
  assert.deepEqual(slow, { basePoints: 100, speedBonus: 0, totalPoints: 100 });

  const wrong = calculateBattlePoints({ isCorrect: false, answerMs: 1000, timeLimitSeconds: 20 });
  assert.deepEqual(wrong, { basePoints: 0, speedBonus: 0, totalPoints: 0 });
});

test('rankPlayersByScore breaks ties by correct count and average answer time', () => {
  const a = makePlayer({ uid: 'a', score: 250, correctCount: 2, answeredCount: 2, totalAnswerMs: 6000 });
  const b = makePlayer({ uid: 'b', score: 250, correctCount: 2, answeredCount: 2, totalAnswerMs: 4000 });
  const c = makePlayer({ uid: 'c', score: 300, correctCount: 2, answeredCount: 2, totalAnswerMs: 8000 });
  const ranked = rankPlayersByScore([a, b, c]);
  assert.deepEqual(ranked.map((p) => p.uid), ['c', 'b', 'a']);
});

test('findFastestCorrectPlayer ignores wrong answers and older questions', () => {
  const p1 = makePlayer({ uid: '1', displayName: 'WrongFast', lastAnsweredIndex: 1, lastAnswerCorrect: false, lastAnswerMs: 500 });
  const p2 = makePlayer({ uid: '2', displayName: 'OldQ', lastAnsweredIndex: 0, lastAnswerCorrect: true, lastAnswerMs: 300 });
  const p3 = makePlayer({ uid: '3', displayName: 'Maya', lastAnsweredIndex: 1, lastAnswerCorrect: true, lastAnswerMs: 2100 });
  const p4 = makePlayer({ uid: '4', displayName: 'Caleb', lastAnsweredIndex: 1, lastAnswerCorrect: true, lastAnswerMs: 3400 });
  const fastest = findFastestCorrectPlayer([p1, p2, p3, p4], 1);
  assert.equal(fastest?.displayName, 'Maya');
  assert.equal(fastest?.answerMs, 2100);
});

test('accuracy, average speed, and podium rewards compute cleanly', () => {
  assert.equal(calculateAccuracyPercent(4, 5), 80);
  assert.equal(formatAverageSpeedSeconds(7500, 3), '2.5s');
  assert.equal(formatAverageSpeedSeconds(0, 0), '—');

  const first = calculatePodiumRewards(1, 600, 4);
  const second = calculatePodiumRewards(2, 450, 3);
  assert.ok(first.xp > second.xp);
  assert.ok(first.talents > second.talents);
});
