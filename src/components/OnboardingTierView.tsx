import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { AVATAR_OPTIONS, TIER_LIST } from '../data/content';
import type { StudentTier } from '../types/holyVibe';
import { validateDisplayName } from '../utils/progression';
import { AvatarBadge } from './AvatarBadge';
import { HolyEmblem } from './HolyEmblem';

interface OnboardingTierViewProps {
  initialTier?: StudentTier;
  initialName?: string;
  initialAvatar?: string;
  onComplete: (data: { tier: StudentTier; displayName: string; avatarEmoji: string }) => void;
  onBack?: () => void;
  isSaving?: boolean;
}

export function OnboardingTierView({
  initialTier = 'trailblazer',
  initialName = '',
  initialAvatar = 'flame',
  onComplete,
  onBack,
  isSaving = false,
}: OnboardingTierViewProps) {
  const [selectedTier, setSelectedTier] = useState<StudentTier>(initialTier);
  const [avatarId, setAvatarId] = useState<string>(initialAvatar);
  const [displayName, setDisplayName] = useState<string>(initialName);
  const [error, setError] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateDisplayName(displayName);
    if (!result.valid) {
      setError(result.error || 'Please choose a display name.');
      return;
    }
    setError('');
    onComplete({
      tier: selectedTier,
      displayName: result.cleaned,
      avatarEmoji: avatarId,
    });
  };

  return (
    <div className="min-h-screen hv-ambient-bg text-[#171321] dark:text-[#F8F4FF] py-7 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HolyEmblem size="sm" glow={false} />
            <span className="font-display text-xl font-extrabold tracking-tight">HolyVibe</span>
          </div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-[#777180] dark:text-[#B8ADC9] hover:text-[#4B168D] dark:hover:text-white hover:bg-[#F5EEFF] dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          )}
        </div>

        <div className="mt-7 max-w-2xl">
          <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
            Personalize your Sanctuary
          </p>
          <h1
            className="mt-1.5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#171321] dark:text-white"
            style={{ textWrap: 'balance' }}
          >
            Choose your study tier
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#777180] dark:text-[#B8ADC9]">
            Your tier sets your Bible translation, trivia depth, and prayer tone. You can switch anytime in Profile.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* 3-card interactive tier selector */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5" role="radiogroup" aria-label="Student tier selection">
            {TIER_LIST.map((tier) => {
              const active = selectedTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedTier(tier.id)}
                  className={`group text-left rounded-[26px] overflow-hidden transition-all cursor-pointer flex flex-col bg-white dark:bg-[#1B142C] ${
                    active
                      ? 'ring-[2.5px] ring-[#7515E8] shadow-[0_20px_42px_-16px_rgba(117,21,232,0.34)] -translate-y-0.5'
                      : 'border border-[#EEE5F2] dark:border-white/12 shadow-[0_10px_28px_-14px_rgba(75,22,141,0.12)] hover:-translate-y-0.5 hover:border-[#D6AEFF]'
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#2B0C5E]">
                    <img
                      src={tier.imagePath}
                      alt={`${tier.name} illustration`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#240B4F]/85 via-transparent to-transparent" />
                    <div className="absolute top-3 right-3">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                          active
                            ? 'bg-gradient-to-br from-[#7815ED] to-[#D62BEA] border-white/60 text-white shadow-md'
                            : 'bg-[#171321]/45 border-white/40 text-transparent'
                        }`}
                      >
                        <Check className="h-4 w-4 stroke-[3]" />
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 text-white flex items-center justify-between text-xs font-semibold">
                      <span>{tier.audience}</span>
                      <span className="text-[#F5BD43]">{tier.translation}</span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <h2 className="font-display text-lg font-bold text-[#171321] dark:text-white">{tier.name}</h2>
                    <p className="mt-1 text-sm text-[#777180] dark:text-[#B8ADC9] leading-relaxed flex-1">
                      {tier.description}
                    </p>
                    <p className="mt-4 pt-3 border-t border-[#EEE5F2] dark:border-white/10 text-xs text-[#777180] dark:text-[#B8ADC9]">
                      {tier.features.join(' · ')}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Profile customization card */}
          <div className="rounded-[28px] hv-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6">
              <label
                htmlFor="student-display-name"
                className="block font-display text-sm font-bold text-[#171321] dark:text-white"
              >
                Your Display Name
              </label>
              <p className="mt-1 text-xs text-[#777180] dark:text-[#B8ADC9]">
                Shown on your Home greeting, Trivia Challenges, and Prayer Wall.
              </p>
              <div className="mt-3 flex items-center gap-3">
                <AvatarBadge avatarId={avatarId} size="lg" />
                <div className="flex-1">
                  <input
                    id="student-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (error) setError('');
                    }}
                    maxLength={40}
                    placeholder="e.g. Caleb, Naomi, Grace"
                    className="w-full rounded-[18px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-4 py-3 text-base text-[#171321] dark:text-[#F8F4FF] placeholder:text-[#A39AB0] focus:outline-none focus:ring-2 focus:ring-[#7515E8]"
                  />
                </div>
              </div>
              {error && <p className="mt-2 text-xs font-medium text-rose-500">{error}</p>}
            </div>

            <div className="lg:col-span-6">
              <p className="font-display text-sm font-bold text-[#171321] dark:text-white">Pick an Avatar Badge</p>
              <p className="mt-1 text-xs text-[#777180] dark:text-[#B8ADC9]">
                Your emblem beside your name in squads and challenges.
              </p>
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {AVATAR_OPTIONS.map((opt) => {
                  const isPicked = avatarId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatarId(opt.id)}
                      aria-label={opt.label}
                      aria-pressed={isPicked}
                      className={`flex flex-col items-center justify-center rounded-[18px] p-2.5 transition-all cursor-pointer ${
                        isPicked
                          ? 'ring-2 ring-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/20 scale-105'
                          : 'border border-[#EEE5F2] dark:border-white/10 hover:bg-[#FAF6FD] dark:hover:bg-white/5'
                      }`}
                    >
                      <AvatarBadge avatarId={opt.id} size="md" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
              You’ll begin with 100 Talents and a 1-day Living Flame streak.
            </p>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 rounded-full hv-gradient-cta px-8 py-4 text-sm sm:text-base font-bold text-white active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
            >
              {isSaving ? 'Saving Profile...' : 'Enter The Sanctuary'}
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
