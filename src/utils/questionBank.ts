import {
  DIFFICULTY_LEVELS,
  QUESTION_CATEGORIES_50,
  QUESTION_FORMATS_18,
  type BankQuestion,
  type BatchImportPreview,
  type DifficultyLabel,
  type DifficultyLevel,
  type QuestionBankStats,
  type QuestionCategory,
  type QuestionFilter,
  type QuestionFormat,
  type QuestionQueryResult,
  type QuestionSource,
  type QuestionValidationResult,
  type VerificationStatus,
} from '../types/questionBank';
import type { ArenaQuestion } from '../types/holyVibe';

const VALID_CATEGORY_SET = new Set<string>(QUESTION_CATEGORIES_50);
const VALID_FORMAT_SET = new Set<string>(QUESTION_FORMATS_18);

const DIFFICULTY_BY_LEVEL: Record<DifficultyLevel, DifficultyLabel> = {
  1: 'Beginner',
  2: 'Easy',
  3: 'Intermediate',
  4: 'Advanced',
  5: 'Expert',
};

const LEVEL_BY_LABEL: Record<string, DifficultyLevel> = {
  beginner: 1,
  easy: 2,
  intermediate: 3,
  advanced: 4,
  expert: 5,
  explorer: 1,
  trailblazer: 3,
  scholar: 4,
};

// Broad valid Scripture reference pattern: e.g. "John 3:16", "1 Samuel 17:45-47", "Psalm 23:1–4", "Genesis 1"
const SCRIPTURE_REF_REGEX =
  /^([1-3]\s+)?[A-Za-z][A-Za-z\s]+?\s+\d+(:\d+(\s*[-–—]\s*\d+)?(,\s*\d+)*)?(\s*[-–—]\s*\d+(:\d+)?)?$/;

export function normalizeQuestionText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’"“”.,!?;:()[\]{}\-–—_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTokenSet(text: string): Set<string> {
  const stopWords = new Set(['the', 'and', 'for', 'that', 'this', 'with', 'from', 'was', 'were', 'are', 'who', 'what', 'which', 'when', 'where', 'did', 'does', 'into', 'his', 'her']);
  const tokens = normalizeQuestionText(text)
    .split(' ')
    .filter((t) => t.length >= 2 && !stopWords.has(t));
  return new Set(tokens);
}

