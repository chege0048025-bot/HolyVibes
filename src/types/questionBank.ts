export const QUESTION_CATEGORIES_50 = [
  // Old Testament (21)
  'Genesis & Creation',
  'Noah & the Flood',
  'Abraham, Isaac & Jacob',
  'Joseph in Egypt',
  'Moses & the Exodus',
  'The Ten Commandments',
  'Joshua & the Promised Land',
  'The Judges',
  'Ruth & Naomi',
  'Samuel & Saul',
  'King David',
  'King Solomon',
  'Kings of Israel & Judah',
  'Elijah & Elisha',
  'Major Prophets',
  'Minor Prophets',
  'Daniel & the Lions',
  'Esther & Courage',
  'Nehemiah & Ezra',
  'Psalms',
  'Proverbs & Wisdom',
  // New Testament (14)
  'Gospel of Matthew',
  'Gospel of Mark',
  'Gospel of Luke',
  'Gospel of John',
  'Birth & Childhood of Jesus',
  'Ministry of Jesus',
  'Parables of Jesus',
  'Miracles of Jesus',
  'Sermon on the Mount',
  'Disciples & Apostles',
  'Crucifixion & Resurrection',
  'Acts & the Early Church',
  "Paul's Missionary Journeys",
  'New Testament Epistles',
  'Revelation & Prophecy',
  // Characters, History & Geography (6)
  'Women of the Bible',
  'Heroes of Faith',
  'Bible Villains & Challenges',
  'Bible Geography & Cities',
  'Bible History & Timeline',
  'Biblical Languages & Literature',
  // Christian Living & Formation (8)
  'Christian Character',
  'Faith & Spiritual Growth',
  'Prayer & Worship',
  'Leadership & Service',
  'Forgiveness & Love',
  'Relationships & Wisdom',
  'Scripture Memorisation',
  'Modern Christian Dilemmas',
] as const;

export type QuestionCategory = (typeof QUESTION_CATEGORIES_50)[number];

export type DifficultyLabel = 'Beginner' | 'Easy' | 'Intermediate' | 'Advanced' | 'Expert';
export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export const DIFFICULTY_LEVELS: ReadonlyArray<{
  level: DifficultyLevel;
  label: DifficultyLabel;
  shortDesc: string;
  targetTier: 'explorer' | 'trailblazer' | 'scholar';
  xpBase: number;
  talentBase: number;
}> = [
  { level: 1, label: 'Beginner', shortDesc: 'Core Bible stories & heroes', targetTier: 'explorer', xpBase: 20, talentBase: 10 },
  { level: 2, label: 'Easy', shortDesc: 'Key chapters, quotes & places', targetTier: 'explorer', xpBase: 25, talentBase: 12 },
  { level: 3, label: 'Intermediate', shortDesc: 'Cross-book themes & context', targetTier: 'trailblazer', xpBase: 30, talentBase: 15 },
  { level: 4, label: 'Advanced', shortDesc: 'Historical depth & epistles', targetTier: 'scholar', xpBase: 40, talentBase: 20 },
  { level: 5, label: 'Expert', shortDesc: 'Tournament-level Scripture detail', targetTier: 'scholar', xpBase: 55, talentBase: 30 },
];

export const QUESTION_FORMATS_18 = [
  'multiple_choice',
  'true_false',
  'fill_blank',
  'who_am_i',
  'who_said_it',
  'identify_character',
  'complete_scripture',
  'arrange_events',
  'match_characters',
  'match_books',
  'identify_book',
  'biblical_geography',
  'scenario',
  'passage_interpretation',
  'chronological',
  'image_identification',
  'scripture_reference',
  'find_incorrect',
] as const;

export type QuestionFormat = (typeof QUESTION_FORMATS_18)[number];

export const QUESTION_FORMAT_LABELS: Record<QuestionFormat, string> = {
  multiple_choice: 'Multiple Choice',
  true_false: 'True or False',
  fill_blank: 'Fill in the Blank',
  who_am_i: 'Who Am I?',
  who_said_it: 'Who Said It?',
  identify_character: 'Identify the Character',
  complete_scripture: 'Complete the Scripture',
  arrange_events: 'Arrange Events in Order',
  match_characters: 'Match Characters',
  match_books: 'Match Books',
  identify_book: 'Identify the Book',
  biblical_geography: 'Biblical Geography',
  scenario: 'Real-Life Scenario',
  passage_interpretation: 'Passage Interpretation',
  chronological: 'Chronological Order',
  image_identification: 'Image / Symbol Clue',
  scripture_reference: 'Scripture Reference',
  find_incorrect: 'Find the Incorrect Statement',
};

export type VerificationStatus = 'verified' | 'draft' | 'needs_review';
export type QuestionSource = 'curated_builtin' | 'legacy_fallback' | 'cms_custom' | 'cms_import';

export interface BankQuestion {
  id: string;
  category: QuestionCategory;
  book: string;
  reference: string;
  difficulty: DifficultyLabel;
  difficultyLevel: DifficultyLevel;
  type: QuestionFormat;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  context: string;
  tags: string[];
  source: QuestionSource;
  verificationStatus: VerificationStatus;
}

export interface QuestionBatchMeta {
  id: string;
  label: string;
  description: string;
  testamentFocus: 'Old Testament' | 'New Testament' | 'Cross-Testament & Living' | 'Legacy Core';
  expectedCount: number;
}

export interface QuestionFilter {
  search?: string;
  category?: QuestionCategory | 'all';
  difficultyLevel?: DifficultyLevel | 'all';
  type?: QuestionFormat | 'all';
  book?: string | 'all';
  verificationStatus?: VerificationStatus | 'all';
  tag?: string;
  page?: number;
  pageSize?: number;
}

export interface QuestionQueryResult {
  items: BankQuestion[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface QuestionBankStats {
  total: number;
  verifiedCount: number;
  draftCount: number;
  needsReviewCount: number;
  customCount: number;
  byCategory: Record<string, number>;
  byDifficultyLevel: Record<DifficultyLevel, number>;
  byFormat: Record<string, number>;
  byBook: Record<string, number>;
  coveredCategoriesCount: number;
  coveredFormatsCount: number;
}

export interface QuestionValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface BatchImportPreview {
  accepted: BankQuestion[];
  rejected: Array<{ index: number; questionPreview: string; reasons: string[] }>;
  duplicates: Array<{ index: number; questionPreview: string; matchedId: string; similarity: number }>;
}
