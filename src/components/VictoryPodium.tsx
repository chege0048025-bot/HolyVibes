import { useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, Crown, Medal, RotateCcw, Trophy } from 'lucide-react';
import { playVictoryFanfare } from '../lib/soundFX';
import type { MultiplayerRoom, UserProfile } from '../types/holyVibe';
import {
  calculateAccuracyPercent,
  calculatePodiumRewards,
  formatAverageSpeedSeconds,
  rankPlayersByScore,
} from '../utils/multiplayer';
import { AvatarBadge } from './AvatarBadge';

interface VictoryPodiumProps {
  room: MultiplayerRoom;
  currentUser: UserProfile;
  isRematching: boolean;
  onAwardMatchRewards: (matchId: string, xp: number, talents: number, didWin?: boolean) => void;
  onRematch: () => void;
  onExit: () => void;
  onCelebrate: () => void;
}

export function VictoryPodium({
  room,
  currentUser,
  isRematching,
  onAwardMatchRewards,
  onRematch,
  onExit,
  onCelebrate,
}: VictoryPodiumProps) {
  const awardedRef = useRef<string>('');
  const ranked = useMemo(() => rankPlayersByScore(room.players), [room.players]);

  const selfRank = Math.max(
    1,
    ranked.findIndex((p) => p.uid === currentUser.uid) + 1
  );
  const selfPlayer = ranked.find((p) => p.uid === currentUser.uid);
  const rewards = calculatePodiumRewards(
    selfRank,
    selfPlayer?.score ?? 0,
    selfPlayer?.correctCount ?? 0
  );

  // Trigger celebratory confetti and award XP + Talents exactly once per matchId
  useEffect(() => {
    if (awardedRef.current === room.matchId) return;
    awardedRef.current = room.matchId;
    playVictoryFanfare();
    onCelebrate();
    onAwardMatchRewards(room.matchId, rewards.xp, rewards.talents, selfRank === 1);
  }, [onAwardMatchRewards, onCelebrate, rewards.talents, rewards.xp, room.matchId, selfRank]);

  const first = ranked[0];
  const second = ranked[1];
  const third = ranked[2];
  const podiumOrder = [
    second ? { player: second, rank: 2, heightClass: 'h-28 sm:h-32', colorClass: 'bg-slate-400/20 border-slate-400/50 text-slate-300' } : null,
    first ? { player: first, rank: 1, heightClass: 'h-36 sm:h-44', colorClass: 'bg-amber-500/20 border-amber-500/60 text-amber-400' } : null,
    third ? { player: third, rank: 3, heightClass: 'h-24 sm:h-28', colorClass: 'bg-orange-500/20 border-orange-500/50 text-orange-400' } : null,
  ].filter(Boolean) as Array<{
    player: (typeof ranked)[number];
    rank: number;
    heightClass: string;
    colorClass: string;
  }>;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF8F5] dark:bg-[#0F172A] text-slate-900 dark:text-white p-5 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Victory Podium"
    >
      <div className="w-full max-w-2xl rounded-3xl hv-card p-6 sm:p-8 shadow-2xl space-y-6 my-auto">
        {/* Heading */}
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
            <Trophy className="h-7 w-7" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
            {room.mode === 'group' ? 'Group Arena Results' : '1v1 Duel Complete'} · {room.topic}
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {selfRank === 1 ? 'Victory!' : selfRank === 2 ? 'Runner-Up!' : 'Match Complete!'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            You finished #{selfRank} · Earned{' '}
            <strong className="text-indigo-600 dark:text-indigo-400">+{rewards.xp} XP</strong> &{' '}
            <strong className="text-amber-600 dark:text-amber-400">+{rewards.talents} Talents</strong>
          </p>
        </div>

        {/* 1st, 2nd, 3rd Podium */}
        <div className="flex items-end justify-center gap-3 sm:gap-5 pt-4">
          {podiumOrder.map(({ player, rank, heightClass, colorClass }) => {
            const accuracy = calculateAccuracyPercent(player.correctCount, room.questionCount);
            const avgSpeed = formatAverageSpeedSeconds(player.totalAnswerMs, player.answeredCount);
            const isFirst = rank === 1;

            return (
              <div key={player.uid} className="flex-1 max-w-[170px] flex flex-col items-center">
                <div className="flex flex-col items-center gap-1.5 mb-2.5 text-center">
                  {isFirst ? (
                    <Crown className="h-6 w-6 text-amber-400 fill-amber-400/30" />
                  ) : (
                    <Medal className="h-5 w-5 text-slate-400" />
                  )}
                  <AvatarBadge avatarId={player.avatarEmoji} size={isFirst ? 'lg' : 'md'} />
                  <p className="text-xs sm:text-sm font-extrabold truncate max-w-[120px]">
                    {player.displayName}
                    {player.uid === currentUser.uid ? ' (You)' : ''}
                  </p>
                  <p className="text-xs font-black tabular-nums text-amber-500">
                    {player.score} pts
                  </p>
                </div>

                <div
                  className={`w-full rounded-t-2xl border border-b-0 flex flex-col items-center justify-center px-2 text-center ${heightClass} ${colorClass}`}
                >
                  <span className="text-2xl sm:text-3xl font-black tabular-nums">#{rank}</span>
                  <span className="mt-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {accuracy}% acc
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    avg {avgSpeed}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Full standings table for Group Arena (>3 players) */}
        {ranked.length > 3 && (
          <div className="border-t border-slate-200/80 dark:border-white/10 pt-4 space-y-2 max-h-40 overflow-y-auto">
            {ranked.slice(3).map((player, idx) => (
              <div
                key={player.uid}
                className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.03]"
              >
                <span className="font-semibold">
                  #{idx + 4} {player.displayName}
                </span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {player.score} pts · {calculateAccuracyPercent(player.correctCount, room.questionCount)}% · {formatAverageSpeedSeconds(player.totalAnswerMs, player.answeredCount)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            disabled={isRematching}
            onClick={onRematch}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-6 py-3.5 text-sm font-extrabold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" />
            {isRematching ? 'Starting Rematch...' : 'Play Again (Rematch)'}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 dark:border-white/15 px-6 py-3.5 text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Arena
          </button>
        </div>
      </div>
    </div>
  );
}
