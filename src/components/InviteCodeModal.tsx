import { useState } from 'react';
import { Check, Copy, Swords, X } from 'lucide-react';
import { generateRoomCode, sanitizeRoomCodeInput } from '../utils/progression';

interface InviteCodeModalProps {
  open: boolean;
  onClose: () => void;
  onEnterRoom: (code: string, mode: 'host' | 'join') => void;
}

export function InviteCodeModal({ open, onClose, onEnterRoom }: InviteCodeModalProps) {
  const [generatedCode, setGeneratedCode] = useState(() => generateRoomCode(6));
  const [joinInput, setJoinInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeRoomCodeInput(joinInput);
    if (cleaned.length < 4) {
      setError('Enter a valid 4–8 character room code.');
      return;
    }
    setError('');
    onEnterRoom(cleaned, 'join');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl hv-card p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="invite-dialog-title" className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Invite Friends to Duel
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Share your private room code or join a friend’s arena match.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 rounded-xl hv-card-muted p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Your Room Code</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="font-mono text-2xl font-bold tracking-[0.2em] text-amber-600 dark:text-amber-400 tabular-nums">
              {generatedCode}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGeneratedCode(generateRoomCode(6));
                  setCopied(false);
                }}
                className="rounded-lg border border-slate-300 dark:border-white/15 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                New
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onEnterRoom(generatedCode, 'host');
              onClose();
            }}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Swords className="h-4 w-4" />
            Host Match with {generatedCode}
          </button>
        </div>

        <form onSubmit={handleJoin} className="mt-5">
          <label htmlFor="join-room-code" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Have a friend’s code?
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="join-room-code"
              type="text"
              value={joinInput}
              onChange={(e) => {
                setJoinInput(sanitizeRoomCodeInput(e.target.value));
                if (error) setError('');
              }}
              placeholder="e.g. GRACE7"
              className="flex-1 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-900 dark:bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Join
            </button>
          </div>
          {error && <p className="mt-2 text-xs text-rose-500">{error}</p>}
        </form>
      </div>
    </div>
  );
}
