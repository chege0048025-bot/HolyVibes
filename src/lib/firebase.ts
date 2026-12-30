import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  doc,
  deleteDoc,
  getDoc,
  getDocFromServer,
  getFirestore,
  setDoc,
  updateDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  addDoc,
  onSnapshot,
  arrayUnion,
  serverTimestamp,
  increment,
  type Firestore,
} from 'firebase/firestore';
import type {
  PersonalPrayer,
  PrayerCategory,
  PrayerRequest,
  Squad,
  SquadMemberInfo,
  StudentTier,
  UserProfile,
} from '../types/holyVibe';
import type { HighlightColor, HighlightRecord } from '../utils/bible';
import { getCloudBackendStatus, readFirebaseClientConfig } from './firebaseConfig';
import { recordCloudEvent } from './cloudMonitoring';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const resolvedConfig = readFirebaseClientConfig();
const cloudStatus = getCloudBackendStatus(resolvedConfig);

const firebaseConfig = {
  apiKey: resolvedConfig.apiKey,
  authDomain: resolvedConfig.authDomain,
  projectId: resolvedConfig.projectId,
  storageBucket: resolvedConfig.storageBucket,
  messagingSenderId: resolvedConfig.messagingSenderId,
  appId: resolvedConfig.appId,
};

const databaseId = resolvedConfig.firestoreDatabaseId;

export const isFirebaseConfigured = cloudStatus.connected;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app, databaseId);
}

export function getFirestoreDb(): Firestore | null {
  return db;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  recordCloudEvent({
    level: 'error',
    category: 'firestore',
    operation: operationType,
    path: path ?? undefined,
    message: errInfo.error,
  });
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    recordCloudEvent({
      level: 'info',
      category: 'firestore',
      operation: 'connection_check',
      path: 'test/connection',
      message: 'Connected to Cloud Firestore.',
    });
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    recordCloudEvent({
      level: 'warn',
      category: 'firestore',
      operation: 'connection_check',
      path: 'test/connection',
      message,
    });
    return false;
  }
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

function mapFirebaseAuthError(error: unknown, fallback: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please double-check your details or reset your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication settings.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    default:
      return error instanceof Error && error.message ? error.message : fallback;
  }
}

export async function signInWithGoogle(): Promise<{
  user: User | null;
  error?: string;
}> {
  if (!auth) {
    return {
      user: null,
      error:
        'Firebase cloud sign-in is not yet connected in this workspace. Continue as Guest to explore HolyVibe with full local progress.',
    };
  }
  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    return { user: result.user };
  } catch (error) {
    return { user: null, error: mapFirebaseAuthError(error, 'Unable to complete Google sign-in.') };
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: User | null; error?: string }> {
  if (!auth) {
    return {
      user: null,
      error:
        'Email sign-in requires Firebase credentials to be connected in this workspace. Continue as Guest to use HolyVibe locally.',
    };
  }
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { user: result.user };
  } catch (error) {
    return { user: null, error: mapFirebaseAuthError(error, 'Unable to sign in with email.') };
  }
}

export async function createAccountWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<{ user: User | null; error?: string }> {
  if (!auth) {
    return {
      user: null,
      error:
        'Account creation requires Firebase credentials to be connected in this workspace. Continue as Guest to use HolyVibe locally.',
    };
  }
  try {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanedName = displayName?.trim().slice(0, 40);
    if (cleanedName) {
      await updateFirebaseAuthProfile(result.user, { displayName: cleanedName }).catch(() => {});
    }
    return { user: result.user };
  } catch (error) {
    return { user: null, error: mapFirebaseAuthError(error, 'Unable to create your account.') };
  }
}

export async function sendPasswordReset(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  if (!auth) {
    return {
      ok: false,
      error:
        'Password reset requires Firebase credentials to be connected in this workspace.',
    };
  }
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return { ok: true };
  } catch (error) {
    return { ok: false, error: mapFirebaseAuthError(error, 'Unable to send reset email.') };
  }
}

export async function signOutFirebase(): Promise<void> {
  if (auth) {
    await signOut(auth);
  }
}

export function isCloudUser<T extends { authMode?: string }>(
  profile: T | null | undefined
): profile is T {
  return Boolean(profile && (profile.authMode === 'google' || profile.authMode === 'email'));
}

