import test from 'node:test';
import assert from 'node:assert/strict';
import { FALLBACK_TRIVIA_BANK } from '../data/triviaBank';
import {
  getNextUnlockedRegion,
  getWisdomScrollEliminations,
  isRegionUnlocked,
  normalizeTriviaCount,
  resolveTriviaAnswer,
  selectFallbackQuestions,
} from './triviaEngine';

test('fallback bank contains at least 20 questions across all 3 tiers', () => {
  assert.ok(FALLBACK_TRIVIA_BANK.length >= 20);
  const tiers = new Set(FALLBACK_TRIVIA_BANK.map((q) => q.tier));
  assert.deepEqual([...tiers].sort(), ['explorer', 'scholar', 'trailblazer']);
  for (const q of FALLBACK_TRIVIA_BANK) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
    assert.ok(q.scriptureRef.length >= 4);
    assert.ok(q.explanation.length >= 20);
  }
});

test('selectFallbackQuestions returns exact requested count and prioritizes matching tier/topic', () => {
  const q5 = selectFallbackQuestions('Genesis', 'explorer', 5, FALLBACK_TRIVIA_BANK, () => 0.1);
  assert.equal(q5.length, 5);
  assert.equal(q5[0].tier, 'explorer');
  assert.equal(q5[0].topic, 'Genesis');

  const q15 = selectFallbackQuestions('Full Bible', 'scholar', 15, FALLBACK_TRIVIA_BANK, () => 0.2);
  assert.equal(q15.length, 15);
  assert.equal(normalizeTriviaCount(10), 10);
  assert.equal(normalizeTriviaCount(99), 5);
});

test('getWisdomScrollEliminations removes exactly 2 wrong indices and never removes correctIndex', () => {
  for (let correct = 0; correct < 4; correct += 1) {
    const eliminated = getWisdomScrollEliminations(correct, 4, () => 0.3);
    assert.equal(eliminated.length, 2);
    assert.equal(eliminated.includes(correct), false);
    assert.notEqual(eliminated[0], eliminated[1]);
  }
});

test('resolveTriviaAnswer handles combo multiplier, Double Talents, and Shield of Faith', () => {
  // Double Talents + streak + speed bonus
  const doubled = resolveTriviaAnswer({
    selectedIndex: 1,
    correctIndex: 1,
    baseXp: 20,
    baseTalents: 10,
    currentStreak: 1,
    shieldActive: false,
    doubleActive: true,
    timeRemainingSeconds: 15,
  });
  assert.equal(doubled.isCorrect, true);
  assert.equal(doubled.nextStreak, 2);
  assert.equal(doubled.doubleApplied, true);
  assert.equal(doubled.xpEarned, 60); // (20*1.25 + 5) * 2
  assert.equal(doubled.talentsEarned, 25); // Math.round(10*1.25*2)

  // Shield absorbs wrong answer
  const shielded = resolveTriviaAnswer({
    selectedIndex: 0,
    correctIndex: 2,
    baseXp: 20,
    baseTalents: 10,
    currentStreak: 3,
    shieldActive: true,
    doubleActive: true,
    timeRemainingSeconds: 8,
  });
  assert.equal(shielded.isCorrect, false);
  assert.equal(shielded.shieldConsumed, true);
  assert.equal(shielded.nextStreak, 3);
  assert.equal(shielded.doubleApplied, false);

  // Without shield, streak resets
  const missed = resolveTriviaAnswer({
    selectedIndex: null,
    correctIndex: 2,
    baseXp: 20,
    baseTalents: 10,
    currentStreak: 3,
    shieldActive: false,
    doubleActive: false,
    timeRemainingSeconds: 0,
  });
  assert.equal(missed.nextStreak, 0);
  assert.equal(missed.xpEarned, 5);
});

test('region unlock progression unlocks next region sequentially', () => {
  assert.equal(isRegionUnlocked(0, []), true);
  assert.equal(isRegionUnlocked(1, []), false);
  assert.equal(isRegionUnlocked(1, ['creation-patriarchs']), true);
  assert.equal(isRegionUnlocked(2, ['creation-patriarchs']), false);

  const next = getNextUnlockedRegion('creation-patriarchs', ['creation-patriarchs']);
  assert.deepEqual(next, { id: 'exodus-wilderness', title: 'Exodus & Wilderness' });
});
