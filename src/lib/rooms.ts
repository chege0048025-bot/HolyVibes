import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';
import type {
  ArenaQuestion,
  MatchmakingStatus,
  MultiplayerRoom,
  RoomConfig,
  RoomEmoji,
  RoomPlayer,
  UserProfile,
} from '../types/holyVibe';
import {
  calculateBattlePoints,
  COUNTDOWN_MS,
  createInitialPlayerBattleStats,
  findFastestCorrectPlayer,
  MAX_DUEL_PLAYERS,
  MAX_GROUP_PLAYERS,
  normalizeRoomCode,
  pickUniqueRoomCode,
  resolveDifficultyToTier,
  REVEAL_MS,
  SELAH_BOT_UID,
} from '../utils/multiplayer';

function toPlayerSummary(profile: UserProfile, isHost: boolean): RoomPlayer {
  return {
    uid: profile.uid,
    displayName: profile.displayName,
    avatarEmoji: profile.avatarEmoji,
    tier: profile.tier,
    ready: isHost,
    isHost,
    lastEmoji: null,
    joinedAt: new Date().toISOString(),
    ...createInitialPlayerBattleStats(),
  };
}

function shouldUseFirestore(profile: UserProfile): boolean {
  return Boolean(profile.authMode === 'google' && isFirebaseConfigured && getFirestoreDb());
}

export async function createMultiplayerRoom(
  config: RoomConfig,
  profile: UserProfile
): Promise<MultiplayerRoom> {
  if (shouldUseFirestore(profile)) {
    const db = getFirestoreDb()!;
    const roomCode = pickUniqueRoomCode([]);
    const mappedTier = resolveDifficultyToTier(config.difficulty);

    const genRes = await fetch('/api/generate-trivia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: config.topic,
        tier: mappedTier,
        count: config.questionCount,
      }),
    });
    const genData = await genRes.json();
    const questions = (genData.questions ?? []) as ArenaQuestion[];
    const source = genData.source === 'gemini' ? 'gemini' : 'fallback';
    const hostPlayer = toPlayerSummary(profile, true);
    const nowIso = new Date().toISOString();
    const matchId = `m_${Date.now()}`;

    await setDoc(doc(db, 'rooms', roomCode), {
      roomCode,
      matchId,
      hostUid: profile.uid,
      mode: config.mode,
      maxPlayers: config.mode === 'group' ? MAX_GROUP_PLAYERS : MAX_DUEL_PLAYERS,
      topic: config.topic,
      difficulty: config.difficulty,
      questionCount: config.questionCount,
      timePerQuestion: config.timePerQuestion,
      status: 'waiting',
      battlePhase: 'waiting',
      currentQuestionIndex: 0,
      phaseStartedAt: 0,
      phaseEndsAt: 0,
      fastestPlayerUid: null,
      fastestPlayerName: null,
      fastestAnswerMs: null,
      questionSource: source,
      questions,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'rooms', roomCode, 'players', profile.uid), {
      ...hostPlayer,
      joinedAt: serverTimestamp(),
    });

    return {
      roomCode,
      matchId,
      hostUid: profile.uid,
      mode: config.mode,
      maxPlayers: config.mode === 'group' ? MAX_GROUP_PLAYERS : MAX_DUEL_PLAYERS,
      topic: config.topic,
      difficulty: config.difficulty,
      questionCount: config.questionCount,
      timePerQuestion: config.timePerQuestion,
      status: 'waiting',
      battlePhase: 'waiting',
      currentQuestionIndex: 0,
      phaseStartedAt: 0,
      phaseEndsAt: 0,
      fastestPlayerUid: null,
      fastestPlayerName: null,
      fastestAnswerMs: null,
      questionSource: source,
      questions,
      players: [hostPlayer],
      createdAt: nowIso,
      updatedAt: nowIso,
      syncTransport: 'firestore',
    };
  }

  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ config, player: toPlayerSummary(profile, true) }),
  });
  const data = await res.json();
  if (!res.ok || !data?.room) {
    throw new Error(data?.error || 'Could not create room.');
  }
  return data.room as MultiplayerRoom;
}

