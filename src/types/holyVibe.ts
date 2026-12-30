export type StudentTier = 'explorer' | 'trailblazer' | 'scholar';

export type MoodType = 'grateful' | 'anxious' | 'seeking_wisdom' | 'joyful';

export type NavTab = 'home' | 'arena' | 'bible' | 'pray' | 'profile';

export type PrayerCategory =
  | 'Exams'
  | 'Family'
  | 'Faith'
  | 'Healing'
  | 'Guidance';

export interface DailyRhythm {
  read: boolean;
  pray: boolean;
  play: boolean;
}

export type AuthMode = 'google' | 'email' | 'guest';

export interface NotificationReminderItem {
  id: 'bible' | 'prayer' | 'trivia' | 'memory' | 'challenge';
  label: string;
  description: string;
  enabled: boolean;
  time: string; // HH:MM 24h
}

export interface NotificationPreferences {
  reminders: NotificationReminderItem[];
  timezone: string;
  lastSentByDate?: Record<string, string>; // reminderId -> YYYY-MM-DD
}

export type QuizDifficultyLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface QuizAttempt {
  id: string;
  sessionId: string;
  topic: string;
  difficulty: QuizDifficultyLevel;
  timed: boolean;
  totalQuestions: number;
  correctCount: number;
  accuracyPct: number;
  bestStreak: number;
  earnedXp: number;
  earnedTalents: number;
  completedAt: string;
  mode: 'solo' | 'daily' | 'multiplayer';
}

export interface DevotionalJournalEntry {
  devotionalId: string;
  text: string;
  updatedAt: string;
}

export interface MemoryReviewRecord {
  verseId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewIso: string;
  lastReviewedIso: string;
  correctCount: number;
  attemptCount: number;
}

export interface PrayerReflectionEntry {
  id: string;
  focusLabel: string;
  text: string;
  createdAt: string;
}

export interface DailyGoalsConfig {
  storiesPerDay: number;
  devotionalsPerDay: number;
  versesPerDay: number;
  prayersPerDay: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  avatarEmoji: string;
  tier: StudentTier;
  xp: number;
  talents: number;
  streakCount: number;
  weeklyStreak?: number;
  completedBooks: string[];
  completedQuests?: string[];
  completedChapters?: string[];
  savedStories?: string[];
  memorizedVerses?: string[];
  dailyRhythm: DailyRhythm;
  dailyRhythmDate: string;
  darkMode: boolean;
  soundMuted?: boolean;
  prayersOffered?: number;
  answeredPrayersCount?: number;
  duelWins?: number;
  squadCode?: string | null;
  weeklyXp?: number;
  streakFreezeCount?: number;
  activeMultiplierUntil?: string | null;
  claimedQuestIdsByDate?: Record<string, string[]>;
  lastActiveDate?: string;
  onboarded: boolean;
  authMode: AuthMode;
  createdAt?: string;
  updatedAt?: string;
}

export interface TierMeta {
  id: StudentTier;
  name: string;
  audience: string;
  translation: string;
  subtitle: string;
  description: string;
  imagePath: string;
  accentHex: string;
  features: string[];
}

export interface MoodVerse {
  mood: MoodType;
  label: string;
  shortNote: string;
  reference: string;
  texts: Record<StudentTier, string>;
  reflection: Record<StudentTier, string>;
}

export interface BibleBookNode {
  id: string;
  title: string;
  testament: 'Old' | 'New';
  chapters: number;
  theme: string;
  keyRef: string;
  verses: Record<StudentTier, string>;
  insight: Record<StudentTier, string>;
  xpReward: number;
}

export interface TriviaQuestion {
  id: string;
  tier: StudentTier;
  reference: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  xpReward: number;
  talentReward: number;
}

export interface ArenaQuestion {
  id: string;
  topic: string;
  tier: StudentTier;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  scriptureRef: string;
  explanation: string;
  xpReward: number;
  talentReward: number;
}

export type PowerUpType = 'wisdom_scroll' | 'shield_of_faith' | 'double_talents';

export interface QuestRegion {
  id: string;
  order: number;
  title: string;
  topic: string;
  subtitle: string;
  testament: 'Old' | 'New';
  xpBonus: number;
  talentBonus: number;
}

