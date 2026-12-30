# HolyVibe Backup & Recovery Procedures

> Status: **Ready for use once Firebase is connected.**  
> No paid backup service has been enabled.

## 1. Free-Tier Local Backups (Available Immediately)
1. **User Data Snapshot:** `buildNonDestructiveMigrationManifest()` in `src/lib/cloudMigration.ts` exports all 29 HolyVibe `localStorage` keys into a single JSON snapshot with an FNV-1a integrity checksum (`verifyMigrationManifestChecksum`).
2. **Question Bank & CMS Backups:** Keep all curated Bible questions, stories, devotionals, and character profiles versioned in Git (`src/data/`). Never delete source files when importing into Firestore.
3. **Never Run Destructive Imports:** `buildQuestionBulkImportPlan()` and `buildStoryBulkImportPlan()` only plan validated, deduplicated creates/upserts in batches of ≤ 400 documents (under Firestore's 500-write batch limit).

## 2. Cloud Firestore Backups (After Firebase Is Connected)

| Option | Plan Required | Details |
| --- | --- | --- |
| Manual JSON Export via HolyVibe CMS | Free (Spark) | Export published collections periodically in small paginated reads. |
| Scheduled Managed Firestore Backups / PITR | Paid (Blaze) | **Requires your explicit approval before enabling billing.** In Firebase Console → Firestore → Backups, enable daily backups (7-day retention) or Point-in-Time Recovery. |
| `gcloud firestore export` to Cloud Storage | Paid (Blaze) | Exports full database snapshot to a dedicated Cloud Storage bucket. |

## 3. Recovery Drill Checklist
1. **Verify Checksum:** Confirm the backup JSON passes `verifyMigrationManifestChecksum(manifest)`.
2. **Restore Into Draft First:** Re-import questionable or edited content with `status: "draft"` so guests never see unreviewed content.
3. **Compare Counts:** Confirm restored document counts match the backup manifest before switching status to `published`.
4. **Never Overwrite Blindly:** Keep original `localStorage` data until cloud reads are confirmed healthy.
5. **Audit Trail Check:** Review `/adminAuditLogs` to confirm who changed what and when.
