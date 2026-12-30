import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { normalizeTriviaCount, selectFallbackQuestions } from './src/utils/triviaEngine.ts';
import { findCatalogBook, isValidBookAndChapter } from './src/utils/bible.ts';
import { getPreloadedChapter } from './src/data/bibleLibrary.ts';
import { CommunityStore } from './src/server/communityStore.ts';
import {
  getCuratedGuidedOutline,
  GUIDED_PRAYER_FOCUSES,
  type GuidedPrayerFocusId,
} from './src/utils/journey.ts';
import {
  calculateBattlePoints,
  COUNTDOWN_MS,
  createInitialPlayerBattleStats,
  findFastestCorrectPlayer,
  isAllowedEmoji,
  MAX_DUEL_PLAYERS,
  MAX_GROUP_PLAYERS,
  normalizeRoomCode,
  pickUniqueRoomCode,
  resolveDifficultyToTier,
  REVEAL_MS,
  SELAH_BOT_UID,
  validateRoomConfig,
} from './src/utils/multiplayer.ts';
import type {
  ArenaQuestion,
  MultiplayerRoom,
  RoomPlayer,
  StudentTier,
} from './src/types/holyVibe.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const BACKUP_DIR = path.resolve(__dirname, 'data');
const BACKUP_FILE = path.join(BACKUP_DIR, 'holyvibe-backups.json');
const MAX_BACKUP_BYTES = 500 * 1024;

function computeBackupChecksum(input: string): string {
  // Matches src/lib/cloudMigration.ts deterministic FNV-1a 32-bit digest
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

interface StoredServerBackup {
  updatedAt: string;
  sizeBytes: number;
  checksum: string;
  keyCount: number;
  manifest: Record<string, unknown>;
}

async function readServerBackup(): Promise<StoredServerBackup | null> {
  try {
    const raw = await fs.readFile(BACKUP_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredServerBackup;
    if (!parsed || typeof parsed !== 'object' || !parsed.manifest || typeof parsed.checksum !== 'string') {
      return null;
    }
    return parsed;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') return null;
    throw err;
  }
}

async function writeServerBackupAtomic(record: StoredServerBackup): Promise<void> {
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  const tempPath = `${BACKUP_FILE}.tmp-${process.pid}-${Date.now()}`;
  const serialized = JSON.stringify(record);
  await fs.writeFile(tempPath, serialized, 'utf8');
  await fs.rename(tempPath, BACKUP_FILE);
}

// Mount backup save route before global 64kb JSON parser so larger snapshots succeed safely
app.post('/api/backup/save', express.json({ limit: '512kb' }), async (req, res) => {
  try {
    const manifest = req.body?.manifest;
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
      res.status(400).json({ ok: false, error: 'Missing backup manifest payload.' });
      return;
    }
    const { schemaVersion, checksum, snapshot } = manifest as {
      schemaVersion?: unknown;
      checksum?: unknown;
      snapshot?: unknown;
    };
    if (
      typeof schemaVersion !== 'number' ||
      typeof checksum !== 'string' ||
      !snapshot ||
      typeof snapshot !== 'object' ||
      Array.isArray(snapshot)
    ) {
      res.status(400).json({ ok: false, error: 'Backup manifest format is invalid.' });
      return;
    }
    const serializedSnapshot = JSON.stringify(snapshot);
    const sizeBytes = Buffer.byteLength(serializedSnapshot, 'utf8');
    if (sizeBytes > MAX_BACKUP_BYTES) {
      res.status(413).json({ ok: false, error: 'Backup exceeds the 500 KB snapshot limit.' });
      return;
    }
    const recomputed = computeBackupChecksum(serializedSnapshot);
    if (recomputed !== checksum) {
      res.status(422).json({
        ok: false,
        error: 'Integrity check failed. Please generate a fresh backup snapshot.',
      });
      return;
    }

    const updatedAt = new Date().toISOString();
    const keyCount = Object.keys(snapshot as Record<string, unknown>).length;
    await writeServerBackupAtomic({
      updatedAt,
      sizeBytes,
      checksum,
      keyCount,
      manifest: manifest as Record<string, unknown>,
    });

    res.json({
      ok: true,
      updatedAt,
      checksum,
      keyCount,
      sizeBytes,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save backup snapshot.';
    res.status(500).json({ ok: false, error: message });
  }
});

app.get('/api/backup/status', async (_req, res) => {
  try {
    const stored = await readServerBackup();
    if (!stored) {
      res.json({ ok: true, hasBackup: false });
      return;
    }
    res.json({
      ok: true,
      hasBackup: true,
      updatedAt: stored.updatedAt,
      checksum: stored.checksum,
      keyCount: stored.keyCount,
      sizeBytes: stored.sizeBytes,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to inspect server backup.';
    res.status(500).json({ ok: false, error: message });
  }
});

app.get('/api/backup/latest', async (_req, res) => {
  try {
    const stored = await readServerBackup();
    if (!stored) {
      res.status(404).json({ ok: false, error: 'No server backup has been saved yet.' });
      return;
    }
    res.json({
      ok: true,
      updatedAt: stored.updatedAt,
      checksum: stored.checksum,
      keyCount: stored.keyCount,
      sizeBytes: stored.sizeBytes,
      manifest: stored.manifest,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load server backup.';
    res.status(500).json({ ok: false, error: message });
  }
});

app.use(express.json({ limit: '64kb' }));

const communityStore = new CommunityStore(BACKUP_DIR);

app.get('/api/community/prayers', async (_req, res) => {
  try {
    const prayers = await communityStore.listPrayers();
    res.json({ ok: true, prayers });
  } catch (error) {
    res.status(500).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to load prayers.' });
  }
});

app.post('/api/community/prayers', async (req, res) => {
  try {
    const prayer = await communityStore.addPrayer(req.body ?? {});
    res.status(201).json({ ok: true, prayer });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to share prayer.' });
  }
});

app.post('/api/community/prayers/:id/amen', async (req, res) => {
  try {
    const prayer = await communityStore.prayAmen(String(req.params.id || ''), req.body?.uid);
    if (!prayer) {
      res.status(404).json({ ok: false, error: 'Prayer not found.' });
      return;
    }
    res.json({ ok: true, prayer });
  } catch (error) {
    res.status(500).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to update prayer.' });
  }
});

app.post('/api/community/squads', async (req, res) => {
  try {
    const { name, member } = req.body ?? {};
    const squad = await communityStore.createSquad(String(name || ''), member ?? {});
    res.status(201).json({ ok: true, squad });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to create squad.' });
  }
});

app.get('/api/community/squads/:code', async (req, res) => {
  try {
    const squad = await communityStore.getSquad(String(req.params.code || ''));
    if (!squad) {
      res.status(404).json({ ok: false, error: 'No squad found with that code.' });
      return;
    }
    res.json({ ok: true, squad });
  } catch (error) {
    res.status(500).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to load squad.' });
  }
});

app.post('/api/community/squads/:code/join', async (req, res) => {
  try {
    const squad = await communityStore.joinSquad(String(req.params.code || ''), req.body?.member ?? {});
    if (!squad) {
      res.status(404).json({ ok: false, error: 'No squad found with that code.' });
      return;
    }
    res.json({ ok: true, squad });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to join squad.' });
  }
});

app.post('/api/community/squads/:code/nudge', async (req, res) => {
  try {
    const { fromName, message } = req.body ?? {};
    const squad = await communityStore.addSquadNudge(
      String(req.params.code || ''),
      String(fromName || ''),
      String(message || '')
    );
    if (!squad) {
      res.status(404).json({ ok: false, error: 'Squad not found.' });
      return;
    }
    res.json({ ok: true, squad });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to send nudge.' });
  }
});

app.post('/api/community/squads/:code/leave', async (req, res) => {
  try {
    const ok = await communityStore.leaveSquad(String(req.params.code || ''), String(req.body?.uid || ''));
    res.json({ ok });
  } catch (error) {
    res.status(500).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to leave squad.' });
  }
});

app.get('/api/community/league', async (_req, res) => {
  try {
    const standings = await communityStore.listLeague();
    res.json({ ok: true, standings });
  } catch (error) {
    res.status(500).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to load league standings.' });
  }
});

app.post('/api/community/league/sync', async (req, res) => {
  try {
    const standings = await communityStore.syncLeagueMember(req.body?.member ?? {});
    res.json({ ok: true, standings });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : 'Unable to sync league score.' });
  }
});

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTierPromptGuidance(tier: string): string {
  switch (tier) {
    case 'explorer':
      return 'Student tier: Explorers (Primary School, ages 7-11). Use warm, joyful, simple language and reference the NIrV Bible translation.';
    case 'scholar':
      return 'Student tier: Scholars (University level). Use rigorous theological, historical, and apologetic insight and reference the ESV Bible translation.';
    case 'trailblazer':
    default:
      return 'Student tier: Trailblazers (High School, ages 12-18). Use engaging, relatable real-life application and reference the NLT Bible translation.';
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(getGeminiClient()) });
});

app.get('/.well-known/assetlinks.json', (_req, res) => {
  const packageName = (process.env.ANDROID_PACKAGE_NAME || 'com.holyvibe.app').trim();
  const rawFingerprints = (process.env.ANDROID_CERT_SHA256 || '')
    .split(',')
    .map((fp) => fp.trim())
    .filter(Boolean);

  if (rawFingerprints.length === 0) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json([]);
    return;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: packageName,
        sha256_cert_fingerprints: rawFingerprints,
      },
    },
  ]);
});