export function computeQuestionSimilarity(a: string, b: string): number {
  const normA = normalizeQuestionText(a);
  const normB = normalizeQuestionText(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const setA = getTokenSet(a);
  const setB = getTokenSet(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function isValidScriptureReference(ref: string): boolean {
  const trimmed = ref.trim();
  if (!trimmed || trimmed.length < 3) return false;
  return SCRIPTURE_REF_REGEX.test(trimmed);
}

export function inferDifficultyLevel(value: unknown): DifficultyLevel {
  if (typeof value === 'number' && value >= 1 && value <= 5) {
    return Math.round(value) as DifficultyLevel;
  }
  if (typeof value === 'string') {
    const key = value.trim().toLowerCase();
    if (LEVEL_BY_LABEL[key]) return LEVEL_BY_LABEL[key];
    const parsed = Number(key);
    if (parsed >= 1 && parsed <= 5) return Math.round(parsed) as DifficultyLevel;
  }
  return 2;
}

export function difficultyLabelFromLevel(level: DifficultyLevel): DifficultyLabel {
  return DIFFICULTY_BY_LEVEL[level] || 'Easy';
}

export function validateQuestion(q: Partial<BankQuestion>): QuestionValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!q.id || typeof q.id !== 'string' || q.id.trim().length < 2) {
    errors.push('Missing or invalid question id.');
  }
  if (!q.category || !VALID_CATEGORY_SET.has(q.category)) {
    errors.push(`Category "${String(q.category ?? '')}" is not one of the 50 supported categories.`);
  }
  if (!q.book || typeof q.book !== 'string' || q.book.trim().length < 2) {
    errors.push('Missing Bible book name.');
  }
  if (!q.reference || typeof q.reference !== 'string' || !isValidScriptureReference(q.reference)) {
    errors.push(`Invalid Scripture reference "${String(q.reference ?? '')}".`);
  }
  if (!q.type || !VALID_FORMAT_SET.has(q.type)) {
    errors.push(`Question format "${String(q.type ?? '')}" is not one of the 18 supported formats.`);
  }
  if (!q.difficultyLevel || q.difficultyLevel < 1 || q.difficultyLevel > 5) {
    errors.push('Difficulty level must be an integer from 1 to 5.');
  }
  if (!q.question || typeof q.question !== 'string' || q.question.trim().length < 8) {
    errors.push('Question text must be at least 8 characters.');
  }

  const options = Array.isArray(q.options)
    ? q.options.map((o) => String(o).trim()).filter(Boolean)
    : [];
  const minOptions = q.type === 'true_false' ? 2 : 3;
  if (options.length < minOptions) {
    errors.push(`At least ${minOptions} non-empty answer options are required.`);
  }
  if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
    errors.push('Answer options must be distinct.');
  }
  if (!q.correctAnswer || !options.includes(q.correctAnswer.trim())) {
    errors.push('correctAnswer must match one of the provided options exactly.');
  }
  if (!q.explanation || typeof q.explanation !== 'string' || q.explanation.trim().length < 15) {
    errors.push('Explanation must be at least 15 characters.');
  }
  if (!q.context || typeof q.context !== 'string' || q.context.trim().length < 8) {
    warnings.push('Historical or thematic context is short or missing.');
  }
  if (!Array.isArray(q.tags) || q.tags.length === 0) {
    warnings.push('Add at least one tag to improve search and filtering.');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateAndDeduplicateBatch(
  candidates: Partial<BankQuestion>[],
  existingQuestions: BankQuestion[] = [],
  similarityThreshold = 0.85
): BatchImportPreview {
  const accepted: BankQuestion[] = [];
  const rejected: BatchImportPreview['rejected'] = [];
  const duplicates: BatchImportPreview['duplicates'] = [];

  const seenIds = new Set(existingQuestions.map((q) => q.id));
  const seenNormalized = new Map<string, string>();
  for (const eq of existingQuestions) {
    seenNormalized.set(normalizeQuestionText(eq.question), eq.id);
  }
  const comparisonPool: Array<{ id: string; text: string }> = existingQuestions.map((eq) => ({
    id: eq.id,
    text: eq.question,
  }));

  candidates.forEach((raw, index) => {
    const preview = String(raw.question ?? '').slice(0, 72) || `Row ${index + 1}`;
    const level = inferDifficultyLevel(raw.difficultyLevel ?? raw.difficulty);
    const normalized: BankQuestion = {
      id: String(raw.id ?? `cms-${Date.now()}-${index}`).trim(),
      category: (raw.category as QuestionCategory) ?? 'Genesis & Creation',
      book: String(raw.book ?? '').trim(),
      reference: String(raw.reference ?? '').trim(),
      difficulty: difficultyLabelFromLevel(level),
      difficultyLevel: level,
      type: (raw.type as QuestionFormat) ?? 'multiple_choice',
      question: String(raw.question ?? '').trim(),
      options: Array.isArray(raw.options) ? raw.options.map((o) => String(o).trim()) : [],
      correctAnswer: String(raw.correctAnswer ?? '').trim(),
      explanation: String(raw.explanation ?? '').trim(),
      context: String(raw.context ?? '').trim() || 'Scripture study question.',
      tags: Array.isArray(raw.tags)
        ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
        : [],
      source: (raw.source as QuestionSource) ?? 'cms_import',
      verificationStatus: (raw.verificationStatus as VerificationStatus) ?? 'draft',
    };

    const validation = validateQuestion(normalized);
    if (!validation.valid) {
      rejected.push({ index, questionPreview: preview, reasons: validation.errors });
      return;
    }

    if (seenIds.has(normalized.id)) {
      duplicates.push({
        index,
        questionPreview: preview,
        matchedId: normalized.id,
        similarity: 1,
      });
      return;
    }

    const normText = normalizeQuestionText(normalized.question);
    const exactMatch = seenNormalized.get(normText);
    if (exactMatch) {
      duplicates.push({
        index,
        questionPreview: preview,
        matchedId: exactMatch,
        similarity: 1,
      });
      return;
    }

    let bestMatch: { id: string; sim: number } | null = null;
    for (const poolItem of comparisonPool) {
      const sim = computeQuestionSimilarity(normalized.question, poolItem.text);
      if (sim >= similarityThreshold && (!bestMatch || sim > bestMatch.sim)) {
        bestMatch = { id: poolItem.id, sim };
      }
    }
    if (bestMatch) {
      duplicates.push({
        index,
        questionPreview: preview,
        matchedId: bestMatch.id,
        similarity: Math.round(bestMatch.sim * 100) / 100,
      });
      return;
    }

    seenIds.add(normalized.id);
    seenNormalized.set(normText, normalized.id);
    comparisonPool.push({ id: normalized.id, text: normalized.question });
    accepted.push(normalized);
  });

  return { accepted, rejected, duplicates };
}

export function queryQuestions(questions: BankQuestion[], filter: QuestionFilter = {}): QuestionQueryResult {
  const search = (filter.search ?? '').trim().toLowerCase();
  const tag = (filter.tag ?? '').trim().toLowerCase();

  const filtered = questions.filter((q) => {
    if (filter.category && filter.category !== 'all' && q.category !== filter.category) return false;
    if (
      filter.difficultyLevel &&
      filter.difficultyLevel !== 'all' &&
      q.difficultyLevel !== filter.difficultyLevel
    ) {
      return false;
    }
    if (filter.type && filter.type !== 'all' && q.type !== filter.type) return false;
    if (filter.book && filter.book !== 'all' && q.book.toLowerCase() !== filter.book.toLowerCase()) return false;
    if (
      filter.verificationStatus &&
      filter.verificationStatus !== 'all' &&
      q.verificationStatus !== filter.verificationStatus
    ) {
      return false;
    }
    if (tag && !q.tags.some((t) => t.toLowerCase().includes(tag))) return false;
    if (search) {
      const haystack = `${q.question} ${q.category} ${q.book} ${q.reference} ${q.explanation} ${q.context} ${q.tags.join(' ')}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  const pageSize = Math.max(1, Math.min(100, filter.pageSize ?? 12));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(totalPages, filter.page ?? 1));
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function computeQuestionBankStats(questions: BankQuestion[]): QuestionBankStats {
  const byCategory: Record<string, number> = {};
  const byDifficultyLevel: Record<DifficultyLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const byFormat: Record<string, number> = {};
  const byBook: Record<string, number> = {};

  let verifiedCount = 0;
  let draftCount = 0;
  let needsReviewCount = 0;
  let customCount = 0;

  for (const q of questions) {
    byCategory[q.category] = (byCategory[q.category] ?? 0) + 1;
    byDifficultyLevel[q.difficultyLevel] = (byDifficultyLevel[q.difficultyLevel] ?? 0) + 1;
    byFormat[q.type] = (byFormat[q.type] ?? 0) + 1;
    byBook[q.book] = (byBook[q.book] ?? 0) + 1;

    if (q.verificationStatus === 'verified') verifiedCount += 1;
    else if (q.verificationStatus === 'draft') draftCount += 1;
    else needsReviewCount += 1;

    if (q.source === 'cms_custom' || q.source === 'cms_import') customCount += 1;
  }

  return {
    total: questions.length,
    verifiedCount,
    draftCount,
    needsReviewCount,
    customCount,
    byCategory,
    byDifficultyLevel,
    byFormat,
    byBook,
    coveredCategoriesCount: Object.keys(byCategory).length,
    coveredFormatsCount: Object.keys(byFormat).length,
  };
}

export function parseQuestionsJson(rawJson: string): { rows: Partial<BankQuestion>[]; error?: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : null;
    if (!list) {
      return { rows: [], error: 'JSON must be an array of questions or an object with a "questions" array.' };
    }
    return { rows: list };
  } catch (err) {
    return {
      rows: [],
      error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON format.',
    };
  }
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Expected CSV header columns:
 * id,category,book,reference,difficultyLevel,type,question,options,correctAnswer,explanation,context,tags
 * where options and tags use "|" as delimiter (e.g. "David|Saul|Solomon|Moses").
 */
export function parseQuestionsCsv(rawCsv: string): { rows: Partial<BankQuestion>[]; error?: string } {
  const lines = rawCsv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { rows: [], error: 'CSV must include a header row and at least one question row.' };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name.toLowerCase());

  if (idx('question') === -1 || idx('options') === -1 || idx('correctanswer') === -1) {
    return {
      rows: [],
      error: 'CSV header must include at least: question, options, correctAnswer (plus category, book, reference, difficultyLevel, type, explanation).',
    };
  }

  const rows: Partial<BankQuestion>[] = [];
  for (let r = 1; r < lines.length; r += 1) {
    const cols = splitCsvLine(lines[r]);
    const get = (name: string) => {
      const i = idx(name);
      return i >= 0 ? cols[i] ?? '' : '';
    };
    const level = inferDifficultyLevel(get('difficultyLevel') || get('difficulty'));
    rows.push({
      id: get('id') || `csv-${Date.now()}-${r}`,
      category: (get('category') as QuestionCategory) || 'Genesis & Creation',
      book: get('book'),
      reference: get('reference'),
      difficultyLevel: level,
      difficulty: difficultyLabelFromLevel(level),
      type: (get('type') as QuestionFormat) || 'multiple_choice',
      question: get('question'),
      options: get('options')
        .split('|')
        .map((o) => o.trim())
        .filter(Boolean),
      correctAnswer: get('correctAnswer'),
      explanation: get('explanation'),
      context: get('context'),
      tags: get('tags')
        .split('|')
        .map((t) => t.trim())
        .filter(Boolean),
      source: 'cms_import',
      verificationStatus: 'draft',
    });
  }

  return { rows };
}

export function bankQuestionToArenaQuestion(q: BankQuestion): ArenaQuestion {
  const meta = DIFFICULTY_LEVELS.find((d) => d.level === q.difficultyLevel) ?? DIFFICULTY_LEVELS[1];
  const padded = [...q.options.slice(0, 4)];
  const fillerOptions = ['Not stated in Scripture', 'Only in the Old Testament', 'None of these options', 'Cannot be determined'];
  let fillerIdx = 0;
  while (padded.length < 4) {
    const candidate = fillerOptions[fillerIdx % fillerOptions.length];
    fillerIdx += 1;
    if (!padded.some((p) => p.toLowerCase() === candidate.toLowerCase())) {
      padded.push(candidate);
    }
  }
  const rawIndex = padded.indexOf(q.correctAnswer);
  const correctIndex = (rawIndex >= 0 && rawIndex <= 3 ? rawIndex : 0) as 0 | 1 | 2 | 3;
  return {
    id: q.id,
    topic: q.category,
    tier: meta.targetTier,
    question: q.question,
    options: [padded[0], padded[1], padded[2], padded[3]],
    correctIndex,
    scriptureRef: q.reference,
    explanation: q.explanation,
    xpReward: meta.xpBase,
    talentReward: meta.talentBase,
  };
}

export function getBookFromReference(ref: string): string {
  const match = ref.trim().match(/^([1-3]\s+)?[A-Za-z][A-Za-z\s]+/);
  return match ? match[0].trim() : 'Bible';
}

export function selectBankQuestionsForMode(
  bank: BankQuestion[],
  modeId: string,
  count: 5 | 10 | 15,
  difficultyFilter: DifficultyLevel | 'all' = 'all',
  rng: () => number = Math.random
): BankQuestion[] {
  const modeMatchers: Record<string, (q: BankQuestion) => boolean> = {
    'bible-master': () => true,
    'old-testament-championship': (q) => OT_BOOKS.has(q.book) || OT_CATEGORIES.has(q.category),
    'new-testament-championship': (q) => NT_BOOKS.has(q.book) || NT_CATEGORIES.has(q.category),
    'who-am-i': (q) => q.type === 'who_am_i' || q.type === 'identify_character',
    'who-said-it': (q) => q.type === 'who_said_it',
    'complete-the-verse': (q) => q.type === 'complete_scripture' || q.type === 'fill_blank',
    'bible-geography': (q) => q.type === 'biblical_geography' || q.category === 'Bible Geography & Cities',
    'biblical-timeline': (q) => q.type === 'chronological' || q.type === 'arrange_events' || q.category === 'Bible History & Timeline',
    'identify-the-parable': (q) => q.category === 'Parables of Jesus' || q.tags.includes('parable'),
    'miracle-challenge': (q) => q.category === 'Miracles of Jesus' || q.tags.includes('miracle'),
    'apostles-challenge': (q) => q.category === 'Disciples & Apostles' || q.category === 'Acts & the Early Church' || q.category === "Paul's Missionary Journeys",
    'women-of-the-bible': (q) => q.category === 'Women of the Bible' || q.category === 'Ruth & Naomi' || q.category === 'Esther & Courage',
    'kings-and-prophets': (q) =>
      q.category === 'King David' ||
      q.category === 'King Solomon' ||
      q.category === 'Kings of Israel & Judah' ||
      q.category === 'Elijah & Elisha' ||
      q.category === 'Major Prophets' ||
      q.category === 'Minor Prophets',
    'scripture-memory': (q) => q.category === 'Scripture Memorisation' || q.type === 'complete_scripture' || q.type === 'scripture_reference',
    'expert-tournament': (q) => q.difficultyLevel >= 4,
  };

  const matcher = modeMatchers[modeId] ?? (() => true);
  const byDifficulty =
    difficultyFilter === 'all'
      ? bank
      : bank.filter((q) => q.difficultyLevel === difficultyFilter);

  const primaryPool = byDifficulty.filter(matcher);
  const fallbackPool =
    primaryPool.length >= count
      ? []
      : bank.filter((q) => matcher(q) && !primaryPool.some((p) => p.id === q.id));
  const extraPool =
    primaryPool.length + fallbackPool.length >= count
      ? []
      : byDifficulty.filter(
          (q) => !primaryPool.some((p) => p.id === q.id) && !fallbackPool.some((p) => p.id === q.id)
        );
  const remainder = bank.filter(
    (q) =>
      !primaryPool.some((p) => p.id === q.id) &&
      !fallbackPool.some((p) => p.id === q.id) &&
      !extraPool.some((p) => p.id === q.id)
  );

  const shuffle = <T,>(items: T[]): T[] => {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const combined = [...shuffle(primaryPool), ...shuffle(fallbackPool), ...shuffle(extraPool), ...shuffle(remainder)];
  return combined.slice(0, Math.min(count, combined.length));
}

const OT_BOOKS = new Set([
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra',
  'Nehemiah', 'Esther', 'Job', 'Psalm', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon',
  'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
  'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
]);

const NT_BOOKS = new Set([
  'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians',
  'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians',
  '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter',
  '1 John', '2 John', '3 John', 'Jude', 'Revelation',
]);

const OT_CATEGORIES = new Set<string>(QUESTION_CATEGORIES_50.slice(0, 21));
const NT_CATEGORIES = new Set<string>(QUESTION_CATEGORIES_50.slice(21, 36));
