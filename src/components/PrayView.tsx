import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  EyeOff,
  Flag,
  Globe,
  HandHeart,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { playPrayerBell } from '../lib/soundFX';
import type {
  PersonalPrayer,
  PrayerCategory,
  PrayerReflectionEntry,
  PrayerRequest,
  StudentTier,
  UserProfile,
} from '../types/holyVibe';
import { formatShortPrayerDate } from '../utils/journey';
import {
  getChallengeCompletionStats,
  PRAYER_CHALLENGE_PLANS,
  type PrayerChallengeProgress,
} from '../utils/prayerChallenges';
import { GuidedPrayerRoom } from './GuidedPrayerRoom';

type PraySubTab = 'room' | 'challenges' | 'journal' | 'wall';
type JournalFilter = 'praying' | 'answered';

interface PrayViewProps {
  profile: UserProfile;
  prayers: PrayerRequest[];
  prayedIds: string[];
  hiddenPrayerIds?: string[];
  personalPrayers: PersonalPrayer[];
  prayerReflections?: PrayerReflectionEntry[];
  challengeProgress: PrayerChallengeProgress;
  soundMuted: boolean;
  onCompletePrayerSession: (focusLabel: string) => void;
  onSavePrayerReflection?: (focusLabel: string, text: string) => void;
  onToggleChallengeDay: (challengeId: string, day: number) => void;
  onAddPersonalPrayer: (category: PrayerCategory, text: string) => void;
  onUpdatePersonalPrayer: (prayerId: string, nextText: string, nextCategory: PrayerCategory) => void;
  onMarkPersonalPrayerAnswered: (prayerId: string, testimonyNote?: string) => void;
  onDeletePersonalPrayer: (prayerId: string) => void;
  onAddPrayer: (category: PrayerCategory, text: string, isAnonymous: boolean) => void;
  onPrayAmen: (prayerId: string) => void;
  onHideOrReportPrayer?: (prayerId: string) => void;
}

const CATEGORIES: PrayerCategory[] = ['Exams', 'Family', 'Faith', 'Healing', 'Guidance'];

const TIER_LABEL: Record<StudentTier, string> = {
  explorer: 'Explorer',
  trailblazer: 'Trailblazer',
  scholar: 'Scholar',
};

