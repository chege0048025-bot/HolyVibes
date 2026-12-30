import type { NotificationPreferences, NotificationReminderItem } from '../types/holyVibe';

export const DEFAULT_NOTIFICATION_REMINDERS: NotificationReminderItem[] = [
  {
    id: 'bible',
    label: 'Daily Bible Reminder',
    description: 'Read a chapter or today’s Daily Inspiration word.',
    enabled: true,
    time: '08:00',
  },
  {
    id: 'prayer',
    label: 'Prayer Reminder',
    description: 'Pause for a calm Guided Prayer reflection.',
    enabled: false,
    time: '12:30',
  },
  {
    id: 'trivia',
    label: 'Daily Trivia Reminder',
    description: 'Play today’s featured Scripture challenge.',
    enabled: false,
    time: '17:00',
  },
  {
    id: 'memory',
    label: 'Scripture Memorisation Reminder',
    description: 'Practice recalling your active memory verse.',
    enabled: false,
    time: '19:30',
  },
  {
    id: 'challenge',
    label: 'Challenge Reminder',
    description: 'Keep your streak glowing before the day ends.',
    enabled: false,
    time: '20:30',
  },
];

export function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function createDefaultNotificationPrefs(
  timezone: string = getLocalTimezone()
): NotificationPreferences {
  return {
    reminders: DEFAULT_NOTIFICATION_REMINDERS.map((r) => ({ ...r })),
    timezone,
    lastSentByDate: {},
  };
}

export function normalizeNotificationPrefs(
  raw: NotificationPreferences | null | undefined,
  fallbackPrayerEnabled = false
): NotificationPreferences {
  if (!raw || !Array.isArray(raw.reminders)) {
    const base = createDefaultNotificationPrefs();
    return {
      ...base,
      reminders: base.reminders.map((r) =>
        r.id === 'prayer' ? { ...r, enabled: fallbackPrayerEnabled } : r
      ),
    };
  }

  const byId = new Map(raw.reminders.map((item) => [item.id, item]));
  const merged = DEFAULT_NOTIFICATION_REMINDERS.map((def) => {
    const existing = byId.get(def.id);
    if (!existing) return { ...def };
    const validTime = /^\d{2}:\d{2}$/.test(existing.time) ? existing.time : def.time;
    return {
      ...def,
      enabled: Boolean(existing.enabled),
      time: validTime,
    };
  });

  return {
    reminders: merged,
    timezone: typeof raw.timezone === 'string' && raw.timezone ? raw.timezone : getLocalTimezone(),
    lastSentByDate:
      raw.lastSentByDate && typeof raw.lastSentByDate === 'object' ? { ...raw.lastSentByDate } : {},
  };
}

/**
 * Returns true if the reminder is enabled, matches the current HH:MM window,
 * and has not already been dispatched on the given YYYY-MM-DD date.
 */
export function shouldFireReminder(
  reminder: NotificationReminderItem,
  currentHHMM: string,
  todayIso: string,
  lastSentByDate: Record<string, string> = {}
): boolean {
  if (!reminder.enabled) return false;
  if (lastSentByDate[reminder.id] === todayIso) return false;
  return reminder.time === currentHHMM;
}

export function formatCurrentHHMM(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}
