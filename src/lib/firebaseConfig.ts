export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId: string;
}

export interface CloudBackendStatus {
  connected: boolean;
  mode: 'cloud' | 'local-guest';
  projectId: string | null;
  databaseId: string;
  storageConfigured: boolean;
  missingFields: string[];
  message: string;
}

/**
 * Expected shape of `firebase-applet-config.json` once AI Studio provisions Firebase.
 * Never populate this with placeholder or fake values.
 */
export const EXPECTED_APPLET_CONFIG_KEYS = [
  'apiKey',
  'authDomain',
  'projectId',
  'storageBucket',
  'messagingSenderId',
  'appId',
  'firestoreDatabaseId',
] as const;

export function readFirebaseClientConfig(): FirebaseClientConfig {
  const env = (typeof import.meta !== 'undefined' && import.meta.env) || ({} as Record<string, string | undefined>);
  return {
    apiKey: String(env.VITE_FIREBASE_API_KEY || '').trim(),
    authDomain: String(env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
    projectId: String(env.VITE_FIREBASE_PROJECT_ID || '').trim(),
    storageBucket: String(env.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
    messagingSenderId: String(env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
    appId: String(env.VITE_FIREBASE_APP_ID || '').trim(),
    firestoreDatabaseId: String(env.VITE_FIREBASE_DATABASE_ID || '(default)').trim() || '(default)',
  };
}

export function getCloudBackendStatus(config: FirebaseClientConfig = readFirebaseClientConfig()): CloudBackendStatus {
  const missingFields: string[] = [];
  if (!config.apiKey) missingFields.push('VITE_FIREBASE_API_KEY');
  if (!config.projectId) missingFields.push('VITE_FIREBASE_PROJECT_ID');
  if (!config.appId) missingFields.push('VITE_FIREBASE_APP_ID');

  const connected = missingFields.length === 0;
  return {
    connected,
    mode: connected ? 'cloud' : 'local-guest',
    projectId: connected ? config.projectId : null,
    databaseId: config.firestoreDatabaseId,
    storageConfigured: Boolean(config.storageBucket),
    missingFields,
    message: connected
      ? `Firebase configuration detected for project "${config.projectId}".`
      : 'Firebase is not yet connected. HolyVibe is running safely in local Guest Mode.',
  };
}

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return /quota exceeded|resource[-_ ]exhausted/i.test(msg);
}
