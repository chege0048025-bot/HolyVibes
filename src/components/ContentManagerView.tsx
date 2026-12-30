import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  PlusCircle,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DIFFICULTY_LEVELS,
  QUESTION_CATEGORIES_50,
  QUESTION_FORMAT_LABELS,
  QUESTION_FORMATS_18,
  type BankQuestion,
  type BatchImportPreview,
  type DifficultyLevel,
  type QuestionCategory,
  type QuestionFormat,
} from '../types/questionBank';
import {
  computeQuestionBankStats,
  difficultyLabelFromLevel,
  parseQuestionsCsv,
  parseQuestionsJson,
  validateAndDeduplicateBatch,
  validateQuestion,
} from '../utils/questionBank';

interface ContentManagerViewProps {
  questions: BankQuestion[];
  removedBuiltinCount: number;
  onAddQuestion: (q: BankQuestion) => void;
  onImportBatch: (qs: BankQuestion[]) => void;
  onRemoveQuestion: (id: string, isBuiltin: boolean) => void;
  onRestoreBuiltins: () => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      id: 'import-sample-1',
      category: 'Gospel of John',
      book: 'John',
      reference: 'John 10:11',
      difficultyLevel: 2,
      type: 'complete_scripture',
      question: 'Complete Jesus’ statement: "I am the good ___. The good shepherd lays down his life for the sheep."',
      options: ['shepherd', 'carpenter', 'merchant', 'scribe'],
      correctAnswer: 'shepherd',
      explanation: 'Jesus echoes Psalm 23 to reveal His tender, sacrificial care for every follower.',
      context: 'Spoken during the Good Shepherd discourse in Jerusalem.',
      tags: ['john', 'shepherd'],
    },
  ],
  null,
  2
);

