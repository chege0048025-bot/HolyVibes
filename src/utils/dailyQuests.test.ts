import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultProfile } from './progression.ts';
import {
  applyXpBoostToReward,
  claimDailyQuestReward,
  evaluateDailyQuests,
  evaluateStreakProtection,
  formatMinutesRemaining,
  getDailyQuestsForDate,
  getStreakFreezeCount,
  getXpMultiplierStatus,
  MAX_STREAK_FREEZES,
  purchaseStreakFreeze,
  purchaseXpBoost,
  STREAK_FREEZE_COST,
  XP_BOOST_COST,
} from './dailyQuests.ts';

test('getDailyQuestsForDate returns 4 deterministic quests across all categories', () => {
  const q1 = getDailyQuestsForDate('2026-12-30');
  const q2 = getDailyQuestsForDate('2026-12-30');
  assert.equal(q1.length, 4);
  assert.deepEqual(q1.map((q) => q.id), q2.map((q) => q.id));
  assert.deepEqual(new Set(q1.map((q) => q.category)), new Set(['read', 'pray', 'play', 'grow']));
});

test('claiming all 4 daily quests awards XP, Talents, and unlocks free 2x XP Boost', () => {
  const today = '2026-12-30';
  const nowMs = Date.parse('2026-12-30T12:00:00Z');
  let profile = createDefaultProfile({
    xp: 100,
    talents: 50,
    dailyRhythmDate: today,
    dailyRhythm: { read: true, pray: true, play: true },
  });

  const states = evaluateDailyQuests({
    profile,
    todayIso: today,
    dailyInspirationDone: true,
  });
  assert.ok(states.every((s) => s.completed));

  let unlocked = false;
  for (const state of states) {
    const res = claimDailyQuestReward(profile, state, today, nowMs);
    profile = res.updated;
    if (res.bonusBoostUnlocked) unlocked = true;
  }

  assert.equal(unlocked, true);
  assert.equal(profile.xp, 100 + 40 + 35 + 50 + 45);
  assert.equal(profile.talents, 50 + 20 + 20 + 25 + 25);

  const boost = getXpMultiplierStatus(profile, nowMs + 60_000);
  assert.equal(boost.active, true);
  assert.equal(boost.factor, 2);
  assert.equal(applyXpBoostToReward(50, profile, nowMs + 60_000).finalXp, 100);
  assert.equal(formatMinutesRemaining(125), '2h 5m');
  assert.equal(formatMinutesRemaining(42), '42m');
});

test('streak freeze shields protect missed days and respect max capacity & talent cost', () => {
  let profile = createDefaultProfile({
    streakCount: 9,
    talents: 200,
    streakFreezeCount: 1,
    lastActiveDate: '2026-12-28',
  });

  // Missed Dec 29, returning Dec 30 -> gap = 2 days -> consumes 1 shield, preserves streak!
  const protectedRes = evaluateStreakProtection(profile, '2026-12-30');
  assert.equal(protectedRes.freezeUsed, true);
  assert.equal(protectedRes.streakReset, false);
  assert.equal(protectedRes.updated.streakCount, 9);
  assert.equal(getStreakFreezeCount(protectedRes.updated), 0);

  // Another missed day with 0 shields resets gracefully to 1
  const resetRes = evaluateStreakProtection(
    { ...protectedRes.updated, lastActiveDate: '2026-12-28' },
    '2026-12-30'
  );
  assert.equal(resetRes.freezeUsed, false);
  assert.equal(resetRes.streakReset, true);
  assert.equal(resetRes.updated.streakCount, 1);

  // Purchase shields up to max
  let buyer = createDefaultProfile({ talents: STREAK_FREEZE_COST * 5, streakFreezeCount: 1 });
  const p1 = purchaseStreakFreeze(buyer);
  assert.equal(p1.ok, true);
  const p2 = purchaseStreakFreeze(p1.updated);
  assert.equal(p2.ok, true);
  assert.equal(getStreakFreezeCount(p2.updated), MAX_STREAK_FREEZES);
  const p3 = purchaseStreakFreeze(p2.updated);
  assert.equal(p3.ok, false);

  // Purchase XP boost
  const boostBuyer = createDefaultProfile({ talents: XP_BOOST_COST });
  const boostRes = purchaseXpBoost(boostBuyer, Date.parse('2026-12-30T10:00:00Z'));
  assert.equal(boostRes.ok, true);
  assert.equal(boostRes.updated.talents, 0);
});
