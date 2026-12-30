/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { AppShell } from './components/AppShell';
import { ArenaView } from './components/ArenaView';
import { BibleView, type BibleSubTab } from './components/BibleView';
import { DailyInspirationModal } from './components/DailyInspirationModal';
import { HomeSanctuaryView } from './components/HomeSanctuaryView';
import { OnboardingTierView } from './components/OnboardingTierView';
import { PrayView } from './components/PrayView';
import { ProfileView, type ProfileSubTab } from './components/ProfileView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { getDailyInspiration } from './data/dailyInspiration';
import {
  addPrayerToCloud,
  createAccountWithEmail,
  createSquadInCloud,
  deleteHighlightFromCloud,
  deletePersonalPrayerFromCloud,
  fetchHighlightsFromCloud,
  fetchPersonalPrayersFromCloud,
  fetchPrayersFromCloud,
  fetchSquadFromCloud,
  fetchUserProfileFromCloud,
  incrementPrayerAmenInCloud,
  isCloudUser,
  isFirebaseConfigured,
  joinSquadInCloud,
  saveHighlightToCloud,
  savePersonalPrayerToCloud,
  saveUserProfileToCloud,
  sendPasswordReset,
  sendSquadNudgeInCloud,
  signInWithEmail,
  signInWithGoogle,
  signOutFirebase,
  subscribeToAuth,
  subscribeToGlobalPrayers,
  testFirestoreConnection,
} from './lib/firebase';
import {
  advanceFirestoreBattlePhase,
  createMultiplayerRoom,
  joinMatchmakingQueue,
  joinMultiplayerRoom,
  leaveMatchmakingQueue,
  leaveMultiplayerRoom,
  pollMatchmakingStatus,
  rematchMultiplayerRoom,
  sendRoomLobbyEmoji,
  startMultiplayerRoom,
  startSelahBotMatch,
  submitBattleAnswer,
  subscribeToRoom,
  toggleRoomPlayerReady,
} from './lib/rooms';
import {
  createServerSquad,
  fetchServerPrayers,
  joinServerSquad,
  leaveServerSquad,
  postServerPrayer,
  postServerPrayerAmen,
  sendServerSquadNudge,
  syncServerLeagueMember,
} from './lib/communityApi';
import { isSoundMuted, setSoundMuted as persistSoundMuted } from './lib/soundFX';
import {
  loadBookmarkedDevotionals,
  loadCompletedDevotionals,
  loadCompletedLivingActions,
  loadCompletedStories,
  loadDailyGoals,
  loadDailyInspirationDoneDate,
  loadDevotionalJournal,
  loadExploredBooks,
  loadHiddenPrayerIds,
  loadLocalHighlights,
  loadLocalPersonalPrayers,
  loadLocalPrayedIds,
  loadLocalPrayers,
  loadLocalProfile,
  loadLocalSquads,
  loadMemorizedVerses,
  loadMemoryDailyGoal,
  loadMemoryReviews,
  loadNotificationPrefs,
  loadPrayerChallengeProgress,
  loadPrayerReflections,
  loadPrayerReminderEnabled,
  loadQuizHistory,
  loadRewardedSessionIds,
  loadSavedStories,
  loadSavedVerseRefs,
  saveBookmarkedDevotionals,
  saveCompletedDevotionals,
  saveCompletedLivingActions,
  saveCompletedStories,
  saveDailyGoals,
  saveDailyInspirationDoneDate,
  saveDevotionalJournal,
  saveExploredBooks,
  saveHiddenPrayerIds,
  saveLocalHighlights,
  saveLocalPersonalPrayers,
  saveLocalPrayedIds,
  saveLocalPrayers,
  saveLocalProfile,
  saveLocalSquads,
  saveMemorizedVerses,
  saveMemoryDailyGoal,
  saveMemoryReviews,
  saveNotificationPrefs,
  savePrayerChallengeProgress,
  savePrayerReflections,
  savePrayerReminderEnabled,
  saveQuizHistory,
  saveRewardedSessionIds,
  saveSavedStories,
  saveSavedVerseRefs,
} from './lib/storage';
import type {
  DailyGoalsConfig,
  DailyRhythm,
  DevotionalJournalEntry,
  MemoryReviewRecord,
  MultiplayerRoom,
  NavTab,
  NotificationPreferences,
  PersonalPrayer,
  PrayerCategory,
  PrayerReflectionEntry,
  PrayerRequest,
  QuizAttempt,
  RoomConfig,
  RoomEmoji,
  Squad,
  SquadMemberInfo,
  StudentTier,
  TriviaSessionSummary,
  UserProfile,
} from './types/holyVibe';
import { makeVerseHighlightId, type HighlightColor, type HighlightRecord } from './utils/bible';
import { generateSquadCode, normalizeSquadCode } from './utils/journey';
import { computeNextMemoryReview, type MemoryRating } from './utils/memoryLab';
import { extractRoomCodeFromSearch } from './utils/multiplayer';
import {
  formatCurrentHHMM,
  normalizeNotificationPrefs,
  shouldFireReminder,
} from './utils/notifications';
import { toggleChallengeDay, type PrayerChallengeProgress } from './utils/prayerChallenges';
import {
  applyXpBoostToReward,
  claimDailyQuestReward,
  evaluateDailyQuests,
  evaluateStreakProtection,
  purchaseStreakFreeze,
  purchaseXpBoost,
  type DailyQuestState,
} from './utils/dailyQuests';
import { applyRhythmCompletion, createDefaultProfile, getTodayIsoDate } from './utils/progression';
import {
  hasAlreadyRewardedSession,
  tierToDifficulty,
  type QuizDifficulty,
} from './utils/triviaAnalytics';
import { getNextUnlockedRegion } from './utils/triviaEngine';

