import fs from 'node:fs/promises';
import path from 'node:path';
import { INITIAL_PRAYERS, LEAGUE_STANDINGS } from '../data/content.ts';
import type {
  PrayerCategory,
  PrayerRequest,
  Squad,
  SquadMember,
  SquadMemberInfo,
  StudentTier,
} from '../types/holyVibe.ts';

export interface CommunityStoreData {
  updatedAt: string;
  prayers: PrayerRequest[];
  squads: Record<string, Squad>;
  leagueMembers: Record<string, SquadMember>;
}

const VALID_CATEGORIES = new Set<PrayerCategory>([
  'Exams',
  'Family',
  'Faith',
  'Healing',
  'Guidance',
]);
const VALID_TIERS = new Set<StudentTier>(['explorer', 'trailblazer', 'scholar']);
const MAX_PRAYERS = 250;
const MAX_SQUADS = 300;
const MAX_LEAGUE = 500;

function sanitizeText(raw: unknown, maxLen: number): string {
  return String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function normalizeMember(input: Partial<SquadMemberInfo>): SquadMemberInfo {
  return {
    uid: sanitizeText(input.uid, 80) || `guest-${Date.now()}`,
    displayName: sanitizeText(input.displayName, 32) || 'Student',
    tier: VALID_TIERS.has(input.tier as StudentTier) ? (input.tier as StudentTier) : 'trailblazer',
    avatarEmoji: sanitizeText(input.avatarEmoji, 24) || 'flame',
    streakCount: Math.max(0, Math.min(3650, Math.floor(Number(input.streakCount) || 0))),
    weeklyXp: Math.max(0, Math.min(1000000, Math.floor(Number(input.weeklyXp) || 0))),
  };
}

function createInitialStore(): CommunityStoreData {
  const leagueMembers: Record<string, SquadMember> = {};
  for (const member of LEAGUE_STANDINGS) {
    leagueMembers[member.id] = { ...member };
  }
  return {
    updatedAt: new Date().toISOString(),
    prayers: INITIAL_PRAYERS.map((p) => ({ ...p, prayedBy: [...(p.prayedBy ?? [])] })),
    squads: {},
    leagueMembers,
  };
}

export class CommunityStore {
  private readonly filePath: string;
  private cache: CommunityStoreData | null = null;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(dataDir: string) {
    this.filePath = path.join(dataDir, 'holyvibe-community.json');
  }

  private async ensureLoaded(): Promise<CommunityStoreData> {
    if (this.cache) return this.cache;
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<CommunityStoreData>;
      const initial = createInitialStore();
      this.cache = {
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : initial.updatedAt,
        prayers:
          Array.isArray(parsed.prayers) && parsed.prayers.length > 0
            ? parsed.prayers
            : initial.prayers,
        squads: parsed.squads && typeof parsed.squads === 'object' ? parsed.squads : {},
        leagueMembers:
          parsed.leagueMembers && typeof parsed.leagueMembers === 'object'
            ? parsed.leagueMembers
            : initial.leagueMembers,
      };
      return this.cache;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT') {
        this.cache = createInitialStore();
        await this.persist();
        return this.cache;
      }
      throw err;
    }
  }

  private async persist(): Promise<void> {
    if (!this.cache) return;
    this.cache.updatedAt = new Date().toISOString();
    const payload = JSON.stringify(this.cache);
    const dir = path.dirname(this.filePath);
    this.writeChain = this.writeChain.then(async () => {
      await fs.mkdir(dir, { recursive: true });
      const tmp = `${this.filePath}.tmp-${process.pid}-${Date.now()}`;
      await fs.writeFile(tmp, payload, 'utf8');
      await fs.rename(tmp, this.filePath);
    });
    await this.writeChain;
  }

  async listPrayers(): Promise<PrayerRequest[]> {
    const store = await this.ensureLoaded();
    return store.prayers.slice(0, MAX_PRAYERS);
  }

  async addPrayer(input: {
    authorUid?: string;
    authorName?: string;
    isAnonymous?: boolean;
    tier?: string;
    category?: string;
    text?: string;
  }): Promise<PrayerRequest> {
    const store = await this.ensureLoaded();
    const text = sanitizeText(input.text, 280);
    if (text.length < 5) {
      throw new Error('Prayer request must be at least 5 characters long.');
    }
    const category = VALID_CATEGORIES.has(input.category as PrayerCategory)
      ? (input.category as PrayerCategory)
      : 'Faith';
    const tier = VALID_TIERS.has(input.tier as StudentTier)
      ? (input.tier as StudentTier)
      : 'trailblazer';
    const isAnonymous = Boolean(input.isAnonymous);
    const authorName = isAnonymous
      ? 'Anonymous Student'
      : sanitizeText(input.authorName, 36) || 'Student';
    const authorUid = sanitizeText(input.authorUid, 80) || `guest-${Date.now()}`;

    const created: PrayerRequest = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorUid,
      authorName,
      isAnonymous,
      tier,
      category,
      text,
      amenCount: 1,
      prayedCount: 1,
      prayedBy: [authorUid],
      createdAt: new Date().toISOString(),
    };

    store.prayers = [created, ...store.prayers].slice(0, MAX_PRAYERS);
    await this.persist();
    return created;
  }

  async prayAmen(prayerId: string, uid?: string): Promise<PrayerRequest | null> {
    const store = await this.ensureLoaded();
    const target = store.prayers.find((p) => p.id === prayerId);
    if (!target) return null;

    const cleanUid = sanitizeText(uid, 80);
    const alreadyPrayed = cleanUid ? target.prayedBy?.includes(cleanUid) : false;
    if (!alreadyPrayed) {
      const nextCount = (target.prayedCount ?? target.amenCount ?? 0) + 1;
      target.prayedCount = nextCount;
      target.amenCount = nextCount;
      if (cleanUid) {
        target.prayedBy = [...(target.prayedBy ?? []), cleanUid].slice(-200);
      }
      await this.persist();
    }
    return target;
  }

  async createSquad(nameRaw: string, memberInput: Partial<SquadMemberInfo>): Promise<Squad> {
    const store = await this.ensureLoaded();
    const name = sanitizeText(nameRaw, 40);
    if (name.length < 2) {
      throw new Error('Squad name must be at least 2 characters.');
    }

    let code = generateCode();
    let guard = 0;
    while (store.squads[code] && guard < 20) {
      code = generateCode();
      guard += 1;
    }

    const member = normalizeMember(memberInput);
    const squad: Squad = {
      code,
      name,
      createdByUid: member.uid,
      members: [member],
      createdAt: new Date().toISOString(),
      lastNudgeBy: null,
      lastNudgeMessage: null,
      lastNudgeAt: null,
    };

    const keys = Object.keys(store.squads);
    if (keys.length >= MAX_SQUADS) {
      delete store.squads[keys[0]];
    }
    store.squads[code] = squad;
    await this.persist();
    return squad;
  }

  async getSquad(codeRaw: string): Promise<Squad | null> {
    const store = await this.ensureLoaded();
    const code = sanitizeText(codeRaw, 12).toUpperCase();
    return store.squads[code] ?? null;
  }

  async joinSquad(codeRaw: string, memberInput: Partial<SquadMemberInfo>): Promise<Squad | null> {
    const store = await this.ensureLoaded();
    const code = sanitizeText(codeRaw, 12).toUpperCase();
    const squad = store.squads[code];
    if (!squad) return null;

    const member = normalizeMember(memberInput);
    const existingIdx = squad.members.findIndex((m) => m.uid === member.uid);
    if (existingIdx >= 0) {
      squad.members[existingIdx] = member;
    } else if (squad.members.length < 30) {
      squad.members.push(member);
    }

    await this.persist();
    return squad;
  }

  async addSquadNudge(codeRaw: string, fromNameRaw: string, messageRaw: string): Promise<Squad | null> {
    const store = await this.ensureLoaded();
    const code = sanitizeText(codeRaw, 12).toUpperCase();
    const squad = store.squads[code];
    if (!squad) return null;

    const fromName = sanitizeText(fromNameRaw, 32) || 'Student';
    const message = sanitizeText(messageRaw, 140);
    if (message.length < 2) return squad;

    squad.lastNudgeBy = fromName;
    squad.lastNudgeMessage = message;
    squad.lastNudgeAt = new Date().toISOString();
    await this.persist();
    return squad;
  }

  async leaveSquad(codeRaw: string, uidRaw: string): Promise<boolean> {
    const store = await this.ensureLoaded();
    const code = sanitizeText(codeRaw, 12).toUpperCase();
    const squad = store.squads[code];
    if (!squad) return false;

    const uid = sanitizeText(uidRaw, 80);
    squad.members = squad.members.filter((m) => m.uid !== uid);
    if (squad.members.length === 0) {
      delete store.squads[code];
    }
    await this.persist();
    return true;
  }

  async listLeague(): Promise<SquadMember[]> {
    const store = await this.ensureLoaded();
    return Object.values(store.leagueMembers)
      .sort((a, b) => (b.weeklyXp ?? b.xp) - (a.weeklyXp ?? a.xp))
      .slice(0, 100);
  }

  async syncLeagueMember(input: Partial<SquadMember>): Promise<SquadMember[]> {
    const store = await this.ensureLoaded();
    const id = sanitizeText(input.id, 80);
    if (!id) return this.listLeague();

    const member: SquadMember = {
      id,
      name: sanitizeText(input.name, 32) || 'Student',
      tier: VALID_TIERS.has(input.tier as StudentTier) ? (input.tier as StudentTier) : 'trailblazer',
      xp: Math.max(0, Math.min(10000000, Math.floor(Number(input.xp) || 0))),
      weeklyXp: Math.max(0, Math.min(1000000, Math.floor(Number(input.weeklyXp ?? input.xp) || 0))),
      streak: Math.max(0, Math.min(3650, Math.floor(Number(input.streak) || 0))),
      avatarBadge: sanitizeText(input.avatarBadge, 24) || 'flame',
    };

    const keys = Object.keys(store.leagueMembers);
    if (!store.leagueMembers[id] && keys.length >= MAX_LEAGUE) {
      const oldestNonSeed = keys.find((k) => !k.startsWith('sq-'));
      if (oldestNonSeed) delete store.leagueMembers[oldestNonSeed];
    }
    store.leagueMembers[id] = member;
    await this.persist();
    return this.listLeague();
  }
}
