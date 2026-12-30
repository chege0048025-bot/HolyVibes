import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  HeartHandshake,
  Sparkles,
} from 'lucide-react';
import {
  getReadingPlanStats,
  READING_PLANS_STORAGE_KEY,
  STUDENT_READING_PLANS,
  toggleReadingPlanDay,
  type ReadingPlan,
  type ReadingPlansProgressMap,
} from '../data/readingPlans';

interface ReadingPlansPanelProps {
  onOpenInReader: (bookName: string, chapter: number) => void;
  onAwardXp?: (xp: number, label: string) => void;
}

function loadReadingPlansProgress(): ReadingPlansProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(READING_PLANS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as ReadingPlansProgressMap)
      : {};
  } catch {
    return {};
  }
}

function saveReadingPlansProgress(map: ReadingPlansProgressMap) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(READING_PLANS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function ReadingPlansPanel({ onOpenInReader, onAwardXp }: ReadingPlansPanelProps) {
  const [progress, setProgress] = useState<ReadingPlansProgressMap>(() =>
    loadReadingPlansProgress()
  );
  const [activePlanId, setActivePlanId] = useState<string>(STUDENT_READING_PLANS[0].id);

  const activePlan: ReadingPlan =
    STUDENT_READING_PLANS.find((p) => p.id === activePlanId) ?? STUDENT_READING_PLANS[0];
  const activeStats = getReadingPlanStats(activePlan, progress);
  const completedSet = new Set(progress[activePlan.id] ?? []);

  const totalCompletedDays = STUDENT_READING_PLANS.reduce(
    (sum, plan) => sum + getReadingPlanStats(plan, progress).completedCount,
    0
  );

  const handleToggleDay = (plan: ReadingPlan, day: number) => {
    const wasDone = (progress[plan.id] ?? []).includes(day);
    const next = toggleReadingPlanDay(progress, plan.id, day);
    setProgress(next);
    saveReadingPlansProgress(next);
    if (!wasDone) {
      onAwardXp?.(plan.xpPerDay, `${plan.title} · Day ${day}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-[28px] hv-card p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
            Offline-Ready Guided Study
          </p>
          <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-[#171321] dark:text-white">
            Student Reading Plans
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#777180] dark:text-[#B8ADC9]">
            Short themed journeys built for busy school days—complete with Scripture links, reflections, and mini-prayers.
          </p>
        </div>
        <div className="rounded-[20px] bg-[#FAF5FF] dark:bg-white/[0.05] border border-[#EEE5F2] dark:border-white/10 px-4 py-3 text-left sm:text-right shrink-0">
          <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Days Finished</p>
          <p className="font-display text-2xl font-extrabold tabular-nums text-[#7515E8] dark:text-[#C79BFF]">
            {totalCompletedDays}
          </p>
        </div>
      </section>

      {/* Plan Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {STUDENT_READING_PLANS.map((plan) => {
          const stats = getReadingPlanStats(plan, progress);
          const selected = plan.id === activePlan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setActivePlanId(plan.id)}
              className={`rounded-[24px] p-5 text-left transition-all cursor-pointer border space-y-3 ${
                selected
                  ? 'hv-card-elevated border-[#7515E8] ring-2 ring-[#7515E8]/20'
                  : 'hv-card border-[#EEE5F2] dark:border-white/10 hover:border-[#7515E8]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${plan.badgeColor}`}>
                  {plan.durationDays} Days
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9] tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {plan.minutesPerDay}m/day
                </span>
              </div>

              <div>
                <h3 className="font-display text-base font-extrabold text-[#171321] dark:text-white leading-snug">
                  {plan.title}
                </h3>
                <p className="mt-1 text-xs text-[#777180] dark:text-[#B8ADC9] leading-relaxed">
                  {plan.subtitle}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold tabular-nums text-[#4B168D] dark:text-[#D8B4FE]">
                  <span>
                    {stats.completedCount}/{stats.totalDays} complete
                  </span>
                  <span>{stats.pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#EFE5F8] dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${plan.accentGradient} transition-all duration-500`}
                    style={{ width: `${stats.pct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Plan Banner + Day Cards */}
      <section className="space-y-4">
        <div
          className={`rounded-[28px] bg-gradient-to-r ${activePlan.accentGradient} text-white p-6 sm:p-7 shadow-[0_18px_40px_-18px_rgba(117,21,232,0.5)] flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
        >
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-white/85">
              <Sparkles className="h-3.5 w-3.5" />
              {activeStats.isCompleted ? 'Plan Complete!' : `Up next · Day ${activeStats.nextDay}`}
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              {activePlan.title}
            </h3>
            <p className="text-xs sm:text-sm text-white/88 max-w-xl">
              {activePlan.subtitle}
            </p>
          </div>
          <div className="shrink-0 text-left sm:text-right tabular-nums">
            <p className="font-display text-3xl font-extrabold text-white">{activeStats.pct}%</p>
            <p className="text-xs font-semibold text-white/85">
              +{activePlan.xpPerDay} XP per day
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {activePlan.days.map((item) => {
            const done = completedSet.has(item.day);
            return (
              <article
                key={`${activePlan.id}-${item.day}`}
                className={`rounded-[24px] border p-5 space-y-3.5 transition-all ${
                  done
                    ? 'border-[#10B981]/35 bg-[#E8FBF3]/60 dark:bg-[#10B981]/10'
                    : 'hv-card border-[#EEE5F2] dark:border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleDay(activePlan, item.day)}
                      aria-label={done ? `Mark Day ${item.day} incomplete` : `Mark Day ${item.day} complete`}
                      className="min-h-[44px] min-w-[44px] -ml-2 -mt-2 rounded-full inline-flex items-center justify-center hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                    >
                      {done ? (
                        <CheckCircle2 className="h-6 w-6 text-[#10B981]" />
                      ) : (
                        <Circle className="h-6 w-6 text-[#C4B5D4] dark:text-[#6B5B85]" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
                        Day {item.day} · {item.reference}
                      </p>
                      <h4 className="font-display text-base font-extrabold text-[#171321] dark:text-white leading-snug">
                        {item.title}
                      </h4>
                    </div>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#433A52] dark:text-[#DDD3EE]">
                  {item.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-[18px] bg-[#FAF5FF] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/8 p-3.5 space-y-1">
                    <p className="text-[11px] font-bold text-[#7515E8] dark:text-[#C79BFF]">
                      Reflect
                    </p>
                    <p className="text-xs leading-relaxed text-[#433A52] dark:text-[#DDD3EE]">
                      {item.reflectionQuestion}
                    </p>
                  </div>
                  <div className="rounded-[18px] bg-[#FFF5EE] dark:bg-white/[0.04] border border-[#F5E0D3] dark:border-white/8 p-3.5 space-y-1">
                    <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D95B0E] dark:text-[#FFB37A]">
                      <HeartHandshake className="h-3.5 w-3.5" />
                      Short Prayer
                    </p>
                    <p className="text-xs leading-relaxed italic text-[#433A52] dark:text-[#DDD3EE]">
                      &ldquo;{item.prayerPrompt}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenInReader(item.book, item.chapter)}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7515E8] to-[#B51CE9] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:opacity-95 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Read {item.book} {item.chapter}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleDay(activePlan, item.day)}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                      done
                        ? 'border-[#10B981]/40 bg-[#E8FBF3] dark:bg-[#10B981]/20 text-[#067A55] dark:text-[#6EE7B7]'
                        : 'border-[#E6D7F3] dark:border-white/15 text-[#4B168D] dark:text-[#E7D8FF] hover:bg-[#F5EEFF] dark:hover:bg-white/10'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{done ? 'Completed' : `Complete Day ${item.day} (+${activePlan.xpPerDay} XP)`}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
