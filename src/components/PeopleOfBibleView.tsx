import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Search, Sparkles, Trophy, Users, X } from 'lucide-react';
import {
  BIBLE_PEOPLE,
  BIBLE_PERSON_CATEGORIES,
  getCharacterOfTheDay,
  type BiblePerson,
  type BiblePersonCategory,
} from '../data/biblePeople';
import { getStoryById } from '../data/bibleStoriesAll';
import type { ExtendedBibleStory } from '../data/bibleStoriesExtra';
import { DiscoveryMiniQuizModal } from './DiscoveryMiniQuizModal';
import { StoryReaderModal } from './StoryReaderModal';

interface PeopleOfBibleViewProps {
  savedStoryIds: string[];
  completedStoryIds?: string[];
  onToggleSaveStory: (storyId: string) => void;
  onToggleCompletedStory?: (storyId: string) => void;
  onLaunchTrivia: (topic: string) => void;
  onNotify: (msg: string) => void;
}

export function PeopleOfBibleView({
  savedStoryIds,
  completedStoryIds = [],
  onToggleSaveStory,
  onToggleCompletedStory,
  onLaunchTrivia,
  onNotify,
}: PeopleOfBibleViewProps) {
  const [category, setCategory] = useState<'All' | BiblePersonCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPerson, setSelectedPerson] = useState<BiblePerson | null>(null);
  const [activeStory, setActiveStory] = useState<ExtendedBibleStory | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  const characterOfDay = useMemo(() => getCharacterOfTheDay(), []);

  const visiblePeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BIBLE_PEOPLE.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.keyTrait.toLowerCase().includes(q) ||
          p.background.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, searchQuery]);

  const openLinkedStory = (storyId: string) => {
    const story = getStoryById(storyId);
    if (story) {
      setSelectedPerson(null);
      setActiveStory(story);
    }
  };

  return (
    <div className="space-y-5">
      {/* Character of the Day Spotlight */}
      <div className="rounded-[28px] bg-gradient-to-br from-[#2B0C5E] via-[#5B16B8] to-[#C222D9] p-5 sm:p-6 text-white shadow-[0_20px_44px_-18px_rgba(91,22,184,0.45)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2 max-w-xl">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FDE68A]">
            <Sparkles className="h-3.5 w-3.5" />
            Character of the Day · {characterOfDay.category}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
            {characterOfDay.name}
          </h2>
          <p className="text-xs sm:text-sm text-white/88 leading-relaxed">
            {characterOfDay.background}
          </p>
          <p className="text-[11px] font-semibold text-[#F5BD43]">
            {characterOfDay.references.join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setQuizOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/18 hover:bg-white/28 border border-white/25 text-white min-h-[44px] px-4 py-2.5 text-xs font-extrabold transition-colors cursor-pointer"
          >
            <Trophy className="h-3.5 w-3.5 text-[#FDE68A]" />
            People Quiz
          </button>
          <button
            type="button"
            onClick={() => setSelectedPerson(characterOfDay)}
            className="rounded-full bg-white text-[#4B168D] min-h-[44px] px-5 py-2.5 text-xs font-extrabold shadow-md hover:bg-[#FAF6FD] transition-colors cursor-pointer"
          >
            Explore Profile →
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="rounded-[26px] hv-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
              {BIBLE_PEOPLE.length} Major Figures · Old &amp; New Testament
            </p>
            <h3 className="mt-0.5 font-display text-xl font-extrabold text-[#171321] dark:text-white">
              People of the Bible
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-[#9C93AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people or roles..."
              aria-label="Search Bible people"
              className="w-full rounded-full border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] pl-9 pr-4 py-2 text-xs sm:text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory('All')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
              category === 'All'
                ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white border-transparent'
                : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
            }`}
          >
            All ({BIBLE_PEOPLE.length})
          </button>
          {BIBLE_PERSON_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                category === cat
                  ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white border-transparent'
                  : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {visiblePeople.length === 0 ? (
        <div className="rounded-[26px] hv-card p-10 text-center space-y-2">
          <Users className="h-8 w-8 text-[#7515E8]/60 mx-auto" />
          <h4 className="font-display text-base font-bold text-[#171321] dark:text-white">
            No matching people found
          </h4>
          <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
            Try searching another name or switching back to All categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visiblePeople.map((person) => (
            <article
              key={person.id}
              onClick={() => setSelectedPerson(person)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedPerson(person);
                }
              }}
              className="rounded-[26px] hv-card p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(117,21,232,0.28)]"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-gradient-to-br ${person.accentGradient} text-white font-display text-lg font-extrabold shadow-md`}
                  >
                    {person.name.charAt(0)}
                  </div>
                  <span className="rounded-full bg-[#F5EEFF] dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#4B168D] dark:text-[#E9D5FF]">
                    {person.category}
                  </span>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-[#FF8A32]">
                    {person.testament} Testament · {person.keyTrait}
                  </p>
                  <h4 className="mt-0.5 font-display text-lg font-extrabold text-[#171321] dark:text-white">
                    {person.name}
                  </h4>
                  <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
                    {person.role}
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-[#6B617A] dark:text-[#C8BCDC] line-clamp-2">
                  {person.background}
                </p>
              </div>
              <p className="pt-2.5 border-t border-[#EEE5F2] dark:border-white/10 text-xs font-bold text-[#7515E8] dark:text-[#F5BD43]">
                View Biography →
              </p>
            </article>
          ))}
        </div>
      )}

      {/* Person Detail Modal */}
      {selectedPerson && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPerson.name}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#110C1D]/76 backdrop-blur-sm overflow-y-auto"
        >
          <motion.article
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[30px] hv-card-elevated bg-white dark:bg-[#1B142C] text-[#171321] dark:text-[#F8F4FF] relative"
          >
            <div className={`relative bg-gradient-to-br ${selectedPerson.accentGradient} p-6 sm:p-7 text-white`}>
              <button
                type="button"
                onClick={() => setSelectedPerson(null)}
                aria-label="Close biography"
                className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/30 hover:bg-black/50 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                {selectedPerson.category} · {selectedPerson.testament} Testament
              </p>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold">
                {selectedPerson.name}
              </h3>
              <p className="mt-1 text-sm font-semibold text-white/92">
                {selectedPerson.role} · {selectedPerson.keyTrait}
              </p>
            </div>

            <div className="p-5 sm:p-7 space-y-5 text-xs sm:text-sm">
              <div className="space-y-1.5">
                <h4 className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                  Background &amp; Context
                </h4>
                <p className="leading-relaxed text-[#4E4658] dark:text-[#D9CFE8]">
                  {selectedPerson.background} {selectedPerson.familyContext}
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                  Key Events
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-[#4E4658] dark:text-[#D9CFE8]">
                  {selectedPerson.keyEvents.map((ev, i) => (
                    <li key={i}>{ev}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-[20px] bg-[#E9FBF3] dark:bg-[#143328]/55 p-4 space-y-1.5">
                  <h4 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#047857] dark:text-[#6EE7B7]">
                    Strengths
                  </h4>
                  <ul className="space-y-1 text-xs text-[#065F46] dark:text-[#A7F3D0]">
                    {selectedPerson.strengths.map((st, i) => (
                      <li key={i}>• {st}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-[20px] bg-[#FFF7ED] dark:bg-[#3A2212]/55 p-4 space-y-1.5">
                  <h4 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#C2410C] dark:text-[#FDBA74]">
                    Failures &amp; Lessons
                  </h4>
                  <p className="text-xs leading-relaxed text-[#9A3412] dark:text-[#FED7AA]">
                    {selectedPerson.failuresAndLessons}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <h4 className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                  Spiritual Contribution
                </h4>
                <p className="leading-relaxed text-[#4E4658] dark:text-[#D9CFE8]">
                  {selectedPerson.contributions}
                </p>
                <p className="text-xs font-bold text-[#7515E8] dark:text-[#F5BD43] pt-1">
                  Scripture: {selectedPerson.references.join(' · ')}
                </p>
              </div>

              <div className="rounded-[20px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/10 p-4 space-y-2">
                <h4 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#4B168D] dark:text-[#E9D5FF]">
                  Reflection Questions
                </h4>
                {selectedPerson.reflectionQuestions.map((rq, i) => (
                  <p key={i} className="text-xs leading-relaxed text-[#282135] dark:text-[#F1EAFF]">
                    {i + 1}. {rq}
                  </p>
                ))}
              </div>

              {selectedPerson.relatedStoryIds.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                    Related Bible Stories
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedPerson.relatedStoryIds.map((sid) => {
                      const st = getStoryById(sid);
                      if (!st) return null;
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => openLinkedStory(sid)}
                          className="inline-flex items-center gap-1.5 rounded-full hv-gradient-cta px-4 py-2 text-xs font-bold text-white cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          {st.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.article>
        </div>
      )}

      <StoryReaderModal
        story={activeStory}
        isSaved={activeStory ? savedStoryIds.includes(activeStory.id) : false}
        isCompleted={activeStory ? completedStoryIds.includes(activeStory.id) : false}
        onToggleSave={onToggleSaveStory}
        onToggleCompleted={onToggleCompletedStory}
        onLaunchTrivia={onLaunchTrivia}
        onNotify={onNotify}
        onClose={() => setActiveStory(null)}
      />

      <DiscoveryMiniQuizModal
        kind="people"
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        onFinishQuiz={({ correct, total }) =>
          onNotify(`People Mini-Quiz complete! ${correct}/${total} right.`)
        }
      />
    </div>
  );
}
