import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { getCloudBackendStatus, readFirebaseClientConfig } from '../lib/firebaseConfig';
import {
  buildPublicMediaStoragePath,
  buildUserMediaStoragePath,
  validateMediaUpload,
} from '../lib/cloudStorageService';
import {
  buildQuestionBulkImportPlan,
  buildStoryBulkImportPlan,
  chunkIntoSafeBatches,
  slugifyCategory,
} from '../lib/bulkImport';
import {
  buildNonDestructiveMigrationManifest,
  HOLY_VIBE_LOCAL_STORAGE_MAP,
  verifyMigrationManifestChecksum,
} from '../lib/cloudMigration';
import {
  buildAuditLogEntry,
  canRolePerform,
  canTransitionContentStatus,
  computeContentVersionBump,
} from '../lib/adminCmsService';
import { buildGuestToCloudMergePlan, canPerformAdminAction } from '../lib/cloudAuthArchitecture';
import {
  describeQuotaState,
  getCloudUsageSnapshot,
  resetCloudMonitoringMetrics,
  sanitizeDiagnosticMessage,
  trackFirestoreUsage,
} from '../lib/cloudMonitoring';
import type { UserProfile } from '../types/holyVibe';
import type { BankQuestion } from '../types/questionBank';

const ROOT = process.cwd();

