import { useMemo, useState } from 'react';
import {
  Anchor,
  Bookmark,
  BookOpen,
  Check,
  Clapperboard,
  CloudRain,
  Compass,
  Crown,
  Feather,
  Fish,
  Flame,
  Heart,
  Search,
  Shield,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Waves,
} from 'lucide-react';
import { ALL_BIBLE_STORIES } from '../data/bibleStoriesAll';
import type { ExtendedBibleStory } from '../data/bibleStoriesExtra';
import { StoryReaderModal } from './StoryReaderModal';

interface StoriesViewProps {
  savedStoryIds: string[];
  completedStoryIds?: string[];
  onToggleSaveStory: (storyId: string) => void;
  onToggleCompletedStory?: (storyId: string) => void;
  onLaunchTrivia: (topic: string) => void;
  onNotify: (msg: string) => void;
}

const MOTIF_ICONS: Record<ExtendedBibleStory['motif'], typeof Sun> = {
  sun: Sun,
  'cloud-rain': CloudRain,
  flame: Flame,
  waves: Waves,
  shield: Shield,
  crown: Crown,
  lion: Shield,
  fish: Fish,
  star: Star,
  heart: Heart,
  compass: Compass,
  sparkles: Sparkles,
  book: BookOpen,
  anchor: Anchor,
  dove: Feather,
  sunrise: Sunrise,
};

