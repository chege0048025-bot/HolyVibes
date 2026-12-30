export type HighlightColor = 'gold' | 'sage' | 'coral' | 'amethyst';

export interface BibleBookCatalogItem {
  id: string;
  name: string;
  testament: 'Old' | 'New';
  chapters: number;
}

export interface BibleVerseItem {
  number: number;
  text: string;
}

export interface BibleChapterData {
  book: string;
  chapter: number;
  translation: string;
  title: string;
  verses: BibleVerseItem[];
  source: 'preloaded' | 'gemini';
}

export interface HighlightRecord {
  id: string;
  book: string;
  chapter: number;
  verseNumber: number;
  verseText: string;
  color: HighlightColor;
  updatedAt: string;
}

export const HIGHLIGHT_COLORS: {
  id: HighlightColor;
  label: string;
  swatchClass: string;
  lightWashClass: string;
  darkWashClass: string;
}[] = [
  {
    id: 'gold',
    label: 'Gold',
    swatchClass: 'bg-amber-400',
    lightWashClass: 'bg-amber-300/35',
    darkWashClass: 'bg-amber-500/20',
  },
  {
    id: 'sage',
    label: 'Sage',
    swatchClass: 'bg-emerald-400',
    lightWashClass: 'bg-emerald-300/30',
    darkWashClass: 'bg-emerald-500/20',
  },
  {
    id: 'coral',
    label: 'Coral',
    swatchClass: 'bg-orange-400',
    lightWashClass: 'bg-orange-300/30',
    darkWashClass: 'bg-orange-500/20',
  },
  {
    id: 'amethyst',
    label: 'Amethyst',
    swatchClass: 'bg-indigo-400',
    lightWashClass: 'bg-indigo-300/30',
    darkWashClass: 'bg-indigo-500/22',
  },
];

