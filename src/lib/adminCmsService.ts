import type {
  AdminAuditLogEntry,
  AdminRole,
  AuditAction,
  CloudCollectionName,
  ContentPublishStatus,
} from '../types/cloudBackend';
import { recordCloudEvent } from './cloudMonitoring';

const ALLOWED_STATUS_TRANSITIONS: Record<ContentPublishStatus, ContentPublishStatus[]> = {
  draft: ['in_review', 'published', 'archived'],
  in_review: ['draft', 'published', 'archived'],
  published: ['archived', 'in_review'],
  archived: ['draft', 'published'],
};

const ROLE_CAPABILITIES: Record<AdminRole, ReadonlyArray<AuditAction>> = {
  super_admin: ['create', 'update', 'publish', 'archive', 'delete', 'bulk_import', 'moderation'],
  editor: ['create', 'update', 'publish', 'archive', 'bulk_import'],
  moderator: ['moderation', 'archive'],
};

export function canRolePerform(role: AdminRole, action: AuditAction): boolean {
  return ROLE_CAPABILITIES[role]?.includes(action) ?? false;
}

export function canTransitionContentStatus(
  from: ContentPublishStatus,
  to: ContentPublishStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function buildAuditLogEntry(params: {
  actorUid: string;
  action: AuditAction;
  targetCollection: CloudCollectionName;
  targetId: string;
  summary: string;
}): AdminAuditLogEntry {
  const safeUid = String(params.actorUid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeTargetId = String(params.targetId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const entry: AdminAuditLogEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    actorUid: safeUid || 'unknown',
    action: params.action,
    targetCollection: params.targetCollection,
    targetId: safeTargetId || 'unknown',
    summary: String(params.summary || '').trim().slice(0, 400),
    createdAt: new Date().toISOString(),
  };

  recordCloudEvent({
    level: 'info',
    category: 'cms',
    operation: params.action,
    path: `${params.targetCollection}/${entry.targetId}`,
    message: entry.summary,
  });

  return entry;
}

export function computeContentVersionBump(currentVersion?: number): number {
  const v = typeof currentVersion === 'number' && Number.isFinite(currentVersion) ? currentVersion : 0;
  return Math.max(1, Math.floor(v) + 1);
}