export async function joinMultiplayerRoom(
  rawCode: string,
  profile: UserProfile
): Promise<MultiplayerRoom> {
  const code = normalizeRoomCode(rawCode);
  if (code.length < 4) {
    throw new Error('Please enter a valid 6-character room code.');
  }

  if (shouldUseFirestore(profile)) {
    const db = getFirestoreDb()!;
    const roomRef = doc(db, 'rooms', code);
    const snap = await getDoc(roomRef);
    if (!snap.exists()) {
      throw new Error(`Room ${code} does not exist or has closed.`);
    }
    const roomData = snap.data() as Omit<MultiplayerRoom, 'players' | 'syncTransport'>;
    const playersSnap = await getDocs(query(collection(db, 'rooms', code, 'players'), limit(35)));
    const existingPlayers = playersSnap.docs.map((d) => ({
      ...createInitialPlayerBattleStats(),
      ...(d.data() as RoomPlayer),
    }));

    if (
      !existingPlayers.some((p) => p.uid === profile.uid) &&
      existingPlayers.length >= roomData.maxPlayers
    ) {
      throw new Error(`Room ${code} is full.`);
    }

    const player = toPlayerSummary(profile, roomData.hostUid === profile.uid);
    if (!existingPlayers.some((p) => p.uid === profile.uid)) {
      await setDoc(doc(db, 'rooms', code, 'players', profile.uid), {
        ...player,
        joinedAt: serverTimestamp(),
      });
      existingPlayers.push(player);
    }

    return {
      ...roomData,
      players: existingPlayers,
      syncTransport: 'firestore',
    };
  }

  const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ player: toPlayerSummary(profile, false) }),
  });
  const data = await res.json();
  if (!res.ok || !data?.room) {
    throw new Error(data?.error || `Could not join room ${code}.`);
  }
  return data.room as MultiplayerRoom;
}

// === MATCHMAKING QUEUE ===
export async function joinMatchmakingQueue(profile: UserProfile): Promise<MatchmakingStatus> {
  if (shouldUseFirestore(profile)) {
    const db = getFirestoreDb()!;
    const q = query(
      collection(db, 'matchmaking_queue'),
      where('status', '==', 'searching'),
      limit(10)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      if (d.id !== profile.uid) {
        const room = await createMultiplayerRoom(
          {
            mode: 'duel',
            topic: 'All Bible',
            difficulty: profile.tier,
            questionCount: 5,
            timePerQuestion: 20,
          },
          profile
        );
        const now = Date.now();
        await updateDoc(doc(db, 'rooms', room.roomCode), {
          status: 'playing',
          battlePhase: 'countdown',
          currentQuestionIndex: 0,
          phaseStartedAt: now,
          phaseEndsAt: now + COUNTDOWN_MS,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'matchmaking_queue', d.id), {
          status: 'matched',
          roomCode: room.roomCode,
          matchedAt: serverTimestamp(),
        });
        return {
          status: 'matched',
          elapsedSeconds: 0,
          room: {
            ...room,
            status: 'playing',
            battlePhase: 'countdown',
            phaseStartedAt: now,
            phaseEndsAt: now + COUNTDOWN_MS,
          },
        };
      }
    }

    await setDoc(doc(db, 'matchmaking_queue', profile.uid), {
      uid: profile.uid,
      displayName: profile.displayName,
      avatarEmoji: profile.avatarEmoji,
      tier: profile.tier,
      status: 'searching',
      joinedAt: serverTimestamp(),
    });
    return { status: 'searching', joinedAt: Date.now(), elapsedSeconds: 0 };
  }

  const res = await fetch('/api/matchmaking/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ player: toPlayerSummary(profile, false) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not enter matchmaking queue.');
  return data as MatchmakingStatus;
}