export const BIBLE_BOOKS_66: BibleBookCatalogItem[] = [
  // Old Testament (39 books)
  { id: 'genesis', name: 'Genesis', testament: 'Old', chapters: 50 },
  { id: 'exodus', name: 'Exodus', testament: 'Old', chapters: 40 },
  { id: 'leviticus', name: 'Leviticus', testament: 'Old', chapters: 27 },
  { id: 'numbers', name: 'Numbers', testament: 'Old', chapters: 36 },
  { id: 'deuteronomy', name: 'Deuteronomy', testament: 'Old', chapters: 34 },
  { id: 'joshua', name: 'Joshua', testament: 'Old', chapters: 24 },
  { id: 'judges', name: 'Judges', testament: 'Old', chapters: 21 },
  { id: 'ruth', name: 'Ruth', testament: 'Old', chapters: 4 },
  { id: '1-samuel', name: '1 Samuel', testament: 'Old', chapters: 31 },
  { id: '2-samuel', name: '2 Samuel', testament: 'Old', chapters: 24 },
  { id: '1-kings', name: '1 Kings', testament: 'Old', chapters: 22 },
  { id: '2-kings', name: '2 Kings', testament: 'Old', chapters: 25 },
  { id: '1-chronicles', name: '1 Chronicles', testament: 'Old', chapters: 29 },
  { id: '2-chronicles', name: '2 Chronicles', testament: 'Old', chapters: 36 },
  { id: 'ezra', name: 'Ezra', testament: 'Old', chapters: 10 },
  { id: 'nehemiah', name: 'Nehemiah', testament: 'Old', chapters: 13 },
  { id: 'esther', name: 'Esther', testament: 'Old', chapters: 10 },
  { id: 'job', name: 'Job', testament: 'Old', chapters: 42 },
  { id: 'psalms', name: 'Psalms', testament: 'Old', chapters: 150 },
  { id: 'proverbs', name: 'Proverbs', testament: 'Old', chapters: 31 },
  { id: 'ecclesiastes', name: 'Ecclesiastes', testament: 'Old', chapters: 12 },
  { id: 'song-of-solomon', name: 'Song of Solomon', testament: 'Old', chapters: 8 },
  { id: 'isaiah', name: 'Isaiah', testament: 'Old', chapters: 66 },
  { id: 'jeremiah', name: 'Jeremiah', testament: 'Old', chapters: 52 },
  { id: 'lamentations', name: 'Lamentations', testament: 'Old', chapters: 5 },
  { id: 'ezekiel', name: 'Ezekiel', testament: 'Old', chapters: 48 },
  { id: 'daniel', name: 'Daniel', testament: 'Old', chapters: 12 },
  { id: 'hosea', name: 'Hosea', testament: 'Old', chapters: 14 },
  { id: 'joel', name: 'Joel', testament: 'Old', chapters: 3 },
  { id: 'amos', name: 'Amos', testament: 'Old', chapters: 9 },
  { id: 'obadiah', name: 'Obadiah', testament: 'Old', chapters: 1 },
  { id: 'jonah', name: 'Jonah', testament: 'Old', chapters: 4 },
  { id: 'micah', name: 'Micah', testament: 'Old', chapters: 7 },
  { id: 'nahum', name: 'Nahum', testament: 'Old', chapters: 3 },
  { id: 'habakkuk', name: 'Habakkuk', testament: 'Old', chapters: 3 },
  { id: 'zephaniah', name: 'Zephaniah', testament: 'Old', chapters: 3 },
  { id: 'haggai', name: 'Haggai', testament: 'Old', chapters: 2 },
  { id: 'zechariah', name: 'Zechariah', testament: 'Old', chapters: 14 },
  { id: 'malachi', name: 'Malachi', testament: 'Old', chapters: 4 },
  // New Testament (27 books)
  { id: 'matthew', name: 'Matthew', testament: 'New', chapters: 28 },
  { id: 'mark', name: 'Mark', testament: 'New', chapters: 16 },
  { id: 'luke', name: 'Luke', testament: 'New', chapters: 24 },
  { id: 'john', name: 'John', testament: 'New', chapters: 21 },
  { id: 'acts', name: 'Acts', testament: 'New', chapters: 28 },
  { id: 'romans', name: 'Romans', testament: 'New', chapters: 16 },
  { id: '1-corinthians', name: '1 Corinthians', testament: 'New', chapters: 16 },
  { id: '2-corinthians', name: '2 Corinthians', testament: 'New', chapters: 13 },
  { id: 'galatians', name: 'Galatians', testament: 'New', chapters: 6 },
  { id: 'ephesians', name: 'Ephesians', testament: 'New', chapters: 6 },
  { id: 'philippians', name: 'Philippians', testament: 'New', chapters: 4 },
  { id: 'colossians', name: 'Colossians', testament: 'New', chapters: 4 },
  { id: '1-thessalonians', name: '1 Thessalonians', testament: 'New', chapters: 5 },
  { id: '2-thessalonians', name: '2 Thessalonians', testament: 'New', chapters: 3 },
  { id: '1-timothy', name: '1 Timothy', testament: 'New', chapters: 6 },
  { id: '2-timothy', name: '2 Timothy', testament: 'New', chapters: 4 },
  { id: 'titus', name: 'Titus', testament: 'New', chapters: 3 },
  { id: 'philemon', name: 'Philemon', testament: 'New', chapters: 1 },
  { id: 'hebrews', name: 'Hebrews', testament: 'New', chapters: 13 },
  { id: 'james', name: 'James', testament: 'New', chapters: 5 },
  { id: '1-peter', name: '1 Peter', testament: 'New', chapters: 5 },
  { id: '2-peter', name: '2 Peter', testament: 'New', chapters: 3 },
  { id: '1-john', name: '1 John', testament: 'New', chapters: 5 },
  { id: '2-john', name: '2 John', testament: 'New', chapters: 1 },
  { id: '3-john', name: '3 John', testament: 'New', chapters: 1 },
  { id: 'jude', name: 'Jude', testament: 'New', chapters: 1 },
  { id: 'revelation', name: 'Revelation', testament: 'New', chapters: 22 },
];

export function makeChapterKey(bookName: string, chapter: number): string {
  return `${bookName.trim().toLowerCase().replace(/\s+/g, '-')}-${chapter}`;
}

export function makeVerseHighlightId(bookName: string, chapter: number, verseNumber: number): string {
  return `${makeChapterKey(bookName, chapter)}-v${verseNumber}`;
}

export function formatVerseReference(bookName: string, chapter: number, verseNumber: number): string {
  return `${bookName} ${chapter}:${verseNumber}`;
}

export function findCatalogBook(bookNameOrId: string): BibleBookCatalogItem | undefined {
  const norm = bookNameOrId.trim().toLowerCase();
  return BIBLE_BOOKS_66.find(
    (b) => b.id === norm || b.name.toLowerCase() === norm
  );
}

export function isValidBookAndChapter(bookNameOrId: string, chapter: number): boolean {
  const book = findCatalogBook(bookNameOrId);
  if (!book) return false;
  return Number.isInteger(chapter) && chapter >= 1 && chapter <= book.chapters;
}

export function buildChapterSpeechText(chapter: BibleChapterData): string {
  const verseText = chapter.verses
    .map((v) => `${v.text}`)
    .join(' ');
  return `${chapter.book} chapter ${chapter.chapter}. ${chapter.title}. ${verseText}`;
}
