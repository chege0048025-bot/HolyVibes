import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Swords,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type { BibleStory } from '../data/bibleStories';
import type { ExtendedBibleStory } from '../data/bibleStoriesExtra';

export type StoryReaderItem = BibleStory & Partial<Pick<ExtendedBibleStory, 'application' | 'knowledgeCheck'>>;

interface StoryReaderModalProps {
  story: StoryReaderItem | null;
  isSaved: boolean;
  isCompleted?: boolean;
  initialMode?: 'theatre' | 'reader';
  onToggleSave: (storyId: string) => void;
  onToggleCompleted?: (storyId: string) => void;
  onLaunchTrivia: (topic: string) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

type TheatreSlide =
  | { kind: 'cover'; title: string; subtitle: string; text: string }
  | { kind: 'scene'; sceneIndex: number; totalScenes: number; text: string }
  | { kind: 'scripture'; reference: string; text: string }
  | { kind: 'reflection'; text: string; lessons: string[] }
  | { kind: 'quiz' };

function ThematicAmbientLayer({ variant }: { variant: BibleStory['animationVariant'] }) {
  if (variant === 'none') return null;

  if (variant === 'stars') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { left: '12%', top: '18%', delay: 0 },
          { left: '28%', top: '12%', delay: 0.7 },
          { left: '64%', top: '22%', delay: 1.2 },
          { left: '82%', top: '14%', delay: 0.4 },
          { left: '74%', top: '38%', delay: 1.5 },
        ].map((star, idx) => (
          <motion.span
            key={idx}
            style={{ left: star.left, top: star.top }}
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.8, 1.35, 0.8] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: star.delay, ease: 'easeInOut' }}
            className="absolute h-1.5 w-1.5 rounded-full bg-[#FDE68A] shadow-[0_0_10px_#FDE68A]"
          />
        ))}
      </div>
    );
  }

  if (variant === 'rain') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 12 }).map((_, i) => (
          <motion.span
            key={i}
            style={{ left: `${(i * 9) % 100}%` }}
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 260, opacity: [0, 0.55, 0] }}
            transition={{
              duration: 1.9 + (i % 3) * 0.4,
              repeat: Infinity,
              delay: i * 0.16,
              ease: 'linear',
            }}
            className="absolute top-0 h-7 w-[1.5px] rounded-full bg-white/55"
          />
        ))}
      </div>
    );
  }

  if (variant === 'waves') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 overflow-hidden opacity-45">
        <motion.div
          animate={{ x: ['-10%', '10%', '-10%'] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-[125%] -ml-[12%] rounded-[100%] bg-gradient-to-r from-[#38BDF8]/40 via-white/30 to-[#7515E8]/40 blur-md"
        />
      </div>
    );
  }

  if (variant === 'flame' || variant === 'wind') {
    return (
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.22, 0.48, 0.22], scale: [0.95, 1.08, 0.95] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-10 right-6 h-44 w-44 rounded-full bg-gradient-to-t from-[#FF8A32]/65 via-[#F5BD43]/40 to-transparent blur-2xl"
      />
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      animate={{ opacity: [0.25, 0.55, 0.25], scale: [0.96, 1.06, 0.96] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      className="pointer-events-none absolute -top-10 -right-10 h-56 w-56 rounded-full bg-gradient-to-br from-[#FDE68A]/55 via-[#FF8A32]/28 to-transparent blur-2xl"
    />
  );
}

export function StoryReaderModal({
  story,
  isSaved,
  isCompleted = false,
  initialMode = 'reader',
  onToggleSave,
  onToggleCompleted,
  onLaunchTrivia,
  onNotify,
  onClose,
}: StoryReaderModalProps) {
  const [mode, setMode] = useState<'theatre' | 'reader'>(initialMode);
  const [slideIdx, setSlideIdx] = useState(0);
  const [checkedReflections, setCheckedReflections] = useState<number[]>([]);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [speechState, setSpeechState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    setMode(initialMode);
    setSlideIdx(0);
    setCheckedReflections([]);
    setQuizChoice(null);
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeechState('idle');
  }, [story?.id, initialMode, speechSupported]);

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  useEffect(() => {
    if (!story) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [story, onClose]);

  const slides: TheatreSlide[] = useMemo(() => {
    if (!story) return [];
    const list: TheatreSlide[] = [
      {
        kind: 'cover',
        title: story.title,
        subtitle: `${story.testament} Testament · ${story.reference}`,
        text: story.intro,
      },
      ...story.narrative.map((text, idx) => ({
        kind: 'scene' as const,
        sceneIndex: idx + 1,
        totalScenes: story.narrative.length,
        text,
      })),
    ];

    if (story.keyVerses.length > 0) {
      list.push({
        kind: 'scripture',
        reference: story.keyVerses[0].reference,
        text: story.keyVerses[0].text,
      });
    }

    list.push({
      kind: 'reflection',
      text:
        story.application ||
        `Pause and reflect on how "${story.title}" encourages faithful courage and love today.`,
      lessons: story.lessons,
    });

    if (story.knowledgeCheck) {
      list.push({ kind: 'quiz' });
    }

    return list;
  }, [story]);

  const stopSpeech = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setSpeechState('idle');
  };

  const getNarrationText = () => {
    if (!story) return '';
    if (mode === 'theatre') {
      const current = slides[slideIdx];
      if (!current) return story.intro;
      if (current.kind === 'cover') return `${current.title}. ${current.text}`;
      if (current.kind === 'scene') return current.text;
      if (current.kind === 'scripture') return `${current.reference}. ${current.text}`;
      if (current.kind === 'reflection') return `Reflection. ${current.text}`;
      return story.knowledgeCheck?.question || story.intro;
    }
    return [story.title, story.intro, ...story.narrative].join(' ');
  };

  const toggleSpeech = () => {
    if (!speechSupported) return;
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
    const text = getNarrationText();
    if (!text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.96;
    utterance.pitch = 1;
    utterance.onend = () => setSpeechState('idle');
    utterance.onerror = () => setSpeechState('idle');
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setSpeechState('playing');
  };

  const replaySpeech = () => {
    stopSpeech();
    window.setTimeout(() => {
      const text = getNarrationText();
      if (!speechSupported || !text) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.96;
      utterance.onend = () => setSpeechState('idle');
      utterance.onerror = () => setSpeechState('idle');
      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
      setSpeechState('playing');
    }, 60);
  };

  const changeSlide = (next: number) => {
    stopSpeech();
    setSlideIdx(Math.max(0, Math.min(slides.length - 1, next)));
  };

  if (!story) return null;

  const activeSlide = slides[slideIdx] ?? slides[0];
  const progressPct = slides.length > 0 ? ((slideIdx + 1) / slides.length) * 100 : 100;

  const handleShare = async () => {
    const shareText = `${story.title} (${story.reference}) — ${story.intro} Read more in HolyVibe!`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: story.title, text: shareText });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        onNotify('Story summary copied to clipboard!');
        return;
      }
    } catch {
      // User canceled share dialog
    }
    onNotify('Story summary ready to share');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={story.title}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#110C1D]/76 backdrop-blur-sm overflow-y-auto"
    >
      <motion.article
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.24 }}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[30px] hv-card-elevated bg-white dark:bg-[#1B142C] text-[#171321] dark:text-[#F8F4FF] relative shadow-[0_30px_60px_-20px_rgba(17,12,29,0.65)]"
      >
        {/* Thematic Animated Cover Banner */}
        <div
          className={`relative ${
            mode === 'theatre' ? 'h-48 sm:h-56' : 'h-56 sm:h-64'
          } w-full overflow-hidden bg-gradient-to-br ${story.coverGradient}`}
        >
          {story.coverImage && (
            <img
              src={story.coverImage}
              alt={story.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1B0D33]/92 via-[#2B0C5E]/38 to-transparent" />
          <ThematicAmbientLayer variant={story.animationVariant} />

          {/* Mode Toggle Overlay */}
          <div className="absolute top-4 left-4 z-20 inline-flex rounded-full bg-black/40 backdrop-blur-md p-1 gap-1 border border-white/15">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setMode('theatre');
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                mode === 'theatre' ? 'bg-white text-[#171321]' : 'text-white/85 hover:text-white'
              }`}
            >
              <Clapperboard className="h-3 w-3" />
              Theatre
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setMode('reader');
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                mode === 'reader' ? 'bg-white text-[#171321]' : 'text-white/85 hover:text-white'
              }`}
            >
              <BookOpen className="h-3 w-3" />
              Read
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            aria-label="Close story reader"
            className="absolute top-4 right-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="absolute bottom-0 left-0 right-0 z-10 p-5 sm:p-7 text-white">
            <p className="text-xs font-bold uppercase tracking-wider text-[#F5BD43] flex flex-wrap items-center gap-2">
              <span>{story.testament} Testament</span>
              <span aria-hidden="true">·</span>
              <span>{story.reference}</span>
              <span aria-hidden="true">·</span>
              <span>{story.readingMinutes} min</span>
              {isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/90 px-2 py-0.5 text-[10px] text-white normal-case">
                  <Check className="h-2.5 w-2.5 stroke-[3]" /> Completed
                </span>
              )}
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              {story.title}
            </h2>
          </div>
        </div>

        {/* Theatre Progress Bar */}
        {mode === 'theatre' && (
          <div className="h-1.5 w-full bg-[#F1E8FA] dark:bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#7515E8] via-[#D62BEA] to-[#FF8A32] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {/* Body Content */}
        <div className="p-5 sm:p-7 space-y-5">
          {/* Quick Actions & Voice Narration Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EEE5F2] dark:border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleSave(story.id)}
                aria-pressed={isSaved}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  isSaved
                    ? 'bg-[#7515E8] text-white'
                    : 'bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-[#E9D5FF] hover:bg-[#EADBFB]'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                {isSaved ? 'Saved' : 'Save'}
              </button>

              {onToggleCompleted && (
                <button
                  type="button"
                  onClick={() => onToggleCompleted(story.id)}
                  aria-pressed={isCompleted}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    isCompleted
                      ? 'bg-[#10B981] text-white'
                      : 'bg-[#E9FBF3] dark:bg-[#10B981]/20 text-[#047857] dark:text-[#6EE7B7] hover:bg-[#D1FAE5]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  {isCompleted ? 'Completed' : 'Mark Read'}
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6FD] dark:bg-white/10 border border-[#EEE5F2] dark:border-white/10 px-3.5 py-1.5 text-xs font-bold text-[#171321] dark:text-white hover:bg-[#F5EEFF] cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            </div>

            {speechSupported ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6FD] dark:bg-white/8 border border-[#E9D7F7] dark:border-white/12 px-2 py-1">
                <Volume2 className="h-3.5 w-3.5 text-[#7515E8] dark:text-[#C79BFF] ml-1" />
                <button
                  type="button"
                  onClick={toggleSpeech}
                  aria-label={speechState === 'playing' ? 'Pause narration' : 'Play narration'}
                  className="inline-flex items-center gap-1 rounded-full bg-[#7515E8] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                >
                  {speechState === 'playing' ? (
                    <>
                      <Pause className="h-3 w-3" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" /> {speechState === 'paused' ? 'Resume' : 'Listen'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={replaySpeech}
                  aria-label="Replay narration"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#6B617A] dark:text-[#C8BCDC] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <span className="text-[11px] font-medium text-[#777180] dark:text-[#B8ADC9]">
                Reading mode (voice unavailable here)
              </span>
            )}
          </div>

          {mode === 'theatre' && activeSlide ? (
            <div className="space-y-5">
              <motion.div
                key={`${story.id}-${slideIdx}`}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22 }}
                className="min-h-[250px] rounded-[26px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/12 p-6 sm:p-8 flex flex-col justify-center gap-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#F5BD43]">
                  Scene {slideIdx + 1} of {slides.length}
                  {activeSlide.kind === 'cover' && ' · Opening'}
                  {activeSlide.kind === 'scene' && ` · Story Part ${activeSlide.sceneIndex}`}
                  {activeSlide.kind === 'scripture' && ' · Scripture Highlight'}
                  {activeSlide.kind === 'reflection' && ' · Spiritual Pause'}
                  {activeSlide.kind === 'quiz' && ' · Knowledge Check'}
                </p>

                {activeSlide.kind === 'cover' && (
                  <>
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
                      {activeSlide.subtitle}
                    </h3>
                    <p className="font-scripture text-base sm:text-lg leading-[1.85] text-[#282135] dark:text-[#F1EAFF]">
                      {activeSlide.text}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {story.characters.map((person) => (
                        <span
                          key={person}
                          className="rounded-full bg-white/80 dark:bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#4B168D] dark:text-[#E9D5FF]"
                        >
                          {person}
                        </span>
                      ))}
                    </div>
                  </>
                )}

                {activeSlide.kind === 'scene' && (
                  <p className="font-scripture text-base sm:text-[18px] leading-[1.9] text-[#282135] dark:text-[#F1EAFF]">
                    {activeSlide.text}
                  </p>
                )}

                {activeSlide.kind === 'scripture' && (
                  <blockquote className="space-y-3 text-center">
                    <p className="font-scripture italic text-lg sm:text-xl leading-relaxed text-[#171321] dark:text-[#F8F4FF]">
                      “{activeSlide.text}”
                    </p>
                    <footer className="text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#F5BD43]">
                      {activeSlide.reference}
                    </footer>
                  </blockquote>
                )}

                {activeSlide.kind === 'reflection' && (
                  <div className="space-y-3">
                    <p className="font-display text-base sm:text-lg font-bold text-[#171321] dark:text-white">
                      {activeSlide.text}
                    </p>
                    <ul className="space-y-2">
                      {activeSlide.lessons.map((lesson, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-[#4E4658] dark:text-[#D9CFE8]">
                          <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#10B981]/20 text-[#10B981]">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                          <span>{lesson}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeSlide.kind === 'quiz' && story.knowledgeCheck && (
                  <div className="space-y-3.5">
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-[#171321] dark:text-white">
                      {story.knowledgeCheck.question}
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                      {story.knowledgeCheck.options.map((option, idx) => {
                        const selected = quizChoice === idx;
                        const isRight = idx === story.knowledgeCheck!.correctIndex;
                        const showState = quizChoice !== null;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setQuizChoice(idx)}
                            className={`rounded-[16px] border px-4 py-2.5 text-left text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                              showState && isRight
                                ? 'bg-[#E9FBF3] dark:bg-[#143328] border-[#10B981] text-[#047857] dark:text-[#6EE7B7]'
                                : showState && selected && !isRight
                                ? 'bg-[#FEF2F2] dark:bg-[#3B1822] border-[#EF4444] text-[#B91C1C] dark:text-[#FCA5A5]'
                                : 'bg-white/85 dark:bg-white/8 border-[#E6D7F5] dark:border-white/15 text-[#171321] dark:text-white hover:border-[#7515E8]'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    {quizChoice !== null && (
                      <p className="rounded-[14px] bg-white/80 dark:bg-white/10 p-3 text-xs leading-relaxed text-[#4E4658] dark:text-[#E5DCFA]">
                        <strong className={quizChoice === story.knowledgeCheck.correctIndex ? 'text-[#059669] dark:text-[#6EE7B7]' : 'text-[#D97706] dark:text-[#FCD34D]'}>
                          {quizChoice === story.knowledgeCheck.correctIndex ? 'Well remembered! ' : 'Keep learning! '}
                        </strong>
                        {story.knowledgeCheck.explanation}
                      </p>
                    )}
                  </div>
                )}
              </motion.div>

              {/* Scene Navigation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={slideIdx === 0}
                  onClick={() => changeSlide(slideIdx - 1)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E4D8EE] dark:border-white/15 px-4 py-2 text-xs font-bold text-[#171321] dark:text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <div className="flex items-center gap-1.5">
                  {slides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Go to scene ${i + 1}`}
                      onClick={() => changeSlide(i)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        i === slideIdx
                          ? 'w-5 bg-[#7515E8] dark:bg-[#F5BD43]'
                          : 'w-2 bg-[#D9CBE6] dark:bg-white/20'
                      }`}
                    />
                  ))}
                </div>

                {slideIdx < slides.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => changeSlide(slideIdx + 1)}
                    className="inline-flex items-center gap-1 rounded-full hv-gradient-cta px-5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Next Scene
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (onToggleCompleted && !isCompleted) onToggleCompleted(story.id);
                      stopSpeech();
                      onClose();
                      onLaunchTrivia(story.triviaTopic);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full hv-gradient-cta px-5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    Play Trivia
                  </button>
                )}
              </div>

              <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] text-center">
                {story.creativeNote}
              </p>
            </div>
          ) : (
            /* Full Reader Mode */
            <div className="space-y-6">
              <div className="space-y-4">
                <p className="text-sm sm:text-base font-semibold text-[#7515E8] dark:text-[#C79BFF] leading-relaxed">
                  {story.intro}
                </p>
                {story.narrative.map((para, idx) => (
                  <p
                    key={idx}
                    className="font-scripture text-base sm:text-[17px] leading-[1.82] text-[#282135] dark:text-[#F1EAFF]"
                  >
                    {para}
                  </p>
                ))}
                <p className="rounded-[16px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#777180] dark:text-[#B8ADC9]">
                  <strong>Note:</strong> {story.creativeNote}
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-extrabold text-[#171321] dark:text-white inline-flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#7515E8] dark:text-[#C79BFF]" />
                  Key People in This Story
                </h3>
                <div className="flex flex-wrap gap-2">
                  {story.characters.map((person) => (
                    <span
                      key={person}
                      className="rounded-full bg-[#F5EEFF] dark:bg-[#7515E8]/20 px-3 py-1 text-xs font-semibold text-[#4B168D] dark:text-[#E9D5FF]"
                    >
                      {person}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-extrabold text-[#171321] dark:text-white inline-flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#FF8A32]" />
                  Key Scripture Passages
                </h3>
                <div className="space-y-2.5">
                  {story.keyVerses.map((kv) => (
                    <blockquote
                      key={kv.reference}
                      className="rounded-[20px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/12 p-4"
                    >
                      <p className="font-scripture italic text-sm sm:text-base text-[#171321] dark:text-[#F8F4FF]">
                        “{kv.text}”
                      </p>
                      <p className="mt-1.5 text-xs font-bold text-[#7515E8] dark:text-[#F5BD43]">
                        {kv.reference}
                      </p>
                    </blockquote>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-extrabold text-[#171321] dark:text-white inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#10B981]" />
                  Lessons &amp; Daily Application
                </h3>
                {story.application && (
                  <p className="rounded-[18px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#E9D7F7] dark:border-white/10 p-3.5 text-xs sm:text-sm leading-relaxed text-[#4E4658] dark:text-[#E5DCFA]">
                    {story.application}
                  </p>
                )}
                <ul className="space-y-2">
                  {story.lessons.map((lesson, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-[#4E4658] dark:text-[#D9CFE8]"
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-bold">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span>{lesson}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#EEE5F2] dark:border-white/10">
                <h3 className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                  Reflect &amp; Apply
                </h3>
                <div className="space-y-2">
                  {story.reflectionQuestions.map((q, idx) => {
                    const done = checkedReflections.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setCheckedReflections((prev) =>
                            prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                          )
                        }
                        className={`w-full rounded-[18px] border p-3.5 text-left text-xs sm:text-sm flex items-start gap-3 transition-all cursor-pointer ${
                          done
                            ? 'bg-[#E9FBF3] dark:bg-[#143328]/55 border-[#10B981]/40 text-[#047857] dark:text-[#A7F3D0]'
                            : 'bg-[#FAF6FD] dark:bg-white/[0.03] border-[#EEE5F2] dark:border-white/10 text-[#4E4658] dark:text-[#D9CFE8]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                            done
                              ? 'bg-[#10B981] border-[#10B981] text-white'
                              : 'border-[#C6BBD3] dark:border-white/25'
                          }`}
                        >
                          {done ? <Check className="h-3 w-3" /> : idx + 1}
                        </span>
                        <span>{q}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setMode('theatre');
                    setSlideIdx(0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EEFF] dark:bg-white/10 px-4 py-2 text-xs font-bold text-[#4B168D] dark:text-[#E9D5FF] cursor-pointer"
                >
                  <Clapperboard className="h-3.5 w-3.5" />
                  Launch Story Theatre
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onClose();
                    onLaunchTrivia(story.triviaTopic);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full hv-gradient-cta px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Swords className="h-3.5 w-3.5" />
                  Play Related Trivia
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.article>
    </div>
  );
}
