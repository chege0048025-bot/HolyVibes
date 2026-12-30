import type { LocalStorageKeyAudit, MigrationManifest } from '../types/cloudBackend';
import { getCloudBackendStatus } from './firebaseConfig';
import { recordCloudEvent } from './cloudMonitoring';

/**
 * Exhaustive inventory of every HolyVibe localStorage key mapped to its future
 * Firestore path. Nothing in localStorage is ever deleted or modified by this module.
 */
export const HOLY_VIBE_LOCAL_STORAGE_MAP: ReadonlyArray<{ key: string; targetPath: string }> = [
  { key: 'holy_vibe_user_profile_v1', targetPath: 'users/{uid}' },
  { key: 'holy_vibe_prayer_wall_v1', targetPath: 'prayers/{prayerId}' },
  { key: 'holy_vibe_highlights_v1', targetPath: 'users/{uid}/highlights/{highlightId}' },
  { key: 'holy_vibe_personal_prayers_v1', targetPath: 'users/{uid}/prayers/{journalId}' },
  { key: 'holy_vibe_prayed_ids_v1', targetPath: 'users/{uid} (derived prayed state)' },
  { key: 'holy_vibe_squads_v1', targetPath: 'squads/{squadCode}' },
  { key: 'holy_vibe_saved_verses_v1', targetPath: 'users/{uid}/bookmarks/{bookmarkId}' },
  { key: 'holy_vibe_prayer_challenges_v1', targetPath: 'users/{uid}/challengeProgress/{challengeId}' },
  { key: 'holy_vibe_prayer_reminder_v1', targetPath: 'users/{uid} (notification preferences)' },
  { key: 'holy_vibe_saved_stories_v1', targetPath: 'users/{uid}/bookmarks/{bookmarkId}' },
  { key: 'holy_vibe_memorized_verses_v1', targetPath: 'users/{uid}/memorisationProgress/{verseId}' },
  { key: 'holy_vibe_quiz_history_v1', targetPath: 'users/{uid}/quizHistory/{attemptId}' },
  { key: 'holy_vibe_notification_prefs_v1', targetPath: 'users/{uid} (notification preferences)' },
  { key: 'holy_vibe_hidden_prayer_ids_v1', targetPath: 'users/{uid} (local moderation preference)' },
  { key: 'holy_vibe_rewarded_sessions_v1', targetPath: 'users/{uid}/quizHistory/{attemptId}' },
  { key: 'holy_vibe_daily_inspiration_done_v1', targetPath: 'users/{uid} (dailyRhythmDate)' },
  { key: 'holy_vibe_completed_stories_v1', targetPath: 'users/{uid}/completedStories/{storyId}' },
  { key: 'holy_vibe_explored_books_v1', targetPath: 'users/{uid}/readingHistory/{chapterId}' },
  { key: 'holy_vibe_bookmarked_devotionals_v1', targetPath: 'users/{uid}/devotionalHistory/{devotionalId}' },
  { key: 'holy_vibe_completed_devotionals_v1', targetPath: 'users/{uid}/devotionalHistory/{devotionalId}' },
  { key: 'holy_vibe_devotional_journal_v1', targetPath: 'users/{uid}/devotionalHistory/{devotionalId}' },
  { key: 'holy_vibe_memory_reviews_v1', targetPath: 'users/{uid}/memorisationProgress/{verseId}' },
  { key: 'holy_vibe_memory_daily_goal_v1', targetPath: 'users/{uid} (goal preferences)' },
  { key: 'holy_vibe_prayer_reflections_v1', targetPath: 'users/{uid}/prayerReflections/{reflectionId}' },
  { key: 'holy_vibe_living_actions_v1', targetPath: 'users/{uid}/challengeProgress/{challengeId}' },
  { key: 'holy_vibe_daily_goals_v1', targetPath: 'users/{uid} (goal preferences)' },
  { key: 'holy_vibe_cms_questions_v1', targetPath: 'bibleQuestions/{questionId}' },
  { key: 'holy_vibe_cms_removed_ids_v1', targetPath: 'bibleQuestions/{questionId} (status=archived)' },
  { key: 'holy_vibe_selah_study_history_v1', targetPath: 'users/{uid}/bookmarks/{bookmarkId} (optional)' },
  { key: 'holy_vibe_reading_plans_v1', targetPath: 'users/{uid}/readingPlans/{planId}' },
];