function clearRoomParamFromUrl() {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('room')) {
      url.searchParams.delete('room');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  } catch {
    // Ignore history API restriction
  }
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = loadLocalProfile();
    if (saved) return saved;

    // Support ?autostart=1 for rapid testing/preview straight into the Sanctuary
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return createDefaultProfile({
        displayName: 'Caleb',
        tier: 'trailblazer',
        avatarEmoji: 'flame',
        onboarded: true,
        authMode: 'guest',
      });
    }
    return null;
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = loadLocalProfile();
    return saved ? saved.darkMode : false;
  });
  const [soundMuted, setSoundMuted] = useState<boolean>(() => {
    const saved = loadLocalProfile();
    return typeof saved?.soundMuted === 'boolean' ? saved.soundMuted : isSoundMuted();
  });

  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    if (typeof window === 'undefined') return 'home';
    try {
      const requested = new URLSearchParams(window.location.search).get('tab');
      if (
        requested === 'home' ||
        requested === 'arena' ||
        requested === 'bible' ||
        requested === 'pray' ||
        requested === 'profile'
      ) {
        return requested;
      }
    } catch {
      // Ignore malformed search query
    }
    return 'home';
  });
  const [bibleInitialSection, setBibleInitialSection] = useState<BibleSubTab>('read');
  const [profileInitialSection, setProfileInitialSection] = useState<ProfileSubTab>('overview');
  const [dailyInspirationOpen, setDailyInspirationOpen] = useState(false);
  const [dailyInspirationDoneDate, setDailyInspirationDoneDate] = useState<string>(() =>
    loadDailyInspirationDoneDate()
  );
  const [isBusy, setIsBusy] = useState(false);
  const [toast, setToast] = useState<string>('');
  const [prayers, setPrayers] = useState<PrayerRequest[]>(() => loadLocalPrayers());
  const [prayedIds, setPrayedIds] = useState<string[]>(() => loadLocalPrayedIds());
  const [hiddenPrayerIds, setHiddenPrayerIds] = useState<string[]>(() => loadHiddenPrayerIds());
  const [personalPrayers, setPersonalPrayers] = useState<PersonalPrayer[]>(() =>
    loadLocalPersonalPrayers()
  );
  const [savedVerseRefs, setSavedVerseRefs] = useState<string[]>(() => loadSavedVerseRefs());
  const [savedStoryIds, setSavedStoryIds] = useState<string[]>(() => loadSavedStories());
  const [completedStoryIds, setCompletedStoryIds] = useState<string[]>(() => loadCompletedStories());
  const [exploredBookIds, setExploredBookIds] = useState<string[]>(() => loadExploredBooks());
  const [bookmarkedDevotionalIds, setBookmarkedDevotionalIds] = useState<string[]>(() =>
    loadBookmarkedDevotionals()
  );
  const [completedDevotionalIds, setCompletedDevotionalIds] = useState<string[]>(() =>
    loadCompletedDevotionals()
  );
  const [devotionalJournalMap, setDevotionalJournalMap] = useState<
    Record<string, DevotionalJournalEntry>
  >(() => loadDevotionalJournal<DevotionalJournalEntry>());
  const [memorizedVerseIds, setMemorizedVerseIds] = useState<string[]>(() => loadMemorizedVerses());
  const [memoryReviewRecords, setMemoryReviewRecords] = useState<Record<string, MemoryReviewRecord>>(
    () => loadMemoryReviews<MemoryReviewRecord>()
  );
  const [memoryDailyGoal, setMemoryDailyGoal] = useState<number>(() => loadMemoryDailyGoal());
  const [prayerReflections, setPrayerReflections] = useState<PrayerReflectionEntry[]>(() =>
    loadPrayerReflections<PrayerReflectionEntry>()
  );
  const [completedLivingActionIds, setCompletedLivingActionIds] = useState<string[]>(() =>
    loadCompletedLivingActions()
  );
  const [dailyGoals, setDailyGoals] = useState<DailyGoalsConfig>(() =>
    loadDailyGoals<DailyGoalsConfig>({
      storiesPerDay: 1,
      devotionalsPerDay: 1,
      versesPerDay: 2,
      prayersPerDay: 1,
    })
  );
  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>(() =>
    loadQuizHistory<QuizAttempt>()
  );
  const [rewardedSessionIds, setRewardedSessionIds] = useState<string[]>(() =>
    loadRewardedSessionIds()
  );
  const [challengeProgress, setChallengeProgress] = useState<PrayerChallengeProgress>(() =>
    loadPrayerChallengeProgress()
  );
  const [prayerReminderEnabled, setPrayerReminderEnabled] = useState<boolean>(() =>
    loadPrayerReminderEnabled()
  );
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(() =>
    normalizeNotificationPrefs(
      loadNotificationPrefs<NotificationPreferences>(),
      loadPrayerReminderEnabled()
    )
  );
  const [pendingQuickTopic, setPendingQuickTopic] = useState<string | null>(null);
  const [squadsMap, setSquadsMap] = useState<Record<string, Squad>>(() => loadLocalSquads());
  const [highlights, setHighlights] = useState<Record<string, HighlightRecord>>(() =>
    loadLocalHighlights()
  );

  const todayIso = getTodayIsoDate();
  const dailyInspiration = getDailyInspiration();
  const dailyInspirationDone = dailyInspirationDoneDate === todayIso;

  const activeSquad =
    profile?.squadCode && squadsMap[profile.squadCode]
      ? squadsMap[profile.squadCode]
      : null;

  // Real-time Multiplayer Room State
  const [multiplayerRoom, setMultiplayerRoom] = useState<MultiplayerRoom | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isRoomBusy, setIsRoomBusy] = useState(false);
  const [isRematching, setIsRematching] = useState(false);
  const [roomError, setRoomError] = useState('');
  const [pendingRoomCode, setPendingRoomCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return extractRoomCodeFromSearch(window.location.search);
  });
  const autoJoinedRef = useRef<string | null>(null);
  const rewardedMatchIdsRef = useRef<Set<string>>(new Set());

  // Live Matchmaking Queue State
  const [matchmakingOpen, setMatchmakingOpen] = useState(false);
  const [matchmakingStartedAt, setMatchmakingStartedAt] = useState<number>(0);
  const [matchmakingElapsed, setMatchmakingElapsed] = useState(0);
  const [isStartingBot, setIsStartingBot] = useState(false);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // Reset scroll position when switching primary tabs
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  // Persist profile changes to localStorage + cloud (when Google/Email authenticated)
  const commitProfile = useCallback((next: UserProfile) => {
    setProfile(next);
    setDarkMode(next.darkMode);
    saveLocalProfile(next);
    if (isCloudUser(next) && isFirebaseConfigured) {
      void saveUserProfileToCloud(next).catch(() => {
        // Error already logged via handleFirestoreError
      });
    }
  }, []);

  // Optional Firebase startup check & auth listener when configured
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    void testFirestoreConnection();

    const unsub = subscribeToAuth(async (user) => {
      if (!user) return;
      try {
        const providerId = user.providerData?.[0]?.providerId;
        const resolvedAuthMode = providerId === 'password' ? 'email' : 'google';
        const cloudProfile = await fetchUserProfileFromCloud(user.uid);
        if (cloudProfile) {
          const merged: UserProfile = {
            ...cloudProfile,
            email: cloudProfile.email || user.email || undefined,
            photoURL: cloudProfile.photoURL || user.photoURL || undefined,
            authMode: cloudProfile.authMode || resolvedAuthMode,
          };
          setProfile(merged);
          setDarkMode(merged.darkMode);
          saveLocalProfile(merged);
          if (merged.savedStories?.length) {
            setSavedStoryIds(merged.savedStories);
            saveSavedStories(merged.savedStories);
          }
          if (merged.memorizedVerses?.length) {
            setMemorizedVerseIds(merged.memorizedVerses);
            saveMemorizedVerses(merged.memorizedVerses);
          }
        } else {
          const fresh = createDefaultProfile({
            uid: user.uid,
            displayName: user.displayName || user.email?.split('@')[0] || 'Student Pilgrim',
            email: user.email || undefined,
            photoURL: user.photoURL || undefined,
            authMode: resolvedAuthMode,
            onboarded: false,
            darkMode,
          });
          setProfile(fresh);
          saveLocalProfile(fresh);
        }
        const cloudPrayers = await fetchPrayersFromCloud();
        if (cloudPrayers.length > 0) {
          setPrayers(cloudPrayers);
          saveLocalPrayers(cloudPrayers);
        }
        const cloudHighlights = await fetchHighlightsFromCloud(user.uid);
        if (Object.keys(cloudHighlights).length > 0) {
          setHighlights(cloudHighlights);
          saveLocalHighlights(cloudHighlights);
        }
        const cloudPersonal = await fetchPersonalPrayersFromCloud(user.uid);
        if (cloudPersonal.length > 0) {
          setPersonalPrayers(cloudPersonal);
          saveLocalPersonalPrayers(cloudPersonal);
        }
        if (cloudProfile?.squadCode) {
          const cloudSquad = await fetchSquadFromCloud(cloudProfile.squadCode);
          if (cloudSquad) {
            setSquadsMap((prev) => {
              const next = { ...prev, [cloudSquad.code]: cloudSquad };
              saveLocalSquads(next);
              return next;
            });
          }
        }
      } catch {
        // Structured errors are logged inside firebase helpers
      }
    });

    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real-time Firestore Prayer Wall subscription when signed in with Google or Email
  useEffect(() => {
    if (!isFirebaseConfigured || !isCloudUser(profile)) return;
    const unsub = subscribeToGlobalPrayers((cloudList) => {
      if (cloudList.length > 0) {
        setPrayers(cloudList);
        saveLocalPrayers(cloudList);
      }
    });
    return unsub;
  }, [profile?.authMode]);

  // Zero-config server community sync (Prayer Wall & Weekly League) for Guest Mode / non-Firebase deployments
  useEffect(() => {
    if (!profile?.onboarded || (isFirebaseConfigured && isCloudUser(profile))) return;
    let active = true;
    void fetchServerPrayers().then((serverPrayers) => {
      if (!active || !serverPrayers || serverPrayers.length === 0) return;
      setPrayers(serverPrayers);
      saveLocalPrayers(serverPrayers);
    });
    void syncServerLeagueMember({
      id: profile.uid,
      name: profile.displayName,
      tier: profile.tier,
      xp: profile.xp,
      weeklyXp: profile.weeklyXp ?? profile.xp,
      streak: profile.streakCount,
      avatarBadge: profile.avatarEmoji,
    });
    return () => {
      active = false;
    };
  }, [profile?.uid, profile?.onboarded, profile?.xp, profile?.weeklyXp, profile?.streakCount, profile?.displayName, profile?.tier, profile?.avatarEmoji]);

  // Gentle duplicate-free browser notification scheduler while tab is open
  useEffect(() => {
    if (!profile?.onboarded) return;
    const checkReminders = () => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;

      const now = new Date();
      const hhmm = formatCurrentHHMM(now);
      const isoDate = getTodayIsoDate();
      const sentMap = notificationPrefs.lastSentByDate ?? {};
      const due = notificationPrefs.reminders.filter((r) =>
        shouldFireReminder(r, hhmm, isoDate, sentMap)
      );
      if (due.length === 0) return;

      const nextSent = { ...sentMap };
      for (const rem of due) {
        nextSent[rem.id] = isoDate;
        try {
          new Notification(`HolyVibe · ${rem.label}`, {
            body: rem.description,
          });
        } catch {
          // Ignore Notification constructor restrictions in iframes
        }
      }
      const nextPrefs: NotificationPreferences = {
        ...notificationPrefs,
        lastSentByDate: nextSent,
      };
      setNotificationPrefs(nextPrefs);
      saveNotificationPrefs(nextPrefs);
    };

    const intervalId = window.setInterval(checkReminders, 60_000);
    return () => window.clearInterval(intervalId);
  }, [notificationPrefs, profile?.onboarded]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? '' : curr));
    }, 2600);
  }, []);

  // Subscribe to real-time room updates (Firestore onSnapshot or Express SSE)
  const activeRoomCode = multiplayerRoom?.roomCode ?? null;
  const activeRoomTransport = multiplayerRoom?.syncTransport ?? null;
  useEffect(() => {
    if (!activeRoomCode || !activeRoomTransport) return;

    const unsubscribe = subscribeToRoom(
      activeRoomCode,
      activeRoomTransport,
      (updatedRoom) => {
        setMultiplayerRoom(updatedRoom);
      },
      (errMessage) => {
        setRoomError(errMessage);
        setMultiplayerRoom(null);
      }
    );

    return unsubscribe;
  }, [activeRoomCode, activeRoomTransport]);

  // Matchmaking queue polling + elapsed seconds timer
  useEffect(() => {
    if (!matchmakingOpen || !profile) return;

    const tickTimer = window.setInterval(() => {
      setMatchmakingElapsed(Math.max(0, Math.floor((Date.now() - matchmakingStartedAt) / 1000)));
    }, 500);

    const pollTimer = window.setInterval(() => {
      void pollMatchmakingStatus(profile).then((result) => {
        if (result.status === 'matched' && result.room) {
          setMatchmakingOpen(false);
          setMultiplayerRoom(result.room);
          setActiveTab('arena');
          showToast(`Opponent found! Entering room ${result.room.roomCode}`);
        }
      });
    }, 1200);

    return () => {
      window.clearInterval(tickTimer);
      window.clearInterval(pollTimer);
    };
  }, [matchmakingOpen, matchmakingStartedAt, profile, showToast]);

  // Join room handler
  const handleJoinRoomCode = useCallback(
    async (rawCode: string, activeProfile?: UserProfile) => {
      const user = activeProfile ?? profile;
      if (!user) return;
      setIsRoomBusy(true);
      setRoomError('');
      try {
        const room = await joinMultiplayerRoom(rawCode, user);
        setMultiplayerRoom(room);
        setActiveTab('arena');
        showToast(`Joined room ${room.roomCode}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not join room.';
        setRoomError(msg);
        showToast(msg);
      } finally {
        setIsRoomBusy(false);
      }
    },
    [profile, showToast]
  );

  // Deep-link ?room=XXXXXX auto-join once onboarded
  useEffect(() => {
    if (!profile?.onboarded || !pendingRoomCode) return;
    if (autoJoinedRef.current === pendingRoomCode) return;
    autoJoinedRef.current = pendingRoomCode;
    const targetCode = pendingRoomCode;
    setPendingRoomCode(null);
    clearRoomParamFromUrl();
    void handleJoinRoomCode(targetCode, profile);
  }, [handleJoinRoomCode, pendingRoomCode, profile]);

  const handleCreateRoom = async (config: RoomConfig) => {
    if (!profile) return;
    setIsRoomBusy(true);
    setRoomError('');
    try {
      const room = await createMultiplayerRoom(config, profile);
      setMultiplayerRoom(room);
      setShowCreateModal(false);
      setActiveTab('arena');
      showToast(`Room ${room.roomCode} created`);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not create room.');
    } finally {
      setIsRoomBusy(false);
    }
  };

  const handleFindOpponent = async () => {
    if (!profile) return;
    setIsRoomBusy(true);
    setRoomError('');
    try {
      const result = await joinMatchmakingQueue(profile);
      if (result.status === 'matched' && result.room) {
        setMultiplayerRoom(result.room);
        setActiveTab('arena');
        showToast(`Opponent found! Entering room ${result.room.roomCode}`);
      } else {
        setMatchmakingStartedAt(result.joinedAt ?? Date.now());
        setMatchmakingElapsed(result.elapsedSeconds ?? 0);
        setMatchmakingOpen(true);
      }
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not enter matchmaking queue.');
    } finally {
      setIsRoomBusy(false);
    }
  };

  const handleCancelMatchmaking = async () => {
    setMatchmakingOpen(false);
    if (profile) {
      try {
        await leaveMatchmakingQueue(profile);
      } catch {
        // Ignore cleanup failure
      }
    }
  };

  const handlePlayVsBot = async () => {
    if (!profile) return;
    setIsStartingBot(true);
    setRoomError('');
    try {
      const room = await startSelahBotMatch(profile);
      setMatchmakingOpen(false);
      setMultiplayerRoom(room);
      setActiveTab('arena');
      showToast('Matched with Selah Bot — Get Ready!');
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not launch Selah Bot match.');
    } finally {
      setIsStartingBot(false);
    }
  };

  const handleToggleReady = async () => {
    if (!profile || !multiplayerRoom) return;
    const self = multiplayerRoom.players.find((p) => p.uid === profile.uid);
    const nextReady = !self?.ready;
    try {
      await toggleRoomPlayerReady(multiplayerRoom, profile.uid, nextReady);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not update ready status.');
    }
  };

  const handleSendEmoji = async (emoji: RoomEmoji) => {
    if (!profile || !multiplayerRoom) return;
    try {
      await sendRoomLobbyEmoji(multiplayerRoom, profile.uid, emoji);
    } catch {
      // Non-critical lobby reaction
    }
  };

  const handleStartLiveRoom = async () => {
    if (!profile || !multiplayerRoom) return;
    setRoomError('');
    try {
      await startMultiplayerRoom(multiplayerRoom, profile.uid);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not start live challenge.');
    }
  };

  const handleSubmitBattleAnswer = async (questionIndex: number, choiceIndex: number | null) => {
    if (!profile || !multiplayerRoom) return;
    try {
      await submitBattleAnswer(multiplayerRoom, profile.uid, questionIndex, choiceIndex);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not submit answer.');
    }
  };

  const handleAdvanceFirestorePhase = async (
    nextPhase: 'question' | 'reveal' | 'finished',
    nextQuestionIndex?: number
  ) => {
    if (!multiplayerRoom) return;
    try {
      await advanceFirestoreBattlePhase(multiplayerRoom, nextPhase, nextQuestionIndex);
    } catch {
      // Ignore concurrent host transition race
    }
  };

  const handleAwardMatchRewards = useCallback(
    (matchId: string, xp: number, talents: number, didWin = false) => {
      if (!profile || rewardedMatchIdsRef.current.has(matchId)) return;
      rewardedMatchIdsRef.current.add(matchId);

      let nextProfile: UserProfile = {
        ...profile,
        xp: profile.xp + xp,
        weeklyXp: (profile.weeklyXp ?? profile.xp) + xp,
        talents: profile.talents + talents,
        duelWins: (profile.duelWins ?? 0) + (didWin ? 1 : 0),
        updatedAt: new Date().toISOString(),
      };
      if (!nextProfile.dailyRhythm.play) {
        nextProfile = applyRhythmCompletion(nextProfile, 'play').updated;
      }
      commitProfile(nextProfile);
      showToast(`+${xp} XP & +${talents} Talents awarded!`);
    },
    [commitProfile, profile, showToast]
  );

  const handleRematchRoom = async () => {
    if (!profile || !multiplayerRoom) return;
    setIsRematching(true);
    setRoomError('');
    try {
      await rematchMultiplayerRoom(multiplayerRoom, profile.uid);
      showToast('Rematch started with fresh questions!');
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not start rematch.');
    } finally {
      setIsRematching(false);
    }
  };

  const handleLeaveRoom = async () => {
    const current = multiplayerRoom;
    setMultiplayerRoom(null);
    setRoomError('');
    if (current && profile) {
      try {
        await leaveMultiplayerRoom(current, profile.uid);
      } catch {
        // Already exited locally
      }
    }
  };

  const fireCelebration = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    confetti({
      particleCount: 48,
      spread: 62,
      origin: { y: 0.7 },
      colors: ['#F59E0B', '#10B981', '#F97316', '#6366F1'],
    });
  }, []);

  const handleToggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (profile) {
      commitProfile({ ...profile, darkMode: nextDark });
    }
  };

  const handleToggleSoundMute = () => {
    const nextMuted = !soundMuted;
    setSoundMuted(nextMuted);
    persistSoundMuted(nextMuted);
    if (profile) {
      commitProfile({ ...profile, soundMuted: nextMuted });
    }
    showToast(nextMuted ? 'Sound effects muted' : 'Sound effects unmuted');
  };

  const handleGoogleSignIn = async (): Promise<string | undefined> => {
    setIsBusy(true);
    try {
      const { user, error } = await signInWithGoogle();
      if (error || !user) {
        return error || 'Unable to sign in with Google.';
      }
      return undefined;
    } finally {
      setIsBusy(false);
    }
  };

  const handleEmailSignIn = async (
    email: string,
    password: string
  ): Promise<string | undefined> => {
    setIsBusy(true);
    try {
      const { user, error } = await signInWithEmail(email, password);
      if (error || !user) {
        return error || 'Unable to sign in with email.';
      }
      return undefined;
    } finally {
      setIsBusy(false);
    }
  };

  const handleEmailSignUp = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<string | undefined> => {
    setIsBusy(true);
    try {
      const { user, error } = await createAccountWithEmail(email, password, displayName);
      if (error || !user) {
        return error || 'Unable to create your account.';
      }
      return undefined;
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetPassword = async (
    email: string
  ): Promise<{ ok: boolean; error?: string }> => {
    setIsBusy(true);
    try {
      return await sendPasswordReset(email);
    } finally {
      setIsBusy(false);
    }
  };

  const handleContinueAsGuest = () => {
    const guest = createDefaultProfile({
      authMode: 'guest',
      onboarded: false,
      darkMode,
    });
    commitProfile(guest);
  };

  const handleCompleteOnboarding = (data: {
    tier: StudentTier;
    displayName: string;
    avatarEmoji: string;
  }) => {
    if (!profile) return;
    const completed = createDefaultProfile({
      ...profile,
      tier: data.tier,
      displayName: data.displayName,
      avatarEmoji: data.avatarEmoji,
      onboarded: true,
      darkMode,
    });
    commitProfile(completed);
    fireCelebration();
    showToast(
      pendingRoomCode
        ? `Welcome, ${data.displayName}! Joining room ${pendingRoomCode}...`
        : 'Welcome to HolyVibe! Your journey of faith starts here.'
    );
  };

  const streakCheckedRef = useRef(false);
  useEffect(() => {
    if (!profile || streakCheckedRef.current) return;
    streakCheckedRef.current = true;
    const { updated, freezeUsed, streakReset } = evaluateStreakProtection(profile, getTodayIsoDate());
    if (freezeUsed || streakReset || updated.lastActiveDate !== profile.lastActiveDate) {
      commitProfile(updated);
      if (freezeUsed) {
        showToast('Streak Freeze used! Your streak was safely protected.');
      } else if (streakReset) {
        showToast('Welcome back! Your streak restarted at Day 1.');
      }
    }
  }, [profile]);

  const handleCompleteRhythmStep = (step: keyof DailyRhythm) => {
    if (!profile) return;
    const { updated, awardedXp, awardedTalents, completedAllNow } = applyRhythmCompletion(
      profile,
      step
    );
    const { finalXp, factor } = applyXpBoostToReward(awardedXp, profile);
    const extraBonusXp = Math.max(0, finalXp - awardedXp);
    const finalProfile =
      extraBonusXp > 0
        ? {
            ...updated,
            xp: updated.xp + extraBonusXp,
            weeklyXp: (updated.weeklyXp ?? updated.xp) + extraBonusXp,
          }
        : updated;
    commitProfile(finalProfile);
    if (finalXp > 0) {
      fireCelebration();
      const multNote = factor === 2 ? ' (2×)' : '';
      showToast(
        completedAllNow
          ? `All 3 complete! +${finalXp} XP${multNote} · +${awardedTalents} Talents`
          : `+${finalXp} XP${multNote} · +${awardedTalents} Talents earned`
      );
    }
  };

  const handleClaimDailyQuest = (quest: DailyQuestState) => {
    if (!profile) return;
    const { updated, awardedXp, awardedTalents, bonusBoostUnlocked } = claimDailyQuestReward(
      profile,
      quest,
      getTodayIsoDate()
    );
    if (awardedXp <= 0 && awardedTalents <= 0) return;
    commitProfile(updated);
    fireCelebration();
    showToast(
      bonusBoostUnlocked
        ? `All 4 quests claimed! +${awardedXp} XP & free 24h 2× XP Boost!`
        : `Quest claimed! +${awardedXp} XP · +${awardedTalents} Talents`
    );
  };

  const handleBuyStreakFreeze = () => {
    if (!profile) return;
    const res = purchaseStreakFreeze(profile);
    if (!res.ok) {
      showToast(res.reason || 'Unable to add a Streak Freeze right now.');
      return;
    }
    commitProfile(res.updated);
    showToast('Streak Freeze shield added!');
  };

  const handleBuyXpBoost = () => {
    if (!profile) return;
    const res = purchaseXpBoost(profile);
    if (!res.ok) {
      showToast(res.reason || 'Unable to activate 2× XP Boost right now.');
      return;
    }
    commitProfile(res.updated);
    fireCelebration();
    showToast('2× XP Boost active for 24 hours!');
  };

  const handleSpendTalents = (cost: number) => {
    if (!profile || cost <= 0) return;
    commitProfile({
      ...profile,
      talents: Math.max(0, profile.talents - cost),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCompleteTriviaSession = (
    summary: TriviaSessionSummary & {
      sessionId?: string;
      difficulty?: QuizDifficulty;
      timed?: boolean;
    }
  ) => {
    if (!profile) return {};

    // Duplicate-reward guard
    if (summary.sessionId && hasAlreadyRewardedSession(rewardedSessionIds, summary.sessionId)) {
      return {};
    }
    if (summary.sessionId) {
      const nextRewarded = [summary.sessionId, ...rewardedSessionIds].slice(0, 250);
      setRewardedSessionIds(nextRewarded);
      saveRewardedSessionIds(nextRewarded);
    }

    const attempt: QuizAttempt = {
      id: `qa-${Date.now()}`,
      sessionId: summary.sessionId || `solo-${Date.now()}`,
      topic: summary.topic,
      difficulty: summary.difficulty ?? tierToDifficulty(profile.tier),
      timed: summary.timed ?? true,
      totalQuestions: summary.totalQuestions,
      correctCount: summary.correctCount,
      accuracyPct:
        summary.totalQuestions > 0
          ? Math.round((summary.correctCount / summary.totalQuestions) * 100)
          : 0,
      bestStreak: summary.bestStreak,
      earnedXp: summary.earnedXp,
      earnedTalents: summary.earnedTalents,
      completedAt: new Date().toISOString(),
      mode: summary.questRegionId ? 'solo' : 'daily',
    };
    const nextHistory = [attempt, ...quizHistory].slice(0, 60);
    setQuizHistory(nextHistory);
    saveQuizHistory(nextHistory);

    const existingQuests = profile.completedQuests ?? [];
    const nextQuests =
      summary.questRegionId && !existingQuests.includes(summary.questRegionId)
        ? [...existingQuests, summary.questRegionId]
        : existingQuests;

    let unlockedNextRegionTitle: string | undefined;
    if (summary.questRegionId && !existingQuests.includes(summary.questRegionId)) {
      const nextRegion = getNextUnlockedRegion(summary.questRegionId, nextQuests);
      if (nextRegion) {
        unlockedNextRegionTitle = nextRegion.title;
      }
    }

    let nextProfile: UserProfile = {
      ...profile,
      xp: profile.xp + summary.earnedXp,
      weeklyXp: (profile.weeklyXp ?? profile.xp) + summary.earnedXp,
      talents: profile.talents + summary.earnedTalents,
      completedQuests: nextQuests,
      updatedAt: new Date().toISOString(),
    };

    let rhythmBonusEarned = false;
    if (!nextProfile.dailyRhythm.play) {
      const rhythmResult = applyRhythmCompletion(nextProfile, 'play');
      nextProfile = rhythmResult.updated;
      rhythmBonusEarned = rhythmResult.completedAllNow;
    }

    commitProfile(nextProfile);
    return { unlockedNextRegionTitle, rhythmBonusEarned };
  };

  const handleCompleteChapter = (chapterKey: string, xpReward: number, label: string) => {
    if (!profile) return;
    const existingChapters = profile.completedChapters ?? [];
    if (existingChapters.includes(chapterKey)) return;

    let nextProfile: UserProfile = {
      ...profile,
      completedChapters: [...existingChapters, chapterKey],
      xp: profile.xp + xpReward,
      weeklyXp: (profile.weeklyXp ?? profile.xp) + xpReward,
      talents: profile.talents + 15,
      updatedAt: new Date().toISOString(),
    };
    let bonusEarned = false;
    if (!nextProfile.dailyRhythm.read) {
      const rhythmResult = applyRhythmCompletion(nextProfile, 'read');
      nextProfile = rhythmResult.updated;
      bonusEarned = rhythmResult.completedAllNow;
    }
    commitProfile(nextProfile);
    fireCelebration();
    showToast(
      bonusEarned
        ? `${label} read! +${xpReward} XP + Daily Rhythm bonus!`
        : `${label} marked read! +${xpReward} XP · +15 Talents`
    );
  };

  const handleSetHighlight = (
    book: string,
    chapter: number,
    verseNumber: number,
    verseText: string,
    color: HighlightColor
  ) => {
    const id = makeVerseHighlightId(book, chapter, verseNumber);
    const record: HighlightRecord = {
      id,
      book,
      chapter,
      verseNumber,
      verseText,
      color,
      updatedAt: new Date().toISOString(),
    };
    setHighlights((prev) => {
      const next = { ...prev, [id]: record };
      saveLocalHighlights(next);
      return next;
    });
    if (isCloudUser(profile) && isFirebaseConfigured) {
      void saveHighlightToCloud(profile.uid, record).catch(() => {});
    }
    showToast(`${book} ${chapter}:${verseNumber} highlighted`);
  };

  const handleClearHighlight = (highlightId: string) => {
    setHighlights((prev) => {
      const next = { ...prev };
      delete next[highlightId];
      saveLocalHighlights(next);
      return next;
    });
    if (isCloudUser(profile) && isFirebaseConfigured) {
      void deleteHighlightFromCloud(profile.uid, highlightId).catch(() => {});
    }
    showToast('Highlight removed');
  };

  const handleCompletePrayerSession = (focusLabel: string) => {
    if (!profile) return;
    let nextProfile: UserProfile = {
      ...profile,
      xp: profile.xp + 50,
      weeklyXp: (profile.weeklyXp ?? profile.xp) + 50,
      talents: profile.talents + 15,
      prayersOffered: (profile.prayersOffered ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    };
    let bonusEarned = false;
    if (!nextProfile.dailyRhythm.pray) {
      const rhythmResult = applyRhythmCompletion(nextProfile, 'pray');
      nextProfile = rhythmResult.updated;
      bonusEarned = rhythmResult.completedAllNow;
    }
    commitProfile(nextProfile);
    fireCelebration();
    showToast(
      bonusEarned
        ? `${focusLabel} complete! +50 XP + Daily Rhythm bonus!`
        : `${focusLabel} complete! +50 XP · +15 Talents`
    );
  };

  const handleAddPersonalPrayer = (category: PrayerCategory, text: string) => {
    if (!profile) return;
    const item: PersonalPrayer = {
      id: `pj-${Date.now()}`,
      uid: profile.uid,
      category,
      text,
      status: 'praying',
      createdAt: new Date().toISOString(),
      answeredAt: null,
    };
    const next = [item, ...personalPrayers];
    setPersonalPrayers(next);
    saveLocalPersonalPrayers(next);
    if (isCloudUser(profile) && isFirebaseConfigured) {
      void savePersonalPrayerToCloud(profile.uid, item).catch(() => {});
    }
    commitProfile({
      ...profile,
      prayersOffered: (profile.prayersOffered ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    });
    showToast('Saved privately to your Prayer Journal');
  };

  const handleToggleSaveVerse = (reference: string) => {
    setSavedVerseRefs((prev) => {
      const exists = prev.includes(reference);
      const next = exists ? prev.filter((r) => r !== reference) : [reference, ...prev];
      saveSavedVerseRefs(next);
      showToast(exists ? 'Removed from saved verses' : `${reference} saved!`);
      return next;
    });
  };

  const handleShareDailyVerse = async (reference: string, text: string) => {
    const shareText = `“${text}” — ${reference} (via HolyVibe)`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: reference, text: shareText });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        showToast(`${reference} copied to clipboard`);
        return;
      }
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }
    showToast(`${reference} ready to share`);
  };

  const handleToggleSaveStory = (storyId: string) => {
    const exists = savedStoryIds.includes(storyId);
    const next = exists ? savedStoryIds.filter((id) => id !== storyId) : [storyId, ...savedStoryIds];
    setSavedStoryIds(next);
    saveSavedStories(next);
    if (profile) {
      commitProfile({
        ...profile,
        savedStories: next,
        updatedAt: new Date().toISOString(),
      });
    }
    showToast(exists ? 'Story removed from Saved' : 'Story saved to your library');
  };

  const handleToggleCompletedStory = (storyId: string) => {
    const exists = completedStoryIds.includes(storyId);
    const next = exists
      ? completedStoryIds.filter((id) => id !== storyId)
      : [storyId, ...completedStoryIds];
    setCompletedStoryIds(next);
    saveCompletedStories(next);
    if (!exists && profile) {
      commitProfile({
        ...profile,
        xp: profile.xp + 40,
        weeklyXp: (profile.weeklyXp ?? profile.xp) + 40,
        talents: profile.talents + 15,
        updatedAt: new Date().toISOString(),
      });
      fireCelebration();
      showToast('Story completed! +40 XP · +15 Talents');
    } else {
      showToast('Story marked unread');
    }
  };

  const handleToggleExploredBook = (bookId: string) => {
    const exists = exploredBookIds.includes(bookId);
    const next = exists
      ? exploredBookIds.filter((id) => id !== bookId)
      : [bookId, ...exploredBookIds];
    setExploredBookIds(next);
    saveExploredBooks(next);
    showToast(exists ? 'Removed from explored books' : 'Book marked explored!');
  };

  const handleToggleBookmarkDevotional = (devotionalId: string) => {
    const exists = bookmarkedDevotionalIds.includes(devotionalId);
    const next = exists
      ? bookmarkedDevotionalIds.filter((id) => id !== devotionalId)
      : [devotionalId, ...bookmarkedDevotionalIds];
    setBookmarkedDevotionalIds(next);
    saveBookmarkedDevotionals(next);
    showToast(exists ? 'Devotional removed from Saved' : 'Devotional bookmarked');
  };

  const handleToggleCompletedDevotional = (devotionalId: string) => {
    const exists = completedDevotionalIds.includes(devotionalId);
    const next = exists
      ? completedDevotionalIds.filter((id) => id !== devotionalId)
      : [devotionalId, ...completedDevotionalIds];
    setCompletedDevotionalIds(next);
    saveCompletedDevotionals(next);
    if (!exists && profile) {
      commitProfile({
        ...profile,
        xp: profile.xp + 25,
        weeklyXp: (profile.weeklyXp ?? profile.xp) + 25,
        talents: profile.talents + 10,
        updatedAt: new Date().toISOString(),
      });
      fireCelebration();
      showToast('Devotional completed! +25 XP · +10 Talents');
    } else {
      showToast('Devotional marked unread');
    }
  };

  const handleSaveDevotionalJournal = (devotionalId: string, text: string) => {
    const cleaned = text.trim();
    if (!cleaned) {
      showToast('Write a short note before saving');
      return;
    }
    const entry: DevotionalJournalEntry = {
      devotionalId,
      text: cleaned,
      updatedAt: new Date().toISOString(),
    };
    const next = { ...devotionalJournalMap, [devotionalId]: entry };
    setDevotionalJournalMap(next);
    saveDevotionalJournal(next);
    showToast('Journal note saved privately on this device');
  };

  const handleRateMemoryVerse = (verseId: string, rating: MemoryRating) => {
    const existing = memoryReviewRecords[verseId];
    const updated = computeNextMemoryReview(existing, verseId, rating);
    const next = { ...memoryReviewRecords, [verseId]: updated };
    setMemoryReviewRecords(next);
    saveMemoryReviews(next);
    showToast(
      rating === 'again'
        ? 'Scheduled to review again tomorrow'
        : rating === 'easy'
        ? `Great recall! Next review in ${updated.intervalDays}d`
        : `Logged! Next review in ${updated.intervalDays}d`
    );
  };

  const handleChangeMemoryDailyGoal = (goal: number) => {
    setMemoryDailyGoal(goal);
    saveMemoryDailyGoal(goal);
    showToast(`Memory Lab goal set to ${goal} verse${goal === 1 ? '' : 's'}/day`);
  };

  const handleSavePrayerReflection = (focusLabel: string, text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    const entry: PrayerReflectionEntry = {
      id: `pr-${Date.now()}`,
      focusLabel,
      text: cleaned,
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...prayerReflections].slice(0, 100);
    setPrayerReflections(next);
    savePrayerReflections(next);
    showToast('Prayer reflection saved privately');
  };

  const handleToggleLivingAction = (topicId: string) => {
    const exists = completedLivingActionIds.includes(topicId);
    const next = exists
      ? completedLivingActionIds.filter((id) => id !== topicId)
      : [topicId, ...completedLivingActionIds];
    setCompletedLivingActionIds(next);
    saveCompletedLivingActions(next);
    if (!exists && profile) {
      commitProfile({
        ...profile,
        xp: profile.xp + 20,
        weeklyXp: (profile.weeklyXp ?? profile.xp) + 20,
        talents: profile.talents + 10,
        updatedAt: new Date().toISOString(),
      });
      fireCelebration();
      showToast('Faith action practiced! +20 XP · +10 Talents');
    } else {
      showToast('Action marked open');
    }
  };

  const handleUpdateDailyGoals = (next: DailyGoalsConfig) => {
    setDailyGoals(next);
    saveDailyGoals(next);
    showToast('Daily goals updated');
  };

  const handleToggleMemorizedVerse = (verseId: string, reference: string) => {
    if (!profile) return;
    const exists = memorizedVerseIds.includes(verseId);
    const next = exists
      ? memorizedVerseIds.filter((id) => id !== verseId)
      : [verseId, ...memorizedVerseIds];
    setMemorizedVerseIds(next);
    saveMemorizedVerses(next);

    if (!exists) {
      commitProfile({
        ...profile,
        memorizedVerses: next,
        xp: profile.xp + 35,
        weeklyXp: (profile.weeklyXp ?? profile.xp) + 35,
        talents: profile.talents + 15,
        updatedAt: new Date().toISOString(),
      });
      fireCelebration();
      showToast(`${reference} memorised! +35 XP · +15 Talents`);
    } else {
      commitProfile({
        ...profile,
        memorizedVerses: next,
        updatedAt: new Date().toISOString(),
      });
      showToast(`Removed ${reference} from memorised list`);
    }
  };

  const handleHideOrReportPrayer = (prayerId: string) => {
    setHiddenPrayerIds((prev) => {
      if (prev.includes(prayerId)) return prev;
      const next = [...prev, prayerId];
      saveHiddenPrayerIds(next);
      return next;
    });
    showToast('Request hidden and flagged for review');
  };

  const handleCompleteDailyInspiration = () => {
    if (!profile || dailyInspirationDoneDate === todayIso) return;
    setDailyInspirationDoneDate(todayIso);
    saveDailyInspirationDoneDate(todayIso);
    commitProfile({
      ...profile,
      xp: profile.xp + 20,
      weeklyXp: (profile.weeklyXp ?? profile.xp) + 20,
      talents: profile.talents + 10,
      updatedAt: new Date().toISOString(),
    });
    fireCelebration();
    showToast('Daily Inspiration complete! +20 XP · +10 Talents');
  };

  const handleUpdateNotificationPrefs = (next: NotificationPreferences) => {
    setNotificationPrefs(next);
    saveNotificationPrefs(next);
    const prayerItem = next.reminders.find((r) => r.id === 'prayer');
    if (prayerItem) {
      setPrayerReminderEnabled(prayerItem.enabled);
      savePrayerReminderEnabled(prayerItem.enabled);
    }
    showToast('Reminder preferences saved');
  };

  const handleTogglePrayerReminder = () => {
    setPrayerReminderEnabled((prev) => {
      const next = !prev;
      savePrayerReminderEnabled(next);
      setNotificationPrefs((curr) => {
        const updated: NotificationPreferences = {
          ...curr,
          reminders: curr.reminders.map((r) => (r.id === 'prayer' ? { ...r, enabled: next } : r)),
        };
        saveNotificationPrefs(updated);
        return updated;
      });
      showToast(next ? 'Daily prayer reminder enabled' : 'Daily prayer reminder paused');
      return next;
    });
  };

  const handleTogglePrayerChallengeDay = (challengeId: string, day: number) => {
    const next = toggleChallengeDay(challengeProgress, challengeId, day);
    setChallengeProgress(next);
    savePrayerChallengeProgress(next);
    const wasDone = (challengeProgress[challengeId] ?? []).includes(day);
    if (!wasDone) {
      fireCelebration();
      showToast(`Day ${day} completed! Keep going`);
    }
  };

  const handleUpdatePersonalPrayer = (
    prayerId: string,
    nextText: string,
    nextCategory: PrayerCategory
  ) => {
    if (!profile) return;
    let updatedItem: PersonalPrayer | null = null;
    const next = personalPrayers.map((item) => {
      if (item.id !== prayerId) return item;
      updatedItem = { ...item, text: nextText, category: nextCategory };
      return updatedItem;
    });
    if (!updatedItem) return;
    setPersonalPrayers(next);
    saveLocalPersonalPrayers(next);
    if (isCloudUser(profile) && isFirebaseConfigured) {
      void savePersonalPrayerToCloud(profile.uid, updatedItem).catch(() => {});
    }
    showToast('Journal entry updated');
  };

  const handleMarkPersonalPrayerAnswered = (prayerId: string, testimonyNote?: string) => {
    if (!profile) return;
    let updatedItem: PersonalPrayer | null = null;
    const next = personalPrayers.map((item) => {
      if (item.id !== prayerId || item.status === 'answered') return item;
      updatedItem = {
        ...item,
        status: 'answered',
        answeredAt: new Date().toISOString(),
        testimonyNote: testimonyNote || undefined,
      };
      return updatedItem;
    });
    if (!updatedItem) return;
    setPersonalPrayers(next);
    saveLocalPersonalPrayers(next);
    if (isCloudUser(profile) && isFirebaseConfigured) {
      void savePersonalPrayerToCloud(profile.uid, updatedItem).catch(() => {});
    }
    const answeredTotal = next.filter((p) => p.status === 'answered').length;
    commitProfile({
      ...profile,
      answeredPrayersCount: answeredTotal,
      xp: profile.xp + 40,
      weeklyXp: (profile.weeklyXp ?? profile.xp) + 40,
      talents: profile.talents + 20,
      updatedAt: new Date().toISOString(),
    });
    fireCelebration();
    showToast('Praise God! Testimony saved (+40 XP)');
  };

  const handleDeletePersonalPrayer = (prayerId: string) => {
    if (!profile) return;
    const next = personalPrayers.filter((item) => item.id !== prayerId);
    setPersonalPrayers(next);
    saveLocalPersonalPrayers(next);
    if (isCloudUser(profile) && isFirebaseConfigured) {
      void deletePersonalPrayerFromCloud(profile.uid, prayerId).catch(() => {});
    }
    showToast('Entry removed from journal');
  };

  const handleAddPrayer = (category: PrayerCategory, text: string, isAnonymous = false) => {
    if (!profile) return;
    const authorDisplay = isAnonymous ? 'Anonymous Student' : profile.displayName.split(' ')[0];
    const newItem: PrayerRequest = {
      id: `local-${Date.now()}`,
      authorUid: profile.uid,
      authorName: authorDisplay,
      isAnonymous,
      tier: profile.tier,
      category,
      text,
      amenCount: 1,
      prayedCount: 1,
      prayedBy: [profile.uid],
      createdAt: new Date().toISOString(),
      hasPrayed: true,
    };
    const nextList = [newItem, ...prayers];
    setPrayers(nextList);
    saveLocalPrayers(nextList);

    if (isCloudUser(profile) && isFirebaseConfigured) {
      void addPrayerToCloud(profile.uid, authorDisplay, category, text, {
        isAnonymous,
        tier: profile.tier,
      }).catch(() => {});
    } else {
      void postServerPrayer({
        authorUid: profile.uid,
        authorName: authorDisplay,
        isAnonymous,
        tier: profile.tier,
        category,
        text,
      }).then((saved) => {
        if (!saved) return;
        setPrayers((prev) => {
          const replaced = prev.map((p) => (p.id === newItem.id ? { ...saved, hasPrayed: true } : p));
          saveLocalPrayers(replaced);
          return replaced;
        });
      });
    }

    const nextProfile: UserProfile = {
      ...profile,
      prayersOffered: (profile.prayersOffered ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    };

    if (!nextProfile.dailyRhythm.pray) {
      const res = applyRhythmCompletion(nextProfile, 'pray');
      commitProfile(res.updated);
      fireCelebration();
      showToast(
        res.completedAllNow
          ? `Prayer shared! All 3 Daily Rhythm steps done (+${res.awardedXp} XP)`
          : `Prayer shared on the wall (+${res.awardedXp} XP)`
      );
    } else {
      commitProfile(nextProfile);
      showToast('Prayer shared on the Global Wall');
    }
  };

  const handlePrayAmen = (prayerId: string) => {
    if (!profile || prayedIds.includes(prayerId)) return;
    const nextPrayed = Array.from(new Set([...prayedIds, prayerId]));
    setPrayedIds(nextPrayed);
    saveLocalPrayedIds(nextPrayed);

    const nextList = prayers.map((item) => {
      if (item.id !== prayerId) return item;
      const nextCount = (item.prayedCount ?? item.amenCount ?? 0) + 1;
      const existingBy = item.prayedBy ?? [];
      return {
        ...item,
        amenCount: nextCount,
        prayedCount: nextCount,
        prayedBy: existingBy.includes(profile.uid) ? existingBy : [...existingBy, profile.uid],
        hasPrayed: true,
      };
    });
    setPrayers(nextList);
    saveLocalPrayers(nextList);

    if (isCloudUser(profile) && isFirebaseConfigured && !prayerId.startsWith('local-')) {
      void incrementPrayerAmenInCloud(prayerId, profile.uid).catch(() => {});
    } else if (!prayerId.startsWith('local-')) {
      void postServerPrayerAmen(prayerId, profile.uid);
    }

    let nextProfile: UserProfile = {
      ...profile,
      prayersOffered: (profile.prayersOffered ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    };
    if (!nextProfile.dailyRhythm.pray) {
      nextProfile = applyRhythmCompletion(nextProfile, 'pray').updated;
    }
    commitProfile(nextProfile);
    showToast('You lifted up a prayer 🙏');
  };

  const handleCreateSquad = async (name: string): Promise<string | undefined> => {
    if (!profile) return 'Please sign in first.';
    const code = generateSquadCode(6);
    const selfMember: SquadMemberInfo = {
      uid: profile.uid,
      displayName: profile.displayName,
      avatarEmoji: profile.avatarEmoji,
      tier: profile.tier,
      weeklyXp: profile.weeklyXp ?? profile.xp,
      streakCount: profile.streakCount,
    };
    const newSquad: Squad = {
      code,
      name: name.trim().slice(0, 40),
      createdByUid: profile.uid,
      createdAt: new Date().toISOString(),
      members: [selfMember],
      lastNudgeBy: null,
      lastNudgeMessage: null,
      lastNudgeAt: null,
    };
    const nextMap = { ...squadsMap, [code]: newSquad };
    setSquadsMap(nextMap);
    saveLocalSquads(nextMap);
    commitProfile({ ...profile, squadCode: code, updatedAt: new Date().toISOString() });

    if (isCloudUser(profile) && isFirebaseConfigured) {
      try {
        await createSquadInCloud(newSquad);
      } catch {
        // Already saved locally
      }
    } else {
      const serverSquad = await createServerSquad(newSquad.name, selfMember);
      if (serverSquad) {
        const syncedMap = { ...squadsMap, [serverSquad.code]: serverSquad };
        setSquadsMap(syncedMap);
        saveLocalSquads(syncedMap);
        commitProfile({ ...profile, squadCode: serverSquad.code, updatedAt: new Date().toISOString() });
        fireCelebration();
        showToast(`Squad "${serverSquad.name}" created! Code: ${serverSquad.code}`);
        return undefined;
      }
    }
    fireCelebration();
    showToast(`Squad "${newSquad.name}" created! Code: ${code}`);
    return undefined;
  };

  const handleJoinSquad = async (rawCode: string): Promise<string | undefined> => {
    if (!profile) return 'Please sign in first.';
    const code = normalizeSquadCode(rawCode);
    if (code.length !== 6) return 'Enter a valid 6-character Squad Code.';

    const selfMember: SquadMemberInfo = {
      uid: profile.uid,
      displayName: profile.displayName,
      avatarEmoji: profile.avatarEmoji,
      tier: profile.tier,
      weeklyXp: profile.weeklyXp ?? profile.xp,
      streakCount: profile.streakCount,
    };

    if (isCloudUser(profile) && isFirebaseConfigured) {
      try {
        const joined = await joinSquadInCloud(code, selfMember);
        if (joined) {
          const nextMap = { ...squadsMap, [code]: joined };
          setSquadsMap(nextMap);
          saveLocalSquads(nextMap);
          commitProfile({ ...profile, squadCode: code, updatedAt: new Date().toISOString() });
          showToast(`Joined "${joined.name}"!`);
          return undefined;
        }
      } catch {
        // Fall through to server / local lookup
      }
    }

    const serverRes = await joinServerSquad(code, selfMember);
    if (serverRes.squad) {
      const nextMap = { ...squadsMap, [code]: serverRes.squad };
      setSquadsMap(nextMap);
      saveLocalSquads(nextMap);
      commitProfile({ ...profile, squadCode: code, updatedAt: new Date().toISOString() });
      showToast(`Joined "${serverRes.squad.name}"!`);
      return undefined;
    }

    const local = squadsMap[code];
    if (!local) {
      return `No squad found with code ${code}. Ask your friend to share their active code or create a new squad.`;
    }
    const already = local.members.some((m) => m.uid === profile.uid);
    const updated: Squad = {
      ...local,
      members: already ? local.members : [...local.members, selfMember],
    };
    const nextMap = { ...squadsMap, [code]: updated };
    setSquadsMap(nextMap);
    saveLocalSquads(nextMap);
    commitProfile({ ...profile, squadCode: code, updatedAt: new Date().toISOString() });
    showToast(`Joined "${updated.name}"!`);
    return undefined;
  };

  const handleLeaveSquad = () => {
    if (!profile) return;
    if (profile.squadCode) {
      void leaveServerSquad(profile.squadCode, profile.uid);
    }
    commitProfile({ ...profile, squadCode: null, updatedAt: new Date().toISOString() });
    showToast('Left your squad');
  };

  const handleSendSquadNudge = (message: string) => {
    if (!profile || !activeSquad) return;
    const updated: Squad = {
      ...activeSquad,
      lastNudgeBy: profile.displayName.split(' ')[0],
      lastNudgeMessage: message,
      lastNudgeAt: new Date().toISOString(),
    };
    const nextMap = { ...squadsMap, [activeSquad.code]: updated };
    setSquadsMap(nextMap);
    saveLocalSquads(nextMap);

    if (isCloudUser(profile) && isFirebaseConfigured) {
      void sendSquadNudgeInCloud(activeSquad.code, profile.displayName, message).catch(() => {});
    } else {
      void sendServerSquadNudge(activeSquad.code, profile.displayName.split(' ')[0], message);
    }
    showToast(`Encouragement nudge sent to ${activeSquad.name}! 🔥`);
  };

  const handleUpdateProfile = (
    patch: Partial<Pick<UserProfile, 'displayName' | 'avatarEmoji' | 'tier'>>
  ) => {
    if (!profile) return;
    commitProfile({ ...profile, ...patch, updatedAt: new Date().toISOString() });
  };

  const handleSignOut = () => {
    void handleCancelMatchmaking();
    void handleLeaveRoom();
    if (isCloudUser(profile) && isFirebaseConfigured) {
      void signOutFirebase();
    }
    saveLocalProfile(null);
    setProfile(null);
    setActiveTab('home');
  };

  // Screen 1: Welcome / Sign-In
  if (!profile) {
    return (
      <WelcomeScreen
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onResetPassword={handleResetPassword}
        onContinueAsGuest={handleContinueAsGuest}
        isBusy={isBusy}
        cloudAvailable={isFirebaseConfigured}
      />
    );
  }

  // Screen 2: Onboarding Tier Selector + Name + Avatar
  if (!profile.onboarded) {
    return (
      <OnboardingTierView
        initialTier={profile.tier}
        initialName={isCloudUser(profile) ? profile.displayName : ''}
        initialAvatar={profile.avatarEmoji}
        onComplete={handleCompleteOnboarding}
        onBack={handleSignOut}
      />
    );
  }

  // Screen 3: Main App Navigation & Sanctuary Shell
  return (
    <AppShell
      profile={profile}
      activeTab={activeTab}
      onSelectTab={(tab) => {
        if (tab === 'bible') setBibleInitialSection('read');
        if (tab === 'profile') setProfileInitialSection('overview');
        setActiveTab(tab);
      }}
      onToggleDarkMode={handleToggleDarkMode}
      soundMuted={soundMuted}
      onToggleSoundMute={handleToggleSoundMute}
      prayerReminderEnabled={prayerReminderEnabled}
      onTogglePrayerReminder={handleTogglePrayerReminder}
      onOpenReminders={() => {
        setProfileInitialSection('reminders');
        setActiveTab('profile');
      }}
    >
      {activeTab === 'home' && (
        <HomeSanctuaryView
          profile={profile}
          dailyQuests={evaluateDailyQuests({
            profile,
            todayIso: getTodayIsoDate(),
            personalPrayerCount: personalPrayers.length,
            completedStoryCount: completedStoryIds.length,
            completedDevotionalCount: completedDevotionalIds.length,
            quizAttemptsToday: quizHistory.filter(
              (q) => q.completedAt.slice(0, 10) === getTodayIsoDate()
            ).length,
            savedVersesCount: savedVerseRefs.length,
            dailyInspirationDone,
          })}
          personalPrayerCount={personalPrayers.length}
          answeredPrayerCount={personalPrayers.filter((p) => p.status === 'answered').length}
          savedVerseRefs={savedVerseRefs}
          memoryReviewRecords={memoryReviewRecords}
          memoryDailyGoal={memoryDailyGoal}
          prayerReminderEnabled={prayerReminderEnabled}
          dailyInspiration={dailyInspiration}
          dailyInspirationDone={dailyInspirationDone}
          onRateMemoryVerse={handleRateMemoryVerse}
          onChangeMemoryDailyGoal={handleChangeMemoryDailyGoal}
          onClaimQuest={handleClaimDailyQuest}
          onBuyStreakFreeze={handleBuyStreakFreeze}
          onBuyXpBoost={handleBuyXpBoost}
          onOpenDailyInspiration={() => setDailyInspirationOpen(true)}
          onOpenBibleSection={(section) => {
            setBibleInitialSection(section);
            setActiveTab('bible');
          }}
          onToggleSaveVerse={handleToggleSaveVerse}
          onShareVerse={(ref, text) => void handleShareDailyVerse(ref, text)}
          onCompleteRhythmStep={handleCompleteRhythmStep}
          onNavigateTab={setActiveTab}
          onStartDailyChallenge={(topic) => {
            setPendingQuickTopic(topic);
            setActiveTab('arena');
          }}
          onOpenInviteModal={() => {
            setActiveTab('arena');
            setShowCreateModal(true);
          }}
        />
      )}

      {activeTab === 'arena' && (
        <ArenaView
          profile={profile}
          quizHistory={quizHistory}
          multiplayerRoom={multiplayerRoom}
          showCreateModal={showCreateModal}
          onSetShowCreateModal={setShowCreateModal}
          pendingQuickTopic={pendingQuickTopic}
          onClearPendingQuickTopic={() => setPendingQuickTopic(null)}
          isRoomBusy={isRoomBusy}
          isRematching={isRematching}
          roomError={roomError}
          matchmakingOpen={matchmakingOpen}
          matchmakingElapsed={matchmakingElapsed}
          isStartingBot={isStartingBot}
          onCreateRoom={(config) => void handleCreateRoom(config)}
          onJoinRoomCode={(code) => void handleJoinRoomCode(code)}
          onFindOpponent={() => void handleFindOpponent()}
          onPlayVsBot={() => void handlePlayVsBot()}
          onCancelMatchmaking={() => void handleCancelMatchmaking()}
          onToggleReady={() => void handleToggleReady()}
          onSendEmoji={(emoji) => void handleSendEmoji(emoji)}
          onStartLiveRoom={() => void handleStartLiveRoom()}
          onSubmitBattleAnswer={(qIdx, choiceIdx) => void handleSubmitBattleAnswer(qIdx, choiceIdx)}
          onAdvanceFirestorePhase={(nextPhase, nextIdx) =>
            void handleAdvanceFirestorePhase(nextPhase, nextIdx)
          }
          onAwardMatchRewards={handleAwardMatchRewards}
          onRematchRoom={() => void handleRematchRoom()}
          onLeaveRoom={() => void handleLeaveRoom()}
          onNotify={showToast}
          onSpendTalents={handleSpendTalents}
          onCompleteTriviaSession={handleCompleteTriviaSession}
          onCelebrate={fireCelebration}
        />
      )}

      {activeTab === 'bible' && (
        <BibleView
          profile={profile}
          highlights={highlights}
          initialSection={bibleInitialSection}
          savedStoryIds={savedStoryIds}
          completedStoryIds={completedStoryIds}
          exploredBookIds={exploredBookIds}
          memorizedVerseIds={memorizedVerseIds}
          memoryReviewRecords={memoryReviewRecords}
          memoryDailyGoal={memoryDailyGoal}
          bookmarkedDevotionalIds={bookmarkedDevotionalIds}
          completedDevotionalIds={completedDevotionalIds}
          devotionalJournalEntries={Object.values(devotionalJournalMap)}
          completedLivingActionIds={completedLivingActionIds}
          onToggleSaveStory={handleToggleSaveStory}
          onToggleCompletedStory={handleToggleCompletedStory}
          onToggleExploredBook={handleToggleExploredBook}
          onToggleMemorizedVerse={handleToggleMemorizedVerse}
          onRateMemoryVerse={handleRateMemoryVerse}
          onChangeMemoryDailyGoal={handleChangeMemoryDailyGoal}
          onToggleBookmarkDevotional={handleToggleBookmarkDevotional}
          onToggleCompletedDevotional={handleToggleCompletedDevotional}
          onSaveDevotionalJournal={handleSaveDevotionalJournal}
          onToggleLivingAction={handleToggleLivingAction}
          onLaunchTrivia={(topic) => {
            setPendingQuickTopic(topic);
            setActiveTab('arena');
          }}
          onCelebrate={fireCelebration}
          onSetHighlight={handleSetHighlight}
          onClearHighlight={handleClearHighlight}
          onCompleteChapter={handleCompleteChapter}
          onNotify={showToast}
        />
      )}

      {activeTab === 'pray' && (
        <PrayView
          profile={profile}
          prayers={prayers}
          prayedIds={prayedIds}
          hiddenPrayerIds={hiddenPrayerIds}
          personalPrayers={personalPrayers}
          prayerReflections={prayerReflections}
          challengeProgress={challengeProgress}
          soundMuted={soundMuted}
          onCompletePrayerSession={handleCompletePrayerSession}
          onSavePrayerReflection={handleSavePrayerReflection}
          onToggleChallengeDay={handleTogglePrayerChallengeDay}
          onAddPersonalPrayer={handleAddPersonalPrayer}
          onUpdatePersonalPrayer={handleUpdatePersonalPrayer}
          onMarkPersonalPrayerAnswered={handleMarkPersonalPrayerAnswered}
          onDeletePersonalPrayer={handleDeletePersonalPrayer}
          onAddPrayer={handleAddPrayer}
          onPrayAmen={handlePrayAmen}
          onHideOrReportPrayer={handleHideOrReportPrayer}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView
          profile={profile}
          squad={activeSquad}
          wallPrayedCount={prayedIds.length}
          answeredPrayersCount={personalPrayers.filter((p) => p.status === 'answered').length}
          completedStoriesCount={completedStoryIds.length}
          exploredBooksCount={exploredBookIds.length}
          memorizedVersesCount={memorizedVerseIds.length}
          completedDevotionalsCount={completedDevotionalIds.length}
          triviaQuestionsAnswered={quizHistory.reduce((sum, item) => sum + item.totalQuestions, 0)}
          triviaAccuracyPct={(() => {
            const totalQ = quizHistory.reduce((sum, item) => sum + item.totalQuestions, 0);
            const totalCorrect = quizHistory.reduce((sum, item) => sum + item.correctCount, 0);
            return totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0;
          })()}
          livingActionsCount={completedLivingActionIds.length}
          dailyGoals={dailyGoals}
          onUpdateDailyGoals={handleUpdateDailyGoals}
          soundMuted={soundMuted}
          initialSection={profileInitialSection}
          notificationPrefs={notificationPrefs}
          onUpdateNotificationPrefs={handleUpdateNotificationPrefs}
          onNotify={showToast}
          onUpdateProfile={handleUpdateProfile}
          onCreateSquad={handleCreateSquad}
          onJoinSquad={handleJoinSquad}
          onLeaveSquad={handleLeaveSquad}
          onSendSquadNudge={handleSendSquadNudge}
          onSignOut={handleSignOut}
        />
      )}

      {dailyInspirationOpen && (
        <DailyInspirationModal
          entry={dailyInspiration}
          completedToday={dailyInspirationDone}
          onClose={() => setDailyInspirationOpen(false)}
          onMarkComplete={handleCompleteDailyInspiration}
          onOpenMemory={() => {
            setDailyInspirationOpen(false);
            setBibleInitialSection('memory');
            setActiveTab('bible');
          }}
          onOpenPrayer={() => {
            setDailyInspirationOpen(false);
            setActiveTab('pray');
          }}
          onShare={(ref, text) => void handleShareDailyVerse(ref, text)}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0 z-50 max-w-[calc(100vw-2rem)] sm:max-w-md rounded-[20px] sm:rounded-full bg-[#171321] dark:bg-gradient-to-r dark:from-[#7815ED] dark:to-[#D62BEA] px-5 py-2.5 text-xs sm:text-sm font-bold text-white text-center sm:text-left leading-snug shadow-[0_14px_30px_-10px_rgba(75,22,141,0.5)]"
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}
