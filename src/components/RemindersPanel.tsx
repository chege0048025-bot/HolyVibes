import { useState } from 'react';
import { Bell, BellOff, Clock, Globe2, ShieldCheck } from 'lucide-react';
import type { NotificationPreferences, NotificationReminderItem } from '../types/holyVibe';
import { getBrowserNotificationPermission } from '../utils/notifications';

interface RemindersPanelProps {
  prefs: NotificationPreferences;
  onUpdatePrefs: (next: NotificationPreferences) => void;
  onNotify: (msg: string) => void;
}

export function RemindersPanel({ prefs, onUpdatePrefs, onNotify }: RemindersPanelProps) {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );

  const handleToggle = (id: NotificationReminderItem['id']) => {
    const nextReminders = prefs.reminders.map((r) =>
      r.id === id ? { ...r, enabled: !r.enabled } : r
    );
    onUpdatePrefs({ ...prefs, reminders: nextReminders });
  };

  const handleTimeChange = (id: NotificationReminderItem['id'], time: string) => {
    if (!/^\d{2}:\d{2}$/.test(time)) return;
    const nextReminders = prefs.reminders.map((r) => (r.id === id ? { ...r, time } : r));
    onUpdatePrefs({ ...prefs, reminders: nextReminders });
  };

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      onNotify('Browser notifications are unavailable here — in-app reminders stay active.');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        onNotify('Notifications enabled! You will receive reminders while HolyVibe is open.');
      } else if (result === 'denied') {
        onNotify('Permission declined — you can still use in-app reminder badges.');
      }
    } catch {
      onNotify('Could not request notification permission in this browser.');
    }
  };

  const enabledCount = prefs.reminders.filter((r) => r.enabled).length;

  return (
    <div className="space-y-5">
      {/* Permission Status Card */}
      <section className="rounded-[28px] hv-card p-6 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#F5EEFF] dark:bg-[#7515E8]/22 text-[#7515E8] dark:text-[#C79BFF]">
              {permission === 'denied' ? (
                <BellOff className="h-6 w-6" />
              ) : (
                <Bell className="h-6 w-6" />
              )}
            </span>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
                Daily Spiritual Reminders
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#777180] dark:text-[#B8ADC9]">
                {enabledCount} of {prefs.reminders.length} reminders active · Gentle, duplicate-free daily timing.
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7515E8] dark:text-[#C79BFF]">
                <Globe2 className="h-3.5 w-3.5" />
                Timezone: {prefs.timezone}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {permission === 'granted' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8FBF3] dark:bg-[#10B981]/20 px-4 py-2 text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                <ShieldCheck className="h-4 w-4" />
                Browser Alerts Enabled
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void handleRequestPermission()}
                className="inline-flex items-center gap-1.5 rounded-full hv-gradient-cta px-4 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <Bell className="h-3.5 w-3.5" />
                Enable Browser Alerts
              </button>
            )}
          </div>
        </div>

        {(permission === 'denied' || permission === 'unsupported') && (
          <p className="rounded-[16px] bg-[#FFF7ED] dark:bg-[#3A2717]/40 border border-[#F5BD43]/35 px-4 py-3 text-xs leading-relaxed text-[#92400E] dark:text-[#FDE68A]">
            {permission === 'denied'
              ? 'Browser notifications are currently blocked. Your custom schedule is still saved and shown inside the HolyVibe bell menu.'
              : 'This browser view does not support system push notifications. Your custom schedule is still saved and shown inside the HolyVibe bell menu.'}
          </p>
        )}

        <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9]">
          Note: Browser reminders fire gently while HolyVibe is open in a tab and never send duplicate alerts on the same day.
        </p>
      </section>

      {/* 5 Custom Reminders */}
      <section className="rounded-[28px] hv-card p-4 sm:p-6 divide-y divide-[#EEE5F2] dark:divide-white/10">
        {prefs.reminders.map((item) => (
          <div
            key={item.id}
            className="py-4 first:pt-2 last:pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#171321] dark:text-white">
                {item.label}
              </p>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9] mt-0.5">
                {item.description}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
              <label className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#E6D7F3] dark:border-white/12 bg-[#FAF6FD] dark:bg-white/[0.04] px-3 py-1.5 text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF]">
                <Clock className="h-3.5 w-3.5 text-[#7515E8] dark:text-[#C79BFF]" />
                <span className="sr-only">Time for {item.label}</span>
                <input
                  type="time"
                  value={item.time}
                  onChange={(e) => handleTimeChange(item.id, e.target.value)}
                  className="bg-transparent outline-none tabular-nums cursor-pointer"
                />
              </label>

              <button
                type="button"
                role="switch"
                aria-checked={item.enabled}
                aria-label={`Toggle ${item.label}`}
                onClick={() => handleToggle(item.id)}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                  item.enabled
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA]'
                    : 'bg-[#E5DBEE] dark:bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    item.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