export async function pollMatchmakingStatus(profile: UserProfile): Promise<MatchmakingStatus> {
  if (shouldUseFirestore(profile)) {
    const db = getFirestoreDb()!;
    const snap = await getDoc(doc(db, 'matchmaking_queue', profile.uid));
    if (!snap.exists()) return { status: 'idle', elapsedSeconds: 0 };
    const data = snap.data() as { status: string; roomCode?: string };
    if (data.status === 'matched' && data.roomCode) {
      await deleteDoc(doc(db, 'matchmaking_queue', profile.uid));
      const room = await joinMultiplayerRoom(data.roomCode, profile);
      return { status: 'matched', elapsedSeconds: 0, room };
    }
    return { status: 'searching', elapsedSeconds: 0 };
  }

  const res = await fetch(`/api/matchmaking/status/${encodeURIComponent(profile.uid)}`);
  if (!res.ok) return { status: 'idle', elapsedSeconds: 0 };
  return (await res.json()) as MatchmakingStatus;
}

export async function leaveMatchmakingQueue(profile: UserProfile): Promise<void> {
  if (shouldUseFirestore(profile)) {
    await deleteDoc(doc(getFirestoreDb()!, 'matchmaking_queue', profile.uid));
    return;
  }
  await fetch('/api/matchmaking/leave', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid: profile.uid }),
  });
}

export async function startSelahBotMatch(profile: UserProfile): Promise<MultiplayerRoom> {
  // Always run bot duels through the authoritative Express server engine so Selah Bot answers server-side
  const res = await fetch('/api/matchmaking/bot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ player: toPlayerSummary(profile, true) }),
  });
  const data = await res.json();
  if (!res.ok || !data?.room) {
    throw new Error(data?.error || 'Could not start match vs. Selah Bot.');
  }
  return data.room as MultiplayerRoom;
}

export function subscribeToRoom(
  roomCode: string,
  transport: 'firestore' | 'server-sse',
  onUpdate: (room: MultiplayerRoom) => void,
  onError?: (err: string) => void
): () => void {
  const code = normalizeRoomCode(roomCode);

  if (transport === 'firestore' && getFirestoreDb()) {
    const db = getFirestoreDb()!;
    let latestRoom: Omit<MultiplayerRoom, 'players' | 'syncTransport'> | null = null;
    let latestPlayers: RoomPlayer[] = [];

    const emit = () => {
      if (!latestRoom) return;
      onUpdate({
        ...latestRoom,
        players: latestPlayers,
        syncTransport: 'firestore',
      });
    };

    const unsubRoom = onSnapshot(
      doc(db, 'rooms', code),
      (snap) => {
        if (!snap.exists()) {
          onError?.('This room has been closed by the host.');
          return;
        }
        latestRoom = snap.data() as Omit<MultiplayerRoom, 'players' | 'syncTransport'>;
        emit();
      },
      (err) => onError?.(err.message)
    );

    const unsubPlayers = onSnapshot(
      query(collection(db, 'rooms', code, 'players'), limit(35)),
      (snap) => {
        latestPlayers = snap.docs.map((d) => ({
          ...createInitialPlayerBattleStats(),
          ...(d.data() as RoomPlayer),
        }));
        emit();
      },
      (err) => onError?.(err.message)
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }

  const es = new EventSource(`/api/rooms/${encodeURIComponent(code)}/stream`);
  es.onmessage = (event) => {
    try {
      const parsed = JSON.parse(event.data) as MultiplayerRoom;
      onUpdate(parsed);
    } catch {
      // Ignore malformed chunk
    }
  };
  es.onerror = () => {
    // EventSource reconnects automatically
  };

  return () => {
    es.close();
  };
}

export async function toggleRoomPlayerReady(
  room: MultiplayerRoom,
  uid: string,
  ready: boolean
): Promise<void> {
  if (room.syncTransport === 'firestore' && getFirestoreDb()) {
    await updateDoc(doc(getFirestoreDb()!, 'rooms', room.roomCode, 'players', uid), { ready });
    return;
  }
  await fetch(`/api/rooms/${encodeURIComponent(room.roomCode)}/ready`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid, ready }),
  });
}

