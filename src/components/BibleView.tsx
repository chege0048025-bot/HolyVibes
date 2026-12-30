import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Headphones,
  Loader2,
  Moon,
  Pause,
  Play,
  Share2,
  Sparkles,
  Square,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getPreloadedChapter, QUICK_JUMP_CHAPTERS } from '../data/bibleLibrary';
import { TIER_LIST } from '../data/content';
import type { DevotionalJournalEntry, MemoryReviewRecord, UserProfile } from '../types/holyVibe';
import {
  BIBLE_BOOKS_66,
  buildChapterSpeechText,
  findCatalogBook,
  formatVerseReference,
  HIGHLIGHT_COLORS,
  makeChapterKey,
  makeVerseHighlightId,
  type BibleChapterData,
  type BibleVerseItem,
  type HighlightColor,
  type HighlightRecord,
} from '../utils/bible';
import type { MemoryRating } from '../utils/memoryLab';
import { AskSelahDrawer } from './AskSelahDrawer';
import { BibleGeographyView } from './BibleGeographyView';
import { BibleStudyCompanionView } from './BibleStudyCompanionView';
import { BookExplorerView } from './BookExplorerView';
import { DevotionalsView } from './DevotionalsView';
import { LivingWordView } from './LivingWordView';
import { PeopleOfBibleView } from './PeopleOfBibleView';
import { ReadingPlansPanel } from './ReadingPlansPanel';
import { ScriptureMemoryView } from './ScriptureMemoryView';
import { StoriesView } from './StoriesView';
import { TimelineSection } from './TimelineSection';
import { VerseShareCardModal } from './VerseShareCardModal';

export type BibleSubTab =
  | 'read'
  | 'plans'
  | 'stories'
  | 'people'
  | 'timeline'
  | 'atlas'
  | 'books'
  | 'memory'
  | 'devotion'
  | 'living'
  | 'selah';

const SPEECH_SPEEDS = [0.75, 1, 1.25, 1.5] as const;

interface BibleViewProps {
  profile: UserProfile;
  highlights: Record<string, HighlightRecord>;
  initialSection?: BibleSubTab;
  savedStoryIds?: string[];
  completedStoryIds?: string[];
  exploredBookIds?: string[];
  memorizedVerseIds?: string[];
  memoryReviewRecords?: Record<string, MemoryReviewRecord>;
  memoryDailyGoal?: number;
  bookmarkedDevotionalIds?: string[];
  completedDevotionalIds?: string[];
  devotionalJournalEntries?: DevotionalJournalEntry[];
  completedLivingActionIds?: string[];
  onToggleSaveStory?: (storyId: string) => void;
  onToggleCompletedStory?: (storyId: string) => void;
  onToggleExploredBook?: (bookId: string) => void;
  onToggleMemorizedVerse?: (verseId: string, reference: string) => void;
  onRateMemoryVerse?: (verseId: string, rating: MemoryRating) => void;
  onChangeMemoryDailyGoal?: (goal: number) => void;
  onToggleBookmarkDevotional?: (id: string) => void;
  onToggleCompletedDevotional?: (id: string) => void;
  onSaveDevotionalJournal?: (devotionalId: string, text: string) => void;
  onToggleLivingAction?: (topicId: string) => void;
  onLaunchTrivia?: (topic: string) => void;
  onCelebrate?: () => void;
  onSetHighlight: (
    book: string,
    chapter: number,
    verseNumber: number,
    verseText: string,
    color: HighlightColor
  ) => void;
  onClearHighlight: (highlightId: string) => void;
  onCompleteChapter: (chapterKey: string, xpReward: number, label: string) => void;
  onNotify: (message: string) => void;
}

