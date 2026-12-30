import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  FileCheck2,
  HardDrive,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  buildNonDestructiveMigrationManifest,
  HOLY_VIBE_LOCAL_STORAGE_MAP,
  verifyMigrationManifestChecksum,
} from '../lib/cloudMigration';
import type { MigrationManifest } from '../types/cloudBackend';

interface BackupIntegrityPanelProps {
  onNotify?: (msg: string) => void;
}

interface ServerBackupStatus {
  hasBackup: boolean;
  updatedAt?: string;
  checksum?: string;
  keyCount?: number;
  sizeBytes?: number;
}

interface VerificationState {
  sourceLabel: string;
  valid: boolean;
  message: string;
  manifest: MigrationManifest | null;
  recordTotal: number;
}

const KNOWN_KEY_SET = new Set(HOLY_VIBE_LOCAL_STORAGE_MAP.map((entry) => entry.key));

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatTimestamp(iso?: string): string {
  if (!iso) return 'Not yet saved';
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

function friendlyKeyLabel(key: string): string {
  return key
    .replace(/^holy_vibe_/, '')
    .replace(/_v1$/, '')
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function isValidManifestShape(value: unknown): value is MigrationManifest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const candidate = value as Partial<MigrationManifest>;
  return (
    typeof candidate.checksum === 'string' &&
    typeof candidate.schemaVersion === 'number' &&
    typeof candidate.snapshot === 'object' &&
    candidate.snapshot !== null &&
    !Array.isArray(candidate.snapshot)
  );
}

function countSnapshotRecords(snapshot: Record<string, unknown>): number {
  let total = 0;
  for (const val of Object.values(snapshot)) {
    if (Array.isArray(val)) {
      total += val.length;
    } else if (val && typeof val === 'object') {
      total += Object.keys(val as Record<string, unknown>).length;
    } else if (val !== null && val !== undefined && val !== '') {
      total += 1;
    }
  }
  return total;
}

export function BackupIntegrityPanel({ onNotify }: BackupIntegrityPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [scanNonce, setScanNonce] = useState(0);
  const [serverStatus, setServerStatus] = useState<ServerBackupStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [pullingServer, setPullingServer] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [verification, setVerification] = useState<VerificationState | null>(null);
  const [restoredCount, setRestoredCount] = useState<number | null>(null);

  const liveManifest = useMemo(
    () => buildNonDestructiveMigrationManifest(),
    // Recompute whenever user explicitly refreshes or restores
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scanNonce]
  );

  const liveRecordCount = useMemo(
    () => liveManifest.keys.reduce((sum, entry) => sum + entry.recordCount, 0),
    [liveManifest]
  );

  const activeKeyItems = useMemo(
    () => liveManifest.keys.filter((entry) => entry.present),
    [liveManifest]
  );

  const liveIntegrityValid = useMemo(
    () => verifyMigrationManifestChecksum(liveManifest),
    [liveManifest]
  );

  const refreshServerStatus = useCallback(async () => {
    setStatusLoading(true);
    setServerError(null);
    try {
      const response = await fetch('/api/backup/status', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error('Could not reach the automatic backup service.');
      }
      const data = (await response.json()) as {
        ok?: boolean;
        hasBackup?: boolean;
        updatedAt?: string;
        checksum?: string;
        keyCount?: number;
        sizeBytes?: number;
      };
      setServerStatus({
        hasBackup: Boolean(data.hasBackup),
        updatedAt: data.updatedAt,
        checksum: data.checksum,
        keyCount: data.keyCount,
        sizeBytes: data.sizeBytes,
      });
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : 'Unable to check saved server copy right now.'
      );
      setServerStatus(null);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshServerStatus();
  }, [refreshServerStatus]);

  const handleDownloadBackup = () => {
    const fresh = buildNonDestructiveMigrationManifest();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `holyvibe-backup-${dateStamp}.json`;
    const blob = new Blob([JSON.stringify(fresh, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    setScanNonce((n) => n + 1);
    onNotify?.(`Downloaded verified backup (${filename}).`);
  };

  const handleSaveToServer = async () => {
    setSyncing(true);
    setServerError(null);
    try {
      const fresh = buildNonDestructiveMigrationManifest();
      const response = await fetch('/api/backup/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manifest: fresh }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        updatedAt?: string;
        checksum?: string;
        keyCount?: number;
        sizeBytes?: number;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Could not save your server backup copy.');
      }
      setServerStatus({
        hasBackup: true,
        updatedAt: data.updatedAt,
        checksum: data.checksum,
        keyCount: data.keyCount,
        sizeBytes: data.sizeBytes,
      });
      setScanNonce((n) => n + 1);
      onNotify?.('Progress snapshot safely synced to your automatic server backup.');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to save server backup right now.';
      setServerError(message);
      onNotify?.(message);
    } finally {
      setSyncing(false);
    }
  };

  const handlePullServerCopy = async () => {
    setPullingServer(true);
    setServerError(null);
    setRestoredCount(null);
    try {
      const response = await fetch('/api/backup/latest', { cache: 'no-store' });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        manifest?: unknown;
      };
      if (!response.ok || !data.ok || !isValidManifestShape(data.manifest)) {
        throw new Error(data.error || 'No valid server backup found yet.');
      }
      const valid = verifyMigrationManifestChecksum(data.manifest);
      const recordTotal = countSnapshotRecords(data.manifest.snapshot);
      setVerification({
        sourceLabel: 'Latest Automatic Server Copy',
        valid,
        message: valid
          ? 'Integrity check passed! Every saved item matches its verification seal.'
          : 'This server copy failed its integrity check and cannot be restored safely.',
        manifest: valid ? data.manifest : null,
        recordTotal,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not load the latest server copy.';
      setServerError(message);
    } finally {
      setPullingServer(false);
    }
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setRestoredCount(null);

    try {
      const rawText = await file.text();
      const parsed: unknown = JSON.parse(rawText);
      if (!isValidManifestShape(parsed)) {
        setVerification({
          sourceLabel: file.name,
          valid: false,
          message: 'This file is not a recognized HolyVibe backup file.',
          manifest: null,
          recordTotal: 0,
        });
        return;
      }
      const valid = verifyMigrationManifestChecksum(parsed);
      const recordTotal = countSnapshotRecords(parsed.snapshot);
      setVerification({
        sourceLabel: file.name,
        valid,
        message: valid
          ? 'Integrity check passed! The backup is intact and safe to restore.'
          : 'Checksum mismatch — this file appears edited or incomplete.',
        manifest: valid ? parsed : null,
        recordTotal,
      });
    } catch {
      setVerification({
        sourceLabel: file.name,
        valid: false,
        message: 'Could not read JSON from this file. Please choose an unmodified .json backup.',
        manifest: null,
        recordTotal: 0,
      });
    }
  };

  const handleConfirmRestore = () => {
    if (!verification?.valid || !verification.manifest) return;
    let applied = 0;
    for (const [key, value] of Object.entries(verification.manifest.snapshot)) {
      if (!KNOWN_KEY_SET.has(key)) continue;
      if (typeof value === 'string') {
        window.localStorage.setItem(key, value);
      } else {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
      applied += 1;
    }
    setRestoredCount(applied);
    setScanNonce((n) => n + 1);
    onNotify?.(`Restored ${applied} saved sections. Reload to see every updated view.`);
  };

  return (
    <div className="space-y-5">
      {/* Live Overview & Integrity Seal */}
      <section className="rounded-[28px] hv-card p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              Automatic Protection &amp; Local Backups
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
              Your Study &amp; Prayer Data Vault
            </h2>
            <p className="text-xs sm:text-sm text-[#777180] dark:text-[#B8ADC9]">
              Zero extra sign-in required. Export a portable backup anytime, verify any file&apos;s integrity, or sync a copy directly to HolyVibe&apos;s built-in server vault.
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-2 rounded-[18px] border px-3.5 py-2 text-xs font-bold shrink-0 self-start ${
              liveIntegrityValid
                ? 'border-[#10B981]/35 bg-[#E8FBF3] dark:bg-[#10B981]/15 text-[#0F8A61] dark:text-[#6EE7B7]'
                : 'border-[#F97316]/35 bg-[#FFF1E6] dark:bg-[#F97316]/15 text-[#C2410C] dark:text-[#FDBA74]'
            }`}
          >
            {liveIntegrityValid ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0" />
            )}
            <span>{liveIntegrityValid ? 'Integrity Verified' : 'Needs Check'}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-[20px] bg-[#FAF5FF] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/8 p-3.5">
            <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Saved Sections</p>
            <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#171321] dark:text-white">
              {liveManifest.keysWithData}
            </p>
          </div>
          <div className="rounded-[20px] bg-[#FFF5FA] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/8 p-3.5">
            <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Total Records</p>
            <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#7515E8] dark:text-[#C79BFF]">
              {liveRecordCount}
            </p>
          </div>
          <div className="rounded-[20px] bg-[#FFF3EB] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/8 p-3.5">
            <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Backup Size</p>
            <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#FF8A32]">
              {formatBytes(liveManifest.totalBytes)}
            </p>
          </div>
          <div className="rounded-[20px] bg-[#E8FBF3] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/8 p-3.5">
            <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Seal Check</p>
            <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold truncate text-[#0F8A61] dark:text-[#6EE7B7]">
              {liveManifest.checksum}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="hv-gradient-cta min-h-[48px] rounded-full px-5 py-3 text-sm font-extrabold text-white inline-flex items-center justify-center gap-2 transition-all hover:opacity-95 active:scale-[0.98] cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Download Backup (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="hv-pill-secondary min-h-[48px] rounded-full px-5 py-3 text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Upload className="h-4 w-4 shrink-0" />
            <span>Verify &amp; Restore a File</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelected}
            className="hidden"
            aria-label="Choose a HolyVibe backup JSON file"
          />
        </div>
      </section>

      {/* Automatic Built-in Server Backup (No Firebase Needed) */}
      <section className="rounded-[28px] hv-card p-5 sm:p-7 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h3 className="font-display text-lg font-extrabold text-[#171321] dark:text-white inline-flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-[#7515E8] dark:text-[#C79BFF] shrink-0" />
              <span>Automatic Server Vault</span>
            </h3>
            <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
              Keeps a verified snapshot automatically on HolyVibe&apos;s server without needing any external database setup.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshServerStatus()}
            className="min-h-[44px] min-w-[44px] rounded-full border border-[#EEE5F2] dark:border-white/10 inline-flex items-center justify-center text-[#7515E8] dark:text-[#C79BFF] hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Refresh server backup status"
          >
            <RefreshCw className={`h-4 w-4 ${statusLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="rounded-[20px] border border-[#EEE5F2] dark:border-white/10 bg-[#FFF9F6] dark:bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-bold text-[#171321] dark:text-white">
              {statusLoading
                ? 'Checking server vault…'
                : serverStatus?.hasBackup
                ? `Last synced ${formatTimestamp(serverStatus.updatedAt)}`
                : 'No server copy saved yet'}
            </p>
            <p className="text-[#777180] dark:text-[#B8ADC9]">
              {serverError
                ? serverError
                : serverStatus?.hasBackup
                ? `${serverStatus.keyCount ?? 0} ${(serverStatus.keyCount ?? 0) === 1 ? 'section' : 'sections'} · ${formatBytes(serverStatus.sizeBytes ?? 0)} · ${serverStatus.checksum}`
                : 'Tap Save Copy Now to store your first verified snapshot automatically.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleSaveToServer()}
              disabled={syncing}
              className="min-h-[44px] rounded-full bg-gradient-to-r from-[#7515E8] to-[#D62BEA] px-4 py-2 text-xs font-extrabold text-white inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{syncing ? 'Syncing…' : 'Save Copy Now'}</span>
            </button>
            {serverStatus?.hasBackup && (
              <button
                type="button"
                onClick={() => void handlePullServerCopy()}
                disabled={pullingServer}
                className="min-h-[44px] rounded-full border border-[#E6D7F3] dark:border-white/15 px-4 py-2 text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] hover:bg-[#F5EEFF] dark:hover:bg-white/10 inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{pullingServer ? 'Checking…' : 'Restore Latest'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Verification & Restore Result Card */}
      {verification && (
        <section
          className={`rounded-[26px] border p-5 sm:p-6 space-y-4 ${
            verification.valid
              ? 'border-[#10B981]/40 bg-[#E8FBF3] dark:bg-[#10B981]/12'
              : 'border-[#F97316]/40 bg-[#FFF1E6] dark:bg-[#F97316]/12'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {verification.valid ? (
                <FileCheck2 className="h-5 w-5 text-[#10B981] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-[#F97316] shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
                  {verification.sourceLabel}
                </p>
                <p className="mt-0.5 text-xs text-[#3C334B] dark:text-[#E4D9F2]">
                  {verification.message}
                </p>
                {verification.valid && verification.manifest && (
                  <p className="mt-1 text-[11px] font-semibold text-[#0F8A61] dark:text-[#6EE7B7]">
                    {Object.keys(verification.manifest.snapshot).length} sections · {verification.recordTotal} records · {verification.manifest.checksum}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setVerification(null);
                setRestoredCount(null);
              }}
              className="text-xs font-bold text-[#6A5A7E] dark:text-[#C8BEDA] hover:underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>

          {verification.valid && verification.manifest && restoredCount === null && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="min-h-[44px] rounded-full bg-[#10B981] hover:bg-[#059669] px-5 py-2 text-xs font-extrabold text-white transition-colors cursor-pointer"
              >
                Restore This Verified Backup
              </button>
              <span className="text-[11px] text-[#3C334B] dark:text-[#E4D9F2]">
                Only updates HolyVibe data sections included in this backup.
              </span>
            </div>
          )}

          {restoredCount !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-white/80 dark:bg-black/25 p-3.5">
              <p className="text-xs font-bold text-[#0F8A61] dark:text-[#6EE7B7]">
                Restored {restoredCount} sections safely. Refresh to apply everywhere.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] rounded-full hv-gradient-cta px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
              >
                Reload App
              </button>
            </div>
          )}
        </section>
      )}

      {/* Breakdown of Saved Sections */}
      <section className="rounded-[28px] hv-card p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-extrabold text-[#171321] dark:text-white">
            Included in Your Next Backup
          </h3>
          <span className="text-xs font-semibold tabular-nums text-[#777180] dark:text-[#B8ADC9]">
            {activeKeyItems.length} of {liveManifest.totalKeysScanned} active
          </span>
        </div>

        {activeKeyItems.length === 0 ? (
          <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
            No saved records found yet. Explore a devotional, prayer, or trivia round and refresh to see them here.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {activeKeyItems.map((item) => (
              <div
                key={item.key}
                className="rounded-[16px] border border-[#EEE5F2] dark:border-white/8 bg-[#FFF9F6] dark:bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-bold text-[#171321] dark:text-white truncate">
                  {friendlyKeyLabel(item.key)}
                </span>
                <span className="text-[11px] font-semibold tabular-nums text-[#777180] dark:text-[#B8ADC9] shrink-0">
                  {item.recordCount} · {formatBytes(item.sizeBytes)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
