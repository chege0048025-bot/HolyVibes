# HolyVibe Firebase Connection Guide (Beginner-Friendly)

Everything for HolyVibe's backend is now **prepared locally** inside this project. No existing data was deleted, Guest Mode still works 100%, and **no paid billing has been enabled**.

## What Is Ready Now
- **Full Database Blueprint (`firebase-blueprint.json`):** Maps all 35 Firestore paths — public Bible content (10,000+ ready question bank, stories, characters, books, timeline, atlas, devotionals, prayer guides, memory verses, learning plans, challenges, achievements), admin RBAC/audit logs, all 11 private user learning subcollections, and multiplayer/community rooms.
- **Database Security Rules (`firestore.rules`):** Protects private user records, locks drafts away from guests, allows public read only on `published` Bible content, and blocks self-assigned admins.
- **Media Storage Rules (`storage.rules`):** Protects images (≤ 5 MB, no SVG) and audio (≤ 20 MB) under `/holy-vibe/...`.
- **Search & Filter Indexes (`firestore.indexes.json`):** Keeps queries fast and cheap as the question bank grows to 10,000+.
- **Safe Cloud Services (`src/lib/`):** Config status detector, paginated reader with Guest Mode fallback, non-destructive migration planner, bulk importer (≤ 400 docs/batch), CMS workflow helpers, auth readiness merge planner, and PII-safe monitoring.

## Simple Steps When Your Firebase Access Is Ready
1. **Create or pick a free Firebase project:**
   - Go to [console.firebase.google.com](https://console.firebase.google.com) using a Google account that is allowed to create projects (a personal Gmail account works best if a university account is restricted).
   - Click **Add project** (keep it on the **free Spark plan**).
   - Copy its **Project ID** (looks like `my-holyvibe-app-123`).
2. **Tell AI Studio to connect it:**
   - Paste your Project ID in chat and ask me to connect Firebase.
   - Approve the free-tier Firebase confirmation window if prompted.
3. **What I will do automatically after connection:**
   - Wire HolyVibe to your real database (no manual coding for you).
   - Deploy `firestore.rules` and `firestore.indexes.json`.
   - Run a **dry-run migration check** first so you can review exact counts before any records are written.
   - Import the verified 194-question starter bank and stories in small, safe batches while preserving every local record.
4. **Optional steps later (only when you are ready):**
   - Enable **Google** and **Email/Password** sign-in inside Firebase Console → Authentication → Sign-in method.
   - Enable **Cloud Storage** if you want to upload custom story illustrations and devotional audio (confirm first if your Firebase plan prompts for billing).
   - Add your own Firebase user UID to `/admins/{yourUid}` with `{ "uid": "<yourUid>", "role": "super_admin" }` to unlock full CMS editing.
