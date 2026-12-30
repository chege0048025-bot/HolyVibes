import type { BankQuestion } from './questionBank';

export type ContentPublishStatus = 'draft' | 'in_review' | 'published' | 'archived';

export type AdminRole = 'super_admin' | 'editor' | 'moderator';

export type MediaFolder =
  | 'bible-stories'
  | 'bible-characters'
  | 'bible-books'
  | 'devotionals'
  | 'prayer'
  | 'achievements'
  | 'scripture-cards'
  | 'audio';

export type CloudCollectionName =
  | 'bibleQuestions'
  | 'questionCategories'
  | 'bibleStories'
  | 'bibleCharacters'
  | 'bibleBooks'
  | 'bibleEvents'
  | 'biblicalLocations'
  | 'devotionals'
  | 'prayerGuides'
  | 'scriptureMemory'
  | 'learningPlans'
  | 'challenges'
  | 'achievements'
  | 'applicationConfig'
  | 'mediaAssets'
  | 'admins'
  | 'adminAuditLogs';

export interface CloudBibleQuestion extends BankQuestion {
  categorySlug: string;
  normalizedQuestion: string;
  status: ContentPublishStatus;
  version: number;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface QuestionCategoryDoc {
  id: string;
  name: string;
  group:
    | 'Old Testament'
    | 'New Testament'
    | 'Characters, History & Geography'
    | 'Christian Living & Formation';
  order: number;
  questionCount: number;
  status: Exclude<ContentPublishStatus, 'in_review'>;
}

export interface CloudStoryDoc {
  id: string;
  testament: 'Old' | 'New';
  order: number;
  title: string;
  reference: string;
  readingMinutes: number;
  intro: string;
  coverImageAssetId?: string;
  coverImageUrl?: string;
  coverGradient: string;
  accentColor: string;
  motif: string;
  animationVariant: string;
  narrative: string[];
  creativeNote: string;
  characters: string[];
  relatedCharacterIds?: string[];
  lessons: string[];
  keyVerses: { reference: string; text: string }[];
  reflectionQuestions: string[];
  triviaTopic: string;
  status: ContentPublishStatus;
  version: number;
  updatedAt?: string;
}

export interface CloudMediaAsset {
  id: string;
  storagePath: string;
  folder: MediaFolder;
  contentType: string;
  sizeBytes: number;
  altText?: string;
  uploadedBy?: string;
  status: Exclude<ContentPublishStatus, 'in_review'>;
  createdAt: string;
}

export interface AdminRoleDoc {
  uid: string;
  role: AdminRole;
  grantedAt: string;
  grantedBy?: string;
}

export type AuditAction =
  | 'create'
  | 'update'
  | 'publish'
  | 'archive'
  | 'delete'
  | 'bulk_import'
  | 'moderation';

export interface AdminAuditLogEntry {
  id: string;
  actorUid: string;
  action: AuditAction;
  targetCollection: CloudCollectionName;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface ApplicationConfigDoc {
  id: string;
  schemaVersion: number;
  contentVersion: string;
  minSupportedClient: string;
  featureFlags: Record<string, boolean>;
  maintenanceMode: boolean;
  status: 'published';
  updatedAt: string;
}

export interface PaginatedResult<T> {
  items: T[];
  hasMore: boolean;
  nextCursorId: string | null;
  source: 'firestore' | 'local_fallback';
}

export interface BulkImportBatch<T> {
  batchIndex: number;
  collection: CloudCollectionName;
  operations: Array<{ id: string; data: T }>;
  estimatedBytes: number;
}

export interface BulkImportPlan<T> {
  collection: CloudCollectionName;
  totalInput: number;
  acceptedCount: number;
  rejectedCount: number;
  duplicateCount: number;
  batches: BulkImportBatch<T>[];
  rejected: Array<{ index: number; preview: string; reasons: string[] }>;
  duplicates: Array<{ index: number; preview: string; matchedId: string; similarity: number }>;
}

export interface LocalStorageKeyAudit {
  key: string;
  targetPath: string;
  present: boolean;
  recordCount: number;
  sizeBytes: number;
}

export interface MigrationManifest {
  generatedAt: string;
  schemaVersion: number;
  cloudConnected: boolean;
  dryRun: true;
  totalKeysScanned: number;
  keysWithData: number;
  totalBytes: number;
  keys: LocalStorageKeyAudit[];
  snapshot: Record<string, unknown>;
  checksum: string;
  warnings: string[];
}

export interface CloudDiagnosticEvent {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  category: 'firestore' | 'storage' | 'auth' | 'import' | 'migration' | 'cms';
  operation: string;
  path?: string;
  message: string;
  latencyMs?: number;
}

export interface CloudUsageSnapshot {
  reads: number;
  writes: number;
  deletes: number;
  errors: number;
  quotaWarnings: number;
  lastUpdated: string;
}