export async function fetchUserProfileFromCloud(uid: string): Promise<UserProfile | null> {
  if (!db) return null;
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as UserProfile;
    const resolvedAuthMode = data.authMode === 'email' ? 'email' : 'google';
    return { ...data, authMode: resolvedAuthMode };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfileToCloud(profile: UserProfile): Promise<void> {
  if (!db || !isCloudUser(profile)) return;
  const path = `users/${profile.uid}`;
  try {
    const payload: Record<string, unknown> = {
      uid: profile.uid,
      displayName: profile.displayName.slice(0, 40),
      avatarEmoji: profile.avatarEmoji.slice(0, 16),
      tier: profile.tier,
      xp: profile.xp,
      talents: profile.talents,
      streakCount: profile.streakCount,
      weeklyStreak: profile.weeklyStreak ?? 1,
      completedBooks: profile.completedBooks.slice(0, 66),
      completedQuests: (profile.completedQuests ?? []).slice(0, 50),
      completedChapters: (profile.completedChapters ?? []).slice(0, 200),
      savedStories: (profile.savedStories ?? []).slice(0, 50),
      memorizedVerses: (profile.memorizedVerses ?? []).slice(0, 100),
      dailyRhythm: profile.dailyRhythm,
      dailyRhythmDate: profile.dailyRhythmDate,
      darkMode: profile.darkMode,
      soundMuted: Boolean(profile.soundMuted),
      prayersOffered: profile.prayersOffered ?? 0,
      answeredPrayersCount: profile.answeredPrayersCount ?? 0,
      duelWins: profile.duelWins ?? 0,
      squadCode: profile.squadCode ?? null,
      weeklyXp: profile.weeklyXp ?? 0,
      onboarded: profile.onboarded,
      authMode: profile.authMode,
      updatedAt: serverTimestamp(),
    };
    if (profile.email) payload.email = profile.email.slice(0, 120);
    if (profile.photoURL) payload.photoURL = profile.photoURL.slice(0, 400);
    await setDoc(doc(db, 'users', profile.uid), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToGlobalPrayers(
  callback: (prayers: PrayerRequest[]) => void
): () => void {
  if (!db || !auth?.currentUser) return () => {};
  const q = query(collection(db, 'prayers'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        const count = Number(data.prayedCount ?? data.amenCount ?? 0);
        return {
          id: d.id,
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'Student'),
          isAnonymous: Boolean(data.isAnonymous),
          tier: (data.tier as StudentTier) || 'trailblazer',
          category: (data.category as PrayerCategory) || 'Faith',
          text: String(data.text || ''),
          amenCount: count,
          prayedCount: count,
          prayedBy: Array.isArray(data.prayedBy) ? (data.prayedBy as string[]) : [],
          createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        };
      });
      callback(list);
    },
    (error) => {
      console.error('Prayer wall subscription error:', error);
    }
  );
}

export async function fetchPrayersFromCloud(): Promise<PrayerRequest[]> {
  if (!db || !auth?.currentUser) return [];
  const path = 'prayers';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const count = Number(data.prayedCount ?? data.amenCount ?? 0);
      return {
        id: d.id,
        authorUid: data.authorUid,
        authorName: data.authorName,
        isAnonymous: Boolean(data.isAnonymous),
        tier: (data.tier as StudentTier) || 'trailblazer',
        category: data.category as PrayerCategory,
        text: data.text,
        amenCount: count,
        prayedCount: count,
        prayedBy: Array.isArray(data.prayedBy) ? (data.prayedBy as string[]) : [],
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addPrayerToCloud(
  authorUid: string,
  authorName: string,
  category: PrayerCategory,
  text: string,
  options?: { isAnonymous?: boolean; tier?: StudentTier }
): Promise<string | null> {
  if (!db || !auth?.currentUser) return null;
  const path = 'prayers';
  try {
    const displayAuthor = options?.isAnonymous ? 'Anonymous Student' : authorName.slice(0, 40);
    const ref = await addDoc(collection(db, path), {
      authorUid,
      authorName: displayAuthor,
      isAnonymous: Boolean(options?.isAnonymous),
      tier: options?.tier || 'trailblazer',
      category,
      text: text.slice(0, 400),
      amenCount: 0,
      prayedCount: 0,
      prayedBy: [],
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function incrementPrayerAmenInCloud(
  prayerId: string,
  uid?: string
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = `prayers/${prayerId}`;
  try {
    const updatePayload: Record<string, unknown> = {
      amenCount: increment(1),
      prayedCount: increment(1),
    };
    if (uid) {
      updatePayload.prayedBy = arrayUnion(uid);
    }
    await updateDoc(doc(db, 'prayers', prayerId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// === Personal Answered Prayer Journal (users/{uid}/prayers) ===
export async function fetchPersonalPrayersFromCloud(uid: string): Promise<PersonalPrayer[]> {
  if (!db || !auth?.currentUser) return [];
  const path = `users/${uid}/prayers`;
  try {
    const q = query(collection(db, 'users', uid, 'prayers'), orderBy('createdAt', 'desc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid,
        text: String(data.text || ''),
        category: (data.category as PrayerCategory) || 'Faith',
        status: data.status === 'answered' ? 'answered' : 'praying',
        createdAt: String(data.createdAt || new Date().toISOString()),
        answeredAt: typeof data.answeredAt === 'string' ? data.answeredAt : null,
        ...(typeof data.testimonyNote === 'string' && data.testimonyNote.trim()
          ? { testimonyNote: data.testimonyNote.trim() }
          : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePersonalPrayerToCloud(
  uid: string,
  item: PersonalPrayer
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = `users/${uid}/prayers/${item.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: item.id,
      uid,
      text: item.text.slice(0, 600),
      category: item.category,
      status: item.status,
      createdAt: item.createdAt,
      answeredAt: item.answeredAt ?? null,
    };
    if (item.testimonyNote && item.testimonyNote.trim()) {
      payload.testimonyNote = item.testimonyNote.trim().slice(0, 400);
    }
    await setDoc(doc(db, 'users', uid, 'prayers', item.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePersonalPrayerFromCloud(
  uid: string,
  prayerId: string
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = `users/${uid}/prayers/${prayerId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'prayers', prayerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === Accountability Squads (squads/{squadCode}) ===
export async function createSquadInCloud(squad: Squad): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = `squads/${squad.code}`;
  try {
    await setDoc(doc(db, 'squads', squad.code), {
      ...squad,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSquadFromCloud(squadCode: string): Promise<Squad | null> {
  if (!db || !auth?.currentUser) return null;
  const path = `squads/${squadCode}`;
  try {
    const snap = await getDoc(doc(db, 'squads', squadCode));
    if (!snap.exists()) return null;
    return snap.data() as Squad;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function joinSquadInCloud(
  squadCode: string,
  member: SquadMemberInfo
): Promise<Squad | null> {
  if (!db || !auth?.currentUser) return null;
  const path = `squads/${squadCode}`;
  try {
    const snap = await getDoc(doc(db, 'squads', squadCode));
    if (!snap.exists()) return null;
    const data = snap.data() as Squad;
    const already = data.members.some((m) => m.uid === member.uid);
    const nextMembers = already
      ? data.members.map((m) => (m.uid === member.uid ? member : m))
      : [...data.members, member].slice(0, 30);
    await updateDoc(doc(db, 'squads', squadCode), {
      members: nextMembers,
      updatedAt: serverTimestamp(),
    });
    return { ...data, members: nextMembers };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendSquadNudgeInCloud(
  squadCode: string,
  senderName: string,
  message: string
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = `squads/${squadCode}`;
  try {
    await updateDoc(doc(db, 'squads', squadCode), {
      lastNudgeBy: senderName.slice(0, 40),
      lastNudgeMessage: message.slice(0, 120),
      lastNudgeAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchHighlightsFromCloud(
  uid: string
): Promise<Record<string, HighlightRecord>> {
  if (!db || !auth?.currentUser) return {};
  const path = `users/${uid}/highlights`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'highlights'));
    const map: Record<string, HighlightRecord> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      map[d.id] = {
        id: d.id,
        book: String(data.book || ''),
        chapter: Number(data.chapter || 1),
        verseNumber: Number(data.verseNumber || 1),
        color: (data.color as HighlightColor) || 'gold',
        verseText: String(data.verseText || ''),
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      };
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHighlightToCloud(
  uid: string,
  record: HighlightRecord
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = `users/${uid}/highlights/${record.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'highlights', record.id), {
      id: record.id,
      book: record.book.slice(0, 40),
      chapter: record.chapter,
      verseNumber: record.verseNumber,
      color: record.color,
      verseText: record.verseText.slice(0, 800),
      updatedAt: record.updatedAt,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteHighlightFromCloud(
  uid: string,
  highlightId: string
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const path = `users/${uid}/highlights/${highlightId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'highlights', highlightId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
