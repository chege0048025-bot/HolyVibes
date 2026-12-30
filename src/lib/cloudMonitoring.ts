import type { CloudDiagnosticEvent, CloudUsageSnapshot } from '../types/cloudBackend';
import { isQuotaExceededError } from './firebaseConfig';

const MAX_DIAGNOSTIC_EVENTS = 120;

const eventsBuffer: CloudDiagnosticEvent[] = [];
const usage: CloudUsageSnapshot = {
  reads: 0,
  writes: 0,
  deletes: 0,
  errors: 0,
  quotaWarnings: 0,
  lastUpdated: new Date().toISOString(),
};

const SENSITIVE_FIELD_RE = /(password|token|secret|apikey|api_key|authorization|cookie|email)/i;

/**
 * Strips potentially sensitive fields or long tokens before storing diagnostic context locally.
 */
export function sanitizeDiagnosticMessage(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[REDACTED_KEY]')
    .replace(/eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+/g, '[REDACTED_TOKEN]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]');
  return cleaned.length > 400 ? `${cleaned.slice(0, 397)}...` : cleaned;
}

export function redactMetadata(meta: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (SENSITIVE_FIELD_RE.test(k)) {
      out[k] = '[REDACTED]';
    } else if (typeof v === 'string') {
      out[k] = sanitizeDiagnosticMessage(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function recordCloudEvent(
  event: Omit<CloudDiagnosticEvent, 'id' | 'timestamp'>
): CloudDiagnosticEvent {
  const entry: CloudDiagnosticEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    level: event.level,
    category: event.category,
    operation: event.operation,
    path: event.path,
    message: sanitizeDiagnosticMessage(event.message),
    latencyMs: event.latencyMs,
  };

  eventsBuffer.unshift(entry);
  if (eventsBuffer.length > MAX_DIAGNOSTIC_EVENTS) {
    eventsBuffer.length = MAX_DIAGNOSTIC_EVENTS;
  }

  if (entry.level === 'error') {
    usage.errors += 1;
    if (isQuotaExceededError(entry.message)) {
      usage.quotaWarnings += 1;
    }
  }
  usage.lastUpdated = entry.timestamp;
  return entry;
}

export function trackFirestoreUsage(op: 'read' | 'write' | 'delete', count = 1): void {
  const safeCount = Math.max(0, Math.round(count));
  if (op === 'read') usage.reads += safeCount;
  else if (op === 'write') usage.writes += safeCount;
  else usage.deletes += safeCount;
  usage.lastUpdated = new Date().toISOString();
}

export function getCloudUsageSnapshot(): CloudUsageSnapshot {
  return { ...usage };
}

export function getRecentDiagnosticEvents(limitCount = 40): CloudDiagnosticEvent[] {
  return eventsBuffer.slice(0, Math.max(1, Math.min(MAX_DIAGNOSTIC_EVENTS, limitCount)));
}

export function resetCloudMonitoringMetrics(): void {
  eventsBuffer.length = 0;
  usage.reads = 0;
  usage.writes = 0;
  usage.deletes = 0;
  usage.errors = 0;
  usage.quotaWarnings = 0;
  usage.lastUpdated = new Date().toISOString();
}

/**
 * Formats a plain-language alert message when Firestore daily free-tier limits are reached.
 */
export function describeQuotaState(snapshot: CloudUsageSnapshot = usage): {
  status: 'healthy' | 'caution' | 'limit';
  note: string;
} {
  // Enterprise free-tier daily caps: ~50k read units, ~40k write units.
  if (snapshot.quotaWarnings > 0) {
    return {
      status: 'limit',
      note: 'A daily free-tier database quota limit was encountered. Quotas reset daily at midnight Pacific.',
    };
  }
  if (snapshot.reads > 15000 || snapshot.writes > 10000) {
    return {
      status: 'caution',
      note: 'Session read/write activity is elevated. Review pagination and avoid unnecessary listeners.',
    };
  }
  return {
    status: 'healthy',
    note: 'Database usage is well within free-tier boundaries.',
  };
}
