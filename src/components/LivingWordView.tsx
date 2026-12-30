import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Compass, HeartHandshake, Search, X } from 'lucide-react';
import { LIVING_WORD_TOPICS, type LivingWordTopic } from '../data/livingWord';

interface LivingWordViewProps {
  completedActionIds: string[];
  onToggleAction: (topicId: string) => void;
}

export function LivingWordView({ completedActionIds, onToggleAction }: LivingWordViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTopic, setActiveTopic] = useState<LivingWordTopic | null>(null);

  const visibleTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return LIVING_WORD_TOPICS;
    return LIVING_WORD_TOPICS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.scenario.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const doneCount = LIVING_WORD_TOPICS.filter((t) => completedActionIds.includes(t.id)).length;

  return (
    <div className="space-y-5">
      <div className="rounded-[26px] hv-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
              Practical Christian Living · {doneCount} / {LIVING_WORD_TOPICS.length} actions practiced
            </p>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
              Living the Word
            </h2>
            <p className="mt-1 text-xs text-[#777180] dark:text-[#B8ADC9]">
              Apply biblical wisdom directly to friendships, stress, integrity, purpose, and everyday moments.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-[#9C93AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search life topics..."
              aria-label="Search Living the Word topics"
              className="w-full rounded-full border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] pl-9 pr-4 py-2 text-xs sm:text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
            />
          </div>
        </div>
      </div>

      {visibleTopics.length === 0 ? (
        <div className="rounded-[26px] hv-card p-10 text-center space-y-2">
          <Compass className="h-8 w-8 text-[#7515E8]/60 mx-auto" />
          <p className="font-display text-base font-bold text-[#171321] dark:text-white">
            No matching topics found
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleTopics.map((topic) => {
            const practiced = completedActionIds.includes(topic.id);
            return (
              <article
                key={topic.id}
                onClick={() => setActiveTopic(topic)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveTopic(topic);
                  }
                }}
                className="rounded-[24px] hv-card p-5 flex flex-col justify-between gap-3 cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(117,21,232,0.28)] transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br ${topic.accentGradient} text-white shadow-sm`}
                    >
                      <HeartHandshake className="h-5 w-5" />
                    </span>
                    {practiced && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" /> Practiced
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
                    {topic.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#6B617A] dark:text-[#C8BCDC]">
                    {topic.summary}
                  </p>
                </div>
                <p className="pt-2 border-t border-[#EEE5F2] dark:border-white/8 text-xs font-bold text-[#7515E8] dark:text-[#F5BD43]">
                  Explore Guidance →
                </p>
              </article>
            );
          })}
        </div>
      )}

      {activeTopic && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeTopic.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#110C1D]/76 backdrop-blur-sm overflow-y-auto"
        >
          <motion.article
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[30px] hv-card-elevated bg-white dark:bg-[#1B142C] text-[#171321] dark:text-[#F8F4FF] relative"
          >
            <div className={`relative bg-gradient-to-br ${activeTopic.accentGradient} p-6 text-white`}>
              <button
                type="button"
                onClick={() => setActiveTopic(null)}
                aria-label="Close topic guide"
                className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/30 hover:bg-black/50 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                Living the Word
              </p>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold">
                {activeTopic.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-white/90">{activeTopic.summary}</p>
            </div>

            <div className="p-5 sm:p-7 space-y-5 text-xs sm:text-sm">
              <div className="rounded-[18px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF8A32]">
                  Real-Life Scenario
                </p>
                <p className="mt-1 text-[#4E4658] dark:text-[#D9CFE8] leading-relaxed">
                  {activeTopic.scenario}
                </p>
              </div>

              <div className="space-y-2.5">
                {activeTopic.passages.map((p) => (
                  <blockquote
                    key={p.reference}
                    className="rounded-[18px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/12 p-4"
                  >
                    <p className="font-scripture italic text-[#171321] dark:text-[#F8F4FF]">
                      “{p.text}”
                    </p>
                    <footer className="mt-1 text-[11px] font-bold text-[#7515E8] dark:text-[#F5BD43]">
                      {p.reference}
                    </footer>
                  </blockquote>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <h4 className="font-display font-extrabold text-[#171321] dark:text-white">
                    Biblical Principles
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#4E4658] dark:text-[#D9CFE8]">
                    {activeTopic.principles.map((pr, i) => (
                      <li key={i}>{pr}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-display font-extrabold text-[#171321] dark:text-white">
                    Practical Guidance
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#4E4658] dark:text-[#D9CFE8]">
                    {activeTopic.guidance.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {activeTopic.supportNote && (
                <p className="rounded-[16px] bg-[#E0F2FE] dark:bg-[#0C2D48]/60 p-3 text-xs text-[#0369A1] dark:text-[#7DD3FC]">
                  <strong>Helpful Support:</strong> {activeTopic.supportNote}
                </p>
              )}

              <div className="rounded-[20px] bg-[#E9FBF3] dark:bg-[#143328]/55 p-4 space-y-2">
                <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#047857] dark:text-[#6EE7B7]">
                  Today’s Action Challenge
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#065F46] dark:text-[#A7F3D0]">
                  {activeTopic.actionChallenge}
                </p>
                <button
                  type="button"
                  onClick={() => onToggleAction(activeTopic.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
                    completedActionIds.includes(activeTopic.id)
                      ? 'bg-[#10B981] text-white'
                      : 'hv-gradient-cta text-white'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  {completedActionIds.includes(activeTopic.id)
                    ? 'Action Practiced ✓'
                    : 'Mark Action Practiced'}
                </button>
              </div>
            </div>
          </motion.article>
        </div>
      )}
    </div>
  );
}