app.post('/api/bible/reflect', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets yet.',
      });
      return;
    }

    const { bookTitle, reference, verseText, tier, question } = req.body ?? {};
    const safeBook = String(bookTitle || '').slice(0, 60);
    const safeRef = String(reference || '').slice(0, 60);
    const safeVerse = String(verseText || '').slice(0, 600);
    const safeQuestion = String(question || '').slice(0, 300);

    const prompt = safeQuestion
      ? `A student is reading ${safeBook} (${safeRef}): "${safeVerse}". Their question is: "${safeQuestion}". Give a concise, biblically accurate answer in 3-4 short sentences.`
      : `Explain ${safeBook} (${safeRef}): "${safeVerse}" with brief historical context and one practical takeaway for a student today in 3-4 short sentences.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: `You are Holy Vibe's reverent, encouraging Bible study companion. Stay faithful to historic Christian Scripture, avoid preaching walls of text, and keep responses crisp and uplifting. ${getTierPromptGuidance(String(tier || 'trailblazer'))}`,
      },
    });

    res.json({ explanation: response.text ?? '' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to generate reflection right now.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/bible-chapter', async (req, res) => {
  try {
    const { book, chapter, tier } = req.body ?? {};
    const bookName = String(book || '').trim().slice(0, 40);
    const chapterNum = Number(chapter);

    if (!isValidBookAndChapter(bookName, chapterNum)) {
      res.status(400).json({ error: 'Please select a valid Bible book and chapter number.' });
      return;
    }

    const catalogBook = findCatalogBook(bookName);
    const canonicalName = catalogBook ? catalogBook.name : bookName;
    const preloaded = getPreloadedChapter(canonicalName, chapterNum);
    if (preloaded) {
      res.json({ chapter: preloaded, source: 'preloaded' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: `${canonicalName} ${chapterNum} requires the Gemini API key to load dynamically. Configure GEMINI_API_KEY in Settings > Secrets, or choose one of the 13 pre-loaded chapters.`,
      });
      return;
    }

    const safeTier: StudentTier = ['explorer', 'trailblazer', 'scholar'].includes(String(tier))
      ? (String(tier) as StudentTier)
      : 'trailblazer';
    const translationLabel =
      safeTier === 'explorer' ? 'NIrV-style simple English' : safeTier === 'scholar' ? 'ESV-style precise English' : 'WEB/NLT-style clear English';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Provide the complete, biblically faithful text of ${canonicalName} chapter ${chapterNum} in ${translationLabel}, broken down verse by verse with accurate verse numbering. Also provide a concise chapter title (3-6 words).`,
      config: {
        systemInstruction: `You are Holy Vibe's Scripture reader service. Return accurate, respectful, verse-numbered Scripture chapters suitable for students. Do not add commentary inside verse text. ${getTierPromptGuidance(safeTier)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            translation: { type: Type.STRING },
            verses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  number: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                },
                required: ['number', 'text'],
              },
            },
          },
          required: ['title', 'translation', 'verses'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      title?: string;
      translation?: string;
      verses?: Array<{ number?: number; text?: string }>;
    };

    const verses = Array.isArray(parsed.verses)
      ? parsed.verses
          .filter((v) => typeof v.number === 'number' && typeof v.text === 'string' && v.text.trim().length > 0)
          .map((v) => ({ number: Math.round(v.number!), text: v.text!.trim() }))
      : [];

    if (verses.length === 0) {
      res.status(502).json({ error: `Could not load verses for ${canonicalName} ${chapterNum}. Please try again.` });
      return;
    }

    res.json({
      source: 'gemini',
      chapter: {
        book: canonicalName,
        chapter: chapterNum,
        title: String(parsed.title || `${canonicalName} ${chapterNum}`).trim(),
        translation: String(parsed.translation || translationLabel.split(' ')[0]).trim(),
        summary: `Dynamic chapter prepared for ${safeTier === 'explorer' ? 'Explorers' : safeTier === 'scholar' ? 'Scholars' : 'Trailblazers'}.`,
        source: 'gemini',
        verses,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load chapter right now.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/explain-verse', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Ask Selah AI needs the Gemini API key configured in Settings > Secrets to generate live explanations and answer follow-up questions.',
      });
      return;
    }

    const { book, chapter, verseNumber, verseText, tier, followUpQuestion } = req.body ?? {};
    const safeBook = String(book || '').trim().slice(0, 40);
    const safeChapter = Math.max(1, Math.min(150, Number(chapter) || 1));
    const safeVerseNum = Math.max(1, Math.min(200, Number(verseNumber) || 1));
    const safeVerseText = String(verseText || '').trim().slice(0, 800);
    const safeFollowUp = String(followUpQuestion || '').trim().slice(0, 350);
    const safeTier: StudentTier = ['explorer', 'trailblazer', 'scholar'].includes(String(tier))
      ? (String(tier) as StudentTier)
      : 'trailblazer';

    if (!safeBook || !safeVerseText) {
      res.status(400).json({ error: 'Please select a verse before asking Selah.' });
      return;
    }

    const reference = `${safeBook} ${safeChapter}:${safeVerseNum}`;

    if (safeFollowUp.length > 0) {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `A student is studying ${reference}: "${safeVerseText}". Their follow-up question is: "${safeFollowUp}". Give a warm, biblically grounded, concise answer (2-4 crisp sentences).`,
        config: {
          systemInstruction: `You are Selah, Holy Vibe's reverent, insightful AI Bible study companion. Stay faithful to historic Christian Scripture, be encouraging and clear, and avoid long walls of text. ${getTierPromptGuidance(safeTier)}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
            },
            required: ['answer'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as { answer?: string };
      res.json({
        reference,
        answer: String(parsed.answer || '').trim(),
      });
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Study ${reference}: "${safeVerseText}". Return structured study notes with:
1. meaning: Clear plain-English meaning tailored to the student's tier (2-3 crisp sentences).
2. context: Historical and cultural background illuminating who wrote it, to whom, and why it mattered then (2-3 crisp sentences).
3. reflectionQuestion: One practical, thoughtful life application question the student can reflect on or journal about today.`,
      config: {
        systemInstruction: `You are Selah, Holy Vibe's reverent, insightful AI Bible study companion. Stay faithful to historic Christian Scripture, keep language warm and digestible for students, and avoid generic fluff. ${getTierPromptGuidance(safeTier)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            meaning: { type: Type.STRING },
            context: { type: Type.STRING },
            reflectionQuestion: { type: Type.STRING },
          },
          required: ['meaning', 'context', 'reflectionQuestion'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      meaning?: string;
      context?: string;
      reflectionQuestion?: string;
    };

    res.json({
      reference,
      meaning: String(parsed.meaning || '').trim(),
      context: String(parsed.context || '').trim(),
      reflectionQuestion: String(parsed.reflectionQuestion || '').trim(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Selah could not prepare study notes right now.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/prayer/guide', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets yet.',
      });
      return;
    }

    const { topic, tier } = req.body ?? {};
    const safeTopic = String(topic || '').trim().slice(0, 240);
    if (safeTopic.length < 3) {
      res.status(400).json({ error: 'Please share a brief focus for your guided prayer.' });
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Write a heartfelt, comforting guided prayer (60-90 words) for a student praying about: "${safeTopic}". End with a short matching Scripture reference.`,
      config: {
        systemInstruction: `You write warm, reverent, student-friendly prayers grounded in Scripture. ${getTierPromptGuidance(String(tier || 'trailblazer'))}`,
      },
    });

    res.json({ prayer: response.text ?? '' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to compose guided prayer right now.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/prayer/guided-outline', async (req, res) => {
  const { focusId, focusLabel, tier } = req.body ?? {};
  const validFocusIds = GUIDED_PRAYER_FOCUSES.map((f) => f.id);
  const safeFocusId: GuidedPrayerFocusId = validFocusIds.includes(focusId)
    ? (focusId as GuidedPrayerFocusId)
    : 'peace-anxiety';
  const focusMeta = GUIDED_PRAYER_FOCUSES.find((f) => f.id === safeFocusId) ?? GUIDED_PRAYER_FOCUSES[1];
  const safeLabel = String(focusLabel || focusMeta.label).trim().slice(0, 80);
  const safeTier: StudentTier = ['explorer', 'trailblazer', 'scholar'].includes(String(tier))
    ? (String(tier) as StudentTier)
    : 'trailblazer';

  const fallbackOutline = getCuratedGuidedOutline(safeFocusId);
  const ai = getGeminiClient();
  if (!ai) {
    res.json({ outline: fallbackOutline, source: 'curated' });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Create a peaceful, heartfelt 3-part guided Christian prayer outline for a student focusing on "${safeLabel}". Keep each part to 2 gentle, sincere sentences suitable for quiet reflection. Return JSON with: title (3-6 words), adoration (praising God's character), surrender (surrendering worries/petitions), thanksgiving (ending in trust and gratitude), scriptureRef (one matching Bible verse reference like "${focusMeta.scriptureRef}").`,
      config: {
        systemInstruction: `You are Holy Vibe's gentle spiritual prayer guide. Write reverent, encouraging, biblically grounded prayers without clichés or walls of text. ${getTierPromptGuidance(safeTier)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            adoration: { type: Type.STRING },
            surrender: { type: Type.STRING },
            thanksgiving: { type: Type.STRING },
            scriptureRef: { type: Type.STRING },
          },
          required: ['title', 'adoration', 'surrender', 'thanksgiving', 'scriptureRef'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      title?: string;
      adoration?: string;
      surrender?: string;
      thanksgiving?: string;
      scriptureRef?: string;
    };

    if (!parsed.adoration || !parsed.surrender || !parsed.thanksgiving) {
      res.json({ outline: fallbackOutline, source: 'curated' });
      return;
    }

    res.json({
      source: 'gemini',
      outline: {
        title: String(parsed.title || fallbackOutline.title).trim(),
        adoration: String(parsed.adoration).trim(),
        surrender: String(parsed.surrender).trim(),
        thanksgiving: String(parsed.thanksgiving).trim(),
        scriptureRef: String(parsed.scriptureRef || fallbackOutline.scriptureRef).trim(),
      },
    });
  } catch {
    res.json({ outline: fallbackOutline, source: 'curated' });
  }
});

app.post('/api/arena/question', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets yet.',
      });
      return;
    }

    const { tier, topic } = req.body ?? {};
    const safeTier = ['explorer', 'trailblazer', 'scholar'].includes(String(tier))
      ? String(tier)
      : 'trailblazer';
    const safeTopic = String(topic || 'Bible stories and wisdom').slice(0, 80);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate 1 biblically accurate multiple-choice trivia question on "${safeTopic}". Provide exactly 4 answer options, the 0-based correctIndex, the exact Scripture reference, and a brief 1-2 sentence explanation.`,
      config: {
        systemInstruction: `You are a Christian Bible trivia author ensuring strict factual and Scriptural accuracy. ${getTierPromptGuidance(safeTier)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reference: { type: Type.STRING },
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ['reference', 'question', 'options', 'correctIndex', 'explanation'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({ question: parsed });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to generate trivia question right now.';
    res.status(502).json({ error: message });
  }
});

async function buildTriviaSet(
  topic: string,
  tier: StudentTier,
  count: 5 | 10 | 15
): Promise<{ questions: ArenaQuestion[]; source: 'gemini' | 'fallback'; notice?: string }> {
  const safeTopic = topic.trim().slice(0, 80) || 'Full Bible';
  const xpBase = tier === 'scholar' ? 35 : tier === 'trailblazer' ? 25 : 20;
  const talentBase = tier === 'scholar' ? 18 : tier === 'trailblazer' ? 14 : 10;

  const ai = getGeminiClient();
  if (!ai) {
    return {
      questions: selectFallbackQuestions(safeTopic, tier, count),
      source: 'fallback',
      notice: 'Using curated quest bank while Gemini API key is not configured.',
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate exactly ${count} distinct, biblically accurate multiple-choice trivia questions about "${safeTopic}". For each question return: question (adapted to the student tier), options (exact array of 4 distinct choices), correctIndex (0-3), scriptureRef (exact Bible verse reference like "John 3:16"), and explanation (a rich, encouraging 2-sentence explanation of why the answer is right and how it connects to God's story).`,
      config: {
        systemInstruction: `You are Holy Vibe's expert Christian Bible trivia engine ensuring historic accuracy and warmth. ${getTierPromptGuidance(tier)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  scriptureRef: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['question', 'options', 'correctIndex', 'scriptureRef', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      questions?: Array<{
        question?: string;
        options?: string[];
        correctIndex?: number;
        scriptureRef?: string;
        explanation?: string;
      }>;
    };

    const validList: ArenaQuestion[] = (parsed.questions ?? [])
      .filter(
        (q) =>
          typeof q.question === 'string' &&
          q.question.trim().length > 5 &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          typeof q.correctIndex === 'number' &&
          q.correctIndex >= 0 &&
          q.correctIndex <= 3
      )
      .slice(0, count)
      .map((q, idx) => ({
        id: `ai-${Date.now()}-${idx}`,
        topic: safeTopic,
        tier,
        question: q.question!.trim(),
        options: [
          String(q.options![0]),
          String(q.options![1]),
          String(q.options![2]),
          String(q.options![3]),
        ] as [string, string, string, string],
        correctIndex: q.correctIndex as 0 | 1 | 2 | 3,
        scriptureRef: String(q.scriptureRef || safeTopic).trim(),
        explanation: String(q.explanation || '').trim(),
        xpReward: xpBase,
        talentReward: talentBase,
      }));

    if (validList.length < count) {
      const fillers = selectFallbackQuestions(safeTopic, tier, count).slice(
        0,
        count - validList.length
      );
      return {
        questions: [...validList, ...fillers],
        source: validList.length > 0 ? 'gemini' : 'fallback',
      };
    }

    return { questions: validList, source: 'gemini' };
  } catch {
    return {
      questions: selectFallbackQuestions(safeTopic, tier, count),
      source: 'fallback',
      notice: 'Using curated quest bank while the AI generator is temporarily busy.',
    };
  }
}

app.post('/api/generate-trivia', async (req, res) => {
  const { topic, tier, count } = req.body ?? {};
  const safeTier: StudentTier = ['explorer', 'trailblazer', 'scholar'].includes(String(tier))
    ? (String(tier) as StudentTier)
    : 'trailblazer';
  const safeTopic = String(topic || 'Full Bible').trim().slice(0, 80) || 'Full Bible';
  const safeCount = normalizeTriviaCount(count);

  const result = await buildTriviaSet(safeTopic, safeTier, safeCount);
  res.json({
    topic: safeTopic,
    tier: safeTier,
    count: result.questions.length,
    source: result.source,
    notice: result.notice,
    questions: result.questions,
  });
});

// === REAL-TIME MULTIPLAYER ROOMS STORE (Authoritative Express + SSE) ===
const roomsStore = new Map<string, MultiplayerRoom>();
const roomStreams = new Map<string, Set<express.Response>>();
const roomTimers = new Map<string, ReturnType<typeof setTimeout>>();
const botTimers = new Map<string, ReturnType<typeof setTimeout>>();

interface QueueEntry {
  player: RoomPlayer;
  joinedAt: number;
  lastSeenAt: number;
  status: 'searching' | 'matched';
  roomCode?: string;
}
const matchmakingQueue = new Map<string, QueueEntry>();

function clearRoomTimer(code: string): void {
  const existing = roomTimers.get(code);
  if (existing) {
    clearTimeout(existing);
    roomTimers.delete(code);
  }
}

function clearBotTimer(code: string): void {
  const existing = botTimers.get(code);
  if (existing) {
    clearTimeout(existing);
    botTimers.delete(code);
  }
}

function broadcastRoom(room: MultiplayerRoom): void {
  const clients = roomStreams.get(room.roomCode);
  if (!clients || clients.size === 0) return;
  const payload = `data: ${JSON.stringify(room)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

function makeMatchId(): string {
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function sanitizePlayer(raw: Record<string, unknown>, isHost: boolean): RoomPlayer {
  const uid = String(raw.uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `guest_${Date.now()}`;
  const displayName = String(raw.displayName || 'Student Pilgrim').trim().slice(0, 40) || 'Student Pilgrim';
  const avatarEmoji = String(raw.avatarEmoji || 'flame').slice(0, 16);
  const tier: StudentTier = ['explorer', 'trailblazer', 'scholar'].includes(String(raw.tier))
    ? (String(raw.tier) as StudentTier)
    : 'trailblazer';
  return {
    uid,
    displayName,
    avatarEmoji,
    tier,
    ready: Boolean(isHost),
    isHost,
    lastEmoji: null,
    joinedAt: new Date().toISOString(),
    ...createInitialPlayerBattleStats(),
  };
}

function resetPlayerBattleStats(player: RoomPlayer): void {
  Object.assign(player, createInitialPlayerBattleStats());
}

function createSelahBotPlayer(tier: StudentTier): RoomPlayer {
  return {
    uid: SELAH_BOT_UID,
    displayName: 'Selah Bot',
    avatarEmoji: 'dove',
    tier,
    ready: true,
    isHost: false,
    isBot: true,
    lastEmoji: '🙏',
    lastEmojiAt: Date.now(),
    joinedAt: new Date().toISOString(),
    ...createInitialPlayerBattleStats(),
  };
}

function recordPlayerAnswer(
  room: MultiplayerRoom,
  player: RoomPlayer,
  choiceIndex: number | null,
  now: number
): void {
  const qIndex = room.currentQuestionIndex;
  const currentQ = room.questions[qIndex];
  if (!currentQ || player.lastAnsweredIndex === qIndex) return;

  const answerMs = Math.max(200, now - room.phaseStartedAt);
  const isCorrect = choiceIndex !== null && choiceIndex === currentQ.correctIndex;
  const pts = calculateBattlePoints({
    isCorrect,
    answerMs,
    timeLimitSeconds: room.timePerQuestion,
  });

  player.lastAnsweredIndex = qIndex;
  player.lastAnswerChoice = choiceIndex;
  player.lastAnswerCorrect = isCorrect;
  player.lastAnswerMs = choiceIndex !== null ? answerMs : room.timePerQuestion * 1000;
  player.lastPointsAwarded = pts.totalPoints;
  player.answeredCount += 1;
  player.totalAnswerMs += player.lastAnswerMs;

  if (isCorrect) {
    player.correctCount += 1;
    player.score += pts.totalPoints;
    player.currentStreak += 1;
    player.bestStreak = Math.max(player.bestStreak, player.currentStreak);
  } else {
    player.currentStreak = 0;
  }
}

function scheduleBotAnswer(room: MultiplayerRoom): void {
  clearBotTimer(room.roomCode);
  const bot = room.players.find((p) => p.isBot);
  if (!bot) return;
  const qIndex = room.currentQuestionIndex;
  const q = room.questions[qIndex];
  if (!q) return;

  const limitMs = room.timePerQuestion * 1000;
  const delayMs = Math.round(Math.min(limitMs - 1500, Math.max(2200, 2600 + Math.random() * 4800)));

  const timer = setTimeout(() => {
    const live = roomsStore.get(room.roomCode);
    if (!live || live.status !== 'playing' || live.battlePhase !== 'question' || live.currentQuestionIndex !== qIndex) {
      return;
    }
    const liveBot = live.players.find((p) => p.isBot);
    if (!liveBot || liveBot.lastAnsweredIndex === qIndex) return;

    const accuracyChance = live.difficulty === 'scholar' ? 0.78 : live.difficulty === 'explorer' ? 0.65 : 0.72;
    let choice: number = q.correctIndex;
    if (Math.random() > accuracyChance) {
      const wrong = [0, 1, 2, 3].filter((idx) => idx !== q.correctIndex);
      choice = wrong[Math.floor(Math.random() * wrong.length)];
    }

    recordPlayerAnswer(live, liveBot, choice, Date.now());
    live.updatedAt = new Date().toISOString();

    const allAnswered = live.players.every((p) => p.lastAnsweredIndex === qIndex);
    if (allAnswered) {
      enterRevealPhase(live);
    } else {
      broadcastRoom(live);
    }
  }, delayMs);

  botTimers.set(room.roomCode, timer);
}

function enterRevealPhase(room: MultiplayerRoom): void {
  clearRoomTimer(room.roomCode);
  clearBotTimer(room.roomCode);

  const now = Date.now();
  const qIndex = room.currentQuestionIndex;
  // Mark unanswered players as timed out for this question
  for (const p of room.players) {
    if (p.lastAnsweredIndex !== qIndex) {
      p.lastAnsweredIndex = qIndex;
      p.lastAnswerChoice = null;
      p.lastAnswerCorrect = false;
      p.lastAnswerMs = room.timePerQuestion * 1000;
      p.lastPointsAwarded = 0;
      p.currentStreak = 0;
    }
  }

  const fastest = findFastestCorrectPlayer(room.players, qIndex);
  room.battlePhase = 'reveal';
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + REVEAL_MS;
  room.fastestPlayerUid = fastest?.uid ?? null;
  room.fastestPlayerName = fastest?.displayName ?? null;
  room.fastestAnswerMs = fastest?.answerMs ?? null;
  room.updatedAt = new Date().toISOString();
  broadcastRoom(room);

  const timer = setTimeout(() => {
    const live = roomsStore.get(room.roomCode);
    if (!live || live.status !== 'playing' || live.battlePhase !== 'reveal') return;
    if (live.currentQuestionIndex + 1 >= live.questions.length) {
      live.status = 'finished';
      live.battlePhase = 'finished';
      live.phaseStartedAt = Date.now();
      live.phaseEndsAt = Date.now();
      live.updatedAt = new Date().toISOString();
      broadcastRoom(live);
    } else {
      enterQuestionPhase(live, live.currentQuestionIndex + 1);
    }
  }, REVEAL_MS);
  roomTimers.set(room.roomCode, timer);
}

function enterQuestionPhase(room: MultiplayerRoom, questionIndex: number): void {
  clearRoomTimer(room.roomCode);
  clearBotTimer(room.roomCode);

  const now = Date.now();
  const durationMs = room.timePerQuestion * 1000;
  room.status = 'playing';
  room.battlePhase = 'question';
  room.currentQuestionIndex = questionIndex;
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + durationMs;
  room.fastestPlayerUid = null;
  room.fastestPlayerName = null;
  room.fastestAnswerMs = null;
  room.updatedAt = new Date().toISOString();
  broadcastRoom(room);

  const timer = setTimeout(() => {
    const live = roomsStore.get(room.roomCode);
    if (!live || live.status !== 'playing' || live.battlePhase !== 'question' || live.currentQuestionIndex !== questionIndex) {
      return;
    }
    enterRevealPhase(live);
  }, durationMs);
  roomTimers.set(room.roomCode, timer);

  scheduleBotAnswer(room);
}

function startBattleCountdown(room: MultiplayerRoom): void {
  clearRoomTimer(room.roomCode);
  clearBotTimer(room.roomCode);

  const now = Date.now();
  for (const p of room.players) {
    resetPlayerBattleStats(p);
  }
  room.status = 'playing';
  room.battlePhase = 'countdown';
  room.currentQuestionIndex = 0;
  room.phaseStartedAt = now;
  room.phaseEndsAt = now + COUNTDOWN_MS;
  room.fastestPlayerUid = null;
  room.fastestPlayerName = null;
  room.fastestAnswerMs = null;
  room.updatedAt = new Date().toISOString();
  broadcastRoom(room);

  const timer = setTimeout(() => {
    const live = roomsStore.get(room.roomCode);
    if (!live || live.status !== 'playing' || live.battlePhase !== 'countdown') return;
    enterQuestionPhase(live, 0);
  }, COUNTDOWN_MS);
  roomTimers.set(room.roomCode, timer);
}

app.post('/api/rooms', async (req, res) => {
  const body = req.body ?? {};
  const config = validateRoomConfig(body.config ?? body);
  const host = sanitizePlayer(body.player ?? {}, true);
  const roomCode = pickUniqueRoomCode(roomsStore.keys());
  const mappedTier = resolveDifficultyToTier(config.difficulty);
  const generated = await buildTriviaSet(config.topic, mappedTier, config.questionCount);
  const now = new Date().toISOString();

  const room: MultiplayerRoom = {
    roomCode,
    matchId: makeMatchId(),
    hostUid: host.uid,
    mode: config.mode,
    maxPlayers: config.mode === 'group' ? MAX_GROUP_PLAYERS : MAX_DUEL_PLAYERS,
    topic: config.topic,
    difficulty: config.difficulty,
    questionCount: config.questionCount,
    timePerQuestion: config.timePerQuestion,
    status: 'waiting',
    battlePhase: 'waiting',
    currentQuestionIndex: 0,
    phaseStartedAt: 0,
    phaseEndsAt: 0,
    fastestPlayerUid: null,
    fastestPlayerName: null,
    fastestAnswerMs: null,
    questionSource: generated.source,
    questions: generated.questions,
    players: [host],
    createdAt: now,
    updatedAt: now,
    syncTransport: 'server-sse',
  };

  roomsStore.set(roomCode, room);
  res.status(201).json({ room });
});

// Real-time random matchmaking queue endpoints
app.post('/api/matchmaking/join', async (req, res) => {
  const player = sanitizePlayer(req.body?.player ?? {}, false);
  const now = Date.now();

  // Prune stale queue entries whose client stopped polling (> 12s without heartbeat)
  for (const [uid, entry] of matchmakingQueue.entries()) {
    if (entry.status === 'searching' && now - entry.lastSeenAt > 12000) {
      matchmakingQueue.delete(uid);
    }
  }

  // Look for another waiting human believer
  for (const [otherUid, entry] of matchmakingQueue.entries()) {
    if (otherUid !== player.uid && entry.status === 'searching') {
      const roomCode = pickUniqueRoomCode(roomsStore.keys());
      const tier = entry.player.tier;
      const generated = await buildTriviaSet('All Bible', tier, 5);
      const iso = new Date().toISOString();

      const hostPlayer: RoomPlayer = {
        ...entry.player,
        isHost: true,
        ready: true,
        ...createInitialPlayerBattleStats(),
      };
      const challengerPlayer: RoomPlayer = {
        ...player,
        isHost: false,
        ready: true,
        ...createInitialPlayerBattleStats(),
      };

      const room: MultiplayerRoom = {
        roomCode,
        matchId: makeMatchId(),
        hostUid: hostPlayer.uid,
        mode: 'duel',
        maxPlayers: MAX_DUEL_PLAYERS,
        topic: 'All Bible',
        difficulty: tier,
        questionCount: 5,
        timePerQuestion: 20,
        status: 'playing',
        battlePhase: 'countdown',
        currentQuestionIndex: 0,
        phaseStartedAt: Date.now(),
        phaseEndsAt: Date.now() + COUNTDOWN_MS,
        fastestPlayerUid: null,
        fastestPlayerName: null,
        fastestAnswerMs: null,
        questionSource: generated.source,
        questions: generated.questions,
        players: [hostPlayer, challengerPlayer],
        createdAt: iso,
        updatedAt: iso,
        syncTransport: 'server-sse',
      };

      roomsStore.set(roomCode, room);
      entry.status = 'matched';
      entry.roomCode = roomCode;
      matchmakingQueue.delete(player.uid);

      startBattleCountdown(room);
      res.json({ status: 'matched', elapsedSeconds: 0, room });
      return;
    }
  }

  // Check if player was already matched by someone else
  const existing = matchmakingQueue.get(player.uid);
  if (existing?.status === 'matched' && existing.roomCode) {
    const matchedRoom = roomsStore.get(existing.roomCode);
    matchmakingQueue.delete(player.uid);
    if (matchedRoom) {
      res.json({ status: 'matched', elapsedSeconds: 0, room: matchedRoom });
      return;
    }
  }

  // Put user into queue
  matchmakingQueue.set(player.uid, {
    player,
    joinedAt: existing?.joinedAt ?? now,
    lastSeenAt: now,
    status: 'searching',
  });
  const elapsedSeconds = Math.floor((now - (existing?.joinedAt ?? now)) / 1000);
  res.json({ status: 'searching', joinedAt: existing?.joinedAt ?? now, elapsedSeconds });
});

app.get('/api/matchmaking/status/:uid', (req, res) => {
  const uid = String(req.params.uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const entry = matchmakingQueue.get(uid);
  if (!entry) {
    res.json({ status: 'idle', elapsedSeconds: 0 });
    return;
  }
  entry.lastSeenAt = Date.now();

  if (entry.status === 'matched' && entry.roomCode) {
    const room = roomsStore.get(entry.roomCode);
    matchmakingQueue.delete(uid);
    if (room) {
      res.json({ status: 'matched', elapsedSeconds: 0, room });
      return;
    }
    res.json({ status: 'idle', elapsedSeconds: 0 });
    return;
  }

  const elapsedSeconds = Math.floor((Date.now() - entry.joinedAt) / 1000);
  res.json({ status: 'searching', joinedAt: entry.joinedAt, elapsedSeconds });
});

app.post('/api/matchmaking/leave', (req, res) => {
  const uid = String(req.body?.uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  matchmakingQueue.delete(uid);
  res.json({ ok: true });
});

// Explicit "Play vs. Selah Bot" fallback after 15 seconds waiting
app.post('/api/matchmaking/bot', async (req, res) => {
  const player = sanitizePlayer(req.body?.player ?? {}, true);
  matchmakingQueue.delete(player.uid);

  const roomCode = pickUniqueRoomCode(roomsStore.keys());
  const tier = player.tier;
  const generated = await buildTriviaSet('All Bible', tier, 5);
  const iso = new Date().toISOString();
  const bot = createSelahBotPlayer(tier);

  const room: MultiplayerRoom = {
    roomCode,
    matchId: makeMatchId(),
    hostUid: player.uid,
    mode: 'duel',
    maxPlayers: MAX_DUEL_PLAYERS,
    topic: 'All Bible',
    difficulty: tier,
    questionCount: 5,
    timePerQuestion: 20,
    status: 'waiting',
    battlePhase: 'waiting',
    currentQuestionIndex: 0,
    phaseStartedAt: 0,
    phaseEndsAt: 0,
    fastestPlayerUid: null,
    fastestPlayerName: null,
    fastestAnswerMs: null,
    questionSource: generated.source,
    questions: generated.questions,
    players: [player, bot],
    createdAt: iso,
    updatedAt: iso,
    syncTransport: 'server-sse',
  };

  roomsStore.set(roomCode, room);
  startBattleCountdown(room);
  res.status(201).json({ room, matched: true });
});

// Keep legacy direct matchmake endpoint for compatibility
app.post('/api/rooms/matchmake', async (req, res) => {
  const body = req.body ?? {};
  const player = sanitizePlayer(body.player ?? {}, false);

  for (const existingRoom of roomsStore.values()) {
    if (
      existingRoom.mode === 'duel' &&
      existingRoom.status === 'waiting' &&
      existingRoom.players.length < existingRoom.maxPlayers &&
      !existingRoom.players.some((p) => p.uid === player.uid)
    ) {
      existingRoom.players.push({ ...player, isHost: false, ready: false });
      existingRoom.updatedAt = new Date().toISOString();
      broadcastRoom(existingRoom);
      res.json({ room: existingRoom, matched: true });
      return;
    }
  }

  const roomCode = pickUniqueRoomCode(roomsStore.keys());
  const mappedTier = player.tier;
  const generated = await buildTriviaSet('All Bible', mappedTier, 5);
  const now = new Date().toISOString();
  const hostPlayer: RoomPlayer = { ...player, isHost: true, ready: true };

  const newRoom: MultiplayerRoom = {
    roomCode,
    matchId: makeMatchId(),
    hostUid: hostPlayer.uid,
    mode: 'duel',
    maxPlayers: MAX_DUEL_PLAYERS,
    topic: 'All Bible',
    difficulty: mappedTier,
    questionCount: 5,
    timePerQuestion: 20,
    status: 'waiting',
    battlePhase: 'waiting',
    currentQuestionIndex: 0,
    phaseStartedAt: 0,
    phaseEndsAt: 0,
    fastestPlayerUid: null,
    fastestPlayerName: null,
    fastestAnswerMs: null,
    questionSource: generated.source,
    questions: generated.questions,
    players: [hostPlayer],
    createdAt: now,
    updatedAt: now,
    syncTransport: 'server-sse',
  };
  roomsStore.set(roomCode, newRoom);
  res.status(201).json({ room: newRoom, matched: false });
});

app.get('/api/rooms/:code', (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.status(404).json({ error: `Room ${code} was not found.` });
    return;
  }
  res.json({ room });
});

app.get('/api/rooms/:code/stream', (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.status(404).json({ error: `Room ${code} was not found.` });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  if (!roomStreams.has(code)) {
    roomStreams.set(code, new Set());
  }
  roomStreams.get(code)!.add(res);
  res.write(`data: ${JSON.stringify(room)}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(keepAlive);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
    roomStreams.get(code)?.delete(res);
  });
});

app.post('/api/rooms/:code/join', (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.status(404).json({ error: `Room ${code} does not exist or has closed.` });
    return;
  }

  const incoming = sanitizePlayer(req.body?.player ?? {}, false);
  const already = room.players.find((p) => p.uid === incoming.uid);
  if (already) {
    res.json({ room });
    return;
  }

  if (room.players.length >= room.maxPlayers) {
    res.status(409).json({ error: `Room ${code} is full (${room.maxPlayers} players max).` });
    return;
  }

  room.players.push(incoming);
  room.updatedAt = new Date().toISOString();
  broadcastRoom(room);
  res.json({ room });
});

app.post('/api/rooms/:code/ready', (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.status(404).json({ error: `Room ${code} not found.` });
    return;
  }

  const uid = String(req.body?.uid || '');
  const player = room.players.find((p) => p.uid === uid);
  if (!player) {
    res.status(404).json({ error: 'Player not found in room.' });
    return;
  }

  player.ready = typeof req.body?.ready === 'boolean' ? req.body.ready : !player.ready;
  room.updatedAt = new Date().toISOString();
  broadcastRoom(room);
  res.json({ room });
});

app.post('/api/rooms/:code/emoji', (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.status(404).json({ error: `Room ${code} not found.` });
    return;
  }

  const uid = String(req.body?.uid || '');
  const emoji = req.body?.emoji;
  if (!isAllowedEmoji(emoji)) {
    res.status(400).json({ error: 'Invalid emoji reaction.' });
    return;
  }

  const player = room.players.find((p) => p.uid === uid);
  if (!player) {
    res.status(404).json({ error: 'Player not found in room.' });
    return;
  }

  player.lastEmoji = emoji;
  player.lastEmojiAt = Date.now();
  room.updatedAt = new Date().toISOString();
  broadcastRoom(room);
  res.json({ room });
});

app.post('/api/rooms/:code/start', (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.status(404).json({ error: `Room ${code} not found.` });
    return;
  }

  const uid = String(req.body?.uid || '');
  if (room.hostUid !== uid) {
    res.status(403).json({ error: 'Only the room host can start the live challenge.' });
    return;
  }
  if (room.mode === 'duel' && room.players.length < 2) {
    res.status(409).json({ error: 'Wait for a second player to join before starting a 1v1 duel.' });
    return;
  }

  startBattleCountdown(room);
  res.json({ room });
});

app.post('/api/rooms/:code/answer', (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.status(404).json({ error: `Room ${code} not found.` });
    return;
  }
  if (room.status !== 'playing' || room.battlePhase !== 'question') {
    res.status(409).json({ error: 'Question is not currently open for answers.' });
    return;
  }

  const uid = String(req.body?.uid || '');
  const questionIndex = Number(req.body?.questionIndex);
  const rawChoice = req.body?.choiceIndex;
  const choiceIndex =
    typeof rawChoice === 'number' && rawChoice >= 0 && rawChoice <= 3 ? rawChoice : null;

  if (questionIndex !== room.currentQuestionIndex) {
    res.status(409).json({ error: 'Answer submitted for an outdated question.' });
    return;
  }

  const player = room.players.find((p) => p.uid === uid);
  if (!player) {
    res.status(404).json({ error: 'Player not found in room.' });
    return;
  }

  if (player.lastAnsweredIndex === questionIndex) {
    res.json({ room });
    return;
  }

  recordPlayerAnswer(room, player, choiceIndex, Date.now());
  room.updatedAt = new Date().toISOString();

  const allAnswered = room.players.every((p) => p.lastAnsweredIndex === questionIndex);
  if (allAnswered) {
    enterRevealPhase(room);
  } else {
    broadcastRoom(room);
  }

  res.json({ room });
});

app.post('/api/rooms/:code/rematch', async (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.status(404).json({ error: `Room ${code} not found.` });
    return;
  }

  clearRoomTimer(code);
  clearBotTimer(code);

  const mappedTier = resolveDifficultyToTier(room.difficulty);
  const generated = await buildTriviaSet(room.topic, mappedTier, room.questionCount);
  room.questions = generated.questions;
  room.questionSource = generated.source;
  room.matchId = makeMatchId();

  startBattleCountdown(room);
  res.json({ room });
});

app.post('/api/rooms/:code/leave', (req, res) => {
  const code = normalizeRoomCode(req.params.code);
  const room = roomsStore.get(code);
  if (!room) {
    res.json({ ok: true });
    return;
  }

  const uid = String(req.body?.uid || '');
  room.players = room.players.filter((p) => p.uid !== uid);
  const onlyBotsLeft = room.players.every((p) => p.isBot);
  if (room.players.length === 0 || onlyBotsLeft) {
    clearRoomTimer(code);
    clearBotTimer(code);
    roomsStore.delete(code);
    roomStreams.delete(code);
    res.json({ ok: true });
    return;
  }

  if (room.hostUid === uid) {
    room.hostUid = room.players[0].uid;
    room.players[0].isHost = true;
  }
  room.updatedAt = new Date().toISOString();
  broadcastRoom(room);
  res.json({ room });
});

app.post('/api/bible-study', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Ask Selah live AI is not configured yet on this server. Add GEMINI_API_KEY in server secrets to enable live Scripture study responses. You can still use the full offline Bible Reader, 66-Book Explorer, Timeline, Atlas, and Question Bank anytime!',
      });
      return;
    }

    const { question, tier, history } = req.body ?? {};
    const safeQuestion = String(question || '').trim().slice(0, 600);
    if (safeQuestion.length < 3) {
      res.status(400).json({ error: 'Please ask a Bible study question (at least 3 characters).' });
      return;
    }

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((item) => {
            const role = item?.role === 'assistant' ? 'Selah' : 'Student';
            const text = String(item?.text || '').slice(0, 400);
            return `${role}: ${text}`;
          })
          .join('\n')
      : '';

    const systemInstruction = [
      'You are "Ask Selah", the HolyVibe AI Bible Study Companion.',
      'Be warm, clear, respectful, intellectually honest, and deeply encouraging.',
      'Anchor every explanation in specific Bible book/chapter/verse references (preferring public-domain WEB phrasing or accurate summary rather than misquoting verses).',
      'When Christians hold multiple historic interpretations on a topic, calmly acknowledge the main perspectives and distinguish direct biblical teaching from interpretation.',
      'NEVER claim to be God, Jesus, the Holy Spirit, or an infallible prophet. Gently note when a personal question would benefit from a trusted pastor, mentor, or local church community.',
      'Avoid giant walls of text. Format clearly with short paragraphs and finish with 1 brief reflection question or next passage to read.',
      getTierPromptGuidance(String(tier || 'trailblazer')),
    ].join('\n');

    const input = safeHistory
      ? `Recent conversation:\n${safeHistory}\n\nStudent's new question: ${safeQuestion}`
      : safeQuestion;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input,
      system_instruction: systemInstruction,
      store: false,
    });

    const outputText =
      typeof interaction.output_text === 'string' && interaction.output_text.trim().length > 0
        ? interaction.output_text.trim()
        : '';

    if (!outputText) {
      res.status(502).json({ error: 'Ask Selah returned an empty response. Please try rephrasing your question.' });
      return;
    }

    // Extract Scripture references found in the reply for quick-jump chips
    const refMatches = outputText.match(
      /\b([1-3]\s+)?(Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation)\s+\d+(:\d+(-\d+)?)?/g
    );
    const references = Array.from(new Set(refMatches ?? [])).slice(0, 6);

    res.json({
      answer: outputText,
      references,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to reach Ask Selah right now.';
    res.status(502).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 still injects transport.connect(...) into /@vite/client even when
    // server.hmr and server.ws are false, which triggers ERR_CONNECTION_REFUSED
    // / "WebSocket closed without opened." behind the preview proxy.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (!transformed?.code) {
          next();
          return;
        }
        const patchedCode = transformed.code
          .replaceAll('await wsTransport.connect(handlers);', 'return;')
          .replaceAll('await wsTransport.disconnect();', 'return;')
          .replaceAll('wsTransport.send(data);', 'return;');
        res
          .status(200)
          .set({
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'no-cache',
          })
          .send(patchedCode);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/.well-known/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Holy Vibe server running on http://localhost:${PORT}`);
  });
}

startServer();