export function StoriesView({
  savedStoryIds,
  completedStoryIds = [],
  onToggleSaveStory,
  onToggleCompletedStory,
  onLaunchTrivia,
  onNotify,
}: StoriesViewProps) {
  const [filter, setFilter] = useState<'All' | 'Old' | 'New' | 'Saved' | 'Completed'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStory, setActiveStory] = useState<ExtendedBibleStory | null>(null);
  const [initialMode, setInitialMode] = useState<'theatre' | 'reader'>('reader');

  const visibleStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_BIBLE_STORIES.filter((s) => {
      if (filter === 'Old' && s.testament !== 'Old') return false;
      if (filter === 'New' && s.testament !== 'New') return false;
      if (filter === 'Saved' && !savedStoryIds.includes(s.id)) return false;
      if (filter === 'Completed' && !completedStoryIds.includes(s.id)) return false;
      if (q) {
        return (
          s.title.toLowerCase().includes(q) ||
          s.reference.toLowerCase().includes(q) ||
          s.characters.some((c) => c.toLowerCase().includes(q)) ||
          s.intro.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filter, savedStoryIds, completedStoryIds, searchQuery]);

  const otCount = ALL_BIBLE_STORIES.filter((s) => s.testament === 'Old').length;
  const ntCount = ALL_BIBLE_STORIES.filter((s) => s.testament === 'New').length;
  const completedCount = ALL_BIBLE_STORIES.filter((s) => completedStoryIds.includes(s.id)).length;
  const progressPct = ALL_BIBLE_STORIES.length
    ? Math.round((completedCount / ALL_BIBLE_STORIES.length) * 100)
    : 0;

  const openStory = (story: ExtendedBibleStory, mode: 'theatre' | 'reader') => {
    setInitialMode(mode);
    setActiveStory(story);
  };

  return (
    <div className="space-y-5">
      {/* Header & Progress */}
      <div className="rounded-[26px] hv-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
              Story Theatre &amp; Library · {otCount} Old Testament · {ntCount} New Testament
            </p>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
              Bible Stories
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-[#9C93AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stories or people..."
              aria-label="Search Bible stories"
              className="w-full rounded-full border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] pl-9 pr-4 py-2 text-xs sm:text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
            />
          </div>
        </div>

        {/* Completion bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#6B617A] dark:text-[#C8BCDC]">
            <span>Library Progress</span>
            <span className="text-[#7515E8] dark:text-[#F5BD43]">
              {completedCount} / {ALL_BIBLE_STORIES.length} completed ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#F1E8FA] dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7515E8] via-[#D62BEA] to-[#FF8A32] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'All', label: `All (${ALL_BIBLE_STORIES.length})` },
              { id: 'Old', label: `Old Testament (${otCount})` },
              { id: 'New', label: `New Testament (${ntCount})` },
              { id: 'Completed', label: `Completed (${completedCount})` },
              { id: 'Saved', label: `Saved (${savedStoryIds.length})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer border ${
                filter === pill.id
                  ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white border-transparent shadow-sm'
                  : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC] hover:border-[#D6AEFF]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Story Grid */}
      {visibleStories.length === 0 ? (
        <div className="rounded-[26px] hv-card p-10 text-center space-y-2">
          <BookOpen className="h-8 w-8 text-[#7515E8]/60 mx-auto" />
          <h3 className="font-display text-base font-bold text-[#171321] dark:text-white">
            No matching stories found
          </h3>
          <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
            {filter === 'Saved'
              ? 'Open any Bible story and tap Save to build your personal collection.'
              : filter === 'Completed'
              ? 'Finish reading or watch a story in Story Theatre to mark it completed.'
              : 'Try another search term or switch back to All Stories.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleStories.map((story) => {
            const Icon = MOTIF_ICONS[story.motif];
            const isSaved = savedStoryIds.includes(story.id);
            const isCompleted = completedStoryIds.includes(story.id);
            return (
              <article
                key={story.id}
                className="group rounded-[26px] hv-card overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(117,21,232,0.28)]"
              >
                <div className="flex-1 flex flex-col">
                  {/* Visual Cover */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openStory(story, 'theatre')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openStory(story, 'theatre');
                      }
                    }}
                    className={`relative h-36 w-full overflow-hidden bg-gradient-to-br ${story.coverGradient} cursor-pointer`}
                  >
                    {story.coverImage ? (
                      <img
                        src={story.coverImage}
                        alt={story.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center relative">
                        <div
                          aria-hidden="true"
                          className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/18 blur-xl"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute -bottom-8 -left-4 h-28 w-28 rounded-full bg-black/20 blur-xl"
                        />
                        <span className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-[18px] bg-white/18 backdrop-blur-sm border border-white/25 text-white shadow-lg transition-transform group-hover:scale-110">
                          <Icon className="h-7 w-7" />
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1A0D33]/75 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="rounded-full bg-black/38 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {story.testament === 'Old' ? 'OT' : 'NT'} · {story.readingMinutes}m
                      </span>
                      {isCompleted && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-white">
                          <Check className="h-2.5 w-2.5 stroke-[3]" /> Done
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSaveStory(story.id);
                      }}
                      aria-label={isSaved ? `Unsave ${story.title}` : `Save ${story.title}`}
                      className="absolute top-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-sm text-white transition-colors cursor-pointer"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#F5BD43] text-[#F5BD43]' : ''}`}
                      />
                    </button>
                  </div>

                  {/* Card Text */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-[#7515E8] dark:text-[#C79BFF]">
                        {story.reference}
                      </p>
                      <h3 className="mt-1 font-display text-base font-extrabold text-[#171321] dark:text-white leading-snug">
                        {story.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#777180] dark:text-[#B8ADC9] line-clamp-2">
                        {story.intro}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#EEE5F2] dark:border-white/8 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openStory(story, 'theatre')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full hv-gradient-cta py-1.5 text-[11px] font-bold text-white cursor-pointer"
                      >
                        <Clapperboard className="h-3 w-3" />
                        Theatre
                      </button>
                      <button
                        type="button"
                        onClick={() => openStory(story, 'reader')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F5EEFF] dark:bg-white/10 py-1.5 text-[11px] font-bold text-[#4B168D] dark:text-[#E9D5FF] hover:bg-[#EADBFB] cursor-pointer"
                      >
                        <BookOpen className="h-3 w-3" />
                        Read
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <StoryReaderModal
        story={activeStory}
        isSaved={activeStory ? savedStoryIds.includes(activeStory.id) : false}
        isCompleted={activeStory ? completedStoryIds.includes(activeStory.id) : false}
        initialMode={initialMode}
        onToggleSave={onToggleSaveStory}
        onToggleCompleted={onToggleCompletedStory}
        onLaunchTrivia={onLaunchTrivia}
        onNotify={onNotify}
        onClose={() => setActiveStory(null)}
      />
    </div>
  );
}
