import type { BankQuestion } from '../types/questionBank';
import { loadAllBuiltinQuestions } from '../data/questionBank';

const CMS_CUSTOM_KEY = 'holy_vibe_cms_questions_v1';
const CMS_REMOVED_KEY = 'holy_vibe_cms_removed_ids_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or privacy mode fallback — silently ignore so UI stays responsive.
  }
}

export function loadCmsCustomQuestions(): BankQuestion[] {
  const rows = readJson<BankQuestion[]>(CMS_CUSTOM_KEY, []);
  return Array.isArray(rows) ? rows : [];
}

export function saveCmsCustomQuestions(questions: BankQuestion[]): void {
  writeJson(CMS_CUSTOM_KEY, questions);
}

export function loadRemovedBuiltinIds(): string[] {
  const ids = readJson<string[]>(CMS_REMOVED_KEY, []);
  return Array.isArray(ids) ? ids : [];
}

export function saveRemovedBuiltinIds(ids: string[]): void {
  writeJson(CMS_REMOVED_KEY, Array.from(new Set(ids)));
}

/**
 * Merges lazy-loaded built-in verified batches with local CMS custom/edited/imported questions.
 * Custom records with the same ID override built-in records non-destructively.
 */
export async function loadMergedQuestionBank(): Promise<BankQuestion[]> {
  const builtins = await loadAllBuiltinQuestions();
  const custom = loadCmsCustomQuestions();
  const removed = new Set(loadRemovedBuiltinIds());

  const byId = new Map<string, BankQuestion>();
  for (const q of builtins) {
    if (!removed.has(q.id)) {
      byId.set(q.id, q);
    }
  }
  for (const q of custom) {
    byId.set(q.id, q);
  }
  return Array.from(byId.values());
}

export function upsertCmsQuestion(question: BankQuestion): BankQuestion[] {
  const current = loadCmsCustomQuestions();
  const next = current.some((q) => q.id === question.id)
    ? current.map((q) => (q.id === question.id ? question : q))
    : [question, ...current];
  saveCmsCustomQuestions(next);
  // If user re-adds a previously soft-deleted ID, un-remove it.
  const removed = loadRemovedBuiltinIds().filter((id) => id !== question.id);
  saveRemovedBuiltinIds(removed);
  return next;
}

export function removeQuestionById(id: string, isBuiltin: boolean): void {
  const custom = loadCmsCustomQuestions().filter((q) => q.id !== id);
  saveCmsCustomQuestions(custom);
  if (isBuiltin) {
    const removed = loadRemovedBuiltinIds();
    if (!removed.includes(id)) {
      saveRemovedBuiltinIds([...removed, id]);
    }
  }
}

export function appendCmsBatch(questions: BankQuestion[]): BankQuestion[] {
  const current = loadCmsCustomQuestions();
  const existingIds = new Set(current.map((q) => q.id));
  const additions = questions.filter((q) => !existingIds.has(q.id));
  const next = [...additions, ...current];
  saveCmsCustomQuestions(next);
  return next;
}

export function restoreAllBuiltins(): void {
  saveRemovedBuiltinIds([]);
}
