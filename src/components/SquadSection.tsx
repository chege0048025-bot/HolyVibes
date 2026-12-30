import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Copy,
  Flame,
  LogIn,
  LogOut,
  Plus,
  Send,
  Users,
  Zap,
} from 'lucide-react';
import { playNudgeChime } from '../lib/soundFX';
import type { Squad, UserProfile } from '../types/holyVibe';
import { computeSquadStats, normalizeSquadCode } from '../utils/journey';
import { AvatarBadge } from './AvatarBadge';

interface SquadSectionProps {
  profile: UserProfile;
  squad: Squad | null;
  soundMuted: boolean;
  onCreateSquad: (name: string) => Promise<string | undefined>;
  onJoinSquad: (code: string) => Promise<string | undefined>;
  onLeaveSquad: () => void;
  onSendNudge: (message: string) => void;
}

const NUDGE_PRESETS = [
  'Keep your flame glowing today!',
  'Praying for your week & studies!',
  'Who is up for a quick Scripture duel?',
];

export function SquadSection({
  profile,
  squad,
  soundMuted,
  onCreateSquad,
  onJoinSquad,
  onLeaveSquad,
  onSendNudge,
}: SquadSectionProps) {
  const [newSquadName, setNewSquadName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nudgeSentAt, setNudgeSentAt] = useState<number>(0);
  const [nudgeMessage, setNudgeMessage] = useState(NUDGE_PRESETS[0]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSquadName.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Enter a squad name (at least 2 characters).');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    const err = await onCreateSquad(trimmed);
    setBusy(false);
    if (err) {
      setErrorMsg(err);
    } else {
      setNewSquadName('');
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeSquadCode(joinCode);
    if (clean.length !== 6) {
      setErrorMsg('Enter a valid 6-character Squad Code.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    const err = await onJoinSquad(clean);
    setBusy(false);
    if (err) {
      setErrorMsg(err);
    } else {
      setJoinCode('');
    }
  };

  const handleCopyCode = async () => {
    if (!squad) return;
    try {
      await navigator.clipboard.writeText(squad.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some sandboxed contexts
    }
  };

  const handleSendNudge = () => {
    const now = Date.now();
    if (now - nudgeSentAt < 4000) return;
    setNudgeSentAt(now);
    playNudgeChime(soundMuted);
    onSendNudge(nudgeMessage);
  };

  if (!squad) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Create a Squad */}
        <section className="rounded-[28px] hv-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-[15px] bg-[#FFF0E2] dark:bg-[#FF8A32]/18 text-[#FF8A32]">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
                Create a Squad
              </h2>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                Start a dorm, youth group, or study circle.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              value={newSquadName}
              onChange={(e) => setNewSquadName(e.target.value)}
              maxLength={40}
              placeholder='e.g., "Dorm Room 4B" or "Youth Group Warriors"'
              className="w-full rounded-[16px] border border-[#E6D7F3] dark:border-white/12 bg-[#F5EEFF]/55 dark:bg-white/[0.04] px-4 py-3 text-sm text-[#171321] dark:text-white outline-none focus:ring-2 focus:ring-[#7515E8]"
            />
            <button
              type="submit"
              disabled={busy}
              className="hv-gradient-cta w-full inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-white transition-all hover:opacity-95 cursor-pointer disabled:opacity-60"
            >
              <Users className="h-4 w-4" />
              Create Accountability Squad
            </button>
          </form>
        </section>

        {/* Join with 6-character Code */}
        <section className="rounded-[28px] hv-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-[15px] bg-[#F5EEFF] dark:bg-[#7515E8]/22 text-[#7515E8] dark:text-[#C79BFF]">
              <LogIn className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
                Join Existing Squad
              </h2>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                Enter your friend&apos;s 6-character Squad Code.
              </p>
            </div>
          </div>

          <form onSubmit={handleJoin} className="space-y-3">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(normalizeSquadCode(e.target.value))}
              maxLength={6}
              placeholder="VIBE42"
              className="w-full rounded-[16px] border border-[#E6D7F3] dark:border-white/12 bg-[#F5EEFF]/55 dark:bg-white/[0.04] px-4 py-3 text-center font-display text-base font-extrabold tracking-[0.25em] uppercase text-[#171321] dark:text-white outline-none focus:ring-2 focus:ring-[#7515E8]"
            />
            <button
              type="submit"
              disabled={busy || joinCode.length < 6}
              className="hv-pill-secondary w-full inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold transition-colors hover:bg-[#F5EEFF] dark:hover:bg-[#7515E8]/25 cursor-pointer disabled:opacity-50"
            >
              Join Squad
            </button>
          </form>
        </section>

        {errorMsg && (
          <p className="md:col-span-2 text-xs font-semibold text-[#FF8A32]">
            {errorMsg}
          </p>
        )}
      </div>
    );
  }

  const members = squad.members.map((m) =>
    m.uid === profile.uid
      ? {
          ...m,
          displayName: profile.displayName,
          avatarEmoji: profile.avatarEmoji,
          weeklyXp: profile.weeklyXp ?? profile.xp,
          streakCount: profile.streakCount,
        }
      : m
  );
  const stats = computeSquadStats(members);
  const recentlyNudged = Date.now() - nudgeSentAt < 4000;

  return (
    <div className="space-y-5">
      {/* Squad Banner */}
      <section className="rounded-[28px] hv-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
              My Accountability Squad
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#171321] dark:text-white">
              {squad.name}
            </h2>
            <p className="mt-1 text-xs text-[#777180] dark:text-[#B8ADC9]">
              Share your code so friends can stay consistent together every week.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex items-center gap-2 rounded-full border border-[#7515E8]/35 bg-[#F5EEFF] dark:bg-[#7515E8]/20 px-4 py-2.5 text-sm font-black tracking-[0.2em] text-[#7515E8] dark:text-[#D4B3FF] hover:bg-[#EBDDFF] dark:hover:bg-[#7515E8]/30 transition-colors cursor-pointer"
            >
              <span>{squad.code}</span>
              {copied ? <Check className="h-4 w-4 text-[#10B981]" /> : <Copy className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onLeaveSquad}
              aria-label="Leave squad"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EEE5F2] dark:border-white/12 px-3.5 py-2.5 text-xs font-semibold text-[#777180] dark:text-[#B8ADC9] hover:text-[#FF8A32] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave
            </button>
          </div>
        </div>

        {/* Squad Combined Metrics */}
        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#EEE5F2] dark:border-white/8">
          <div>
            <p className="text-[11px] font-medium text-[#777180] dark:text-[#B8ADC9]">Combined Weekly XP</p>
            <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-[#7515E8] dark:text-[#C79BFF]">
              {stats.totalWeeklyXp.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#777180] dark:text-[#B8ADC9]">Top Active Streak</p>
            <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-[#FF8A32]">
              {stats.topStreak}d
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#777180] dark:text-[#B8ADC9]">Members</p>
            <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-[#10B981]">
              {stats.memberCount}
            </p>
          </div>
        </div>
      </section>

      {/* Encouragement Nudge Bar */}
      <section className="rounded-[28px] hv-card p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-sm font-extrabold text-[#171321] dark:text-white inline-flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-[#FF8A32]" />
            Send Encouragement Nudge
          </p>
          {squad.lastNudgeMessage && squad.lastNudgeBy && (
            <span className="text-xs text-[#777180] dark:text-[#B8ADC9]">
              Latest from <strong className="text-[#171321] dark:text-white">{squad.lastNudgeBy}</strong>: &ldquo;{squad.lastNudgeMessage}&rdquo;
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {NUDGE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setNudgeMessage(preset)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                nudgeMessage === preset
                  ? 'border-[#FF8A32] bg-[#FFF0E2] dark:bg-[#FF8A32]/18 text-[#C2540A] dark:text-[#FFB37A]'
                  : 'border-[#EEE5F2] dark:border-white/10 text-[#6A5A7E] dark:text-[#C8BEDA]'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={handleSendNudge}
          disabled={recentlyNudged}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF8A32] to-[#F5BD43] px-5 py-3 text-sm font-extrabold text-white shadow-[0_10px_22px_-12px_rgba(255,138,50,0.65)] hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
        >
          {recentlyNudged ? <Zap className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          {recentlyNudged ? 'Encouragement Sent!' : 'Send Encouragement Nudge 🔥'}
        </motion.button>
      </section>

      {/* Squad Member Roster */}
      <section className="rounded-[28px] hv-card p-6 space-y-3">
        <h3 className="font-display text-base font-extrabold text-[#171321] dark:text-white">
          Squad Members
        </h3>
        <div className="divide-y divide-[#EEE5F2] dark:divide-white/8">
          {members
            .slice()
            .sort((a, b) => b.weeklyXp - a.weeklyXp)
            .map((member) => {
              const isSelf = member.uid === profile.uid;
              return (
                <div
                  key={member.uid}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarBadge avatarId={member.avatarEmoji} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate text-[#171321] dark:text-white">
                        {member.displayName} {isSelf ? '(You)' : ''}
                      </p>
                      <p className="text-xs text-[#777180] dark:text-[#B8ADC9] capitalize">
                        {member.tier}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-extrabold text-[#7515E8] dark:text-[#C79BFF]">
                      {member.weeklyXp} XP
                    </p>
                    <p className="text-xs font-semibold text-[#FF8A32]">
                      {member.streakCount}d streak
                    </p>
                  </div>
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
}
