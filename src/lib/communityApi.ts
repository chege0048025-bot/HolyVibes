import type {
  PrayerCategory,
  PrayerRequest,
  Squad,
  SquadMember,
  SquadMemberInfo,
  StudentTier,
} from '../types/holyVibe';

export async function fetchServerPrayers(): Promise<PrayerRequest[] | null> {
  try {
    const res = await fetch('/api/community/prayers', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; prayers?: PrayerRequest[] };
    return data.ok && Array.isArray(data.prayers) ? data.prayers : null;
  } catch {
    return null;
  }
}

export async function postServerPrayer(payload: {
  authorUid: string;
  authorName: string;
  isAnonymous: boolean;
  tier: StudentTier;
  category: PrayerCategory;
  text: string;
}): Promise<PrayerRequest | null> {
  try {
    const res = await fetch('/api/community/prayers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; prayer?: PrayerRequest };
    return data.ok && data.prayer ? data.prayer : null;
  } catch {
    return null;
  }
}

export async function postServerPrayerAmen(
  prayerId: string,
  uid: string
): Promise<PrayerRequest | null> {
  try {
    const res = await fetch(`/api/community/prayers/${encodeURIComponent(prayerId)}/amen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; prayer?: PrayerRequest };
    return data.ok && data.prayer ? data.prayer : null;
  } catch {
    return null;
  }
}

export async function createServerSquad(
  name: string,
  member: SquadMemberInfo
): Promise<Squad | null> {
  try {
    const res = await fetch('/api/community/squads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, member }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; squad?: Squad };
    return data.ok && data.squad ? data.squad : null;
  } catch {
    return null;
  }
}

export async function joinServerSquad(
  code: string,
  member: SquadMemberInfo
): Promise<{ squad?: Squad; error?: string }> {
  try {
    const res = await fetch(`/api/community/squads/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member }),
    });
    const data = (await res.json()) as { ok?: boolean; squad?: Squad; error?: string };
    if (!res.ok || !data.ok || !data.squad) {
      return { error: data.error || 'No squad found with that code.' };
    }
    return { squad: data.squad };
  } catch {
    return { error: 'Offline right now — try joining when connected.' };
  }
}

export async function sendServerSquadNudge(
  code: string,
  fromName: string,
  message: string
): Promise<Squad | null> {
  try {
    const res = await fetch(`/api/community/squads/${encodeURIComponent(code)}/nudge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromName, message }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; squad?: Squad };
    return data.ok && data.squad ? data.squad : null;
  } catch {
    return null;
  }
}

export async function leaveServerSquad(code: string, uid: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/community/squads/${encodeURIComponent(code)}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchServerLeague(): Promise<SquadMember[] | null> {
  try {
    const res = await fetch('/api/community/league', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; standings?: SquadMember[] };
    return data.ok && Array.isArray(data.standings) ? data.standings : null;
  } catch {
    return null;
  }
}

export async function syncServerLeagueMember(member: SquadMember): Promise<SquadMember[] | null> {
  try {
    const res = await fetch('/api/community/league/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; standings?: SquadMember[] };
    return data.ok && Array.isArray(data.standings) ? data.standings : null;
  } catch {
    return null;
  }
}
