import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Check, Compass, Search, X } from 'lucide-react';
import { BIBLE_BOOKS_META, type BibleBookMeta } from '../data/bibleBooksMeta';
import { getStoryById } from '../data/bibleStoriesAll';
import type { ExtendedBibleStory } from '../data/bibleStoriesExtra';
import { StoryReaderModal } from './StoryReaderModal';

interface BookExplorerViewProps {
  exploredBookIds?: string[];
  onToggleExploredBook?: (bookId: string) => void;
  onOpenBookInReader: (bookName: string, chapter?: number) => void;
  savedStoryIds: string[];
  completedStoryIds?: string[];
  onToggleSaveStory: (storyId: string) => void;
  onToggleCompletedStory?: (storyId: string) => void;
  onLaunchTrivia: (topic: string) => void;
  onNotify: (msg: string) => void;
}

export function BookExplorerView({
  exploredBookIds = [],
  onToggleExploredBook,
  onOpenBookInReader,
  savedStoryIds,
  completedStoryIds = [],
  onToggleSaveStory,
  onToggleCompletedStory,
  onLaunchTrivia,
  onNotify,
}: BookExplorerViewProps) {
  const [testamentFilter, setTestamentFilter] = useState<'All' | 'Old' | 'New'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<BibleBookMeta | null>(null);
  const [openStory, setOpenStory] = useState<ExtendedBibleStory | null>(null);

  const visibleBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BIBLE_BOOKS_META.filter((book) => {
      if (testamentFilter !== 'All' && book.testament !== testamentFilter) return false;
      if (q) {
        return (
          book.name.toLowerCase().includes(q) ||
          book.category.toLowerCase().includes(q) ||
          book.themes.some((t) => t.toLowerCase().includes(q)) ||
          book.purpose.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [testamentFilter, searchQuery]);

  const exploredCount = BIBLE_BOOKS_META.filter((b) => exploredBookIds.includes(b.id)).length;
  const pct = Math.round((exploredCount / BIBLE_BOOKS_META.length) * 100);

  return (
    <div className="space-y-5">
      <div className="rounded-[26px] hv-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
              39 Old Testament · 27 New Testament · Complete Canon Guide
            </p>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
              66-Book Bible Explorer
            </h2>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-[#9C93AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books or themes..."
              aria-label="Search Bible books"
              className="w-full rounded-full border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] pl-9 pr-4 py-2 text-xs sm:text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#6B617A] dark:text-[#C8BCDC]">
            <span>Books Explored</span>
            <span className="text-[#7515E8] dark:text-[#F5BD43]">
              {exploredCount} / {BIBLE_BOOKS_META.length} ({pct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#F1E8FA] dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7515E8] via-[#D62BEA] to-[#10B981] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'All', label: 'All 66 Books' },
              { id: 'Old', label: 'Old Testament (39)' },
              { id: 'New', label: 'New Testament (27)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTestamentFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                testamentFilter === tab.id
                  ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white border-transparent'
                  : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visibleBooks.length === 0 ? (
        <div className="rounded-[26px] hv-card p-10 text-center space-y-2">
          <Compass className="h-8 w-8 text-[#7515E8]/60 mx-auto" />
          <p className="font-display text-base font-bold text-[#171321] dark:text-white">
            No matching books found
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleBooks.map((book) => {
            const explored = exploredBookIds.includes(book.id);
            return (
              <article
                key={book.id}
                onClick={() => setSelectedBook(book)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedBook(book);
                  }
                }}
                className="rounded-[22px] hv-card p-4 flex flex-col justify-between gap-3 cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(117,21,232,0.28)] transition-all"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#F5EEFF] dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#4B168D] dark:text-[#E9D5FF]">
                      {book.category}
                    </span>
                    <span className="text-[11px] font-bold text-[#777180] dark:text-[#B8ADC9] flex items-center gap-1">
                      {book.chapters} ch
                      {explored && (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981] text-white">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
                    {book.name}
                  </h3>
                  <p className="text-xs text-[#6B617A] dark:text-[#C8BCDC] line-clamp-2">
                    {book.purpose}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1 pt-2 border-t border-[#EEE5F2] dark:border-white/8">
                  {book.themes.slice(0, 3).map((theme) => (
                    <span
                      key={theme}
                      className="rounded-full bg-[#FAF6FD] dark:bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[#7515E8] dark:text-[#F5BD43]"
                    >
                      {theme}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Book Detail Modal */}
      {selectedBook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedBook.name}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#110C1D]/76 backdrop-blur-sm overflow-y-auto"
        >
          <motion.article
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-[30px] hv-card-elevated bg-white dark:bg-[#1B142C] text-[#171321] dark:text-[#F8F4FF] p-6 space-y-5 relative"
          >
            <button
              type="button"
              onClick={() => setSelectedBook(null)}
              aria-label="Close book guide"
              className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pr-10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#F5BD43]">
                {selectedBook.testament} Testament · {selectedBook.category} · {selectedBook.chapters} chapters
              </p>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold">
                {selectedBook.name}
              </h3>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              <div>
                <h4 className="font-display font-bold text-[#171321] dark:text-white">Purpose &amp; Message</h4>
                <p className="mt-1 text-[#4E4658] dark:text-[#D9CFE8] leading-relaxed">{selectedBook.purpose}</p>
              </div>
              <div>
                <h4 className="font-display font-bold text-[#171321] dark:text-white">Historical Setting</h4>
                <p className="mt-1 text-[#4E4658] dark:text-[#D9CFE8] leading-relaxed">{selectedBook.historicalSetting}</p>
              </div>
              <div>
                <h4 className="font-display font-bold text-[#171321] dark:text-white">Authorship Note</h4>
                <p className="mt-1 text-[#6B617A] dark:text-[#C8BCDC] leading-relaxed">{selectedBook.authorNote}</p>
              </div>
              <div className="rounded-[18px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/10 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#F5BD43]">
                  Key Passages
                </p>
                <p className="mt-1 font-scripture font-semibold text-[#171321] dark:text-white">
                  {selectedBook.keyPassage}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedBook.themes.map((theme) => (
                  <span
                    key={theme}
                    className="rounded-full bg-[#F5EEFF] dark:bg-[#7515E8]/25 px-3 py-1 text-xs font-bold text-[#4B168D] dark:text-[#E9D5FF]"
                  >
                    {theme}
                  </span>
                ))}
              </div>
            </div>

            {selectedBook.relatedStoryIds.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#777180] dark:text-[#B8ADC9]">
                  Linked Stories
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedBook.relatedStoryIds.map((id) => {
                    const st = getStoryById(id);
                    if (!st) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setSelectedBook(null);
                          setOpenStory(st);
                        }}
                        className="rounded-full bg-[#F5EEFF] dark:bg-white/10 px-3 py-1.5 text-xs font-bold text-[#4B168D] dark:text-[#E9D5FF] cursor-pointer"
                      >
                        {st.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EEE5F2] dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  if (onToggleExploredBook && !exploredBookIds.includes(selectedBook.id)) {
                    onToggleExploredBook(selectedBook.id);
                  }
                  const bookName = selectedBook.name;
                  setSelectedBook(null);
                  onOpenBookInReader(bookName, 1);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full hv-gradient-cta py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open in Reader
              </button>
              {onToggleExploredBook && (
                <button
                  type="button"
                  onClick={() => onToggleExploredBook(selectedBook.id)}
                  className={`rounded-full px-4 py-2.5 text-xs font-bold cursor-pointer ${
                    exploredBookIds.includes(selectedBook.id)
                      ? 'bg-[#10B981] text-white'
                      : 'bg-[#E9FBF3] dark:bg-[#10B981]/20 text-[#047857] dark:text-[#6EE7B7]'
                  }`}
                >
                  {exploredBookIds.includes(selectedBook.id) ? 'Explored ✓' : 'Mark Explored'}
                </button>
              )}
            </div>
          </motion.article>
        </div>
      )}

      <StoryReaderModal
        story={openStory}
        isSaved={openStory ? savedStoryIds.includes(openStory.id) : false}
        isCompleted={openStory ? completedStoryIds.includes(openStory.id) : false}
        onToggleSave={onToggleSaveStory}
        onToggleCompleted={onToggleCompletedStory}
        onLaunchTrivia={onLaunchTrivia}
        onNotify={onNotify}
        onClose={() => setOpenStory(null)}
      />
    </div>
  );
}
