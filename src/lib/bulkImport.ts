import type {
  BankQuestion,
  QuestionCategory,
} from '../types/questionBank';
import type {
  BulkImportBatch,
  BulkImportPlan,
  CloudBibleQuestion,
  CloudCollectionName,
  CloudStoryDoc,
  ContentPublishStatus,
} from '../types/cloudBackend';
import type { BibleStory } from '../data/bibleStories';
import {
  normalizeQuestionText,
  validateAndDeduplicateBatch,
} from '../utils/questionBank';
import { recordCloudEvent } from './cloudMonitoring';

// Stay comfortably under Firestore's 500 writes/batch limit and 10 MiB payload ceiling.
export const SAFE_FIRESTORE_BATCH_LIMIT = 400;
export const SAFE_BATCH_BYTES_LIMIT = 4 * 1024 * 1024; // 4 MiB

export function slugifyCategory(category: QuestionCategory | string): string {
  return String(category || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function estimateJsonBytes(value: unknown): number {
  try {
    return new TextEncoder().encode(JSON.stringify(value)).length;
  } catch {
    return 1024;
  }
}

export function chunkIntoSafeBatches<T extends { id: string }>(
  collection: CloudCollectionName,
  docs: T[],
  maxOpsPerBatch = SAFE_FIRESTORE_BATCH_LIMIT
): BulkImportBatch<T>[] {
  const safeMax = Math.max(1, Math.min(450, maxOpsPerBatch));
  const batches: BulkImportBatch<T>[] = [];
  let currentOps: Array<{ id: string; data: T }> = [];
  let currentBytes = 0;

  for (const item of docs) {
    const itemBytes = estimateJsonBytes(item);
    const exceedsCount = currentOps.length >= safeMax;
    const exceedsBytes = currentOps.length > 0 && currentBytes + itemBytes > SAFE_BATCH_BYTES_LIMIT;

    if (exceedsCount || exceedsBytes) {
      batches.push({
        batchIndex: batches.length,
        collection,
        operations: currentOps,
        estimatedBytes: currentBytes,
      });
      currentOps = [];
      currentBytes = 0;
    }

    currentOps.push({ id: item.id, data: item });
    currentBytes += itemBytes;
  }

  if (currentOps.length > 0) {
    batches.push({
      batchIndex: batches.length,
      collection,
      operations: currentOps,
      estimatedBytes: currentBytes,
    });
  }

  return batches;
}

export function toCloudBibleQuestion(
  q: BankQuestion,
  options?: { status?: ContentPublishStatus; actorUid?: string }
): CloudBibleQuestion {
  const status: ContentPublishStatus =
    options?.status ?? (q.verificationStatus === 'verified' ? 'published' : 'draft');
  return {
    ...q,
    categorySlug: slugifyCategory(q.category),
    normalizedQuestion: normalizeQuestionText(q.question).slice(0, 500),
    status,
    version: 1,
    ...(options?.actorUid ? { createdBy: options.actorUid, updatedBy: options.actorUid } : {}),
  };
}

/**
 * Validates, deduplicates (exact + near-duplicate Jaccard >= 0.85), and splits
 * Bible questions into safe Firestore batch chunks without writing to the cloud.
 */
export function buildQuestionBulkImportPlan(
  candidates: Partial<BankQuestion>[],
  existingQuestions: BankQuestion[] = [],
  options?: {
    defaultStatus?: ContentPublishStatus;
    similarityThreshold?: number;
    actorUid?: string;
    maxOpsPerBatch?: number;
  }
): BulkImportPlan<CloudBibleQuestion> {
  const preview = validateAndDeduplicateBatch(
    candidates,
    existingQuestions,
    options?.similarityThreshold ?? 0.85
  );

  const cloudDocs = preview.accepted.map((q) =>
    toCloudBibleQuestion(q, {
      status: options?.defaultStatus,
      actorUid: options?.actorUid,
    })
  );

  const batches = chunkIntoSafeBatches('bibleQuestions', cloudDocs, options?.maxOpsPerBatch);

  recordCloudEvent({
    level: preview.rejected.length > 0 ? 'warn' : 'info',
    category: 'import',
    operation: 'plan_question_import',
    path: 'bibleQuestions',
    message: `Planned ${cloudDocs.length} questions across ${batches.length} batches (${preview.duplicates.length} duplicates skipped, ${preview.rejected.length} rejected).`,
  });

  return {
    collection: 'bibleQuestions',
    totalInput: candidates.length,
    acceptedCount: cloudDocs.length,
    rejectedCount: preview.rejected.length,
    duplicateCount: preview.duplicates.length,
    batches,
    rejected: preview.rejected.map((r) => ({
      index: r.index,
      preview: r.questionPreview,
      reasons: r.reasons,
    })),
    duplicates: preview.duplicates.map((d) => ({
      index: d.index,
      preview: d.questionPreview,
      matchedId: d.matchedId,
      similarity: d.similarity,
    })),
  };
}

/**
 * Validates, deduplicates, and batches Bible stories for safe Cloud Firestore import.
 * Note: strips local bundled Vite image imports from `coverImageUrl` so Cloud Storage
 * asset IDs can be attached cleanly once uploaded.
 */
export function buildStoryBulkImportPlan(
  candidates: Partial<BibleStory>[],
  existingStories: Array<Pick<BibleStory, 'id' | 'title'>> = [],
  options?: { defaultStatus?: ContentPublishStatus; maxOpsPerBatch?: number }
): BulkImportPlan<CloudStoryDoc> {
  const seenIds = new Set(existingStories.map((s) => s.id));
  const seenTitles = new Map(existingStories.map((s) => [normalizeQuestionText(s.title), s.id]));

  const accepted: CloudStoryDoc[] = [];
  const rejected: BulkImportPlan<CloudStoryDoc>['rejected'] = [];
  const duplicates: BulkImportPlan<CloudStoryDoc>['duplicates'] = [];

  candidates.forEach((raw, index) => {
    const preview = String(raw.title || '').slice(0, 72) || `Story row ${index + 1}`;
    const errors: string[] = [];
    const id = String(raw.id || '').trim();
    const title = String(raw.title || '').trim();
    const reference = String(raw.reference || '').trim();
    const narrative = Array.isArray(raw.narrative)
      ? raw.narrative.map((p) => String(p).trim()).filter(Boolean)
      : [];

    if (!/^[a-zA-Z0-9_-]{2,128}$/.test(id)) errors.push('Invalid story id (letters, numbers, _, - only).');
    if (title.length < 2 || title.length > 120) errors.push('Story title must be 2–120 characters.');
    if (raw.testament !== 'Old' && raw.testament !== 'New') errors.push('Testament must be "Old" or "New".');
    if (reference.length < 3) errors.push('Missing Scripture reference.');
    if (narrative.length === 0) errors.push('At least one narrative paragraph is required.');

    if (errors.length > 0) {
      rejected.push({ index, preview, reasons: errors });
      return;
    }

    const normTitle = normalizeQuestionText(title);
    if (seenIds.has(id)) {
      duplicates.push({ index, preview, matchedId: id, similarity: 1 });
      return;
    }
    const existingTitleId = seenTitles.get(normTitle);
    if (existingTitleId) {
      duplicates.push({ index, preview, matchedId: existingTitleId, similarity: 1 });
      return;
    }

    seenIds.add(id);
    seenTitles.set(normTitle, id);

    const safeRemoteImage =
      typeof raw.coverImage === 'string' && /^https?:\/\//i.test(raw.coverImage)
        ? raw.coverImage.slice(0, 500)
        : undefined;

    accepted.push({
      id,
      testament: raw.testament as 'Old' | 'New',
      order: typeof raw.order === 'number' ? Math.max(0, Math.round(raw.order)) : index + 1,
      title,
      reference: reference.slice(0, 80),
      readingMinutes:
        typeof raw.readingMinutes === 'number' ? Math.max(1, Math.min(60, Math.round(raw.readingMinutes))) : 3,
      intro: String(raw.intro || '').trim().slice(0, 600),
      ...(safeRemoteImage ? { coverImageUrl: safeRemoteImage } : {}),
      coverGradient: String(raw.coverGradient || '').slice(0, 120),
      accentColor: String(raw.accentColor || '#7515E8').slice(0, 20),
      motif: String(raw.motif || 'book').slice(0, 32),
      animationVariant: String(raw.animationVariant || 'none').slice(0, 32),
      narrative,
      creativeNote: String(raw.creativeNote || '').slice(0, 600),
      characters: Array.isArray(raw.characters) ? raw.characters.map(String).slice(0, 30) : [],
      lessons: Array.isArray(raw.lessons) ? raw.lessons.map(String).slice(0, 20) : [],
      keyVerses: Array.isArray(raw.keyVerses) ? raw.keyVerses.slice(0, 15) : [],
      reflectionQuestions: Array.isArray(raw.reflectionQuestions)
        ? raw.reflectionQuestions.map(String).slice(0, 15)
        : [],
      triviaTopic: String(raw.triviaTopic || 'All Bible').slice(0, 80),
      status: options?.defaultStatus ?? 'published',
      version: 1,
    });
  });

  const batches = chunkIntoSafeBatches('bibleStories', accepted, options?.maxOpsPerBatch);

  recordCloudEvent({
    level: rejected.length > 0 ? 'warn' : 'info',
    category: 'import',
    operation: 'plan_story_import',
    path: 'bibleStories',
    message: `Planned ${accepted.length} stories across ${batches.length} batches (${duplicates.length} duplicates skipped, ${rejected.length} rejected).`,
  });

  return {
    collection: 'bibleStories',
    totalInput: candidates.length,
    acceptedCount: accepted.length,
    rejectedCount: rejected.length,
    duplicateCount: duplicates.length,
    batches,
    rejected,
    duplicates,
  };
}
