import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Heart,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AmbientPrayerAudio,
  playPrayerBell,
  type AmbientSoundscape,
} from '../lib/soundFX';
import type { StudentTier } from '../types/holyVibe';
import {
  getCuratedGuidedOutline,
  GUIDED_PRAYER_FOCUSES,
  type GuidedPrayerFocusId,
  type GuidedPrayerOutline,
} from '../utils/journey';

interface GuidedPrayerRoomProps {
  tier: StudentTier;
  globalMuted: boolean;
  onCompleteSession: (focusLabel: string) => void;
  onSaveReflection?: (focusLabel: string, text: string) => void;
}

const DURATION_OPTIONS: { minutes: number; label: string }[] = [
  { minutes: 3, label: '3m' },
  { minutes: 5, label: '5m' },
  { minutes: 10, label: '10m' },
  { minutes: 15, label: '15m' },
];

const FOCUS_ICONS: Record<GuidedPrayerFocusId, typeof Sparkles> = {
  'exam-focus': Compass,
  'peace-anxiety': Heart,
  'morning-gratitude': Sun,
  'morning-prayer': Sun,
  'evening-prayer': Sparkles,
  repentance: Heart,
  'friends-family': Users,
  forgiveness: Sparkles,
  protection: Shield,
  relationships: Heart,
  purpose: Compass,
  'spiritual-growth': Sprout,
};

const FOCUS_ACCENT_STYLES: Record<'gold' | 'sage' | 'coral' | 'amethyst', string> = {
  gold: 'border-[#F5BD43] bg-[#FFF4D6] dark:bg-[#F5BD43]/16 text-[#9B6300] dark:text-[#FFD97D]',
  sage: 'border-[#10B981] bg-[#E8FBF3] dark:bg-[#10B981]/16 text-[#067A55] dark:text-[#6EE7B7]',
  coral: 'border-[#FF8A32] bg-[#FFF0E2] dark:bg-[#FF8A32]/16 text-[#C2540A] dark:text-[#FFB37A]',
  amethyst: 'border-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/22 text-[#7515E8] dark:text-[#D4B3FF]',
};

type BreathPatternId = 'rest' | 'box' | 'calm';

const BREATH_PATTERNS: Record<
  BreathPatternId,
  { label: string; inhale: number; hold: number; exhale: number; rest: number }
> = {
  rest: { label: '4-2-6 Rest', inhale: 4, hold: 2, exhale: 6, rest: 0 },
  box: { label: '4-4-4-4 Box', inhale: 4, hold: 4, exhale: 4, rest: 4 },
  calm: { label: '4-7-8 Calm', inhale: 4, hold: 7, exhale: 8, rest: 0 },
};

const SOUNDSCAPE_OPTIONS: { id: AmbientSoundscape; label: string }[] = [
  { id: 'pad', label: 'Warm Pad' },
  { id: 'rain', label: 'Soft Rain' },
  { id: 'breeze', label: 'Breeze & Chimes' },
  { id: 'silence', label: 'Stillness' },
];

function getBreathPrompt(elapsedSec: number, isRunning: boolean, patternId: BreathPatternId): string {
  if (!isRunning) return 'Be still';
  const p = BREATH_PATTERNS[patternId];
  const cycle = p.inhale + p.hold + p.exhale + p.rest;
  const pos = elapsedSec % cycle;
  if (pos < p.inhale) return `Inhale · ${p.inhale - pos}s`;
  if (pos < p.inhale + p.hold) return `Hold · ${p.inhale + p.hold - pos}s`;
  if (pos < p.inhale + p.hold + p.exhale) return `Exhale · ${p.inhale + p.hold + p.exhale - pos}s`;
  return `Rest · ${cycle - pos}s`;
}

