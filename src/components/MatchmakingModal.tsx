import { Bot, Radar, X } from 'lucide-react';
import { MATCHMAKING_BOT_DELAY_SECONDS } from '../utils/multiplayer';

interface MatchmakingModalProps {
  open: boolean;
  elapsedSeconds: number;
  isStartingBot: boolean;
  onPlayVsBot: () => void;
  onCancel: () => void;
}

export function MatchmakingModal({
  open,
  elapsedSeconds,
  isStartingBot,
  onPlayVsBot,
  onCancel,
}: MatchmakingModalProps) {
  if (!open) return null;

  const botReady = elapsedSeconds >= MATCHMAKING_BOT_DELAY_SECONDS;
  const remaining = Math.max(0, MATCHMAKING_BOT_DELAY_SECONDS - elapsedSeconds);
  const progress = Math.min(1, elapsedSeconds / MATCHMAKING_BOT_DELAY_SECONDS);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="matchmaking-title"
    >
      <div className="w-full max-w-md rounded-3xl hv-card p-8 text-center shadow-2xl space-y-6 relative overflow-hidden">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel matchmaking"
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Radar pulse animation */}
        <div className="relative mx-auto flex h-32 w-32 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-amber-500/40 animate-ping"
          />
          <span
            aria-hidden="true"
            className="absolute inset-4 rounded-full border border-orange-500/40 animate-pulse"
          />
          <div className="relative z-10 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-500 shadow-lg shadow-amber-500/20">
            <Radar className="h-8 w-8 animate-spin" style={{ animationDuration: '4s' }} />
          </div>
        </div>

        <div>
          <h2 id="matchmaking-title" className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Searching for a fellow believer...
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            Live 1v1 Queue · {elapsedSeconds}s elapsed
          </p>
        </div>

        {/* 15s progress bar toward Selah Bot fallback */}
        <div className="space-y-2">
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-500"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          {!botReady && (
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Fallback option (Play vs. Selah Bot) unlocks in {remaining}s.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {botReady && (
            <button
              type="button"
              disabled={isStartingBot}
              onClick={onPlayVsBot}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Bot className="h-5 w-5" />
              {isStartingBot ? 'Summoning Selah Bot...' : 'Play vs. Selah Bot'}
            </button>
          )}

          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            Leave Queue
          </button>
        </div>
      </div>
    </div>
  );
}