export async function sendRoomLobbyEmoji(
  room: MultiplayerRoom,
  uid: string,
  emoji: RoomEmoji
): Promise<void> {
  if (room.syncTransport === 'firestore' && getFirestoreDb()) {
    await updateDoc(doc(getFirestoreDb()!, 'rooms', room.roomCode, 'players', uid), {
      lastEmoji: emoji,
      lastEmojiAt: Date.now(),
    });
    return;
  }
  await fetch(`/api/rooms/${encodeURIComponent(room.roomCode)}/emoji`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid, emoji }),
  });
}

export async function startMultiplayerRoom(
  room: MultiplayerRoom,
  hostUid: string
): Promise<void> {
  if (room.syncTransport === 'firestore' && getFirestoreDb()) {
    const now = Date.now();
    await updateDoc(doc(getFirestoreDb()!, 'rooms', room.roomCode), {
      status: 'playing',
      battlePhase: 'countdown',
      currentQuestionIndex: 0,
      phaseStartedAt: now,
      phaseEndsAt: now + COUNTDOWN_MS,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const res = await fetch(`/api/rooms/${encodeURIComponent(room.roomCode)}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid: hostUid }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data?.error || 'Could not start live challenge.');
  }
}

export async function submitBattleAnswer(
  room: MultiplayerRoom,
  uid: string,
  questionIndex: number,
  choiceIndex: number | null
): Promise<void> {
  if (room.syncTransport === 'firestore' && getFirestoreDb()) {
    const db = getFirestoreDb()!;
    const q = room.questions[questionIndex];
    const player = room.players.find((p) => p.uid === uid);
    if (!q || !player || player.lastAnsweredIndex === questionIndex) return;

    const now = Date.now();
    const answerMs = Math.max(200, now - room.phaseStartedAt);
    const isCorrect = choiceIndex !== null && choiceIndex === q.correctIndex;
    const pts = calculateBattlePoints({
      isCorrect,
      answerMs,
      timeLimitSeconds: room.timePerQuestion,
    });
    const nextStreak = isCorrect ? player.currentStreak + 1 : 0;

    await updateDoc(doc(db, 'rooms', room.roomCode, 'players', uid), {
      lastAnsweredIndex: questionIndex,
      lastAnswerChoice: choiceIndex,
      lastAnswerCorrect: isCorrect,
      lastAnswerMs: choiceIndex !== null ? answerMs : room.timePerQuestion * 1000,
      lastPointsAwarded: pts.totalPoints,
      answeredCount: player.answeredCount + 1,
      totalAnswerMs: player.totalAnswerMs + (choiceIndex !== null ? answerMs : room.timePerQuestion * 1000),
      correctCount: isCorrect ? player.correctCount + 1 : player.correctCount,
      score: isCorrect ? player.score + pts.totalPoints : player.score,
      currentStreak: nextStreak,
      bestStreak: Math.max(player.bestStreak, nextStreak),
    });

    const othersAnswered = room.players
      .filter((p) => p.uid !== uid)
      .every((p) => p.lastAnsweredIndex === questionIndex);
    if (othersAnswered) {
      const updatedPlayers = room.players.map((p) =>
        p.uid === uid
          ? {
              ...p,
              lastAnsweredIndex: questionIndex,
              lastAnswerCorrect: isCorrect,
              lastAnswerMs: answerMs,
            }
          : p
      );
      const fastest = findFastestCorrectPlayer(updatedPlayers, questionIndex);
      await updateDoc(doc(db, 'rooms', room.roomCode), {
        battlePhase: 'reveal',
        phaseStartedAt: now,
        phaseEndsAt: now + REVEAL_MS,
        fastestPlayerUid: fastest?.uid ?? null,
        fastestPlayerName: fastest?.displayName ?? null,
        fastestAnswerMs: fastest?.answerMs ?? null,
        updatedAt: serverTimestamp(),
      });
    }
    return;
  }

  await fetch(`/api/rooms/${encodeURIComponent(room.roomCode)}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid, questionIndex, choiceIndex }),
  });
}

