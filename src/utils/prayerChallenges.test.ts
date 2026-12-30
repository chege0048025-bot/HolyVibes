import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIBLE_TRIVIA_CATEGORIES,
  getChallengeCompletionStats,
  getDailyChallengeInfo,
  PRAYER_CHALLENGE_PLANS,
  toggleChallengeDay,
} from './prayerChallenges';

test('defines all 5 structured prayer challenge plans (3, 7, 14, 21, 30 days)', () => {
  const durations = PRAYER_CHALLENGE_PLANS.map((p) => p.durationDays);
  assert.deepEqual(durations, [3, 7, 14, 21, 30]);
  for (const plan of PRAYER_CHALLENGE_PLANS) {
    assert.equal(plan.days.length, plan.durationDays);
  }
});

test('toggleChallengeDay adds and removes completed days cleanly', () => {
  const initial = {};
  const added = toggleChallengeDay(initial, '3-day', 2);
  assert.deepEqual(added['3-day'], [2]);
  const addedMore = toggleChallengeDay(added, '3-day', 1);
  assert.deepEqual(addedMore['3-day'], [1, 2]);
  const removed = toggleChallengeDay(addedMore, '3-day', 2);
  assert.deepEqual(removed['3-day'], [1]);
});

test('getChallengeCompletionStats computes percentage and completion state', () => {
  const plan = PRAYER_CHALLENGE_PLANS[0];
  const partial = getChallengeCompletionStats(plan, { '3-day': [1, 3] });
  assert.equal(partial.completedDays, 2);
  assert.equal(partial.percent, 67);
  assert.equal(partial.isComplete, false);
  assert.equal(partial.nextDay, 2);

  const done = getChallengeCompletionStats(plan, { '3-day': [1, 2, 3] });
  assert.equal(done.percent, 100);
  assert.equal(done.isComplete, true);
});

test('defines 15 official Bible competition modes and deterministic daily challenge', () => {
  assert.equal(BIBLE_TRIVIA_CATEGORIES.length, 15);
  const infoA = getDailyChallengeInfo(new Date('2026-06-15T10:00:00Z'));
  const infoB = getDailyChallengeInfo(new Date('2026-06-15T22:00:00Z'));
  assert.equal(infoA.challengeNumber, infoB.challengeNumber);
  assert.equal(infoA.title, infoB.title);
});
