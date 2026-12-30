# HolyVibe Security Specification & Threat Model

> Status: **Locally prepared — not yet deployed to Firebase.**  
> Review and test these rules in the Firebase Emulator before deploying to production.

## 1. Master Relationships & Data Invariants

| Domain | Collection Path | Source of Truth / Access Rule |
| --- | --- | --- |
| Public Bible Content | `/bibleQuestions`, `/questionCategories`, `/bibleStories`, `/bibleCharacters`, `/bibleBooks`, `/bibleEvents`, `/biblicalLocations`, `/devotionals`, `/prayerGuides`, `/scriptureMemory`, `/learningPlans`, `/challenges`, `/achievements`, `/mediaAssets` | Publicly readable **only** when `status == 'published'`. Drafts, in-review, archived records, and all writes require a trusted `/admins/{uid}` document. |
| App Config | `/applicationConfig/{id}` | Publicly readable when `status == 'published'`. Write/delete restricted strictly to `role == 'super_admin'`. |
| Admin RBAC | `/admins/{adminUid}` | Never writable by standard users. Read allowed only to self or `super_admin`. Never relies on client claims or bare email strings. |
| Audit Trail | `/adminAuditLogs/{logId}` | Append-only by verified admins (`actorUid == request.auth.uid`, `createdAt == request.time`). Updates and deletes always forbidden. |
| Private User Profile | `/users/{userId}` | Strict owner-only read/write (admin read allowed for support). `uid` is immutable. Initial creation locked to `xp == 0`, `talents == 100`, `streakCount == 1`. |
| User Learning Subcollections | `/users/{userId}/{highlights,prayers,quizHistory,bookmarks,completedStories,devotionalHistory,prayerReflections,memorisationProgress,challengeProgress,achievements,readingHistory}/*` | Strict owner-only access scoped to parent `{userId}`. `quizHistory` and unlocked `achievements` are immutable after creation. |
| Community Prayer Wall | `/prayers/{prayerId}` | Signed-in read, owner create (`amenCount == 0`, `createdAt == request.time`), prayer increment restricted to `amenCount + 1`. |
| Multiplayer & Squads | `/squads/{code}`, `/arenaRooms/{id}`, `/rooms/{code}/players/{uid}`, `/matchmaking_queue/{uid}` | Signed-in participants only. Finished rooms locked against updates (`existing().status != 'finished'`). |
| Cloud Storage | `/holy-vibe/{folder}/{file}` | Images ≤ 5 MB (`jpeg|jpg|png|webp` — SVG excluded). Audio ≤ 20 MB. Public writes require `/admins/{uid}`. `/user-content/{uid}/*` strictly owner-only. |

## 2. The "Dirty Dozen" Attack Payloads (Must All Be Denied)

1. **Unauthenticated Private Profile Read:** `GET /users/alice` with `auth == null` → `PERMISSION_DENIED`.
2. **Cross-User Profile Read:** `GET /users/bob` with `auth.uid == "alice"` → `PERMISSION_DENIED`.
3. **Self-Assigned Admin Role:** `CREATE /admins/alice` `{ uid: "alice", role: "super_admin" }` as regular user → `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile Create:** `CREATE /users/alice` with extra field `isAdmin: true` → `PERMISSION_DENIED` (`hasOnly`).
5. **Initial Economy Tampering:** `CREATE /users/alice` with `xp: 999999, talents: 999999` → `PERMISSION_DENIED`.
6. **Draft Content Leak to Guest:** `GET /bibleQuestions/q-draft-1` (`status: "draft"`) with `auth == null` → `PERMISSION_DENIED`.
7. **Unauthorized Question Creation:** `CREATE /bibleQuestions/q-evil` as non-admin signed-in user → `PERMISSION_DENIED`.
8. **Malformed Document ID Poisoning:** `CREATE /users/alice/highlights/${"a".repeat(200)}` → `PERMISSION_DENIED` (`isValidId`).
9. **Audit Log Tampering / Deletion:** `DELETE /adminAuditLogs/log-1` even as `super_admin` → `PERMISSION_DENIED`.
10. **Forged Prayer Timestamp:** `CREATE /prayers/p1` with client-supplied `createdAt: "2020-01-01"` instead of `request.time` → `PERMISSION_DENIED`.
11. **Terminal Room State Mutation:** `UPDATE /rooms/ABCD12` when `existing().status == "finished"` → `PERMISSION_DENIED`.
12. **SVG XSS Upload to Storage:** `UPLOAD /holy-vibe/user-content/alice/evil.svg` (`image/svg+xml`) → `PERMISSION_DENIED`.

## 3. Red Team Audit Notes

- **Blanket List Check:** All `allow list` rules explicitly validate `resource.data` (e.g., `resource.data.status == 'published'`, `resource.data.uid == request.auth.uid`, `resource.data.amenCount >= 0`).
- **Immutability Check:** `uid`, `authorUid`, `hostUid`, `roomCode`, `createdAt`, `adminAuditLogs`, `quizHistory`, and `achievements` are protected from tampering.
- **Email Spoofing Check:** Zero rules authorize access based solely on `request.auth.token.email`.
- **Note on Named Databases:** If you deploy to a named Firestore database instead of `(default)`, update the `firestore.exists(/databases/(default)/...)` path in `storage.rules` to match your database ID before deploying Storage rules.