export async function advanceFirestoreBattlePhase(
  room: MultiplayerRoom,
  nextPhase: 'question' | 'reveal' | 'finished',
  nextQuestionIndex?: number
): Promise<void> {
  if (room.syncTransport !== 'firestore' || !getFirestoreDb()) return;
  const db = getFirestoreDb()!;
  const now = Date.now();
  if (nextPhase === 'question') {
    await updateDoc(doc(db, 'rooms', room.roomCode), {
      battlePhase: 'question',
      currentQuestionIndex: nextQuestionIndex ?? room.currentQuestionIndex,
      phaseStartedAt: now,
      phaseEndsAt: now + room.timePerQuestion * 1000,
      fastestPlayerUid: null,
      fastestPlayerName: null,
      fastestAnswerMs: null,
      updatedAt: serverTimestamp(),
    });
  } else if (nextPhase === 'reveal') {
    const fastest = findFastestCorrectPlayer(room.players, room.currentQuestionIndex);
    await updateDoc(doc(db, 'rooms', room.roomCode), {
      battlePhase: 'reveal',
      phaseStartedAt: now,
      phaseEndsAt: now + REVEAL_MS,
      fastestPlayerUid: fastest?.uid ?? null,
      fastestPlayerName: fastest?.displayName ?? null,
      fastestAnswerMs: fastest?.answerMs ?? null,
      updatedAt: serverTimestamp(),
    });
  } else {
    await updateDoc(doc(db, 'rooms', room.roomCode), {
      status: 'finished',
      battlePhase: 'finished',
      phaseStartedAt: now,
      phaseEndsAt: now,
      updatedAt: serverTimestamp(),
    });
  }
}

export async function rematchMultiplayerRoom(
  room: MultiplayerRoom,
  requesterUid: string
): Promise<void> {
  if (room.syncTransport === 'firestore' && getFirestoreDb()) {
    const db = getFirestoreDb()!;
    const mappedTier = resolveDifficultyToTier(room.difficulty);
    const genRes = await fetch('/api/generate-trivia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: room.topic,
        tier: mappedTier,
        count: room.questionCount,
      }),
    });
    const genData = await genRes.json();
    const now = Date.now();
    await updateDoc(doc(db, 'rooms', room.roomCode), {
      matchId: `m_${now}`,
      questions: genData.questions ?? room.questions,
      questionSource: genData.source === 'gemini' ? 'gemini' : 'fallback',
      status: 'playing',
      battlePhase: 'countdown',
      currentQuestionIndex: 0,
      phaseStartedAt: now,
      phaseEndsAt: now + COUNTDOWN_MS,
      fastestPlayerUid: null,
      fastestPlayerName: null,
      fastestAnswerMs: null,
      updatedAt: serverTimestamp(),
    });
    for (const p of room.players) {
      if (p.uid !== SELAH_BOT_UID) {
        await updateDoc(doc(db, 'rooms', room.roomCode, 'players', p.uid), {
          ...createInitialPlayerBattleStats(),
        });
      }
    }
    return;
  }

  const res = await fetch(`/api/rooms/${encodeURIComponent(room.roomCode)}/rematch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid: requesterUid }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data?.error || 'Could not start rematch.');
  }
}

export async function leaveMultiplayerRoom(
  room: MultiplayerRoom,
  uid: string
): Promise<void> {
  if (room.syncTransport === 'firestore' && getFirestoreDb()) {
    await deleteDoc(doc(getFirestoreDb()!, 'rooms', room.roomCode, 'players', uid));
    return;
  }
  await fetch(`/api/rooms/${encodeURIComponent(room.roomCode)}/leave`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid }),
  });
}
