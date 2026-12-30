import type { AuthMode, UserProfile } from '../types/holyVibe';

export interface AuthProviderReadiness {
  provider: Exclude<AuthMode, 'guest'>;
  enabledInCode: boolean;
  requiresConsoleSetup: boolean;
  setupSteps: string[];
}

export interface GuestToCloudMergePlan {
  targetUid: string;
  targetAuthMode: 'google' | 'email';
  preservedXp: number;
  preservedTalents: number;
  preservedStreakCount: number;
  mergedCompletedBooks: string[];
  mergedCompletedChapters: string[];
  mergedSavedStories: string[];
  mergedMemorizedVerses: string[];
  conflictsResolved: string[];
  mergedProfile: UserProfile;
}

/**
 * Documents the ready-to-enable future authentication providers without blocking Guest Mode.
 */
export const FUTURE_AUTH_PROVIDERS: ReadonlyArray<AuthProviderReadiness> = [
  {
    provider: 'google',
    enabledInCode: true,
    requiresConsoleSetup: true,
    setupSteps: [
      'Open Firebase Console → Authentication → Sign-in method.',
      'Enable Google sign-in and choose your support email.',
      'Add your HolyVibe app domain under Settings → Authorized domains.',
    ],
  },
  {
    provider: 'email',
    enabledInCode: true,
    requiresConsoleSetup: true,
    setupSteps: [
      'Open Firebase Console → Authentication → Sign-in method.',
      'Enable Email/Password (leave passwordless link off unless needed).',
      'Optionally customize the password reset & verification email templates.',
    ],
  },
];

/**
 * Non-destructive reconciliation between an existing local Guest profile and a future
 * signed-in cloud account. Never lowers XP, talents, streaks, or deletes completed items.
 */
export function buildGuestToCloudMergePlan(
  guestProfile: UserProfile,
  existingCloudProfile: UserProfile | null,
  signedInIdentity: {
    uid: string;
    authMode: 'google' | 'email';
    email?: string;
    displayName?: string;
    photoURL?: string;
  }
): GuestToCloudMergePlan {
  const conflictsResolved: string[] = [];
  const union = (a: string[] = [], b: string[] = [], maxLen = 200): string[] =>
    Array.from(new Set([...a, ...b])).slice(0, maxLen);

  const cloud = existingCloudProfile;
  const mergedCompletedBooks = union(cloud?.completedBooks, guestProfile.completedBooks, 66);
  const mergedCompletedChapters = union(cloud?.completedChapters, guestProfile.completedChapters, 1200);
  const mergedSavedStories = union(cloud?.savedStories, guestProfile.savedStories, 100);
  const mergedMemorizedVerses = union(cloud?.memorizedVerses, guestProfile.memorizedVerses, 200);
  const mergedCompletedQuests = union(cloud?.completedQuests, guestProfile.completedQuests, 100);

  const preservedXp = Math.max(cloud?.xp ?? 0, guestProfile.xp);
  const preservedTalents = Math.max(cloud?.talents ?? 0, guestProfile.talents);
  const preservedStreakCount = Math.max(cloud?.streakCount ?? 0, guestProfile.streakCount);

  if (cloud && cloud.xp !== guestProfile.xp) {
    conflictsResolved.push(`Kept higher XP (${preservedXp}) without discarding local progress.`);
  }
  if (cloud && cloud.streakCount !== guestProfile.streakCount) {
    conflictsResolved.push(`Kept longer streak (${preservedStreakCount} days).`);
  }

  const mergedProfile: UserProfile = {
    ...(cloud ?? guestProfile),
    uid: signedInIdentity.uid,
    authMode: signedInIdentity.authMode,
    displayName:
      (signedInIdentity.displayName || cloud?.displayName || guestProfile.displayName || 'Student').slice(0, 40),
    email: signedInIdentity.email || cloud?.email || guestProfile.email,
    photoURL: signedInIdentity.photoURL || cloud?.photoURL || guestProfile.photoURL,
    xp: preservedXp,
    talents: preservedTalents,
    streakCount: preservedStreakCount,
    weeklyStreak: Math.max(cloud?.weeklyStreak ?? 0, guestProfile.weeklyStreak ?? 0),
    weeklyXp: Math.max(cloud?.weeklyXp ?? 0, guestProfile.weeklyXp ?? 0),
    prayersOffered: Math.max(cloud?.prayersOffered ?? 0, guestProfile.prayersOffered ?? 0),
    answeredPrayersCount: Math.max(
      cloud?.answeredPrayersCount ?? 0,
      guestProfile.answeredPrayersCount ?? 0
    ),
    duelWins: Math.max(cloud?.duelWins ?? 0, guestProfile.duelWins ?? 0),
    completedBooks: mergedCompletedBooks,
    completedChapters: mergedCompletedChapters,
    completedQuests: mergedCompletedQuests,
    savedStories: mergedSavedStories,
    memorizedVerses: mergedMemorizedVerses,
    dailyRhythm: {
      read: Boolean(cloud?.dailyRhythm?.read || guestProfile.dailyRhythm?.read),
      pray: Boolean(cloud?.dailyRhythm?.pray || guestProfile.dailyRhythm?.pray),
      play: Boolean(cloud?.dailyRhythm?.play || guestProfile.dailyRhythm?.play),
    },
    onboarded: true,
    updatedAt: new Date().toISOString(),
  };

  return {
    targetUid: signedInIdentity.uid,
    targetAuthMode: signedInIdentity.authMode,
    preservedXp,
    preservedTalents,
    preservedStreakCount,
    mergedCompletedBooks,
    mergedCompletedChapters,
    mergedSavedStories,
    mergedMemorizedVerses,
    conflictsResolved,
    mergedProfile,
  };
}

export function canPerformAdminAction(
  isSignedIn: boolean,
  hasVerifiedAdminDoc: boolean,
  emailVerified: boolean
): { allowed: boolean; reason: string } {
  if (!isSignedIn) {
    return { allowed: false, reason: 'Please sign in with an administrator account first.' };
  }
  if (!emailVerified) {
    return { allowed: false, reason: 'Administrator email must be verified.' };
  }
  if (!hasVerifiedAdminDoc) {
    return { allowed: false, reason: 'This account does not have an assigned admin role in /admins.' };
  }
  return { allowed: true, reason: 'Authorized administrator session.' };
}