export function ContentManagerView({
  questions,
  removedBuiltinCount,
  onAddQuestion,
  onImportBatch,
  onRemoveQuestion,
  onRestoreBuiltins,
  onNotify,
}: ContentManagerViewProps) {
  const stats = useMemo(() => computeQuestionBankStats(questions), [questions]);
  const [section, setSection] = useState<'stats' | 'add' | 'import' | 'manage'>('stats');

  // Add Form State
  const [category, setCategory] = useState<QuestionCategory>('Genesis & Creation');
  const [book, setBook] = useState('Genesis');
  const [reference, setReference] = useState('Genesis 1:3');
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>(2);
  const [type, setType] = useState<QuestionFormat>('multiple_choice');
  const [questionText, setQuestionText] = useState('');
  const [optionsText, setOptionsText] = useState('Option A|Option B|Option C|Option D');
  const [correctAnswer, setCorrectAnswer] = useState('Option A');
  const [explanation, setExplanation] = useState('');
  const [context, setContext] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [formErrors, setFormErrors] = useState<string[]>([]);

  // Import State
  const [importMode, setImportMode] = useState<'json' | 'csv'>('json');
  const [rawImport, setRawImport] = useState(SAMPLE_JSON_TEMPLATE);
  const [importError, setImportError] = useState('');
  const [preview, setPreview] = useState<BatchImportPreview | null>(null);

  const customQuestions = useMemo(
    () => questions.filter((q) => q.source === 'cms_custom' || q.source === 'cms_import'),
    [questions]
  );

  const handleSaveNewQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const options = optionsText
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    const candidate: BankQuestion = {
      id: `custom-${Date.now()}`,
      category,
      book: book.trim(),
      reference: reference.trim(),
      difficulty: difficultyLabelFromLevel(difficultyLevel),
      difficultyLevel,
      type,
      question: questionText.trim(),
      options,
      correctAnswer: correctAnswer.trim(),
      explanation: explanation.trim(),
      context: context.trim() || 'Added via HolyVibe Content Manager.',
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      source: 'cms_custom',
      verificationStatus: 'draft',
    };

    const validation = validateQuestion(candidate);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }

    const dedupe = validateAndDeduplicateBatch([candidate], questions);
    if (dedupe.duplicates.length > 0) {
      setFormErrors([`Duplicate detected (matches existing question ${dedupe.duplicates[0].matchedId}).`]);
      return;
    }

    setFormErrors([]);
    onAddQuestion(candidate);
    setQuestionText('');
    setExplanation('');
    setContext('');
    setTagsText('');
    onNotify('Question validated and saved to your local bank!');
  };

  const handlePreviewImport = () => {
    setImportError('');
    setPreview(null);
    const parsed =
      importMode === 'json' ? parseQuestionsJson(rawImport) : parseQuestionsCsv(rawImport);
    if (parsed.error) {
      setImportError(parsed.error);
      return;
    }
    const result = validateAndDeduplicateBatch(parsed.rows, questions);
    setPreview(result);
  };

  const handleCommitImport = () => {
    if (!preview || preview.accepted.length === 0) return;
    onImportBatch(preview.accepted);
    onNotify(`Imported ${preview.accepted.length} validated unique question${preview.accepted.length === 1 ? '' : 's'}!`);
    setPreview(null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), count: questions.length, questions }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `holyvibe-question-bank-${questions.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${questions.length} questions as JSON.`);
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-1 overflow-x-auto">
          {(
            [
              { id: 'stats', label: 'Analytics & Coverage' },
              { id: 'add', label: 'Add Question' },
              { id: 'import', label: 'Batch Import' },
              { id: 'manage', label: `Custom (${customQuestions.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                section === tab.id
                  ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white'
                  : 'text-[#6F6580] dark:text-[#C0B4D3] hover:bg-[#F5EEFF] dark:hover:bg-white/6'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {removedBuiltinCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onRestoreBuiltins();
                onNotify('Restored removed built-in questions.');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore ({removedBuiltinCount})
            </button>
          )}
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D7F0] dark:border-white/15 bg-white dark:bg-[#1B142C] px-3 py-1.5 text-xs font-bold text-[#7515E8] dark:text-[#D8B4FE] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Section: Analytics & Coverage */}
      {section === 'stats' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-4">
              <p className="text-[11px] font-bold text-[#777180] dark:text-[#B8ADC9]">Total Unique Questions</p>
              <p className="font-display text-2xl font-extrabold text-[#171321] dark:text-white mt-1 tabular-nums">{stats.total}</p>
            </div>
            <div className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-4">
              <p className="text-[11px] font-bold text-[#777180] dark:text-[#B8ADC9]">Verified Built-in</p>
              <p className="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{stats.verifiedCount}</p>
            </div>
            <div className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-4">
              <p className="text-[11px] font-bold text-[#777180] dark:text-[#B8ADC9]">Categories Covered</p>
              <p className="font-display text-2xl font-extrabold text-[#7515E8] dark:text-[#D8B4FE] mt-1 tabular-nums">{stats.coveredCategoriesCount} / 50</p>
            </div>
            <div className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-4">
              <p className="text-[11px] font-bold text-[#777180] dark:text-[#B8ADC9]">Formats Covered</p>
              <p className="font-display text-2xl font-extrabold text-[#D62BEA] mt-1 tabular-nums">{stats.coveredFormatsCount} / 18</p>
            </div>
          </div>

          <div className="rounded-[24px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-5 space-y-3">
            <h3 className="font-display text-base font-extrabold text-[#171321] dark:text-white">
              Difficulty Distribution (Levels 1–5)
            </h3>
            <div className="space-y-2.5">
              {DIFFICULTY_LEVELS.map((d) => {
                const count = stats.byDifficultyLevel[d.level];
                const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={d.level} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#3C334B] dark:text-[#E2D8F0]">L{d.level} · {d.label}</span>
                      <span className="text-[#7515E8] dark:text-[#D8B4FE] tabular-nums">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F3ECF8] dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7515E8] to-[#D62BEA]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[24px] border border-[#EEE5F2] dark:border-white/10 bg-[#FAF7FD] dark:bg-white/4 p-4 text-xs text-[#544B63] dark:text-[#D2C8E2] leading-relaxed">
            <strong className="text-[#171321] dark:text-white">Scaling Roadmap to 10,000 Questions:</strong>{' '}
            All batches live as lazy-loaded modules in <code className="font-mono text-[11px]">src/data/questionBank/</code>, with zero startup bloat. Guest-mode imports persist safely in local storage and run automatic schema, Scripture reference, and near-duplicate checks (Jaccard ≥ 0.85) before saving.
          </div>
        </div>
      )}

      {/* Section: Add Single Question */}
      {section === 'add' && (
        <form onSubmit={handleSaveNewQuestion} className="rounded-[24px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-5 space-y-3.5">
          <h3 className="font-display text-base font-extrabold text-[#171321] dark:text-white flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-[#7515E8]" /> Add Validated Question
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Category (50 options)
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as QuestionCategory)}
                className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs font-semibold text-[#171321] dark:text-white"
              >
                {QUESTION_CATEGORIES_50.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Format (18 options)
              <select
                value={type}
                onChange={(e) => setType(e.target.value as QuestionFormat)}
                className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs font-semibold text-[#171321] dark:text-white"
              >
                {QUESTION_FORMATS_18.map((f) => <option key={f} value={f}>{QUESTION_FORMAT_LABELS[f]}</option>)}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Bible Book
              <input value={book} onChange={(e) => setBook(e.target.value)} className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs text-[#171321] dark:text-white" />
            </label>
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Scripture Reference
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. John 3:16" className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs text-[#171321] dark:text-white" />
            </label>
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Difficulty Level
              <select value={difficultyLevel} onChange={(e) => setDifficultyLevel(Number(e.target.value) as DifficultyLevel)} className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs font-semibold text-[#171321] dark:text-white">
                {DIFFICULTY_LEVELS.map((d) => <option key={d.level} value={d.level}>L{d.level} · {d.label}</option>)}
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
            Question Text
            <textarea value={questionText} onChange={(e) => setQuestionText(e.target.value)} rows={2} placeholder="Write a clear, accurate Bible question..." className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs text-[#171321] dark:text-white" />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Options (separate with |)
              <input value={optionsText} onChange={(e) => setOptionsText(e.target.value)} className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs text-[#171321] dark:text-white" />
            </label>
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Exact Correct Answer
              <input value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs text-[#171321] dark:text-white" />
            </label>
          </div>

          <label className="block space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
            Explanation
            <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={2} placeholder="Explain why this answer is right and how it connects to Scripture..." className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs text-[#171321] dark:text-white" />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Historical / Thematic Context
              <input value={context} onChange={(e) => setContext(e.target.value)} placeholder="Optional background detail..." className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs text-[#171321] dark:text-white" />
            </label>
            <label className="space-y-1 text-xs font-bold text-[#4D435C] dark:text-[#D6CCE6]">
              Tags (comma separated)
              <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="grace, john, shepherd" className="w-full rounded-xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#140E22] px-3 py-2 text-xs text-[#171321] dark:text-white" />
            </label>
          </div>

          {formErrors.length > 0 && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 p-3 space-y-1 text-xs text-rose-700 dark:text-rose-200">
              {formErrors.map((err) => <p key={err}>• {err}</p>)}
            </div>
          )}

          <button type="submit" className="rounded-2xl bg-gradient-to-r from-[#7515E8] to-[#D62BEA] px-5 py-2.5 text-sm font-bold text-white shadow-sm cursor-pointer">
            Validate &amp; Save Question
          </button>
        </form>
      )}

      {/* Section: Batch Importer */}
      {section === 'import' && (
        <div className="rounded-[24px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-extrabold text-[#171321] dark:text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#7515E8]" /> Batch Import (JSON / CSV)
            </h3>
            <div className="flex gap-1.5">
              {(['json', 'csv'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setImportMode(m);
                    setPreview(null);
                    setImportError('');
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase cursor-pointer ${
                    importMode === m
                      ? 'bg-[#7515E8] text-white'
                      : 'bg-[#F5EEFF] dark:bg-white/10 text-[#6F6580] dark:text-[#C5B8D8]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-[#6D637D] dark:text-[#B8ADC9]">
            {importMode === 'json'
              ? 'Paste a JSON array of questions (or an object with a "questions" array). Duplicates and invalid Scripture references are caught before importing.'
              : 'CSV header: id,category,book,reference,difficultyLevel,type,question,options,correctAnswer,explanation,context,tags (separate options & tags with "|").'}
          </p>

          <textarea
            value={rawImport}
            onChange={(e) => setRawImport(e.target.value)}
            rows={8}
            className="w-full rounded-2xl border border-[#E5D7F0] dark:border-white/12 bg-[#FAF7FD] dark:bg-[#140E22] p-3 font-mono text-[11px] text-[#171321] dark:text-white"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePreviewImport}
              className="rounded-2xl border border-[#7515E8] bg-white dark:bg-[#1B142C] px-4 py-2 text-xs font-bold text-[#7515E8] dark:text-[#D8B4FE] cursor-pointer"
            >
              Validate &amp; Check Duplicates
            </button>
            {preview && preview.accepted.length > 0 && (
              <button
                type="button"
                onClick={handleCommitImport}
                className="rounded-2xl bg-gradient-to-r from-[#7515E8] to-[#D62BEA] px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Import {preview.accepted.length} Valid Question{preview.accepted.length === 1 ? '' : 's'}
              </button>
            )}
          </div>

          {importError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 p-3 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{importError}</span>
            </div>
          )}

          {preview && (
            <div className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-[#FAF7FD] dark:bg-white/4 p-4 space-y-2 text-xs">
              <div className="flex flex-wrap gap-3 font-bold">
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" /> Accepted: {preview.accepted.length}
                </span>
                <span className="text-amber-700 dark:text-amber-300">Duplicates skipped: {preview.duplicates.length}</span>
                <span className="text-rose-700 dark:text-rose-300">Rejected: {preview.rejected.length}</span>
              </div>
              {preview.rejected.map((r) => (
                <p key={`rej-${r.index}`} className="text-rose-600 dark:text-rose-300">
                  Row {r.index + 1} ({r.questionPreview}): {r.reasons.join(' ')}
                </p>
              ))}
              {preview.duplicates.map((d) => (
                <p key={`dup-${d.index}`} className="text-amber-700 dark:text-amber-300">
                  Row {d.index + 1} ({d.questionPreview}): matches {d.matchedId} ({Math.round(d.similarity * 100)}% similar)
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Section: Custom Question List */}
      {section === 'manage' && (
        <div className="space-y-2.5">
          {customQuestions.length === 0 ? (
            <div className="rounded-3xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-8 text-center text-xs text-[#777180] dark:text-[#B8ADC9]">
              No custom or imported questions yet. Use &ldquo;Add Question&rdquo; or &ldquo;Batch Import&rdquo; to expand your local bank.
            </div>
          ) : (
            customQuestions.map((q) => (
              <div key={q.id} className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-4 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-[#7515E8] dark:text-[#D8B4FE]">
                    {q.category} · L{q.difficultyLevel} · {q.reference}
                  </p>
                  <p className="text-sm font-bold text-[#171321] dark:text-white">{q.question}</p>
                  <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">Answer: {q.correctAnswer}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${q.id}`}
                  onClick={() => {
                    onRemoveQuestion(q.id, false);
                    onNotify('Custom question removed.');
                  }}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
