import { useState } from 'react';
import { BookOpen, Clock, Trophy, Users } from 'lucide-react';
import { getStoryById } from '../data/bibleStoriesAll';
import type { ExtendedBibleStory } from '../data/bibleStoriesExtra';
import {
  BIBLE_CHARACTER_PROFILES,
  BIBLE_TIMELINE_EVENTS,
  TIMELINE_ERAS,
} from '../data/bibleTimeline';
import { DiscoveryMiniQuizModal } from './DiscoveryMiniQuizModal';
import { StoryReaderModal } from './StoryReaderModal';

interface TimelineSectionProps {
  savedStoryIds: string[];
  completedStoryIds?: string[];
  onToggleSaveStory: (storyId: string) => void;
  onToggleCompletedStory?: (storyId: string) => void;
  onLaunchTrivia: (topic: string) => void;
  onNotify: (msg: string) => void;
}

export function TimelineSection({
  savedStoryIds,
  completedStoryIds = [],
  onToggleSaveStory,
  onToggleCompletedStory,
  onLaunchTrivia,
  onNotify,
}: TimelineSectionProps) {
  const [subMode, setSubMode] = useState<'timeline' | 'characters'>('timeline');
  const [eraFilter, setEraFilter] = useState<'All' | 'Old' | 'New'>('All');
  const [selectedEra, setSelectedEra] = useState<string>('All');
  const [openStory, setOpenStory] = useState<ExtendedBibleStory | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  const visibleEvents = BIBLE_TIMELINE_EVENTS.filter((e) => {
    if (eraFilter !== 'All' && e.testament !== eraFilter) return false;
    if (selectedEra !== 'All' && e.eraLabel !== selectedEra) return false;
    return true;
  });

  const visibleCharacters =
    eraFilter === 'All'
      ? BIBLE_CHARACTER_PROFILES
      : BIBLE_CHARACTER_PROFILES.filter((c) => c.testament === eraFilter);

  const openLinkedStory = (storyId?: string) => {
    const found = getStoryById(storyId);
    if (found) setOpenStory(found);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[26px] hv-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
            Interactive Big Picture · 11 Biblical Eras
          </p>
          <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
            {subMode === 'timeline' ? 'Bible Timeline' : 'Quick Character Cards'}
          </h2>
          <p className="mt-1 text-xs text-[#777180] dark:text-[#B8ADC9]">
            {subMode === 'timeline'
              ? 'Trace God’s redemptive story chronologically from Creation to the Missionary Journeys. Approximate historical periods are noted cautiously.'
              : 'Quick spotlights linking straight into each character’s Scripture story.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setQuizOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full hv-gradient-cta min-h-[44px] px-4 py-2 text-xs font-extrabold text-white shadow-sm cursor-pointer"
          >
            <Trophy className="h-3.5 w-3.5" />
            Timeline Quiz
          </button>
          <div className="inline-flex rounded-full border border-[#EEE5F2] dark:border-white/10 bg-[#FAF6FD] dark:bg-[#140E22] p-1 gap-1">
            <button
              type="button"
              onClick={() => setSubMode('timeline')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                subMode === 'timeline'
                  ? 'bg-[#7515E8] text-white shadow-sm'
                  : 'text-[#777180] dark:text-[#B8ADC9]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Timeline
            </button>
            <button
              type="button"
              onClick={() => setSubMode('characters')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                subMode === 'characters'
                  ? 'bg-[#7515E8] text-white shadow-sm'
                  : 'text-[#777180] dark:text-[#B8ADC9]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Highlights
            </button>
          </div>
        </div>
      </div>

      {/* Filter pills */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Old', 'New'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setEraFilter(t);
                setSelectedEra('All');
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                eraFilter === t
                  ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white border-transparent'
                  : 'bg-white dark:bg-[#1B142C] border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
              }`}
            >
              {t === 'All' ? 'All Eras' : `${t} Testament`}
            </button>
          ))}
        </div>

        {subMode === 'timeline' && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedEra('All')}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                selectedEra === 'All'
                  ? 'bg-[#171321] dark:bg-[#F5BD43] text-white dark:text-[#171321] border-transparent'
                  : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
              }`}
            >
              All 11 Eras
            </button>
            {TIMELINE_ERAS.map((era) => (
              <button
                key={era}
                type="button"
                onClick={() => {
                  setEraFilter('All');
                  setSelectedEra(era);
                }}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                  selectedEra === era
                    ? 'bg-[#171321] dark:bg-[#F5BD43] text-white dark:text-[#171321] border-transparent'
                    : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
                }`}
              >
                {era}
              </button>
            ))}
          </div>
        )}
      </div>

      {subMode === 'timeline' ? (
        <div className="relative pl-6 sm:pl-8 space-y-4">
          <div
            aria-hidden="true"
            className="absolute left-2.5 sm:left-3.5 top-3 bottom-3 w-0.5 bg-gradient-to-b from-[#7515E8] via-[#D62BEA] to-[#FF8A32]"
          />
          {visibleEvents.map((ev, idx) => (
            <article key={ev.id} className="relative rounded-[24px] hv-card p-5 space-y-2.5">
              <span
                aria-hidden="true"
                className="absolute -left-[22px] sm:-left-[26px] top-6 h-4 w-4 rounded-full border-2 border-white dark:border-[#1B142C] bg-gradient-to-br from-[#7515E8] to-[#FF8A32] shadow-sm"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#7515E8] dark:text-[#C79BFF]">
                  {idx + 1}. {ev.eraLabel} · {ev.approxPeriod}
                </span>
                <span className="rounded-full bg-[#FAF6FD] dark:bg-white/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#4E4658] dark:text-[#D5C9E6]">
                  {ev.reference}
                </span>
              </div>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-[#171321] dark:text-white">
                {ev.title}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-[#6B617A] dark:text-[#C8BCDC]">
                {ev.summary}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {ev.characters.map((ch) => (
                    <span
                      key={ch}
                      className="rounded-full bg-[#F5EEFF] dark:bg-[#7515E8]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#4B168D] dark:text-[#E9D5FF]"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
                {ev.linkedStoryId && (
                  <button
                    type="button"
                    onClick={() => openLinkedStory(ev.linkedStoryId)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#7515E8] dark:text-[#F5BD43] hover:underline cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Read Story →
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleCharacters.map((char) => (
            <article
              key={char.id}
              className="rounded-[26px] hv-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-[16px] bg-gradient-to-br ${char.accentGradient} text-white font-display text-lg font-extrabold shadow-md`}
                >
                  {char.name.charAt(0)}
                </div>
                <div>
                  <p className="text-[11px] font-bold text-[#7515E8] dark:text-[#C79BFF]">
                    {char.testament} Testament · {char.reference}
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-extrabold text-[#171321] dark:text-white">
                    {char.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#FF8A32]">
                    {char.role} · {char.keyTrait}
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-[#6B617A] dark:text-[#C8BCDC]">
                  {char.bio}
                </p>
              </div>
              {char.linkedStoryId && (
                <button
                  type="button"
                  onClick={() => openLinkedStory(char.linkedStoryId)}
                  className="w-full rounded-full bg-[#F5EEFF] dark:bg-[#7515E8]/22 hover:bg-[#7515E8] hover:text-white py-2 text-xs font-bold text-[#4B168D] dark:text-[#E9D5FF] transition-colors cursor-pointer"
                >
                  Open Story
                </button>
              )}
            </article>
          ))}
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

      <DiscoveryMiniQuizModal
        kind="timeline"
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        onFinishQuiz={({ correct, total }) =>
          onNotify(`Timeline Mini-Quiz complete! ${correct}/${total} right.`)
        }
      />
    </div>
  );
}
