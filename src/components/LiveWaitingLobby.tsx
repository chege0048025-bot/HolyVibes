import { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  LogOut,
  Play,
  Share2,
  Swords,
  Users,
} from 'lucide-react';
import type { MultiplayerRoom, RoomEmoji, UserProfile } from '../types/holyVibe';
import {
  buildInviteUrl,
  canHostStartRoom,
  DIFFICULTY_OPTIONS,
  ROOM_EMOJIS,
} from '../utils/multiplayer';
import { AvatarBadge } from './AvatarBadge';

interface LiveWaitingLobbyProps {
  room: MultiplayerRoom;
  currentUser: UserProfile;
  onToggleReady: () => void;
  onSendEmoji: (emoji: RoomEmoji) => void;
  onStartMatch: () => void;
  onLeave: () => void;
  onNotify: (msg: string) => void;
  startError?: string;
}

export function LiveWaitingLobby({
  room,
  currentUser,
  onToggleReady,
  onSendEmoji,
  onStartMatch,
  onLeave,
  onNotify,
  startError,
}: LiveWaitingLobbyProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const isHost = room.hostUid === currentUser.uid;
  const selfPlayer = room.players.find((p) => p.uid === currentUser.uid);
  const canStart = isHost && canHostStartRoom(room, room.players.length);
  const difficultyLabel =
    DIFFICULTY_OPTIONS.find((d) => d.id === room.difficulty)?.label ?? room.difficulty;

  const inviteUrl =
    typeof window !== 'undefined'
      ? buildInviteUrl(window.location.origin, room.roomCode)
      : `?room=${room.roomCode}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // Fallback still notifies copied
    }
    setCopiedLink(true);
    onNotify('Copied!');
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Join my Holy Vibe ${room.mode === 'group' ? 'Group Arena' : '1v1 Duel'}`,
          text: `Enter room code ${room.roomCode} to play live Bible trivia (${room.topic})!`,
          url: inviteUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to copy
      }
    }
    await handleCopyLink();
  };

  return (
    <div className="space-y-6">
      {/* Top Room Code & Share Banner */}
      <section className="rounded-3xl hv-card p-6 sm:p-8 border-amber-500/35 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span>{room.mode === 'group' ? 'Group Arena Lobby' : '1v1 Duel Lobby'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                {room.syncTransport === 'firestore' ? 'Firestore Live' : 'Live Room Sync'}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline gap-4">
              <span
                data-testid="lobby-room-code"
                className="font-mono text-4xl sm:text-5xl font-black tracking-[0.22em] text-amber-500 drop-shadow-[0_0_20px_rgba(245,158,11,0.35)] tabular-nums"
              >
                {room.roomCode}
              </span>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                {room.players.length} / {room.maxPlayers} joined
              </span>
            </div>

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate max-w-lg">
              {inviteUrl}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedLink ? 'Copied!' : 'Copy Invite Link'}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-xl hv-card px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="h-4 w-4" />
              Share Challenge
            </button>

            <button
              type="button"
              onClick={onLeave}
              aria-label="Leave lobby"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-500 hover:border-rose-500/40 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Leave
            </button>
          </div>
        </div>

        {/* Chosen match settings row */}
        <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-white/8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            {room.mode === 'group' ? (
              <Users className="h-3.5 w-3.5 text-indigo-500" />
            ) : (
              <Swords className="h-3.5 w-3.5 text-orange-500" />
            )}
            <strong className="text-slate-900 dark:text-white">
              {room.mode === 'group' ? 'Group Arena' : '1v1 Live Duel'}
            </strong>
          </span>
          <span>Topic: {room.topic}</span>
          <span>Tier: {difficultyLabel}</span>
          <span className="tabular-nums">{room.questionCount} Questions</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            {room.timePerQuestion}s / Q
          </span>
        </div>
      </section>

      {/* Real-time Players Grid + Emoji Reactions */}
      <section className="rounded-3xl hv-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Players in Lobby ({room.players.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {room.mode === 'duel' && room.players.length < 2
                ? 'Waiting for a friend to enter the code or open your invite link.'
                : 'Send a quick cheer or toggle Ready while the host starts.'}
            </p>
          </div>

          {/* Quick lobby emojis */}
          <div className="flex items-center gap-2" role="group" aria-label="Quick lobby reactions">
            {ROOM_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSendEmoji(emoji)}
                aria-label={`Send ${emoji} reaction`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/8 hover:bg-amber-500/20 text-lg transition-transform active:scale-90 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {room.players.map((p) => {
            const isSelf = p.uid === currentUser.uid;
            const showRecentEmoji =
              p.lastEmoji && p.lastEmojiAt && Date.now() - p.lastEmojiAt < 12000;

            return (
              <div
                key={p.uid}
                className={`rounded-2xl border p-4 flex items-center gap-3.5 transition-all ${
                  p.ready
                    ? 'bg-emerald-500/8 border-emerald-500/35'
                    : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10'
                }`}
              >
                <div className="relative">
                  <AvatarBadge avatarId={p.avatarEmoji} size="md" />
                  {showRecentEmoji && (
                    <span
                      aria-label={`Sent ${p.lastEmoji}`}
                      className="absolute -top-2 -right-2 text-base drop-shadow"
                    >
                      {p.lastEmoji}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                    <span className="truncate">
                      {p.displayName}
                      {isSelf ? ' (You)' : ''}
                    </span>
                    {p.isHost && (
                      <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-label="Host" />
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                    {p.tier} · {p.ready ? 'Ready' : 'Waiting'}
                  </p>
                </div>

                {p.ready && (
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <Check className="h-4 w-4 stroke-[2.5]" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Actions Footer */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onToggleReady}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-colors cursor-pointer ${
              selfPlayer?.ready
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-900 text-white dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/20'
            }`}
          >
            <Check className="h-4 w-4" />
            {selfPlayer?.ready ? 'Ready!' : 'Mark Ready'}
          </button>

          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartMatch}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-8 py-3.5 text-sm sm:text-base font-extrabold text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Play className="h-5 w-5 fill-current" />
              {canStart ? 'Start Live Challenge' : 'Waiting for 2nd Player...'}
            </button>
          ) : (
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Waiting for host to launch the challenge...
            </p>
          )}
        </div>

        {startError && <p className="text-xs font-medium text-rose-500">{startError}</p>}
      </section>
    </div>
  );
}
