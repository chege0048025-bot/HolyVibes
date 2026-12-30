import type { MediaFolder } from '../types/cloudBackend';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB (matches storage.rules)
export const MAX_AUDIO_BYTES = 20 * 1024 * 1024; // 20 MB (matches storage.rules)

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/m4a',
  'audio/mp4',
  'audio/webm',
]);

export interface MediaValidationResult {
  valid: boolean;
  errors: string[];
  sanitizedFilename: string;
}

export function sanitizeMediaFilename(filename: string): string {
  const base = String(filename || 'asset').trim().toLowerCase();
  const safe = base
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96);
  return safe || 'asset';
}

export function buildPublicMediaStoragePath(folder: MediaFolder, filename: string): string {
  return `holy-vibe/${folder}/${sanitizeMediaFilename(filename)}`;
}

export function buildUserMediaStoragePath(userId: string, filename: string): string {
  const safeUid = String(userId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeUid) {
    throw new Error('A valid userId is required for private user media paths.');
  }
  return `holy-vibe/user-content/${safeUid}/${sanitizeMediaFilename(filename)}`;
}

export function validateMediaUpload(params: {
  folder: MediaFolder | 'user-content';
  filename: string;
  contentType: string;
  sizeBytes: number;
}): MediaValidationResult {
  const errors: string[] = [];
  const type = String(params.contentType || '').trim().toLowerCase();
  const sanitizedFilename = sanitizeMediaFilename(params.filename);
  const isAudioFolder = params.folder === 'audio';

  if (type === 'image/svg+xml' || sanitizedFilename.endsWith('.svg')) {
    errors.push('SVG uploads are blocked for security. Use JPEG, PNG, or WebP.');
  }

  if (isAudioFolder) {
    if (!ALLOWED_AUDIO_MIME_TYPES.has(type)) {
      errors.push(`Unsupported audio format "${type}". Allowed: MP3, WAV, OGG, M4A, MP4, WebM.`);
    }
    if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0 || params.sizeBytes > MAX_AUDIO_BYTES) {
      errors.push('Audio file must be between 1 byte and 20 MB.');
    }
  } else {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(type)) {
      errors.push(`Unsupported image format "${type}". Allowed: JPEG, PNG, WebP.`);
    }
    if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0 || params.sizeBytes > MAX_IMAGE_BYTES) {
      errors.push('Image file must be between 1 byte and 5 MB.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitizedFilename,
  };
}

/**
 * Planned organized folder layout matching `storage.rules` verbatim.
 */
export const CLOUD_STORAGE_FOLDERS: ReadonlyArray<{
  folder: MediaFolder | 'user-content';
  pathPrefix: string;
  kind: 'image' | 'audio';
  maxMb: number;
  writeAccess: 'admin' | 'owner';
}> = [
  { folder: 'bible-stories', pathPrefix: 'holy-vibe/bible-stories/', kind: 'image', maxMb: 5, writeAccess: 'admin' },
  { folder: 'bible-characters', pathPrefix: 'holy-vibe/bible-characters/', kind: 'image', maxMb: 5, writeAccess: 'admin' },
  { folder: 'bible-books', pathPrefix: 'holy-vibe/bible-books/', kind: 'image', maxMb: 5, writeAccess: 'admin' },
  { folder: 'devotionals', pathPrefix: 'holy-vibe/devotionals/', kind: 'image', maxMb: 5, writeAccess: 'admin' },
  { folder: 'prayer', pathPrefix: 'holy-vibe/prayer/', kind: 'image', maxMb: 5, writeAccess: 'admin' },
  { folder: 'achievements', pathPrefix: 'holy-vibe/achievements/', kind: 'image', maxMb: 5, writeAccess: 'admin' },
  { folder: 'scripture-cards', pathPrefix: 'holy-vibe/scripture-cards/', kind: 'image', maxMb: 5, writeAccess: 'admin' },
  { folder: 'audio', pathPrefix: 'holy-vibe/audio/', kind: 'audio', maxMb: 20, writeAccess: 'admin' },
  { folder: 'user-content', pathPrefix: 'holy-vibe/user-content/{uid}/', kind: 'image', maxMb: 5, writeAccess: 'owner' },
];
