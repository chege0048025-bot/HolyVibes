import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRhythmCompletion,
  calculateLevelInfo,
  calculateTriviaReward,
  createDefaultProfile,
  generateRoomCode,
  getRhythmProgress,
  sanitizeRoomCodeInput,
  validateDisplayName,
  validatePrayerText,
} from './progression';

test('calculateLevelInfo starts at Level 1 Seeker and advances on XP curve', () => {
  const start = calculateLevelInfo(0);
  assert.equal(start.level, 1);
  assert.equal(start.currentLevelXp, 0);
  assert.equal(start.nextLevelXp, 100);
  assert.equal(start.rankTitle, 'Seeker');

  const lvl2 = calculateLevelInfo(125);
  assert.equal(lvl2.level, 2);
  assert.equal(lvl2.currentLevelXp, 25);
  assert.equal(lvl2.nextLevelXp, 150);

  const high = calculateLevelInfo(900);
  assert.ok(high.level >= 4);
  assert.equal(high.rankTitle, 'Pilgrim');
});

test('getRhythmProgress computes completed count and percentage accurately', () => {
  assert.deepEqual(getRhythmProgress({ read: false, pray: false, play: false }), {
    completedCount: 0,
    totalCount: 3,
    percent: 0,
    allComplete: false,
  });

  assert.deepEqual(getRhythmProgress({ read: true, pray: false, play: true }), {
    completedCount: 2,
    totalCount: 3,
    percent: 67,
    allComplete: false,
  });

  assert.deepEqual(getRhythmProgress({ read: true, pray: true, play: true }), {
    completedCount: 3,
    totalCount: 3,
    percent: 100,
    allComplete: true,
  });
});

test('applyRhythmCompletion awards XP/Talents once per step and adds full bonus on 3/3', () => {
  const today = '2026-12-13';
  const base = createDefaultProfile({ uid: 'u1', xp: 0, talents: 100, streakCount: 1, dailyRhythmDate: today });

  const s1 = applyRhythmCompletion(base, 'read', today);
  assert.equal(s1.awardedXp, 25);
  assert.equal(s1.awardedTalents, 15);
  assert.equal(s1.completedAllNow, false);

  // Repeat read should not double-award
  const dup = applyRhythmCompletion(s1.updated, 'read', today);
  assert.equal(dup.awardedXp, 0);
  assert.equal(dup.awardedTalents, 0);

  const s2 = applyRhythmCompletion(s1.updated, 'pray', today);
  const s3 = applyRhythmCompletion(s2.updated, 'play', today);
  assert.equal(s3.completedAllNow, true);
  assert.equal(s3.awardedXp, 35 + 40);
  assert.equal(s3.awardedTalents, 25 + 30);
  assert.equal(s3.updated.xp, 25 + 20 + 35 + 40);
  assert.equal(s3.updated.talents, 100 + 15 + 15 + 25 + 30);
});

test('validateDisplayName and validatePrayerText enforce boundaries', () => {
  assert.equal(validateDisplayName('A').valid, false);
  assert.equal(validateDisplayName('  Caleb  ').valid, true);
  assert.equal(validateDisplayName('  Caleb  ').cleaned, 'Caleb');
  assert.equal(validateDisplayName('x'.repeat(45)).valid, false);

  assert.equal(validatePrayerText('Hi').valid, false);
  assert.equal(validatePrayerText('Praying for wisdom during finals week.').valid, true);
  assert.equal(validatePrayerText('a'.repeat(401)).valid, false);
});

test('generateRoomCode and sanitizeRoomCodeInput produce clean alphanumeric codes', () => {
  const code = generateRoomCode(6, () => 0.1);
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z0-9]{6}$/);
  assert.equal(sanitizeRoomCodeInput(' ab-12!cd99 '), 'AB12CD99');
});

test('calculateTriviaReward applies combo multipliers and resets on miss', () => {
  assert.deepEqual(calculateTriviaReward(20, 10, true, 0), { xp: 20, talents: 10, nextCombo: 1 });
  assert.deepEqual(calculateTriviaReward(20, 10, true, 1), { xp: 25, talents: 13, nextCombo: 2 });
  assert.deepEqual(calculateTriviaReward(20, 10, true, 2), { xp: 30, talents: 15, nextCombo: 3 });
  assert.deepEqual(calculateTriviaReward(20, 10, false, 3), { xp: 5, talents: 0, nextCombo: 0 });
});