export function BibleView({
  profile,
  highlights,
  initialSection = 'read',
  savedStoryIds = [],
  completedStoryIds = [],
  exploredBookIds = [],
  memorizedVerseIds = [],
  memoryReviewRecords = {},
  memoryDailyGoal = 2,
  bookmarkedDevotionalIds = [],
  completedDevotionalIds = [],
  devotionalJournalEntries = [],
  completedLivingActionIds = [],
  onToggleSaveStory,
  onToggleCompletedStory,
  onToggleExploredBook,
  onToggleMemorizedVerse,
  onRateMemoryVerse,
  onChangeMemoryDailyGoal,
  onToggleBookmarkDevotional,
  onToggleCompletedDevotional,
  onSaveDevotionalJournal,
  onToggleLivingAction,
  onLaunchTrivia,
  onCelebrate,
  onSetHighlight,
  onClearHighlight,
  onCompleteChapter,
  onNotify,
}: BibleViewProps) {
  const tierMeta = TIER_LIST.find((t) => t.id === profile.tier) ?? TIER_LIST[1];
  const [subTab, setSubTab] = useState<BibleSubTab>(initialSection);

  useEffect(() => {
    setSubTab(initialSection);
  }, [initialSection]);

  // Reader-local Light/Dark preference (independent of global theme)
  const [readerTheme, setReaderTheme] = useState<'light' | 'dark'>(
    profile.darkMode ? 'dark' : 'light'
  );
  const isReaderDark = readerTheme === 'dark';

  // Selected book & chapter state
  const [selectedBookName, setSelectedBookName] = useState('Genesis');
  const [selectedChapterNum, setSelectedChapterNum] = useState(1);

  const [chapterData, setChapterData] = useState<BibleChapterData | null>(() =>
    getPreloadedChapter('Genesis', 1)
  );
  const [loadingChapter, setLoadingChapter] = useState(false);
  const [chapterError, setChapterError] = useState('');

  // Selected verse for Floating Action Pill / Share Card / Ask Selah Drawer
  const [selectedVerse, setSelectedVerse] = useState<BibleVerseItem | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selahDrawerOpen, setSelahDrawerOpen] = useState(false);

  // Web Speech API audio state
  const [speechState, setSpeechState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [speechRate, setSpeechRate] = useState<number>(1);
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const activeBookMeta = useMemo(
    () => findCatalogBook(selectedBookName) ?? BIBLE_BOOKS_66[0],
    [selectedBookName]
  );

  const oldTestamentBooks = useMemo(
    () => BIBLE_BOOKS_66.filter((b) => b.testament === 'Old'),
    []
  );
  const newTestamentBooks = useMemo(
    () => BIBLE_BOOKS_66.filter((b) => b.testament === 'New'),
    []
  );

  const currentChapterKey = makeChapterKey(activeBookMeta.name, selectedChapterNum);
  const completedChapters = profile.completedChapters ?? [];
  const isChapterRead = completedChapters.includes(currentChapterKey);

  // Stop speech cleanly
  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setSpeechState('idle');
  }, []);

  // Load chapter (preloaded instantly, or /api/bible-chapter via Gemini)
  const loadChapter = useCallback(
    async (bookName: string, chapterNum: number) => {
      stopSpeech();
      setSelectedVerse(null);
      setShareModalOpen(false);
      setSelahDrawerOpen(false);
      setChapterError('');

      const preloaded = getPreloadedChapter(bookName, chapterNum);
      if (preloaded) {
        setChapterData(preloaded);
        setLoadingChapter(false);
        return;
      }

      setLoadingChapter(true);
      setChapterData(null);
      try {
        const res = await fetch('/api/bible-chapter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            book: bookName,
            chapter: chapterNum,
            tier: profile.tier,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setChapterError(
            data?.error || `Could not load ${bookName} ${chapterNum} right now.`
          );
          return;
        }
        if (data?.chapter) {
          setChapterData(data.chapter as BibleChapterData);
        }
      } catch {
        setChapterError(`Could not connect to load ${bookName} ${chapterNum}.`);
      } finally {
        setLoadingChapter(false);
      }
    },
    [profile.tier, stopSpeech]
  );

  useEffect(() => {
    void loadChapter(selectedBookName, selectedChapterNum);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBookName, selectedChapterNum]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  // Listen to Chapter (Web Speech API)
  const handleToggleSpeech = () => {
    if (!speechSupported || !chapterData) return;

    if (speechState === 'playing') {
      window.speechSynthesis.pause();
      setSpeechState('paused');
      return;
    }

    if (speechState === 'paused') {
      window.speechSynthesis.resume();
      setSpeechState('playing');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(buildChapterSpeechText(chapterData));
    utterance.rate = speechRate;
    utterance.pitch = 1;
    utterance.onend = () => {
      utteranceRef.current = null;
      setSpeechState('idle');
    };
    utterance.onerror = () => {
      utteranceRef.current = null;
      setSpeechState('idle');
    };
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setSpeechState('playing');
  };

  const handleChangeSpeechRate = (nextRate: number) => {
    setSpeechRate(nextRate);
    if (speechState !== 'idle' && speechSupported && chapterData) {
      // Restart smoothly at the newly selected speed
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(buildChapterSpeechText(chapterData));
      utterance.rate = nextRate;
      utterance.onend = () => {
        utteranceRef.current = null;
        setSpeechState('idle');
      };
      utterance.onerror = () => {
        utteranceRef.current = null;
        setSpeechState('idle');
      };
      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
      setSpeechState('playing');
    }
  };

  const handleSelectBook = (nextBookName: string) => {
    setSelectedBookName(nextBookName);
    setSelectedChapterNum(1);
  };

  const handleStepChapter = (delta: -1 | 1) => {
    const next = selectedChapterNum + delta;
    if (next >= 1 && next <= activeBookMeta.chapters) {
      setSelectedChapterNum(next);
    }
  };

  const handleOpenBookInReader = (bookName: string, chapter = 1) => {
    setSelectedBookName(bookName);
    setSelectedChapterNum(Math.max(1, chapter));
    setSubTab('read');
  };

  const selectedHighlightId = selectedVerse
    ? makeVerseHighlightId(activeBookMeta.name, selectedChapterNum, selectedVerse.number)
    : '';
  const selectedHighlight = selectedHighlightId ? highlights[selectedHighlightId] : undefined;

  const chapterHighlightsCount = useMemo(() => {
    const prefix = `${currentChapterKey}-v`;
    return Object.keys(highlights).filter((id) => id.startsWith(prefix)).length;
  }, [currentChapterKey, highlights]);

  return (
    <div className="space-y-5 pb-24">
      {/* Page Header + Section Switcher */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
              Bible World · {tierMeta.name} ({tierMeta.translation})
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171321] dark:text-white">
              {subTab === 'plans'
                ? 'Student Reading Plans'
                : subTab === 'stories'
                ? 'Bible Story Theatre'
                : subTab === 'people'
                ? 'People of the Bible'
                : subTab === 'timeline'
                ? 'Bible Timeline'
                : subTab === 'atlas'
                ? 'Bible World Atlas'
                : subTab === 'books'
                ? '66-Book Explorer'
                : subTab === 'memory'
                ? 'Scripture Memory Lab'
                : subTab === 'devotion'
                ? 'Daily Devotion'
                : subTab === 'living'
                ? 'Living the Word'
                : subTab === 'selah'
                ? 'Ask Selah Study'
                : 'Scripture Reader'}
            </h1>
          </div>
        </div>

        <div
          className="flex items-center gap-1 overflow-x-auto rounded-[20px] border border-[#EEE5F2] dark:border-white/10 bg-white/90 dark:bg-[#1B142C] p-1 shadow-xs max-w-full"
          role="tablist"
          aria-label="Bible World sections"
        >
          {(
            [
              { id: 'read', label: 'Read' },
              { id: 'plans', label: 'Plans' },
              { id: 'stories', label: 'Stories' },
              { id: 'people', label: 'People' },
              { id: 'timeline', label: 'Timeline' },
              { id: 'atlas', label: 'Atlas' },
              { id: 'books', label: '66 Books' },
              { id: 'memory', label: 'Memory' },
              { id: 'devotion', label: 'Devotion' },
              { id: 'living', label: 'Living' },
              { id: 'selah', label: 'Selah AI' },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (tab.id !== 'read') stopSpeech();
                  setSubTab(tab.id);
                }}
                className={`min-h-[44px] rounded-[15px] px-3.5 py-2 text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white shadow-sm'
                    : 'text-[#777180] dark:text-[#B8ADC9] hover:bg-[#F5EEFF] dark:hover:bg-white/6'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'plans' && (
        <ReadingPlansPanel
          onOpenInReader={handleOpenBookInReader}
          onAwardXp={(xp, label) => {
            onCompleteChapter(`plan-${Date.now()}`, xp, label);
          }}
        />
      )}

      {subTab === 'stories' && (
        <StoriesView
          savedStoryIds={savedStoryIds}
          completedStoryIds={completedStoryIds}
          onToggleSaveStory={(id) => onToggleSaveStory?.(id)}
          onToggleCompletedStory={(id) => onToggleCompletedStory?.(id)}
          onLaunchTrivia={(topic) => onLaunchTrivia?.(topic)}
          onNotify={onNotify}
        />
      )}

      {subTab === 'people' && (
        <PeopleOfBibleView
          savedStoryIds={savedStoryIds}
          completedStoryIds={completedStoryIds}
          onToggleSaveStory={(id) => onToggleSaveStory?.(id)}
          onToggleCompletedStory={(id) => onToggleCompletedStory?.(id)}
          onLaunchTrivia={(topic) => onLaunchTrivia?.(topic)}
          onNotify={onNotify}
        />
      )}

      {subTab === 'timeline' && (
        <TimelineSection
          savedStoryIds={savedStoryIds}
          completedStoryIds={completedStoryIds}
          onToggleSaveStory={(id) => onToggleSaveStory?.(id)}
          onToggleCompletedStory={(id) => onToggleCompletedStory?.(id)}
          onLaunchTrivia={(topic) => onLaunchTrivia?.(topic)}
          onNotify={onNotify}
        />
      )}

      {subTab === 'books' && (
        <BookExplorerView
          exploredBookIds={exploredBookIds}
          onToggleExploredBook={(id) => onToggleExploredBook?.(id)}
          onOpenBookInReader={handleOpenBookInReader}
          savedStoryIds={savedStoryIds}
          completedStoryIds={completedStoryIds}
          onToggleSaveStory={(id) => onToggleSaveStory?.(id)}
          onToggleCompletedStory={(id) => onToggleCompletedStory?.(id)}
          onLaunchTrivia={(topic) => onLaunchTrivia?.(topic)}
          onNotify={onNotify}
        />
      )}

      {subTab === 'memory' && (
        <ScriptureMemoryView
          memorizedIds={memorizedVerseIds}
          reviewRecords={memoryReviewRecords}
          dailyGoal={memoryDailyGoal}
          onRateVerse={(id, rating) => onRateMemoryVerse?.(id, rating)}
          onChangeDailyGoal={(goal) => onChangeMemoryDailyGoal?.(goal)}
          onToggleMemorized={(id, ref) => onToggleMemorizedVerse?.(id, ref)}
          onCelebrate={() => onCelebrate?.()}
        />
      )}

      {subTab === 'devotion' && (
        <DevotionalsView
          bookmarkedIds={bookmarkedDevotionalIds}
          completedIds={completedDevotionalIds}
          journalEntries={devotionalJournalEntries}
          onToggleBookmark={(id) => onToggleBookmarkDevotional?.(id)}
          onToggleCompleted={(id) => onToggleCompletedDevotional?.(id)}
          onSaveJournalEntry={(id, text) => onSaveDevotionalJournal?.(id, text)}
        />
      )}

      {subTab === 'atlas' && (
        <BibleGeographyView
          onOpenInReader={handleOpenBookInReader}
          onLaunchTrivia={(topic) => onLaunchTrivia?.(topic)}
        />
      )}

      {subTab === 'living' && (
        <LivingWordView
          completedActionIds={completedLivingActionIds}
          onToggleAction={(id) => onToggleLivingAction?.(id)}
        />
      )}

      {subTab === 'selah' && (
        <BibleStudyCompanionView
          tier={profile.tier}
          onOpenInReader={handleOpenBookInReader}
        />
      )}

      {subTab === 'read' && (
        <>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#777180] dark:text-[#B8ADC9]">
            <span className="tabular-nums">
              {completedChapters.length} chapter{completedChapters.length === 1 ? '' : 's'} read
            </span>
            {chapterHighlightsCount > 0 && (
              <>
                <span className="text-[#D6AEFF]">·</span>
                <span className="text-[#7515E8] dark:text-[#C79BFF] tabular-nums">
                  {chapterHighlightsCount} highlighted
                </span>
              </>
            )}
          </div>

      {/* Book & Chapter Navigation + Quick-Jump Bar */}
      <section className="rounded-[26px] hv-card p-4 sm:p-5 space-y-3.5" aria-label="Scripture navigation">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Book Selector (All 66 Books) */}
          <label htmlFor="bible-book-select" className="sr-only">
            Select Bible Book
          </label>
          <select
            id="bible-book-select"
            value={activeBookMeta.name}
            onChange={(e) => handleSelectBook(e.target.value)}
            className="rounded-[16px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-3.5 py-2 text-sm font-semibold text-[#171321] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7515E8] min-w-[155px]"
          >
            <optgroup label="Old Testament (39)">
              {oldTestamentBooks.map((book) => (
                <option key={book.id} value={book.name}>
                  {book.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="New Testament (27)">
              {newTestamentBooks.map((book) => (
                <option key={book.id} value={book.name}>
                  {book.name}
                </option>
              ))}
            </optgroup>
          </select>

          {/* Chapter Selector */}
          <label htmlFor="bible-chapter-select" className="sr-only">
            Select Chapter
          </label>
          <select
            id="bible-chapter-select"
            value={selectedChapterNum}
            onChange={(e) => setSelectedChapterNum(Number(e.target.value))}
            className="rounded-[16px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-3.5 py-2 text-sm font-semibold text-[#171321] dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7515E8]"
          >
            {Array.from({ length: activeBookMeta.chapters }, (_, i) => i + 1).map((num) => (
              <option key={num} value={num}>
                Ch. {num}
              </option>
            ))}
          </select>

          {/* Prev / Next Chapter */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleStepChapter(-1)}
              disabled={selectedChapterNum <= 1}
              aria-label="Previous chapter"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EEE5F2] dark:border-white/12 text-[#4B168D] dark:text-[#D8B4FE] hover:bg-[#F5EEFF] dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStepChapter(1)}
              disabled={selectedChapterNum >= activeBookMeta.chapters}
              aria-label="Next chapter"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EEE5F2] dark:border-white/12 text-[#4B168D] dark:text-[#D8B4FE] hover:bg-[#F5EEFF] dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1" />

          {/* Reader-local Light/Dark Mode Toggle */}
          <div
            className="inline-flex items-center rounded-full border border-[#EEE5F2] dark:border-white/12 p-1 bg-[#F7F2FA] dark:bg-[#140E22]"
            role="group"
            aria-label="Reader reading mode"
          >
            <button
              type="button"
              onClick={() => setReaderTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                !isReaderDark
                  ? 'bg-white text-[#171321] shadow-sm'
                  : 'text-[#9C93AA] hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Ivory
            </button>
            <button
              type="button"
              onClick={() => setReaderTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                isReaderDark
                  ? 'bg-[#2C1B49] text-[#F5BD43] shadow-sm'
                  : 'text-[#777180] hover:text-[#171321]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Midnight
            </button>
          </div>
        </div>

        {/* Pre-loaded Quick Jump Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <span className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9] shrink-0 pr-1">
            Favorites:
          </span>
          {QUICK_JUMP_CHAPTERS.map((item) => {
            const active =
              activeBookMeta.name === item.book && selectedChapterNum === item.chapter;
            const readDone = completedChapters.includes(
              makeChapterKey(item.book, item.chapter)
            );
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setSelectedBookName(item.book);
                  setSelectedChapterNum(item.chapter);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold shrink-0 transition-all cursor-pointer border ${
                  active
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white border-transparent shadow-sm'
                    : 'bg-[#FAF6FD] dark:bg-white/5 text-[#4E4658] dark:text-[#D5C9E6] border-[#EEE5F2] dark:border-white/10 hover:border-[#D6AEFF]'
                }`}
              >
                {readDone && (
                  <Check
                    className={`h-3 w-3 ${active ? 'text-white' : 'text-[#10B981]'}`}
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Soft Lavender Waveform Audio Player Strip (inspired by visual reference) */}
      {chapterData && (
        <section
          className="rounded-[24px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/12 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_12px_28px_-16px_rgba(117,21,232,0.22)]"
          aria-label="Audio chapter controls"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white dark:bg-[#23193C] text-[#7515E8] dark:text-[#C79BFF] shadow-sm">
              <Headphones className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#7515E8] dark:text-[#C79BFF]">
                {speechState === 'playing' ? 'Now Reading' : speechState === 'paused' ? 'Paused' : 'Listen to Chapter'}
              </p>
              <p className="font-display text-sm font-bold text-[#171321] dark:text-white truncate">
                {chapterData.book} {chapterData.chapter} · {chapterData.translation}
              </p>
            </div>
          </div>

          {/* Decorative violet audio waveform bars */}
          <div aria-hidden="true" className="hidden md:flex items-center gap-1 h-7 px-2">
            {[10, 18, 26, 14, 24, 12, 22, 16, 28, 12, 20, 14, 24, 16, 10].map((h, i) => (
              <span
                key={i}
                style={{ height: `${h}px`, animationDelay: `${i * 70}ms` }}
                className={`w-1 rounded-full bg-gradient-to-b from-[#7515E8] to-[#D62BEA] transition-opacity ${
                  speechState === 'playing' ? 'animate-hv-wave opacity-90' : 'opacity-45'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1 mr-1">
              {SPEECH_SPEEDS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => handleChangeSpeechRate(rate)}
                  className={`rounded-full px-2 py-1 text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                    speechRate === rate
                      ? 'bg-white dark:bg-[#2C1B49] text-[#4B168D] dark:text-white shadow-xs'
                      : 'text-[#6B617A] dark:text-[#C8BCDC] hover:bg-white/50'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            {speechState !== 'idle' && (
              <button
                type="button"
                onClick={stopSpeech}
                aria-label="Stop reading audio"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#23193C] text-[#4B168D] dark:text-[#D8B4FE] hover:bg-[#F5EEFF] cursor-pointer shadow-xs"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleSpeech}
              disabled={!speechSupported}
              aria-label={speechState === 'playing' ? 'Pause chapter audio' : 'Play chapter audio'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#7515E8] hover:bg-[#5E10BC] text-white shadow-[0_10px_22px_-8px_rgba(117,21,232,0.6)] transition-all cursor-pointer disabled:opacity-50"
            >
              {speechState === 'playing' ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current ml-0.5" />
              )}
            </button>
          </div>
        </section>
      )}

      {/* Distraction-Free Scripture Canvas (Independent Ivory / Midnight Theme) */}
      <article
        data-reader-theme={readerTheme}
        className={`rounded-[30px] border shadow-[0_14px_34px_-16px_rgba(75,22,141,0.14)] transition-colors duration-300 overflow-hidden ${
          isReaderDark
            ? 'bg-[#171126] border-white/12 text-[#F8F4FF]'
            : 'bg-[#FFFFFF] border-[#EEE5F2] text-[#171321]'
        }`}
      >
        {/* Loading State */}
        {loadingChapter && (
          <div className="px-6 py-20 text-center space-y-3">
            <Loader2 className="h-7 w-7 animate-spin text-amber-500 mx-auto" />
            <p className={`text-sm font-semibold ${isReaderDark ? 'text-slate-200' : 'text-slate-700'}`}>
              Loading {activeBookMeta.name} {selectedChapterNum}...
            </p>
            <p className={`text-xs ${isReaderDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Preparing verse-numbered Scripture for {tierMeta.name}
            </p>
          </div>
        )}

        {/* Error / Missing Gemini Key State */}
        {!loadingChapter && chapterError && (
          <div className="px-6 py-16 max-w-lg mx-auto text-center space-y-4">
            <AlertCircle className="h-9 w-9 text-amber-500 mx-auto" />
            <div className="space-y-1.5">
              <h2 className={`text-lg font-extrabold ${isReaderDark ? 'text-white' : 'text-slate-900'}`}>
                Chapter needs live AI loading
              </h2>
              <p className={`text-sm leading-relaxed ${isReaderDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {chapterError}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedBookName('Psalms');
                  setSelectedChapterNum(23);
                }}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                Open Psalm 23
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedBookName('John');
                  setSelectedChapterNum(3);
                }}
                className={`rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer ${
                  isReaderDark
                    ? 'border-white/15 text-slate-200 hover:bg-white/10'
                    : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
              >
                Open John 3
              </button>
            </div>
          </div>
        )}

        {/* Active Readable Chapter */}
        {!loadingChapter && chapterData && (
          <div className="max-w-3xl mx-auto px-6 sm:px-10 py-8 sm:py-12 space-y-8">
            {/* Chapter Title Header */}
            <header
              className={`pb-6 border-b flex flex-wrap items-start justify-between gap-4 ${
                isReaderDark ? 'border-white/10' : 'border-amber-900/12'
              }`}
            >
              <div className="space-y-1">
                <p
                  className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                    isReaderDark ? 'text-amber-400' : 'text-amber-800'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {chapterData.book} {chapterData.chapter} · {chapterData.translation}
                </p>
                <h2
                  className={`font-scripture text-2xl sm:text-3xl font-bold tracking-tight ${
                    isReaderDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {chapterData.title}
                </h2>
                <p className={`text-xs ${isReaderDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Tap any verse to highlight, share a card, or ask Selah AI.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onCompleteChapter(
                    currentChapterKey,
                    50,
                    `${chapterData.book} ${chapterData.chapter}`
                  )
                }
                disabled={isChapterRead}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  isChapterRead
                    ? isReaderDark
                      ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                      : 'bg-emerald-600/15 text-emerald-800 cursor-default'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer shadow-sm'
                }`}
              >
                <Check className="h-4 w-4 stroke-[2.5]" />
                {isChapterRead ? 'Chapter Read' : 'Mark Chapter Read (+50 XP)'}
              </button>
            </header>

            {/* Verses List */}
            <div className="space-y-4 font-scripture text-lg sm:text-[1.22rem] leading-[1.9]">
              {chapterData.verses.map((verse) => {
                const hid = makeVerseHighlightId(
                  chapterData.book,
                  chapterData.chapter,
                  verse.number
                );
                const highlight = highlights[hid];
                const colorMeta = highlight
                  ? HIGHLIGHT_COLORS.find((c) => c.id === highlight.color)
                  : undefined;
                const isSelected = selectedVerse?.number === verse.number;

                const washClass = colorMeta
                  ? isReaderDark
                    ? colorMeta.darkWashClass
                    : colorMeta.lightWashClass
                  : '';

                return (
                  <button
                    key={verse.number}
                    type="button"
                    data-verse={verse.number}
                    onClick={() =>
                      setSelectedVerse((curr) =>
                        curr?.number === verse.number ? null : verse
                      )
                    }
                    className={`w-full text-left rounded-xl px-3.5 py-2 -mx-3.5 transition-all cursor-pointer block ${washClass} ${
                      isSelected
                        ? isReaderDark
                          ? 'ring-2 ring-amber-400/80 bg-white/8'
                          : 'ring-2 ring-amber-600/60 bg-amber-100/50'
                        : isReaderDark
                        ? 'hover:bg-white/5'
                        : 'hover:bg-amber-900/5'
                    }`}
                  >
                    <sup
                      className={`mr-2 font-sans text-xs font-bold tabular-nums select-none ${
                        isReaderDark ? 'text-amber-400' : 'text-amber-800'
                      }`}
                    >
                      {verse.number}
                    </sup>
                    <span className={isReaderDark ? 'text-amber-50/95' : 'text-slate-900'}>
                      {verse.text}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Footer Next/Mark Read Prompt */}
            <footer
              className={`pt-6 border-t flex flex-wrap items-center justify-between gap-3 ${
                isReaderDark ? 'border-white/10' : 'border-amber-900/12'
              }`}
            >
              <button
                type="button"
                onClick={() => handleStepChapter(-1)}
                disabled={selectedChapterNum <= 1}
                className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-35 cursor-pointer disabled:cursor-default transition-colors ${
                  isReaderDark
                    ? 'bg-white/10 text-[#F4EEFF] hover:bg-white/18'
                    : 'bg-[#F5EEFF] text-[#4B168D] hover:bg-[#EBDDFF]'
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous Chapter
              </button>

              <button
                type="button"
                onClick={() => handleStepChapter(1)}
                disabled={selectedChapterNum >= activeBookMeta.chapters}
                className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-35 cursor-pointer disabled:cursor-default transition-colors ${
                  isReaderDark
                    ? 'bg-white/10 text-[#F4EEFF] hover:bg-white/18'
                    : 'bg-[#F5EEFF] text-[#4B168D] hover:bg-[#EBDDFF]'
                }`}
              >
                Next Chapter
                <ChevronRight className="h-4 w-4" />
              </button>
            </footer>
          </div>
        )}
      </article>

      {/* Floating Verse Action Pill */}
      <AnimatePresence>
        {selectedVerse && chapterData && !shareModalOpen && !selahDrawerOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            role="toolbar"
            aria-label={`Actions for ${formatVerseReference(
              chapterData.book,
              chapterData.chapter,
              selectedVerse.number
            )}`}
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 lg:left-[calc(50%+7.5rem)] z-40 w-[calc(100%-1.5rem)] max-w-sm lg:w-auto lg:max-w-fit rounded-[24px] bg-[#1B142C]/95 dark:bg-[#110C1D]/95 backdrop-blur-xl border border-[#D4B3FF]/20 shadow-[0_18px_40px_-10px_rgba(17,12,29,0.65)] px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-2.5 text-white"
          >
            {/* Top row on mobile / left cluster on desktop */}
            <div className="flex items-center justify-between lg:justify-start gap-2.5">
              <span className="font-display text-xs font-bold text-[#FFD97D] whitespace-nowrap">
                {chapterData.book} {chapterData.chapter}:{selectedVerse.number}
              </span>

              {/* Highlight Color Swatches */}
              <div className="flex items-center gap-1.5 lg:pr-2 lg:border-r lg:border-white/15">
                {HIGHLIGHT_COLORS.map((color) => {
                  const isActiveColor = selectedHighlight?.color === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      aria-label={`Highlight ${color.label}`}
                      title={`Highlight ${color.label}`}
                      onClick={() =>
                        onSetHighlight(
                          chapterData.book,
                          chapterData.chapter,
                          selectedVerse.number,
                          selectedVerse.text,
                          color.id
                        )
                      }
                      className={`h-6 w-6 rounded-full transition-transform cursor-pointer ${
                        color.swatchClass
                      } ${isActiveColor ? 'ring-2 ring-white scale-110' : 'opacity-85 hover:opacity-100 hover:scale-105'}`}
                    />
                  );
                })}
                {selectedHighlight && (
                  <button
                    type="button"
                    aria-label="Clear highlight"
                    title="Clear highlight"
                    onClick={() => onClearHighlight(selectedHighlight.id)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/12 text-[#E7D8FF] hover:bg-white/22 cursor-pointer"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                aria-label="Close verse actions"
                onClick={() => setSelectedVerse(null)}
                className="lg:hidden inline-flex h-7 w-7 items-center justify-center rounded-full text-[#B8ADC9] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Bottom row on mobile / right cluster on desktop */}
            <div className="grid grid-cols-2 lg:flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5 text-[#FFD97D]" />
                Share Card
              </button>

              <button
                type="button"
                onClick={() => setSelahDrawerOpen(true)}
                className="hv-gradient-purple inline-flex items-center justify-center gap-1.5 rounded-full hover:opacity-95 px-3.5 py-1.5 text-xs font-bold text-white transition-all cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ask Selah AI
              </button>

              <button
                type="button"
                aria-label="Close verse actions"
                onClick={() => setSelectedVerse(null)}
                className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-full text-[#B8ADC9] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Verse Card Modal */}
      {selectedVerse && chapterData && (
        <VerseShareCardModal
          open={shareModalOpen}
          reference={formatVerseReference(
            chapterData.book,
            chapterData.chapter,
            selectedVerse.number
          )}
          translation={chapterData.translation}
          verseText={selectedVerse.text}
          onClose={() => setShareModalOpen(false)}
          onNotify={onNotify}
        />
      )}

      {/* Ask Selah AI Slide-Over Drawer */}
      {selectedVerse && chapterData && (
        <AskSelahDrawer
          open={selahDrawerOpen}
          book={chapterData.book}
          chapter={chapterData.chapter}
          verseNumber={selectedVerse.number}
          verseText={selectedVerse.text}
          tier={profile.tier}
          onClose={() => setSelahDrawerOpen(false)}
        />
      )}
        </>
      )}
    </div>
  );
}
