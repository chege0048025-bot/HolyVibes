import {
  collection,
  documentId,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import type { BankQuestion, QuestionCategory, QuestionFormat, DifficultyLevel } from '../types/questionBank';
import type { CloudBibleQuestion, PaginatedResult } from '../types/cloudBackend';
import { getFirestoreDb, handleFirestoreError, OperationType } from './firebase';
import { loadMergedQuestionBank } from './questionStore';
import { queryQuestions } from '../utils/questionBank';
import { recordCloudEvent, trackFirestoreUsage } from './cloudMonitoring';

export interface CloudQuestionPageParams {
  category?: QuestionCategory | 'all';
  difficultyLevel?: DifficultyLevel | 'all';
  type?: QuestionFormat | 'all';
  book?: string | 'all';
  pageSize?: number;
  cursorId?: string | null;
}

/**
 * Quota-efficient paginated question loader.
 * - When Firestore is connected: reads ONLY `pageSize + 1` published docs ordered by documentId.
 * - When Firestore is unconnected (Guest Mode): seamlessly serves the local verified question bank.
 */
export async function fetchPublishedQuestionsPage(
  params: CloudQuestionPageParams = {}
): Promise<PaginatedResult<BankQuestion>> {
  const safePageSize = Math.max(1, Math.min(50, params.pageSize ?? 20));
  const db = getFirestoreDb();

  if (!db) {
    const localBank = await loadMergedQuestionBank();
    const pageIndex = params.cursorId && /^\d+$/.test(params.cursorId) ? Number(params.cursorId) : 1;
    const localResult = queryQuestions(localBank, {
      category: params.category,
      difficultyLevel: params.difficultyLevel,
      type: params.type,
      book: params.book,
      page: pageIndex,
      pageSize: safePageSize,
    });
    return {
      items: localResult.items,
      hasMore: localResult.page < localResult.totalPages,
      nextCursorId: localResult.page < localResult.totalPages ? String(localResult.page + 1) : null,
      source: 'local_fallback',
    };
  }

  const startedAt = Date.now();
  const path = 'bibleQuestions';
  try {
    const constraints: QueryConstraint[] = [where('status', '==', 'published')];
    if (params.category && params.category !== 'all') {
      constraints.push(where('category', '==', params.category));
    }
    if (params.difficultyLevel && params.difficultyLevel !== 'all') {
      constraints.push(where('difficultyLevel', '==', params.difficultyLevel));
    }
    if (params.type && params.type !== 'all') {
      constraints.push(where('type', '==', params.type));
    }
    if (params.book && params.book !== 'all') {
      constraints.push(where('book', '==', params.book));
    }
    constraints.push(orderBy(documentId()));
    if (params.cursorId) {
      constraints.push(startAfter(params.cursorId));
    }
    constraints.push(limit(safePageSize + 1));

    const snap = await getDocs(query(collection(db, path), ...constraints));
    trackFirestoreUsage('read', snap.docs.length);

    const hasMore = snap.docs.length > safePageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, safePageSize) : snap.docs;
    const items = pageDocs.map((d) => ({ ...(d.data() as CloudBibleQuestion), id: d.id }));
    const nextCursorId = hasMore ? pageDocs[pageDocs.length - 1]?.id ?? null : null;

    recordCloudEvent({
      level: 'info',
      category: 'firestore',
      operation: 'list_published_questions',
      path,
      message: `Loaded ${items.length} published questions.`,
      latencyMs: Date.now() - startedAt,
    });

    return { items, hasMore, nextCursorId, source: 'firestore' };
  } catch (error) {
    recordCloudEvent({
      level: 'error',
      category: 'firestore',
      operation: 'list_published_questions',
      path,
      message: error instanceof Error ? error.message : String(error),
      latencyMs: Date.now() - startedAt,
    });
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