describe('HolyVibe Cloud Infrastructure Preparation', () => {
  it('validates firebase-blueprint.json covers public content, user subcollections, and existing paths', () => {
    const raw = fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8');
    const bp = JSON.parse(raw) as { entities: Record<string, unknown>; firestore: Record<string, unknown> };

    assert.ok(bp.entities && bp.firestore);
    const requiredPaths = [
      '/bibleQuestions/{questionId}',
      '/questionCategories/{categoryId}',
      '/bibleStories/{storyId}',
      '/bibleCharacters/{characterId}',
      '/bibleBooks/{bookId}',
      '/bibleEvents/{eventId}',
      '/biblicalLocations/{locationId}',
      '/devotionals/{devotionalId}',
      '/prayerGuides/{guideId}',
      '/scriptureMemory/{verseId}',
      '/learningPlans/{planId}',
      '/challenges/{challengeId}',
      '/achievements/{achievementId}',
      '/applicationConfig/{configId}',
      '/mediaAssets/{assetId}',
      '/admins/{adminUid}',
      '/adminAuditLogs/{logId}',
      '/users/{userId}',
      '/users/{userId}/highlights/{highlightId}',
      '/users/{userId}/prayers/{journalId}',
      '/users/{userId}/quizHistory/{attemptId}',
      '/users/{userId}/bookmarks/{bookmarkId}',
      '/users/{userId}/completedStories/{storyId}',
      '/users/{userId}/devotionalHistory/{devotionalId}',
      '/users/{userId}/prayerReflections/{reflectionId}',
      '/users/{userId}/memorisationProgress/{verseId}',
      '/users/{userId}/challengeProgress/{challengeId}',
      '/users/{userId}/achievements/{achievementId}',
      '/users/{userId}/readingHistory/{chapterId}',
      '/prayers/{prayerId}',
      '/squads/{squadCode}',
      '/rooms/{roomCode}',
      '/rooms/{roomCode}/players/{playerId}',
      '/matchmaking_queue/{userId}',
    ];

    for (const p of requiredPaths) {
      assert.ok(p in bp.firestore, `Missing Firestore path in blueprint: ${p}`);
    }
  });

  it('validates firestore.indexes.json contains valid composite indexes', () => {
    const raw = fs.readFileSync(path.join(ROOT, 'firestore.indexes.json'), 'utf8');
    const parsed = JSON.parse(raw) as { indexes: Array<{ collectionGroup: string; fields: unknown[] }> };
    assert.ok(Array.isArray(parsed.indexes) && parsed.indexes.length >= 15);
    assert.ok(parsed.indexes.some((idx) => idx.collectionGroup === 'bibleQuestions'));
    assert.ok(parsed.indexes.some((idx) => idx.collectionGroup === 'bibleStories'));
    assert.ok(parsed.indexes.some((idx) => idx.collectionGroup === 'devotionals'));
  });

  it('verifies firestore.rules and storage.rules enforce default-deny and no bare email admin checks', () => {
    const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
    const storageRules = fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8');

    assert.ok(rules.includes("rules_version = '2'"));
    assert.ok(rules.includes('allow read, write: if false;'));
    assert.ok(rules.includes('match /bibleQuestions/{questionId}'));
    assert.ok(rules.includes('match /adminAuditLogs/{logId}'));
    assert.ok(!rules.includes('allow list: if isSignedIn();'), 'Must not contain blanket list rule');
    assert.ok(!rules.includes('request.auth.token.email =='), 'Must not trust bare email string for admin access');
    assert.ok(rules.includes('allow update, delete: if false;'));

    assert.ok(storageRules.includes("rules_version = '2'"));
    assert.ok(storageRules.includes('allow read, write: if false;'));
    assert.ok(storageRules.includes('holy-vibe/bible-stories'));
    assert.ok(storageRules.includes('holy-vibe/audio'));
    assert.ok(storageRules.includes('holy-vibe/user-content/{userId}'));
  });

  it('reports honest unconnected status when no Firebase credentials exist', () => {
    const status = getCloudBackendStatus(readFirebaseClientConfig());
    assert.equal(status.connected, false);
    assert.equal(status.mode, 'local-guest');
    assert.equal(status.projectId, null);
    assert.ok(status.missingFields.length > 0);
  });

  it('validates media paths, file limits, and blocks SVG uploads', () => {
    assert.equal(
      buildPublicMediaStoragePath('bible-stories', 'Creation Light!.JPG'),
      'holy-vibe/bible-stories/creation-light-.jpg'
    );
    assert.equal(
      buildUserMediaStoragePath('user_123', 'Avatar Photo.png'),
      'holy-vibe/user-content/user_123/avatar-photo.png'
    );

    const svgRes = validateMediaUpload({
      folder: 'bible-stories',
      filename: 'evil.svg',
      contentType: 'image/svg+xml',
      sizeBytes: 1200,
    });
    assert.equal(svgRes.valid, false);

    const okImg = validateMediaUpload({
      folder: 'bible-stories',
      filename: 'david.webp',
      contentType: 'image/webp',
      sizeBytes: 450_000,
    });
    assert.equal(okImg.valid, true);

    const tooLargeAudio = validateMediaUpload({
      folder: 'audio',
      filename: 'prayer.mp3',
      contentType: 'audio/mpeg',
      sizeBytes: 25 * 1024 * 1024,
    });
    assert.equal(tooLargeAudio.valid, false);
  });

  it('chunks, validates, and deduplicates bulk Bible questions and stories', () => {
    const sampleQuestion: BankQuestion = {
      id: 'q-test-1',
      category: 'King David',
      book: '1 Samuel',
      reference: '1 Samuel 17:45',
      difficulty: 'Easy',
      difficultyLevel: 2,
      type: 'multiple_choice',
      question: 'Who did young David defeat in the Valley of Elah?',
      options: ['Goliath', 'Sennacherib', 'Pharaoh', 'Herod'],
      correctAnswer: 'Goliath',
      explanation: 'David defeated Goliath trusting in the name of the Lord Almighty.',
      context: 'Battle between Israel and the Philistines.',
      tags: ['david', 'courage'],
      source: 'curated_builtin',
      verificationStatus: 'verified',
    };

    const plan = buildQuestionBulkImportPlan(
      [
        sampleQuestion,
        { ...sampleQuestion, id: 'q-test-dup' }, // near-duplicate text
        { id: 'bad', question: 'Too short' }, // invalid
      ],
      [],
      { maxOpsPerBatch: 2 }
    );

    assert.equal(plan.acceptedCount, 1);
    assert.equal(plan.duplicateCount, 1);
    assert.equal(plan.rejectedCount, 1);
    assert.equal(plan.batches[0].operations[0].data.categorySlug, slugifyCategory('King David'));
    assert.equal(plan.batches[0].operations[0].data.status, 'published');

    const many = Array.from({ length: 850 }, (_, i) => ({ id: `doc-${i}` }));
    const batches = chunkIntoSafeBatches('bibleQuestions', many);
    assert.equal(batches.length, 3);
    assert.equal(batches[0].operations.length, 400);
    assert.equal(batches[2].operations.length, 50);

    const storyPlan = buildStoryBulkImportPlan([
      {
        id: 'story-test-1',
        testament: 'Old',
        order: 1,
        title: 'Creation Light',
        reference: 'Genesis 1:1-5',
        readingMinutes: 3,
        intro: 'In the beginning God spoke light.',
        narrative: ['God created the heavens and the earth.'],
        characters: ['God'],
        lessons: ['God brings order from darkness.'],
        keyVerses: [],
        reflectionQuestions: [],
        triviaTopic: 'Genesis',
      },
      { id: 'bad id!', title: '' },
    ]);
    assert.equal(storyPlan.acceptedCount, 1);
    assert.equal(storyPlan.rejectedCount, 1);
  });

  it('builds a non-destructive migration manifest with valid checksum', () => {
    const store = new Map<string, string>([
      ['holy_vibe_user_profile_v1', JSON.stringify({ uid: 'guest-1', xp: 120 })],
      ['holy_vibe_prayer_reminder_v1', 'true'],
    ]);
    const manifest = buildNonDestructiveMigrationManifest({
      getItem: (key) => store.get(key) ?? null,
    });

    assert.equal(manifest.dryRun, true);
    assert.equal(manifest.totalKeysScanned, HOLY_VIBE_LOCAL_STORAGE_MAP.length);
    assert.equal(manifest.keysWithData, 2);
    assert.equal(verifyMigrationManifestChecksum(manifest), true);
    // Original storage untouched
    assert.ok(store.has('holy_vibe_user_profile_v1'));
  });

  it('enforces CMS role matrix, status transitions, and audit log sanitization', () => {
    assert.equal(canRolePerform('super_admin', 'delete'), true);
    assert.equal(canRolePerform('editor', 'publish'), true);
    assert.equal(canRolePerform('editor', 'delete'), false);
    assert.equal(canRolePerform('moderator', 'bulk_import'), false);
    assert.equal(canTransitionContentStatus('draft', 'in_review'), true);
    assert.equal(canTransitionContentStatus('published', 'draft'), false);
    assert.equal(computeContentVersionBump(2), 3);

    const log = buildAuditLogEntry({
      actorUid: 'admin-1',
      action: 'publish',
      targetCollection: 'bibleQuestions',
      targetId: 'q-1',
      summary: 'Published verified Genesis question',
    });
    assert.equal(log.actorUid, 'admin-1');
    assert.equal(log.targetCollection, 'bibleQuestions');
  });

  it('reconciles Guest profile non-destructively with future Google/Email accounts', () => {
    const guest: UserProfile = {
      uid: 'guest-local',
      displayName: 'Grace',
      avatarEmoji: 'dove',
      tier: 'trailblazer',
      xp: 450,
      talents: 220,
      streakCount: 7,
      completedBooks: ['genesis', 'psalms'],
      completedChapters: ['genesis_1', 'psalms_23'],
      savedStories: ['story-1'],
      memorizedVerses: ['mv-1'],
      dailyRhythm: { read: true, pray: false, play: true },
      dailyRhythmDate: '2026-12-15',
      darkMode: true,
      onboarded: true,
      authMode: 'guest',
    };
    const cloud: UserProfile = {
      ...guest,
      uid: 'uid-real',
      authMode: 'google',
      xp: 300,
      talents: 500,
      streakCount: 3,
      completedBooks: ['john'],
      dailyRhythm: { read: false, pray: true, play: false },
    };

    const plan = buildGuestToCloudMergePlan(guest, cloud, {
      uid: 'uid-real',
      authMode: 'google',
      email: 'grace@example.com',
    });
    assert.equal(plan.preservedXp, 450);
    assert.equal(plan.preservedTalents, 500);
    assert.equal(plan.preservedStreakCount, 7);
    assert.deepEqual(plan.mergedCompletedBooks.sort(), ['genesis', 'john', 'psalms']);
    assert.equal(plan.mergedProfile.dailyRhythm.read, true);
    assert.equal(plan.mergedProfile.dailyRhythm.pray, true);

    assert.equal(canPerformAdminAction(true, true, false).allowed, false);
    assert.equal(canPerformAdminAction(true, true, true).allowed, true);
  });

  it('redacts sensitive data and tracks quota diagnostics safely', () => {
    resetCloudMonitoringMetrics();
    const sanitized = sanitizeDiagnosticMessage('Contact user@example.com with key AIzaSyABCDEFGHIJKLMNOPQRSTUVWX12345');
    assert.ok(!sanitized.includes('user@example.com'));
    assert.ok(!sanitized.includes('AIzaSy'));

    trackFirestoreUsage('read', 10);
    trackFirestoreUsage('write', 2);
    const snap = getCloudUsageSnapshot();
    assert.equal(snap.reads, 10);
    assert.equal(snap.writes, 2);
    assert.equal(describeQuotaState(snap).status, 'healthy');
  });
});