export const CURRENT_SCHEMA_VERSION = 2;

function computeSimpleChecksum(input: string): string {
  // Deterministic FNV-1a 32-bit digest for non-cryptographic backup verification.
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function estimateRecordCount(parsed: unknown): number {
  if (Array.isArray(parsed)) return parsed.length;
  if (parsed && typeof parsed === 'object') return Object.keys(parsed as Record<string, unknown>).length;
  if (parsed === null || parsed === undefined || parsed === '') return 0;
  return 1;
}

export interface StorageReaderLike {
  getItem(key: string): string | null;
}

/**
 * Generates a read-only, non-destructive dry-run migration manifest & JSON backup
 * of all HolyVibe local storage data. Safe to run in browser or Node unit tests.
 */
export function buildNonDestructiveMigrationManifest(
  storage: StorageReaderLike | null = typeof window !== 'undefined' ? window.localStorage : null
): MigrationManifest {
  const keys: LocalStorageKeyAudit[] = [];
  const snapshot: Record<string, unknown> = {};
  const warnings: string[] = [];
  let totalBytes = 0;
  let keysWithData = 0;

  for (const entry of HOLY_VIBE_LOCAL_STORAGE_MAP) {
    const raw = storage ? storage.getItem(entry.key) : null;
    if (!raw) {
      keys.push({
        key: entry.key,
        targetPath: entry.targetPath,
        present: false,
        recordCount: 0,
        sizeBytes: 0,
      });
      continue;
    }

    const sizeBytes = new TextEncoder().encode(raw).length;
    totalBytes += sizeBytes;
    keysWithData += 1;

    try {
      const parsed = JSON.parse(raw) as unknown;
      snapshot[entry.key] = parsed;
      keys.push({
        key: entry.key,
        targetPath: entry.targetPath,
        present: true,
        recordCount: estimateRecordCount(parsed),
        sizeBytes,
      });
    } catch {
      snapshot[entry.key] = raw;
      keys.push({
        key: entry.key,
        targetPath: entry.targetPath,
        present: true,
        recordCount: 1,
        sizeBytes,
      });
      warnings.push(`Key "${entry.key}" stored plain text rather than JSON; preserved verbatim.`);
    }
  }

  const serializedSnapshot = JSON.stringify(snapshot);
  const checksum = computeSimpleChecksum(serializedSnapshot);
  const status = getCloudBackendStatus();

  if (!status.connected) {
    warnings.push('Firebase is not yet connected. This manifest is a local dry-run backup only.');
  }

  recordCloudEvent({
    level: 'info',
    category: 'migration',
    operation: 'build_dry_run_manifest',
    message: `Scanned ${HOLY_VIBE_LOCAL_STORAGE_MAP.length} keys (${keysWithData} with data, ${totalBytes} bytes).`,
  });

  return {
    generatedAt: new Date().toISOString(),
    schemaVersion: CURRENT_SCHEMA_VERSION,
    cloudConnected: status.connected,
    dryRun: true,
    totalKeysScanned: HOLY_VIBE_LOCAL_STORAGE_MAP.length,
    keysWithData,
    totalBytes,
    keys,
    snapshot,
    checksum,
    warnings,
  };
}

/**
 * Verifies a previously exported migration backup has not been corrupted.
 */
export function verifyMigrationManifestChecksum(manifest: MigrationManifest): boolean {
  const recomputed = computeSimpleChecksum(JSON.stringify(manifest.snapshot));
  return recomputed === manifest.checksum;
}