export function PrayView({
  profile,
  prayers,
  prayedIds,
  hiddenPrayerIds = [],
  personalPrayers,
  prayerReflections = [],
  challengeProgress,
  soundMuted,
  onCompletePrayerSession,
  onSavePrayerReflection,
  onToggleChallengeDay,
  onAddPersonalPrayer,
  onUpdatePersonalPrayer,
  onMarkPersonalPrayerAnswered,
  onDeletePersonalPrayer,
  onAddPrayer,
  onPrayAmen,
  onHideOrReportPrayer,
}: PrayViewProps) {
  const [subTab, setSubTab] = useState<PraySubTab>('room');
  const [activePlanId, setActivePlanId] = useState<string>(PRAYER_CHALLENGE_PLANS[0].id);

  // Personal Journal state
  const [journalFilter, setJournalFilter] = useState<JournalFilter>('praying');
  const [journalSearch, setJournalSearch] = useState('');
  const [journalCategory, setJournalCategory] = useState<PrayerCategory>('Faith');
  const [journalText, setJournalText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editCategory, setEditCategory] = useState<PrayerCategory>('Faith');
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [testimonyDraft, setTestimonyDraft] = useState('');

  // Global Prayer Wall state
  const [wallFilter, setWallFilter] = useState<PrayerCategory | 'All'>('All');
  const [wallCategory, setWallCategory] = useState<PrayerCategory>('Exams');
  const [wallText, setWallText] = useState('');
  const [postAnonymous, setPostAnonymous] = useState(false);
  const [publicConsent, setPublicConsent] = useState(false);
  const [rippleId, setRippleId] = useState<string | null>(null);

  const searchLower = journalSearch.trim().toLowerCase();
  const matchesSearch = (p: PersonalPrayer) =>
    !searchLower ||
    p.text.toLowerCase().includes(searchLower) ||
    p.category.toLowerCase().includes(searchLower) ||
    (p.testimonyNote?.toLowerCase().includes(searchLower) ?? false);

  const prayingItems = personalPrayers.filter((p) => p.status === 'praying');
  const answeredItems = personalPrayers.filter((p) => p.status === 'answered');
  const visibleJournal = (journalFilter === 'praying' ? prayingItems : answeredItems).filter(
    matchesSearch
  );
  const visibleWall = prayers
    .filter((item) => !hiddenPrayerIds.includes(item.id))
    .filter((item) => (wallFilter === 'All' ? true : item.category === wallFilter));

  const activePlan =
    PRAYER_CHALLENGE_PLANS.find((p) => p.id === activePlanId) ?? PRAYER_CHALLENGE_PLANS[0];
  const activePlanStats = getChallengeCompletionStats(activePlan, challengeProgress);
  const activePlanDoneDays = challengeProgress[activePlan.id] ?? [];

  const handleJournalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = journalText.trim();
    if (trimmed.length < 3) return;
    onAddPersonalPrayer(journalCategory, trimmed);
    setJournalText('');
    setJournalFilter('praying');
  };

  const handleSaveEdit = (prayerId: string) => {
    const trimmed = editText.trim();
    if (trimmed.length < 3) return;
    onUpdatePersonalPrayer(prayerId, trimmed, editCategory);
    setEditingId(null);
  };

  const handleConfirmAnswered = (prayerId: string) => {
    onMarkPersonalPrayerAnswered(prayerId, testimonyDraft.trim() || undefined);
    setAnsweringId(null);
    setTestimonyDraft('');
  };

  const handleWallSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = wallText.trim();
    if (trimmed.length < 5 || !publicConsent) return;
    onAddPrayer(wallCategory, trimmed, postAnonymous);
    setWallText('');
    setPublicConsent(false);
  };

  const handlePrayClick = (prayerId: string, alreadyPrayed: boolean) => {
    if (alreadyPrayed) return;
    setRippleId(prayerId);
    playPrayerBell(soundMuted);
    onPrayAmen(prayerId);
    window.setTimeout(() => {
      setRippleId((curr) => (curr === prayerId ? null : curr));
    }, 900);
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-tab Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#D62BEA] dark:text-[#F0ABFC]">
            Prayer Room &amp; Community
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171321] dark:text-white">
            Your Prayer Sanctuary
          </h1>
          <p className="mt-1 text-sm text-[#777180] dark:text-[#B8ADC9]">
            Guided prayer, structured multi-day plans, private journal, and synced student prayer wall.
          </p>
        </div>

        <div
          className="grid grid-cols-2 sm:inline-flex rounded-[20px] border border-[#EEE5F2] dark:border-white/10 bg-white/90 dark:bg-[#1B142C] p-1 gap-1 shrink-0 shadow-xs"
          role="tablist"
          aria-label="Prayer Sanctuary sections"
        >
          {[
            { id: 'room' as const, label: 'Guided', icon: Sparkles },
            { id: 'challenges' as const, label: 'Plans', icon: CalendarCheck2 },
            { id: 'journal' as const, label: `Journal (${prayingItems.length})`, icon: NotebookPen },
            { id: 'wall' as const, label: 'Wall', icon: Globe },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[15px] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white shadow-sm'
                    : 'text-[#777180] dark:text-[#B8ADC9] hover:bg-[#F5EEFF] dark:hover:bg-white/6'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: GUIDED AMBIENT PRAYER ROOM */}
      {subTab === 'room' && (
        <GuidedPrayerRoom
          tier={profile.tier}
          globalMuted={soundMuted}
          onCompleteSession={onCompletePrayerSession}
          onSaveReflection={onSavePrayerReflection}
        />
      )}

      {/* SECTION 2: STRUCTURED PRAYER CHALLENGES (3, 7, 14, 21, 30 days) */}
      {subTab === 'challenges' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            {PRAYER_CHALLENGE_PLANS.map((plan) => {
              const stats = getChallengeCompletionStats(plan, challengeProgress);
              const selected = plan.id === activePlan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setActivePlanId(plan.id)}
                  className={`rounded-[24px] p-4 text-left transition-all cursor-pointer flex flex-col justify-between ${
                    selected
                      ? 'bg-white dark:bg-[#23193C] ring-2 ring-[#7515E8] shadow-[0_16px_34px_-16px_rgba(117,21,232,0.34)]'
                      : 'hv-card hover:-translate-y-0.5'
                  }`}
                >
                  <div>
                    <span
                      className={`inline-flex h-8 px-2.5 items-center rounded-full bg-gradient-to-r ${plan.accentGradient} text-white text-[11px] font-bold`}
                    >
                      {plan.durationDays} Days
                    </span>
                    <h2 className="mt-2.5 font-display text-sm sm:text-base font-bold text-[#171321] dark:text-white leading-snug">
                      {plan.title}
                    </h2>
                  </div>
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-semibold tabular-nums text-[#777180] dark:text-[#B8ADC9]">
                      <span>{stats.completedDays}/{plan.durationDays} done</span>
                      <span>{stats.percent}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EEE5F2] dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${plan.accentGradient} transition-all duration-500`}
                        style={{ width: `${stats.percent}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <section className="rounded-[28px] hv-card p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
                  Active Prayer Challenge
                </p>
                <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
                  {activePlan.title}
                </h2>
                <p className="mt-1 text-sm text-[#777180] dark:text-[#B8ADC9]">{activePlan.subtitle}</p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <p className="font-display text-2xl font-extrabold text-[#7515E8] dark:text-[#C79BFF] tabular-nums">
                  {activePlanStats.percent}%
                </p>
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9] tabular-nums">
                  {activePlanStats.isComplete
                    ? 'Challenge Complete!'
                    : `Next up: Day ${activePlanStats.nextDay}`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activePlan.days.map((item) => {
                const done = activePlanDoneDays.includes(item.day);
                return (
                  <button
                    key={item.day}
                    type="button"
                    onClick={() => onToggleChallengeDay(activePlan.id, item.day)}
                    aria-pressed={done}
                    className={`rounded-[20px] border p-4 text-left transition-all cursor-pointer flex items-start gap-3.5 ${
                      done
                        ? 'bg-[#E9FBF3] dark:bg-[#143328]/60 border-[#10B981]/40'
                        : 'bg-[#FAF6FD] dark:bg-white/[0.03] border-[#EEE5F2] dark:border-white/10 hover:border-[#D6AEFF]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition-colors ${
                        done
                          ? 'bg-[#10B981] text-white'
                          : 'bg-[#F2E9FF] dark:bg-[#2C1B49] text-[#7515E8] dark:text-[#C79BFF]'
                      }`}
                    >
                      {done ? <Check className="h-4 w-4 stroke-[3]" /> : item.day}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`font-display text-sm font-bold ${done ? 'text-[#047857] dark:text-[#6EE7B7]' : 'text-[#171321] dark:text-white'}`}>
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#6B617A] dark:text-[#C8BCDC]">
                        {item.focus}
                      </p>
                      <p className="mt-1.5 font-scripture italic text-xs text-[#7515E8] dark:text-[#C79BFF]">
                        {item.scriptureRef}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 3: PERSONAL ANSWERED PRAYER JOURNAL */}
      {subTab === 'journal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Private Prayer Form */}
          <section className="lg:col-span-5 rounded-[28px] hv-card p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
                Private Prayer Entry
              </h2>
              <p className="mt-1 text-xs text-[#777180] dark:text-[#B8ADC9]">
                Saved privately to your device so you can edit, pray over, and celebrate answered prayers.
              </p>
            </div>

            <form onSubmit={handleJournalSubmit} className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setJournalCategory(cat)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition-all cursor-pointer ${
                      journalCategory === cat
                        ? 'bg-[#7515E8] border-[#7515E8] text-white'
                        : 'border-[#EEE5F2] dark:border-white/12 text-[#6B617A] dark:text-[#C8BCDC] hover:border-[#D6AEFF]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <textarea
                value={journalText}
                onChange={(e) => setJournalText(e.target.value)}
                rows={4}
                maxLength={500}
                placeholder="Write what is on your heart today..."
                className="w-full rounded-[18px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-4 py-3 text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
              />

              <button
                type="submit"
                disabled={journalText.trim().length < 3}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full hv-gradient-cta px-5 py-3 text-sm font-bold text-white transition-all cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Save to My Journal
              </button>
            </form>

            <div className="rounded-[22px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/12 p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-xs font-bold text-[#4B168D] dark:text-[#E9D5FF]">
                  Testimonies Recorded
                </p>
                <p className="text-[11px] text-[#6B617A] dark:text-[#C8BCDC]">
                  Answered prayers saved forever on your journey.
                </p>
              </div>
              <span className="font-display text-2xl font-extrabold tabular-nums text-[#7515E8] dark:text-[#F5BD43]">
                {answeredItems.length}
              </span>
            </div>

            {prayerReflections.length > 0 && (
              <div className="rounded-[22px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 p-4 space-y-2.5">
                <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
                  Recent Private Reflections ({prayerReflections.length})
                </p>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {prayerReflections.slice(0, 6).map((ref) => (
                    <div
                      key={ref.id}
                      className="rounded-[14px] bg-white dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/8 p-2.5 text-xs space-y-0.5"
                    >
                      <p className="font-bold text-[#4B168D] dark:text-[#E9D5FF]">
                        {ref.focusLabel} ·{' '}
                        <span className="font-normal text-[#777180] dark:text-[#B8ADC9]">
                          {formatShortPrayerDate(ref.createdAt)}
                        </span>
                      </p>
                      <p className="text-[#4E4658] dark:text-[#D9CFE8] leading-relaxed">{ref.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Journal Entries List */}
          <section className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex rounded-full border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-1 gap-1 shadow-xs self-start">
                <button
                  type="button"
                  onClick={() => setJournalFilter('praying')}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    journalFilter === 'praying'
                      ? 'bg-[#7515E8] text-white'
                      : 'text-[#777180] dark:text-[#B8ADC9]'
                  }`}
                >
                  Praying For ({prayingItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setJournalFilter('answered')}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    journalFilter === 'answered'
                      ? 'bg-[#10B981] text-white'
                      : 'text-[#777180] dark:text-[#B8ADC9]'
                  }`}
                >
                  Answered ({answeredItems.length})
                </button>
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="h-3.5 w-3.5 text-[#9C93AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={journalSearch}
                  onChange={(e) => setJournalSearch(e.target.value)}
                  placeholder="Search my journal..."
                  aria-label="Search private prayer journal"
                  className="w-full rounded-full border border-[#E4D8EE] dark:border-white/15 bg-white dark:bg-[#1B142C] pl-8 pr-3 py-1.5 text-xs text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
                />
              </div>
            </div>

            {visibleJournal.length === 0 ? (
              <div className="rounded-[28px] hv-card p-10 text-center space-y-2">
                <NotebookPen className="mx-auto h-8 w-8 text-[#7515E8]/70" />
                <h3 className="font-display text-base font-bold text-[#171321] dark:text-white">
                  {journalFilter === 'praying'
                    ? 'Your prayer journal is ready'
                    : 'No answered prayers recorded yet'}
                </h3>
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9] max-w-sm mx-auto">
                  {journalFilter === 'praying'
                    ? 'Write a private prayer request to bring your hopes and gratitude before God.'
                    : 'When God answers a request, tap “Mark as Answered” to preserve the testimony.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleJournal.map((item) => {
                  const isAnswered = item.status === 'answered';
                  const isEditing = editingId === item.id;
                  const isAnswering = answeringId === item.id;

                  return (
                    <article
                      key={item.id}
                      className={`rounded-[24px] border p-5 space-y-3 transition-all ${
                        isAnswered
                          ? 'border-[#10B981]/35 bg-[#E9FBF3] dark:bg-[#143328]/55'
                          : 'hv-card'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          <span className={isAnswered ? 'text-[#047857] dark:text-[#6EE7B7]' : 'text-[#7515E8] dark:text-[#C79BFF]'}>
                            {item.category}
                          </span>
                          <span className="text-[#C6BBD3]">·</span>
                          <span className="text-[#777180] dark:text-[#B8ADC9]">
                            {formatShortPrayerDate(item.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {!isEditing && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(item.id);
                                setEditText(item.text);
                                setEditCategory(item.category);
                              }}
                              aria-label="Edit journal entry"
                              className="text-[#9C93AA] hover:text-[#7515E8] transition-colors cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeletePersonalPrayer(item.id)}
                            aria-label="Delete journal entry"
                            className="text-[#9C93AA] hover:text-rose-500 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {CATEGORIES.map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setEditCategory(cat)}
                                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                                  editCategory === cat
                                    ? 'bg-[#7515E8] text-white'
                                    : 'bg-[#F5EEFF] dark:bg-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
                                }`}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={3}
                            maxLength={500}
                            className="w-full rounded-[14px] border border-[#E4D8EE] dark:border-white/15 bg-white dark:bg-[#140E22] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#7515E8]"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(item.id)}
                              className="rounded-full bg-[#7515E8] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#777180] hover:text-[#171321] cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm leading-relaxed text-[#171321] dark:text-[#F8F4FF]">
                            {item.text}
                          </p>
                          {item.testimonyNote && (
                            <p className="rounded-[14px] bg-white/70 dark:bg-black/20 px-3 py-2 text-xs italic text-[#065F46] dark:text-[#A7F3D0]">
                              Testimony: {item.testimonyNote}
                            </p>
                          )}
                        </>
                      )}

                      {!isEditing && (
                        <div className="pt-2 border-t border-[#EEE5F2] dark:border-white/10">
                          {isAnswered ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                              <CheckCircle2 className="h-4 w-4" />
                              Answered on {formatShortPrayerDate(item.answeredAt || item.createdAt)}
                            </span>
                          ) : isAnswering ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={testimonyDraft}
                                onChange={(e) => setTestimonyDraft(e.target.value)}
                                maxLength={240}
                                placeholder="Optional testimony note (how God answered)..."
                                className="w-full rounded-[14px] border border-[#E4D8EE] dark:border-white/15 bg-white dark:bg-[#140E22] px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#10B981]"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmAnswered(item.id)}
                                  className="rounded-full bg-[#10B981] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                                >
                                  Confirm Answered (+40 XP)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAnsweringId(null);
                                    setTestimonyDraft('');
                                  }}
                                  className="rounded-full px-3 py-1.5 text-xs font-semibold text-[#777180] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAnsweringId(item.id)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] hover:bg-[#059669] px-4 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Mark as Answered
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SECTION 4: LIVE GLOBAL STUDENT PRAYER WALL */}
      {subTab === 'wall' && (
        <div className="space-y-6">
          <section className="rounded-[28px] hv-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#171321] dark:text-white">
                  Share on the Global Student Wall
                </h2>
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                  Post with your first name or stay anonymous. Fellow students can pray for you live.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPostAnonymous((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  postAnonymous
                    ? 'border-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/25 text-[#4B168D] dark:text-[#E9D5FF]'
                    : 'border-[#EEE5F2] dark:border-white/15 text-[#6B617A] dark:text-[#C8BCDC]'
                }`}
              >
                {postAnonymous ? <EyeOff className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                {postAnonymous ? 'Posting Anonymously' : `Posting as ${profile.displayName.split(' ')[0]}`}
              </button>
            </div>

            <form onSubmit={handleWallSubmit} className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setWallCategory(cat)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      wallCategory === cat
                        ? 'bg-[#7515E8] border-[#7515E8] text-white'
                        : 'border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={wallText}
                  onChange={(e) => setWallText(e.target.value)}
                  maxLength={320}
                  placeholder="Share a prayer request with fellow believers..."
                  className="flex-1 rounded-full border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-5 py-3 text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
                />
                <button
                  type="submit"
                  disabled={wallText.trim().length < 5 || !publicConsent}
                  className="inline-flex items-center justify-center gap-2 rounded-full hv-gradient-cta px-6 py-3 text-sm font-bold text-white transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Post Request
                </button>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#6B617A] dark:text-[#C8BCDC] cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={publicConsent}
                  onChange={(e) => setPublicConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#7515E8] cursor-pointer"
                />
                <span>
                  I consent to sharing this prayer request publicly on the HolyVibe community wall (my private journal stays private).
                </span>
              </label>
            </form>
          </section>

          <div className="flex flex-wrap items-center gap-2">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setWallFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                  wallFilter === cat
                    ? 'bg-[#7515E8] text-white border-[#7515E8]'
                    : 'bg-white dark:bg-[#1B142C] border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC] hover:border-[#D6AEFF]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {visibleWall.length === 0 ? (
            <div className="rounded-[28px] hv-card p-10 text-center space-y-2">
              <HandHeart className="mx-auto h-8 w-8 text-[#D62BEA]/70" />
              <h3 className="font-display text-base font-bold text-[#171321] dark:text-white">
                No requests in {wallFilter} yet
              </h3>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                Be the first student to share a request or switch back to All categories.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleWall.map((item) => {
                const alreadyPrayed =
                  Boolean(item.hasPrayed) ||
                  prayedIds.includes(item.id) ||
                  (item.prayedBy?.includes(profile.uid) ?? false);
                const count = item.prayedCount ?? item.amenCount ?? 0;
                const isRippling = rippleId === item.id;

                return (
                  <article
                    key={item.id}
                    className="rounded-[24px] hv-card p-5 flex flex-col justify-between gap-4 relative overflow-hidden"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#171321] dark:text-white truncate">
                            {item.isAnonymous ? 'Anonymous Student' : item.authorName}
                          </p>
                          <p className="text-[11px] font-medium text-[#777180] dark:text-[#B8ADC9]">
                            {item.tier ? TIER_LABEL[item.tier] : 'Student'} · {formatShortPrayerDate(item.createdAt)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#F5EEFF] dark:bg-[#7515E8]/25 px-2.5 py-1 text-[11px] font-bold text-[#7515E8] dark:text-[#D8B4FE]">
                          {item.category}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-[#4E4658] dark:text-[#D9CFE8]">
                        {item.text}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#EEE5F2] dark:border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-semibold text-[#777180] dark:text-[#B8ADC9] tabular-nums truncate">
                          {count} {count === 1 ? 'prayer' : 'prayers'} lifted
                        </span>
                        {onHideOrReportPrayer && item.authorUid !== profile.uid && (
                          <button
                            type="button"
                            onClick={() => onHideOrReportPrayer(item.id)}
                            aria-label="Hide or report prayer request"
                            title="Hide / Report request"
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#A39AB0] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={alreadyPrayed}
                        onClick={() => handlePrayClick(item.id, alreadyPrayed)}
                        className={`relative overflow-hidden inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer disabled:cursor-default ${
                          alreadyPrayed
                            ? 'bg-[#E9FBF3] dark:bg-[#143328] text-[#047857] dark:text-[#6EE7B7]'
                            : 'bg-[#F5EEFF] dark:bg-[#7515E8]/25 text-[#4B168D] dark:text-[#E9D5FF] hover:bg-[#7515E8] hover:text-white active:scale-[0.98]'
                        }`}
                      >
                        {isRippling && (
                          <motion.span
                            initial={{ scale: 0.2, opacity: 0.75 }}
                            animate={{ scale: 3.6, opacity: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="absolute inset-0 m-auto h-8 w-8 rounded-full bg-[#F5BD43]/60 pointer-events-none"
                          />
                        )}
                        <span aria-hidden="true">🙏</span>
                        <span>{alreadyPrayed ? 'Prayed' : 'I Prayed'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