function getBreathScale(elapsedSec: number, isRunning: boolean, patternId: BreathPatternId): number {
  if (!isRunning) return 1;
  const p = BREATH_PATTERNS[patternId];
  const cycle = p.inhale + p.hold + p.exhale + p.rest;
  const pos = elapsedSec % cycle;
  if (pos < p.inhale) return 1.1;
  if (pos < p.inhale + p.hold) return 1.12;
  return 0.94;
}

export function GuidedPrayerRoom({
  tier,
  globalMuted,
  onCompleteSession,
  onSaveReflection,
}: GuidedPrayerRoomProps) {
  const ringGradientId = useId();
  const [selectedFocusId, setSelectedFocusId] = useState<GuidedPrayerFocusId>('peace-anxiety');
  const [outline, setOutline] = useState<GuidedPrayerOutline>(() =>
    getCuratedGuidedOutline('peace-anxiety')
  );
  const [outlineSource, setOutlineSource] = useState<'gemini' | 'curated'>('curated');
  const [isLoadingOutline, setIsLoadingOutline] = useState(false);

  const [durationMinutes, setDurationMinutes] = useState<number>(5);
  const [customMinInput, setCustomMinInput] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(300);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [ambientMuted, setAmbientMuted] = useState<boolean>(globalMuted);
  const [soundscape, setSoundscape] = useState<AmbientSoundscape>('pad');
  const [volume, setVolume] = useState<number>(0.7);
  const [breathPattern, setBreathPattern] = useState<BreathPatternId>('rest');
  const [sessionCompleted, setSessionCompleted] = useState<boolean>(false);
  const [reflectionDraft, setReflectionDraft] = useState<string>('');
  const [reflectionSaved, setReflectionSaved] = useState<boolean>(false);
  const [activePartIndex, setActivePartIndex] = useState<number>(0);

  const ambientRef = useRef<AmbientPrayerAudio | null>(null);
  const autoCompletedRef = useRef<boolean>(false);

  const totalSeconds = durationMinutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const progressRatio = Math.min(1, elapsedSeconds / Math.max(1, totalSeconds));

  const selectedFocus =
    GUIDED_PRAYER_FOCUSES.find((f) => f.id === selectedFocusId) ?? GUIDED_PRAYER_FOCUSES[1];

  // Keep ambient audio mute aligned when user toggles global mute in header
  useEffect(() => {
    setAmbientMuted(globalMuted);
    ambientRef.current?.setMuted(globalMuted);
  }, [globalMuted]);

  // Clean up ambient synth on unmount
  useEffect(() => {
    return () => {
      ambientRef.current?.stop();
    };
  }, []);

  // Countdown timer & breathing cycle progression
  useEffect(() => {
    if (!isRunning) return;
    if (secondsLeft <= 0) {
      setIsRunning(false);
      ambientRef.current?.stop();
      if (!autoCompletedRef.current) {
        autoCompletedRef.current = true;
        setSessionCompleted(true);
        playPrayerBell(globalMuted);
        onCompleteSession(selectedFocus.label);
      }
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        const next = Math.max(0, prev - 1);
        const pct = (totalSeconds - next) / Math.max(1, totalSeconds);
        if (pct < 0.34) setActivePartIndex(0);
        else if (pct < 0.72) setActivePartIndex(1);
        else setActivePartIndex(2);
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [globalMuted, isRunning, onCompleteSession, secondsLeft, selectedFocus.label, totalSeconds]);

  const handleSelectFocus = async (focusId: GuidedPrayerFocusId) => {
    setSelectedFocusId(focusId);
    setSessionCompleted(false);
    autoCompletedRef.current = false;
    setActivePartIndex(0);

    // Immediately show curated outline for instant calm UX
    setOutline(getCuratedGuidedOutline(focusId));
    setOutlineSource('curated');
    setIsLoadingOutline(true);

    const meta = GUIDED_PRAYER_FOCUSES.find((f) => f.id === focusId);
    try {
      const res = await fetch('/api/prayer/guided-outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusId,
          focusLabel: meta?.label || focusId,
          tier,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          outline?: GuidedPrayerOutline;
          source?: 'gemini' | 'curated';
        };
        if (data.outline?.adoration && data.outline?.surrender && data.outline?.thanksgiving) {
          setOutline(data.outline);
          setOutlineSource(data.source === 'gemini' ? 'gemini' : 'curated');
        }
      }
    } catch {
      // Keep curated outline seamlessly
    } finally {
      setIsLoadingOutline(false);
    }
  };

  const handleDurationChange = (minutes: number) => {
    setDurationMinutes(minutes);
    setSecondsLeft(minutes * 60);
    setIsRunning(false);
    setSessionCompleted(false);
    autoCompletedRef.current = false;
    setActivePartIndex(0);
    ambientRef.current?.stop();
  };

  const handleTogglePlay = () => {
    if (isRunning) {
      setIsRunning(false);
      ambientRef.current?.setMuted(true);
      return;
    }

    if (secondsLeft <= 0) {
      setSecondsLeft(totalSeconds);
      setSessionCompleted(false);
      autoCompletedRef.current = false;
    }

    if (!ambientRef.current) {
      ambientRef.current = new AmbientPrayerAudio();
    }
    ambientRef.current.setVolume(volume);
    ambientRef.current.start(ambientMuted, soundscape);
    setIsRunning(true);
  };

  const handleSelectSoundscape = (next: AmbientSoundscape) => {
    setSoundscape(next);
    if (!ambientRef.current) {
      ambientRef.current = new AmbientPrayerAudio();
    }
    ambientRef.current.setVolume(volume);
    if (isRunning) {
      ambientRef.current.start(ambientMuted, next);
    } else {
      ambientRef.current.setSoundscape(next);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    ambientRef.current?.setVolume(nextVol);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(totalSeconds);
    setSessionCompleted(false);
    autoCompletedRef.current = false;
    setActivePartIndex(0);
    ambientRef.current?.stop();
  };

  const handleToggleAmbientMute = () => {
    const nextMuted = !ambientMuted;
    setAmbientMuted(nextMuted);
    if (!ambientRef.current && isRunning && !nextMuted) {
      ambientRef.current = new AmbientPrayerAudio();
      ambientRef.current.setVolume(volume);
      ambientRef.current.start(false, soundscape);
    } else {
      ambientRef.current?.setMuted(nextMuted);
    }
  };

  const handleCompleteNow = () => {
    setIsRunning(false);
    ambientRef.current?.stop();
    setSessionCompleted(true);
    autoCompletedRef.current = true;
    playPrayerBell(globalMuted);
    onCompleteSession(selectedFocus.label);
  };

  const minutesDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secondsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  const outlineSteps = [
    { key: 'adoration', label: '1. Adoration', text: outline.adoration },
    { key: 'surrender', label: '2. Surrender & Petition', text: outline.surrender },
    { key: 'thanksgiving', label: '3. Thanksgiving', text: outline.thanksgiving },
  ];

  return (
    <div className="space-y-6">
      {/* 12 Focus / Mood Cards — horizontal strip on mobile so the timer & soundscape sit above the fold */}
      <div className="flex overflow-x-auto pb-2 gap-2.5 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-3 sm:overflow-visible sm:pb-0">
        {GUIDED_PRAYER_FOCUSES.map((focus) => {
          const Icon = FOCUS_ICONS[focus.id];
          const isSelected = focus.id === selectedFocusId;
          return (
            <button
              key={focus.id}
              type="button"
              onClick={() => void handleSelectFocus(focus.id)}
              className={`shrink-0 w-[210px] sm:w-auto rounded-[22px] border p-3.5 sm:p-4 text-left transition-all cursor-pointer ${
                isSelected
                  ? `${FOCUS_ACCENT_STYLES[focus.accent]} shadow-[0_10px_24px_-14px_rgba(117,21,232,0.45)] ring-1 ring-current/25`
                  : 'border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] hover:border-[#7515E8]/45 shadow-[0_8px_20px_-14px_rgba(75,22,141,0.18)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className={`h-5 w-5 shrink-0 ${isSelected ? '' : 'text-[#7515E8] dark:text-[#C79BFF]'}`} />
                <span className="text-[11px] font-semibold opacity-80 truncate">{focus.scriptureRef}</span>
              </div>
              <p className="mt-2.5 font-display text-sm font-extrabold leading-snug text-[#171321] dark:text-white">
                {focus.label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#777180] dark:text-[#B8ADC9] line-clamp-2">
                {focus.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Breathing Timer + 3-Part Guided Prayer Outline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Breathing Timer & Ambient Sound Column */}
        <section className="lg:col-span-5 rounded-[28px] hv-card p-6 sm:p-7 flex flex-col items-center justify-between text-center space-y-5 relative overflow-hidden">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
              Breathing Timer
            </span>
            <button
              type="button"
              onClick={handleToggleAmbientMute}
              aria-label={ambientMuted ? 'Unmute ambient prayer tones' : 'Mute ambient prayer tones'}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EEE5F2] dark:border-white/12 bg-[#F5EEFF]/70 dark:bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-[#4B168D] dark:text-[#E7D8FF] hover:border-[#7515E8]/50 transition-colors cursor-pointer"
            >
              {ambientMuted ? (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-[#777180] dark:text-[#B8ADC9]" />
                  <span>Ambient Off</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#7515E8] dark:text-[#C79BFF]" />
                  <span>Ambient On</span>
                </>
              )}
            </button>
          </div>

          {/* Duration Selector (3, 5, 10, 15 min + Custom) */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex rounded-full border border-[#EEE5F2] dark:border-white/10 p-1 bg-[#F5EEFF] dark:bg-white/[0.05]">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.minutes}
                  type="button"
                  onClick={() => {
                    setCustomMinInput('');
                    handleDurationChange(opt.minutes);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    durationMinutes === opt.minutes && !customMinInput
                      ? 'hv-gradient-purple text-white shadow-sm'
                      : 'text-[#6A5A7E] dark:text-[#B8ADC9] hover:text-[#171321] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseInt(customMinInput, 10);
                if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 90) {
                  handleDurationChange(parsed);
                }
              }}
              className="inline-flex items-center gap-1"
            >
              <input
                type="number"
                min={1}
                max={90}
                value={customMinInput}
                onChange={(e) => {
                  setCustomMinInput(e.target.value);
                  const parsed = parseInt(e.target.value, 10);
                  if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 90) {
                    handleDurationChange(parsed);
                  }
                }}
                placeholder="Min"
                aria-label="Custom prayer minutes"
                className="w-[68px] rounded-full border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-2.5 py-1.5 text-xs font-bold text-center text-[#171321] dark:text-white placeholder:text-[#9C93AA] outline-none focus:ring-2 focus:ring-[#7515E8]"
              />
              <span className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">m</span>
            </form>
          </div>

          {/* Breathing Pattern Selector */}
          <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Breathing rhythm pattern">
            {(Object.keys(BREATH_PATTERNS) as BreathPatternId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                aria-pressed={breathPattern === pid}
                onClick={() => setBreathPattern(pid)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                  breathPattern === pid
                    ? 'bg-[#7515E8] text-white shadow-xs'
                    : 'bg-[#FAF6FD] dark:bg-white/[0.05] text-[#6A5A7E] dark:text-[#C8BCDC] border border-[#EEE5F2] dark:border-white/10'
                }`}
              >
                {BREATH_PATTERNS[pid].label}
              </button>
            ))}
          </div>

          {/* Animated Circular Breathing Ring */}
          <div className="relative h-52 w-52 flex items-center justify-center">
            <motion.div
              animate={{
                scale: getBreathScale(elapsedSeconds, isRunning, breathPattern),
                opacity: isRunning ? [0.28, 0.5, 0.28] : 0.2,
              }}
              transition={{ duration: 4, ease: 'easeInOut' }}
              className="absolute inset-3 rounded-full bg-gradient-to-br from-[#7515E8]/45 via-[#D62BEA]/35 to-[#FF8A32]/35 blur-xl pointer-events-none"
            />
            <svg className="h-52 w-52 -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
              <defs>
                <linearGradient id={ringGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#7515E8" />
                  <stop offset="55%" stopColor="#D62BEA" />
                  <stop offset="100%" stopColor="#FF8A32" />
                </linearGradient>
              </defs>
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="9"
                className="text-[#EFE5F8] dark:text-white/10"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={`url(#${ringGradientId})`}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-1000 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                data-testid="prayer-timer-display"
                className="font-display text-4xl font-extrabold tabular-nums tracking-tight text-[#171321] dark:text-white"
              >
                {minutesDisplay}:{secondsDisplay}
              </span>
              <span className="mt-1.5 text-xs font-bold text-[#7515E8] dark:text-[#D4B3FF]">
                {sessionCompleted
                  ? 'Amen · Complete'
                  : getBreathPrompt(elapsedSeconds, isRunning, breathPattern)}
              </span>
            </div>
          </div>

          {/* Offline Ambient Soundscape Synthesizer Controls */}
          <div className="w-full rounded-[20px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#E9D7F7] dark:border-white/10 p-3.5 space-y-2.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#D8B4FE]">
                Offline Soundscape
              </span>
              <span className="text-[10px] font-semibold text-[#777180] dark:text-[#B8ADC9] tabular-nums">
                {soundscape === 'silence' || ambientMuted ? 'Muted' : `${Math.round(volume * 100)}%`}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SOUNDSCAPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={soundscape === opt.id}
                  onClick={() => handleSelectSoundscape(opt.id)}
                  className={`rounded-full px-3 py-1.5 min-h-[36px] text-[11px] font-bold transition-all cursor-pointer ${
                    soundscape === opt.id
                      ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white shadow-xs'
                      : 'bg-white dark:bg-[#1B142C] text-[#4E4658] dark:text-[#D5C9E6] border border-[#E8DCF4] dark:border-white/10 hover:border-[#7515E8]/45'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {soundscape !== 'silence' && (
              <label className="flex items-center gap-2.5 pt-0.5 text-[11px] font-semibold text-[#6B617A] dark:text-[#C8BCDC]">
                <Volume2 className="h-3.5 w-3.5 text-[#7515E8] shrink-0" aria-hidden="true" />
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Ambient soundscape volume"
                  className="w-full accent-[#7515E8] cursor-pointer"
                />
              </label>
            )}
          </div>

          {/* Controls */}
          <div className="w-full space-y-2.5">
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="hv-gradient-cta inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-white transition-all hover:opacity-95 cursor-pointer"
              >
                {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isRunning ? 'Pause Prayer' : secondsLeft < totalSeconds && secondsLeft > 0 ? 'Resume' : 'Begin Prayer'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset prayer timer"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#EEE5F2] dark:border-white/15 bg-white dark:bg-white/[0.04] text-[#4B168D] dark:text-[#E7D8FF] hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {sessionCompleted ? (
              <div className="rounded-full bg-[#10B981]/14 border border-[#10B981]/35 px-4 py-2.5 text-xs font-bold text-[#067A55] dark:text-[#6EE7B7] inline-flex items-center justify-center gap-1.5 w-full">
                <CheckCircle2 className="h-4 w-4" />
                Session complete! +50 XP & Pray rhythm checked
              </div>
            ) : (
              <button
                type="button"
                onClick={handleCompleteNow}
                className="w-full rounded-full border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5 text-xs font-bold text-[#067A55] dark:text-[#6EE7B7] hover:bg-[#10B981]/18 transition-colors cursor-pointer"
              >
                Complete Session (+50 XP)
              </button>
            )}
          </div>
        </section>

        {/* 3-Part Guided Prayer Outline Column */}
        <section className="lg:col-span-7 rounded-[28px] hv-card p-6 sm:p-7 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7515E8] dark:text-[#C79BFF]">
                <Sparkles className="h-3.5 w-3.5" />
                {isLoadingOutline
                  ? 'Preparing guided outline...'
                  : outlineSource === 'gemini'
                  ? 'Personalized Guided Prayer'
                  : 'Curated Guided Prayer'}
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#171321] dark:text-white">
                {outline.title}
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EEE5F2] dark:border-white/12 bg-[#F5EEFF]/80 dark:bg-white/[0.06] px-3 py-1.5 text-xs font-semibold font-scripture italic text-[#4B168D] dark:text-[#E7D8FF]">
              <BookOpen className="h-3.5 w-3.5 text-[#7515E8] dark:text-[#C79BFF]" />
              {outline.scriptureRef}
            </span>
          </div>

          {isLoadingOutline ? (
            <div className="flex-1 flex items-center justify-center py-12 text-[#777180] dark:text-[#B8ADC9] gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-[#7515E8]" />
              Shaping your 3-part reflection...
            </div>
          ) : (
            <div className="space-y-3.5 flex-1">
              {outlineSteps.map((step, idx) => {
                const isActive = activePartIndex === idx;
                return (
                  <button
                    key={step.key}
                    type="button"
                    onClick={() => setActivePartIndex(idx)}
                    className={`w-full text-left rounded-[22px] border p-4 sm:p-5 transition-all cursor-pointer ${
                      isActive
                        ? 'border-[#7515E8]/45 bg-[#F5EEFF] dark:bg-[#7515E8]/18 shadow-[0_8px_20px_-14px_rgba(117,21,232,0.4)]'
                        : 'border-[#EEE5F2] dark:border-white/10 bg-[#FFF9F6] dark:bg-white/[0.03] hover:border-[#7515E8]/30'
                    }`}
                  >
                    <p
                      className={`text-xs font-extrabold uppercase tracking-wider ${
                        isActive
                          ? 'text-[#7515E8] dark:text-[#D4B3FF]'
                          : 'text-[#777180] dark:text-[#B8ADC9]'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="mt-2 font-scripture text-sm sm:text-[15px] leading-relaxed text-[#2C233A] dark:text-[#F4EEFF]">
                      {step.text}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
            Note: These guided prompts are devotional reflections to help you pray (not direct Scripture quotations). Gentle Web Audio chords play when your timer runs and you can mute anytime.
          </p>

          {/* Post-Session Private Prayer Reflection */}
          {onSaveReflection && (
            <div className="rounded-[22px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#E9D7F7] dark:border-white/10 p-4 space-y-2.5">
              <label
                htmlFor="prayer-session-reflection"
                className="font-display text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#F5BD43] block"
              >
                Private Prayer Reflection (Saved Only on Your Device)
              </label>
              <textarea
                id="prayer-session-reflection"
                rows={2}
                value={reflectionDraft}
                onChange={(e) => {
                  setReflectionDraft(e.target.value);
                  if (reflectionSaved) setReflectionSaved(false);
                }}
                placeholder={`Write a quiet takeaway from your ${selectedFocus.label.toLowerCase()} prayer...`}
                className="w-full rounded-[14px] border border-[#E4D8EE] dark:border-white/15 bg-white dark:bg-[#140E22] p-3 text-xs sm:text-sm text-[#171321] dark:text-white outline-none focus:ring-2 focus:ring-[#7515E8]"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={reflectionDraft.trim().length < 2}
                  onClick={() => {
                    onSaveReflection(selectedFocus.label, reflectionDraft.trim());
                    setReflectionDraft('');
                    setReflectionSaved(true);
                  }}
                  className="rounded-full bg-[#7515E8] px-4 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-45"
                >
                  Save Private Reflection
                </button>
                {reflectionSaved && (
                  <span className="text-[11px] font-bold text-[#10B981]">Saved privately ✓</span>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