export interface TriviaSessionSummary {
  topic: string;
  questRegionId?: string;
  totalQuestions: number;
  correctCount: number;
  bestStreak: number;
  earnedXp: number;
  earnedTalents: number;
  source: 'gemini' | 'fallback';
  unlockedNextRegionTitle?: string;
  rhythmBonusEarned?: boolean;
}

export interface PrayerRequest {
  id: string;
  authorUid: string;
  authorName: string;
  isAnonymous?: boolean;
  tier?: StudentTier;
  category: PrayerCategory;
  text: string;
  amenCount: number;
  prayedCount?: number;
  prayedBy?: string[];
  createdAt: string;
  hasPrayed?: boolean;
}

export interface PersonalPrayer {
  id: string;
  uid: string;
  text: string;
  category: PrayerCategory;
  status: 'praying' | 'answered';
  createdAt: string;
  answeredAt?: string | null;
  testimonyNote?: string;
}

export interface SquadMemberInfo {
  uid: string;
  displayName: string;
  avatarEmoji: string;
  tier: StudentTier;
  weeklyXp: number;
  streakCount: number;
  lastNudgedAt?: string | null;
}

export interface Squad {
  code: string;
  name: string;
  createdByUid: string;
  createdAt: string;
  lastNudgeBy?: string | null;
  lastNudgeMessage?: string | null;
  lastNudgeAt?: string | null;
  members: SquadMemberInfo[];
}

export interface SquadMember {
  id: string;
  name: string;
  tier: StudentTier;
  xp: number;
  weeklyXp?: number;
  streak: number;
  avatarBadge: string;
  isCurrentUser?: boolean;
}

export interface AvatarOption {
  id: string;
  label: string;
  symbol: string;
  bgClass: string;
  textClass: string;
}

export type RoomMode = 'duel' | 'group';

export type RoomDifficulty = 'explorer' | 'trailblazer' | 'scholar' | 'adaptive';

export type RoomSpeed = 10 | 20 | 30;

export type RoomStatus = 'waiting' | 'playing' | 'finished';

export type BattlePhase = 'waiting' | 'countdown' | 'question' | 'reveal' | 'finished';

export type RoomEmoji = '🙏' | '🔥' | '⚔️' | '👋';

export interface RoomConfig {
  mode: RoomMode;
  topic: string;
  difficulty: RoomDifficulty;
  questionCount: 5 | 10 | 15;
  timePerQuestion: RoomSpeed;
}

export interface RoomPlayer {
  uid: string;
  displayName: string;
  avatarEmoji: string;
  tier: StudentTier;
  ready: boolean;
  isHost: boolean;
  isBot?: boolean;
  lastEmoji?: RoomEmoji | null;
  lastEmojiAt?: number;
  joinedAt: string;
  // Live Battle tracking fields
  score: number;
  correctCount: number;
  answeredCount: number;
  totalAnswerMs: number;
  lastAnsweredIndex: number;
  lastAnswerChoice: number | null;
  lastAnswerCorrect: boolean | null;
  lastAnswerMs: number | null;
  lastPointsAwarded: number;
  currentStreak: number;
  bestStreak: number;
}

export interface MultiplayerRoom {
  roomCode: string;
  matchId: string;
  hostUid: string;
  mode: RoomMode;
  maxPlayers: number;
  topic: string;
  difficulty: RoomDifficulty;
  questionCount: 5 | 10 | 15;
  timePerQuestion: RoomSpeed;
  status: RoomStatus;
  battlePhase: BattlePhase;
  currentQuestionIndex: number;
  phaseStartedAt: number;
  phaseEndsAt: number;
  fastestPlayerUid?: string | null;
  fastestPlayerName?: string | null;
  fastestAnswerMs?: number | null;
  questionSource: 'gemini' | 'fallback';
  questions: ArenaQuestion[];
  players: RoomPlayer[];
  createdAt: string;
  updatedAt: string;
  syncTransport: 'firestore' | 'server-sse';
}

export interface MatchmakingStatus {
  status: 'searching' | 'matched' | 'idle';
  joinedAt?: number;
  elapsedSeconds: number;
  room?: MultiplayerRoom;
}
