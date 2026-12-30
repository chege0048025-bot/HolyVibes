import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  Coins,
  Flame,
  HeartHandshake,
  Home,
  Moon,
  Sun,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TIER_LIST } from '../data/content';
import type { NavTab, UserProfile } from '../types/holyVibe';
import { calculateLevelInfo, getRhythmProgress } from '../utils/progression';
import { AvatarBadge } from './AvatarBadge';
import { HolyEmblem } from './HolyEmblem';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  profile: UserProfile;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onToggleDarkMode: () => void;
  soundMuted: boolean;
  onToggleSoundMute: () => void;
  prayerReminderEnabled?: boolean;
  onTogglePrayerReminder?: () => void;
  onOpenReminders?: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'bible', label: 'Bible', icon: BookOpen },
  { id: 'arena', label: 'Challenges', icon: Trophy },
  { id: 'pray', label: 'Prayer', icon: HeartHandshake },
  { id: 'profile', label: 'Profile', icon: User },
];

export function AppShell({
  profile,
  activeTab,
  onSelectTab,
  onToggleDarkMode,
  soundMuted,
  onToggleSoundMute,
  prayerReminderEnabled = false,
  onTogglePrayerReminder,
  onOpenReminders,
  children,
}: AppShellProps) {
  const tierMeta = TIER_LIST.find((t) => t.id === profile.tier) ?? TIER_LIST[1];
  const levelInfo = calculateLevelInfo(profile.xp);
  const rhythmStats = getRhythmProgress(profile.dailyRhythm);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  const incompleteCount = rhythmStats.totalCount - rhythmStats.completedCount;

  return (
    <div className="min-h-screen hv-ambient-bg text-[#171321] dark:text-[#F8F4FF] flex relative">
      {/* Desktop Left Side Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 bg-white/85 dark:bg-[#171126]/92 backdrop-blur-xl border-r border-[#EEE5F2] dark:border-white/10 z-30">
        <div className="h-20 px-6 flex items-center gap-3">
          <HolyEmblem size="sm" glow={false} />
          <span className="font-display text-xl font-extrabold tracking-tight text-[#171321] dark:text-white whitespace-nowrap shrink-0">
            HolyVibe
          </span>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-[18px] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#B51CE9] text-white shadow-[0_10px_22px_-10px_rgba(117,21,232,0.55)]'
                    : 'text-[#777180] dark:text-[#B8ADC9] hover:bg-[#F5EEFF] dark:hover:bg-white/6 hover:text-[#4B168D] dark:hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EEE5F2] dark:border-white/10 space-y-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className="w-full flex items-center gap-3 rounded-[20px] p-2.5 bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 hover:border-[#D6AEFF] transition-all text-left cursor-pointer"
          >
            <AvatarBadge avatarId={profile.avatarEmoji} size="md" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold truncate text-[#171321] dark:text-white">
                {profile.displayName}
              </p>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9] truncate">
                {tierMeta.name} · {tierMeta.translation}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 h-14 sm:h-[68px] bg-[#FFF9F6]/86 dark:bg-[#110C1D]/86 backdrop-blur-xl border-b border-[#EEE5F2]/80 dark:border-white/8">
          <div className="h-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
            {/* Mobile brand */}
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="flex items-center gap-2 lg:hidden shrink-0 cursor-pointer"
            >
              <HolyEmblem size="sm" glow={false} />
              <span className="font-display text-[17px] font-extrabold tracking-tight text-[#171321] dark:text-white whitespace-nowrap">
                HolyVibe
              </span>
            </button>

            {/* Desktop subtle tier + level readout */}
            <div className="hidden lg:flex items-center gap-2.5 text-xs font-medium text-[#777180] dark:text-[#B8ADC9] min-w-0">
              <span className="font-semibold text-[#171321] dark:text-white whitespace-nowrap">
                {tierMeta.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{tierMeta.translation} Translation</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap tabular-nums">
                Level {levelInfo.level} {levelInfo.rankTitle}
              </span>
            </div>

            {/* Right metric & action strip */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <div
                className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold tabular-nums whitespace-nowrap text-[#777180] dark:text-[#B8ADC9] mr-1"
                aria-label={`${profile.streakCount} day streak, Level ${levelInfo.level}, ${profile.talents} Talents`}
              >
                <span className="inline-flex items-center gap-1 text-[#FF8A32] font-bold">
                  <Flame className="h-3.5 w-3.5 shrink-0 fill-[#FF8A32]/25 text-[#FF8A32]" />
                  {profile.streakCount}d
                </span>
                <span className="text-[#D4C8E2] dark:text-white/20" aria-hidden="true">·</span>
                <span className="hidden md:inline text-[#7515E8] dark:text-[#C79BFF] font-bold">
                  Lv.{levelInfo.level} ({profile.xp} XP)
                </span>
                <span className="hidden md:inline text-[#D4C8E2] dark:text-white/20" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#C27803] dark:text-[#F5BD43] font-bold">
                  <Coins className="h-3.5 w-3.5 shrink-0 text-[#F5BD43]" />
                  {profile.talents}
                </span>
              </div>

              {/* Mobile compact streak readout + install chip */}
              <div className="sm:hidden flex items-center gap-1.5 mr-0.5">
                <PWAInstallButton compact />
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF8A32] tabular-nums whitespace-nowrap"
                  aria-label={`${profile.streakCount} day streak`}
                >
                  <Flame className="h-3.5 w-3.5 shrink-0 fill-[#FF8A32]/25 text-[#FF8A32]" />
                  {profile.streakCount}d
                </span>
              </div>

              {/* Notifications popover */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Daily reminders"
                  aria-expanded={notifOpen}
                  className="relative inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/12 text-[#4B168D] dark:text-[#D8B4FE] hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0 shadow-xs"
                >
                  <Bell className="h-4 w-4" />
                  {incompleteCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#FF8A32] ring-2 ring-white dark:ring-[#1B142C]"
                    />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-[22px] hv-card-elevated p-4 z-50">
                    <div className="flex items-center justify-between">
                      <p className="font-display text-sm font-bold text-[#171321] dark:text-white">
                        Daily Rhythm
                      </p>
                      <span className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF] tabular-nums">
                        {rhythmStats.completedCount}/{rhythmStats.totalCount} done
                      </span>
                    </div>
                    <div className="mt-3 space-y-2 text-xs">
                      {[
                        { done: profile.dailyRhythm.read, label: 'Read Scripture', tab: 'bible' as NavTab },
                        { done: profile.dailyRhythm.pray, label: 'Pause & Pray', tab: 'pray' as NavTab },
                        { done: profile.dailyRhythm.play, label: 'Daily Challenge', tab: 'arena' as NavTab },
                      ].map((row) => (
                        <button
                          key={row.label}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onSelectTab(row.tab);
                          }}
                          className="w-full flex items-center justify-between rounded-[14px] px-3 py-2 bg-[#FAF6FD] dark:bg-white/[0.04] hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <span className={row.done ? 'line-through text-[#777180] dark:text-[#B8ADC9]' : 'font-semibold text-[#171321] dark:text-white'}>
                            {row.label}
                          </span>
                          {row.done ? (
                            <Check className="h-3.5 w-3.5 text-[#10B981]" />
                          ) : (
                            <span className="text-[#7515E8] dark:text-[#C79BFF] font-semibold">Open</span>
                          )}
                        </button>
                      ))}
                    </div>
                    {onTogglePrayerReminder && (
                      <div className="mt-3 pt-3 border-t border-[#EEE5F2] dark:border-white/10 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                          Prayer reminder
                        </span>
                        <button
                          type="button"
                          onClick={onTogglePrayerReminder}
                          aria-pressed={prayerReminderEnabled}
                          className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            prayerReminderEnabled
                              ? 'bg-[#7515E8] text-white'
                              : 'bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-[#D8B4FE]'
                          }`}
                        >
                          {prayerReminderEnabled ? 'On' : 'Off'}
                        </button>
                      </div>
                    )}
                    {onOpenReminders && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onOpenReminders();
                        }}
                        className="mt-2.5 w-full rounded-[14px] bg-[#F5EEFF] dark:bg-[#7515E8]/20 hover:bg-[#EADBFB] dark:hover:bg-[#7515E8]/30 px-3 py-2 text-xs font-bold text-[#7515E8] dark:text-[#D8B4FE] transition-colors cursor-pointer"
                      >
                        Manage all reminders
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onToggleSoundMute}
                aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                title={soundMuted ? 'Sound Off (Click to Unmute)' : 'Sound On (Click to Mute)'}
                className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/12 text-[#4B168D] dark:text-[#D8B4FE] hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0 shadow-xs"
              >
                {soundMuted ? (
                  <VolumeX className="h-4 w-4 text-[#9C93AA]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              {/* Signature deep violet circular theme toggle matching visual reference */}
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={profile.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#341663] to-[#4B168D] dark:from-[#F5BD43] dark:to-[#FF8A32] text-white dark:text-[#171321] shadow-[0_8px_18px_-6px_rgba(75,22,141,0.55)] hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                {profile.darkMode ? <Sun className="h-4 w-4 stroke-[2.25]" /> : <Moon className="h-4 w-4 stroke-[2.25]" />}
              </button>
            </div>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Floating Rounded Navigation Dock (< 15% combined sticky height) */}
      <div className="lg:hidden fixed bottom-2.5 left-3 right-3 z-30 pb-safe pointer-events-none flex justify-center">
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto w-full max-w-md h-[60px] rounded-[26px] bg-white/92 dark:bg-[#1B142C]/94 backdrop-blur-xl border border-[#E7DAF4] dark:border-white/14 hv-shadow-nav grid grid-cols-5 items-center px-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center h-[48px] min-h-[44px] rounded-[20px] transition-all duration-150 cursor-pointer active:scale-95 ${
                  active
                    ? 'text-[#7515E8] dark:text-[#D8B4FE]'
                    : 'text-[#8A8099] dark:text-[#988BAD] hover:text-[#4B168D] dark:hover:text-white'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full px-3.5 py-1 transition-all ${
                    active ? 'bg-gradient-to-r from-[#7515E8]/14 via-[#D62BEA]/12 to-[#FF8A32]/14 dark:from-[#7515E8]/35 dark:to-[#D62BEA]/25' : ''
                  }`}
                >
                  <Icon className={`h-[19px] w-[19px] ${active ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} aria-hidden="true" />
                </span>
                <span className={`mt-0.5 text-[10px] tracking-tight whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
      <OfflineIndicator />
    </div>
  );
}
