import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Database,
  Play,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  DIFFICULTY_LEVELS,
  QUESTION_CATEGORIES_50,
  QUESTION_FORMAT_LABELS,
  QUESTION_FORMATS_18,
  type BankQuestion,
  type DifficultyLevel,
  type QuestionCategory,
  type QuestionFormat,
} from '../types/questionBank';
import { computeQuestionBankStats, queryQuestions } from '../utils/questionBank';

interface QuestionBankBrowserProps {
  questions: BankQuestion[];
  onPracticeQuestions: (selected: BankQuestion[], label: string) => void;
}

const DIFF_COLORS: Record<DifficultyLevel, string> = {
  1: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  2: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  3: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
  4: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  5: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
};

export function QuestionBankBrowser({ questions, onPracticeQuestions }: QuestionBankBrowserProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<QuestionCategory | 'all'>('all');
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel | 'all'>('all');
  const [format, setFormat] = useState<QuestionFormat | 'all'>('all');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const stats = useMemo(() => computeQuestionBankStats(questions), [questions]);

  const result = useMemo(
    () =>
      queryQuestions(questions, {
        search,
        category,
        difficultyLevel,
        type: format,
        page,
        pageSize: 12,
      }),
    [questions, search, category, difficultyLevel, format, page]
  );

  const allMatchingForPractice = useMemo(
    () =>
      queryQuestions(questions, {
        search,
        category,
        difficultyLevel,
        type: format,
        page: 1,
        pageSize: 100,
      }).items,
    [questions, search, category, difficultyLevel, format]
  );

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setDifficultyLevel('all');
    setFormat('all');
    setPage(1);
  };

  const hasFilters = search.trim() !== '' || category !== 'all' || difficultyLevel !== 'all' || format !== 'all';

  return (
    <div className="space-y-4">
      {/* Honest Inventory Summary Banner */}
      <div className="rounded-[26px] border border-[#EEE5F2] dark:border-white/10 bg-gradient-to-br from-[#2B1456] via-[#5F18BA] to-[#B51CE9] p-5 text-white shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
              <Database className="w-3.5 h-3.5 text-[#F5BD43]" />
              Scalable 10,000-Ready Question Engine
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold">
              Verified Question Bank
            </h2>
            <p className="text-xs sm:text-sm text-white/85">
              Every question shown below is uniquely verified with Scripture reference, context, and explanation.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 shrink-0 text-center">
            <div className="rounded-2xl bg-white/12 border border-white/15 px-3 py-2">
              <p className="font-display text-xl font-extrabold text-[#F5BD43] tabular-nums">{stats.total}</p>
              <p className="text-[10px] font-semibold text-white/85">Unique</p>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/15 px-3 py-2">
              <p className="font-display text-xl font-extrabold text-white tabular-nums">{stats.coveredCategoriesCount}/50</p>
              <p className="text-[10px] font-semibold text-white/85">Categories</p>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/15 px-3 py-2">
              <p className="font-display text-xl font-extrabold text-white tabular-nums">{stats.coveredFormatsCount}/18</p>
              <p className="text-[10px] font-semibold text-white/85">Formats</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="rounded-[24px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-4 space-y-3 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8D829E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search questions, references, books, or tags..."
            aria-label="Search question bank"
            className="w-full rounded-2xl border border-[#E9DDF2] dark:border-white/10 bg-[#FAF7FD] dark:bg-[#140E22] pl-10 pr-4 py-2.5 text-sm text-[#171321] dark:text-white placeholder:text-[#968CA5] focus:outline-none focus:ring-2 focus:ring-[#7515E8]/40"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as QuestionCategory | 'all');
              setPage(1);
            }}
            aria-label="Filter by category"
            className="rounded-xl border border-[#E9DDF2] dark:border-white/10 bg-white dark:bg-[#140E22] px-3 py-2 text-xs font-semibold text-[#171321] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7515E8]/40"
          >
            <option value="all">All 50 Categories</option>
            {QUESTION_CATEGORIES_50.map((cat) => (
              <option key={cat} value={cat}>
                {cat} ({stats.byCategory[cat] ?? 0})
              </option>
            ))}
          </select>

          <select
            value={difficultyLevel === 'all' ? 'all' : String(difficultyLevel)}
            onChange={(e) => {
              setDifficultyLevel(e.target.value === 'all' ? 'all' : (Number(e.target.value) as DifficultyLevel));
              setPage(1);
            }}
            aria-label="Filter by difficulty"
            className="rounded-xl border border-[#E9DDF2] dark:border-white/10 bg-white dark:bg-[#140E22] px-3 py-2 text-xs font-semibold text-[#171321] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7515E8]/40"
          >
            <option value="all">All 5 Difficulty Levels</option>
            {DIFFICULTY_LEVELS.map((d) => (
              <option key={d.level} value={d.level}>
                L{d.level} · {d.label} ({stats.byDifficultyLevel[d.level]})
              </option>
            ))}
          </select>

          <select
            value={format}
            onChange={(e) => {
              setFormat(e.target.value as QuestionFormat | 'all');
              setPage(1);
            }}
            aria-label="Filter by question format"
            className="rounded-xl border border-[#E9DDF2] dark:border-white/10 bg-white dark:bg-[#140E22] px-3 py-2 text-xs font-semibold text-[#171321] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7515E8]/40"
          >
            <option value="all">All 18 Question Formats</option>
            {QUESTION_FORMATS_18.map((fmt) => (
              <option key={fmt} value={fmt}>
                {QUESTION_FORMAT_LABELS[fmt]} ({stats.byFormat[fmt] ?? 0})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6E637F] dark:text-[#C1B5D4]">
            <span className="tabular-nums">
              Showing <strong className="text-[#171321] dark:text-white">{result.total}</strong> matching question{result.total === 1 ? '' : 's'}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#7515E8] dark:text-[#D8B4FE] underline font-bold cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
          {result.total > 0 && (
            <button
              type="button"
              onClick={() => {
                const shuffled = [...allMatchingForPractice].sort(() => Math.random() - 0.5).slice(0, 10);
                const label = category !== 'all' ? category : format !== 'all' ? QUESTION_FORMAT_LABELS[format] : 'Filtered Bank Mix';
                onPracticeQuestions(shuffled, label);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7515E8] to-[#D62BEA] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Practice Filtered Set ({Math.min(10, result.total)})
            </button>
          )}
        </div>
      </div>

      {/* Results List */}
      {result.items.length === 0 ? (
        <div className="rounded-3xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-8 text-center">
          <p className="text-sm font-bold text-[#171321] dark:text-white">No questions match those filters.</p>
          <p className="text-xs text-[#777180] dark:text-[#B8ADC9] mt-1">Try resetting filters or importing new questions in Content Manager.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {result.items.map((q) => {
            const expanded = expandedId === q.id;
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : q.id)}
                  className="w-full text-left p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-[#FCF9FE] dark:hover:bg-white/3 transition"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${DIFF_COLORS[q.difficultyLevel]}`}>
                        L{q.difficultyLevel} · {q.difficulty}
                      </span>
                      <span className="rounded-full bg-[#F5EEFF] dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#6115C7] dark:text-[#D8B4FE]">
                        {q.category}
                      </span>
                      <span className="rounded-full bg-[#FAF7FD] dark:bg-white/6 border border-[#EAE0F2] dark:border-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#6F6580] dark:text-[#C5B8D8]">
                        {QUESTION_FORMAT_LABELS[q.type]}
                      </span>
                      {q.verificationStatus === 'verified' && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          <ShieldCheck className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#171321] dark:text-white leading-snug">
                      {q.question}
                    </p>
                    <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">
                      {q.reference} · {q.book}
                    </p>
                  </div>
                  <span className="text-[#8D829E] shrink-0 mt-1">
                    {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {expanded && (
                  <div className="border-t border-[#F1E9F6] dark:border-white/8 bg-[#FAF7FD] dark:bg-[#140E22] p-4 space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {q.options.map((opt) => {
                        const isRight = opt === q.correctAnswer;
                        return (
                          <div
                            key={opt}
                            className={`rounded-xl px-3 py-2 font-semibold border ${
                              isRight
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-700/60 dark:text-emerald-200'
                                : 'bg-white border-[#EAE0F2] text-[#534A61] dark:bg-white/4 dark:border-white/8 dark:text-[#C5B8D8]'
                            }`}
                          >
                            {isRight ? '✓ ' : ''}{opt}
                          </div>
                        );
                      })}
                    </div>
                    <div className="space-y-1 text-[#40374E] dark:text-[#DDD3EC] leading-relaxed">
                      <p>
                        <strong className="text-[#7515E8] dark:text-[#D8B4FE]">Explanation:</strong> {q.explanation}
                      </p>
                      <p>
                        <strong className="text-[#9A5B13] dark:text-[#FCD34D]">Context:</strong> {q.context}
                      </p>
                    </div>
                    {q.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {q.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-white dark:bg-white/6 border border-[#EAE0F2] dark:border-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#6F6580] dark:text-[#C5B8D8]"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {result.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            disabled={result.page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E9DDF2] dark:border-white/10 bg-white dark:bg-[#1B142C] px-3 py-1.5 text-xs font-bold text-[#4B168D] dark:text-[#D8B4FE] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-xs font-bold text-[#6F6580] dark:text-[#C5B8D8] tabular-nums">
            Page {result.page} of {result.totalPages}
          </span>
          <button
            type="button"
            disabled={result.page >= result.totalPages}
            onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E9DDF2] dark:border-white/10 bg-white dark:bg-[#1B142C] px-3 py-1.5 text-xs font-bold text-[#4B168D] dark:text-[#D8B4FE] disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
