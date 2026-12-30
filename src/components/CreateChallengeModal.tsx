import { useState } from 'react';
import { Loader2, Sparkles, Swords, Users, X } from 'lucide-react';
import type { RoomConfig, RoomDifficulty, RoomMode, RoomSpeed, StudentTier } from '../types/holyVibe';
import {
  DIFFICULTY_OPTIONS,
  MULTIPLAYER_TOPICS,
  SPEED_OPTIONS,
} from '../utils/multiplayer';

interface CreateChallengeModalProps {
  open: boolean;
  defaultTier: StudentTier;
  isCreating: boolean;
  error?: string;
  onClose: () => void;
  onCreate: (config: RoomConfig) => void;
}

export function CreateChallengeModal({
  open,
  defaultTier,
  isCreating,
  error,
  onClose,
  onCreate,
}: CreateChallengeModalProps) {
  const [mode, setMode] = useState<RoomMode>('duel');
  const [topic, setTopic] = useState<string>('All Bible');
  const [difficulty, setDifficulty] = useState<RoomDifficulty>(defaultTier);
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15>(5);
  const [timePerQuestion, setTimePerQuestion] = useState<RoomSpeed>(20);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({ mode, topic, difficulty, questionCount, timePerQuestion });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#110C1D]/70 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-challenge-title"
    >
      <div className="w-full max-w-xl rounded-[30px] hv-card p-6 sm:p-8 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
              Private Challenge Setup
            </p>
            <h2
              id="create-challenge-title"
              className="mt-1 font-display text-2xl font-extrabold text-[#171321] dark:text-white"
            >
              Create Challenge
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isCreating}
            aria-label="Close create challenge modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#777180] hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Battle Mode */}
          <div>
            <p className="text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] mb-2">
              Battle Mode
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('duel')}
                className={`rounded-[22px] border p-4 text-left transition-all cursor-pointer ${
                  mode === 'duel'
                    ? 'border-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/22 ring-1 ring-[#7515E8]/35'
                    : 'border-[#EEE5F2] dark:border-white/10 hover:bg-[#F5EEFF]/50 dark:hover:bg-white/5'
                }`}
              >
                <Swords className="h-5 w-5 text-[#FF8A32]" />
                <p className="mt-2 font-display text-sm font-bold text-[#171321] dark:text-white">
                  1v1 Live Duel
                </p>
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">2 players head-to-head</p>
              </button>

              <button
                type="button"
                onClick={() => setMode('group')}
                className={`rounded-[22px] border p-4 text-left transition-all cursor-pointer ${
                  mode === 'group'
                    ? 'border-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/22 ring-1 ring-[#7515E8]/35'
                    : 'border-[#EEE5F2] dark:border-white/10 hover:bg-[#F5EEFF]/50 dark:hover:bg-white/5'
                }`}
              >
                <Users className="h-5 w-5 text-[#7515E8] dark:text-[#C79BFF]" />
                <p className="mt-2 font-display text-sm font-bold text-[#171321] dark:text-white">
                  Group Arena
                </p>
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">Up to 30 players</p>
              </button>
            </div>
          </div>

          {/* Scripture Topic */}
          <div>
            <label
              htmlFor="challenge-topic"
              className="block text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] mb-1.5"
            >
              Scripture Topic
            </label>
            <select
              id="challenge-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-[16px] border border-[#E6D7F3] dark:border-white/15 bg-[#F5EEFF]/55 dark:bg-[#251B3D] px-4 py-3 text-sm font-semibold text-[#171321] dark:text-[#F8F4FF] focus:outline-none focus:ring-2 focus:ring-[#7515E8]"
            >
              {MULTIPLAYER_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Tier */}
          <div>
            <p className="text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] mb-2">
              Difficulty Tier
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DIFFICULTY_OPTIONS.map((opt) => {
                const active = difficulty === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDifficulty(opt.id)}
                    className={`rounded-[16px] border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/22 text-[#7515E8] dark:text-[#D4B3FF] font-bold'
                        : 'border-[#EEE5F2] dark:border-white/10 text-[#4F485C] dark:text-[#C8BEDA] hover:bg-[#F5EEFF]/50 dark:hover:bg-white/5'
                    }`}
                  >
                    <p className="text-xs font-bold leading-tight">{opt.label}</p>
                    <p className="text-[11px] opacity-75">{opt.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Count + Speed */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] mb-2">
                Question Count
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([5, 10, 15] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`rounded-full border py-2 text-xs font-bold tabular-nums transition-all cursor-pointer ${
                      questionCount === cnt
                        ? 'hv-gradient-purple border-transparent text-white shadow-sm'
                        : 'border-[#EEE5F2] dark:border-white/10 text-[#4F485C] dark:text-[#C8BEDA] hover:bg-[#F5EEFF]/60 dark:hover:bg-white/5'
                    }`}
                  >
                    {cnt} Qs
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] mb-2">
                Speed per Question
              </p>
              <div className="grid grid-cols-3 gap-2">
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp.value}
                    type="button"
                    onClick={() => setTimePerQuestion(sp.value)}
                    className={`rounded-[16px] border py-1.5 text-center transition-all cursor-pointer ${
                      timePerQuestion === sp.value
                        ? 'border-transparent bg-gradient-to-r from-[#FF8A32] to-[#F5BD43] text-white shadow-sm'
                        : 'border-[#EEE5F2] dark:border-white/10 text-[#4F485C] dark:text-[#C8BEDA] hover:bg-[#F5EEFF]/60 dark:hover:bg-white/5'
                    }`}
                  >
                    <p className="text-xs font-bold tabular-nums">{sp.label}</p>
                    <p className="text-[10px] opacity-85">{sp.tag}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-500">{error}</p>}

          <button
            type="submit"
            disabled={isCreating}
            className="hv-gradient-cta w-full inline-flex items-center justify-center gap-2 rounded-full px-6 py-4 text-base font-extrabold text-white transition-all hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {isCreating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Generating Room & Questions...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                Generate Room
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
