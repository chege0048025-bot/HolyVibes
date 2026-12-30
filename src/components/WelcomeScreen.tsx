import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Crown,
  Flame,
  KeyRound,
  Loader2,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import { WELCOME_HERO_IMAGE } from '../data/content';
import { HolyEmblem } from './HolyEmblem';
import { PWAInstallButton } from './PWAInstallButton';

type AuthPanelMode = 'closed' | 'signin' | 'signup' | 'reset';

interface WelcomeScreenProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onGoogleSignIn: () => Promise<string | undefined>;
  onEmailSignIn: (email: string, password: string) => Promise<string | undefined>;
  onEmailSignUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<string | undefined>;
  onResetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onContinueAsGuest: () => void;
  isBusy: boolean;
  cloudAvailable: boolean;
}

export function WelcomeScreen({
  darkMode,
  onToggleDarkMode,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onResetPassword,
  onContinueAsGuest,
  isBusy,
  cloudAvailable,
}: WelcomeScreenProps) {
  const [authPanel, setAuthPanel] = useState<AuthPanelMode>('closed');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const resetMessages = () => {
    setAuthError('');
    setAuthSuccess('');
  };

  const handleOpenPanel = (mode: AuthPanelMode) => {
    resetMessages();
    setAuthPanel(mode);
  };

  const handleGoogle = async () => {
    resetMessages();
    const err = await onGoogleSignIn();
    if (err) {
      setAuthError(err);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!email.trim() || !email.includes('@')) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    if (authPanel === 'reset') {
      const res = await onResetPassword(email);
      if (res.ok) {
        setAuthSuccess('Password reset email sent. Check your inbox (and spam folder).');
      } else {
        setAuthError(res.error || 'Could not send password reset email.');
      }
      return;
    }

    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    if (authPanel === 'signup') {
      if (displayName.trim().length < 2) {
        setAuthError('Please enter your name (at least 2 characters).');
        return;
      }
      const err = await onEmailSignUp(email, password, displayName);
      if (err) setAuthError(err);
      return;
    }

    const err = await onEmailSignIn(email, password);
    if (err) setAuthError(err);
  };

  return (
    <div className="min-h-screen hv-ambient-bg text-[#171321] dark:text-[#F8F4FF] flex flex-col relative overflow-hidden">
      {/* Subtle floating background organic accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gradient-to-br from-[#FF8A32]/25 via-[#F5BD43]/18 to-transparent blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -left-24 h-80 w-80 rounded-full bg-gradient-to-tr from-[#7515E8]/20 via-[#D62BEA]/14 to-transparent blur-3xl"
      />

      {/* Minimal top strip */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <HolyEmblem size="sm" glow={false} />
          <span className="font-display text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0">
            HOLYVIBE
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#341663] to-[#4B168D] dark:from-[#F5BD43] dark:to-[#FF8A32] text-white dark:text-[#171321] shadow-[0_8px_18px_-6px_rgba(75,22,141,0.5)] hover:scale-105 transition-transform cursor-pointer"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main split hero */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Tilted layered visual collage — top on mobile for instant wow */}
        <section className="lg:col-span-6 lg:order-2 flex justify-center w-full">
          <div className="relative w-full max-w-[440px] py-4 px-4">
            <div
              aria-hidden="true"
              className="absolute inset-x-8 top-6 bottom-6 rounded-[32px] bg-gradient-to-br from-[#F2DDFE] to-[#FDE5F2] dark:from-[#321B58] dark:to-[#4B168D] -rotate-6 border border-white/80 dark:border-white/15 shadow-lg"
            />
            <div
              aria-hidden="true"
              className="absolute right-2 top-12 bottom-10 w-32 rounded-[26px] bg-gradient-to-b from-[#F5BD43] via-[#FF8A32] to-[#D62BEA] rotate-6 shadow-xl opacity-90"
            />
            <div
              aria-hidden="true"
              className="absolute -top-2 right-10 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white dark:bg-[#23193C] border border-[#EEE5F2] dark:border-white/15 shadow-md rotate-12"
            >
              <Crown className="h-5 w-5 text-[#F5BD43] fill-[#F5BD43]/25" />
            </div>

            <div className="relative z-10 aspect-[5/4] w-full overflow-hidden rounded-[32px] border-[5px] border-white dark:border-[#241A3D] bg-gradient-to-br from-[#2B0C5E] via-[#4B168D] to-[#D62BEA] shadow-[0_24px_48px_-14px_rgba(75,22,141,0.38)] -rotate-1">
              <img
                src={WELCOME_HERO_IMAGE}
                alt="Golden morning sunlight streaming through tall sandstone arches in the HolyVibe sanctuary"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#240B4F]/88 via-[#4B168D]/28 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 pb-11 sm:pb-10 text-white">
                <p className="font-scripture italic text-base sm:text-lg leading-snug text-white">
                  “Your word is a lamp for my feet, a light on my path.”
                </p>
                <p className="mt-1.5 text-xs font-semibold text-[#F5BD43]">
                  Psalm 119:105 · Daily Sanctuary
                </p>
              </div>
            </div>

            <div className="absolute -bottom-5 left-3 z-20 rounded-[18px] bg-white dark:bg-[#22193B] border border-[#EEE5F2] dark:border-white/15 px-3.5 py-1.5 shadow-[0_12px_26px_-10px_rgba(75,22,141,0.28)] -rotate-2 flex items-center gap-2">
              <HolyEmblem size="sm" glow={false} />
              <div>
                <p className="font-display text-xs font-bold text-[#171321] dark:text-white leading-tight">
                  Faith &amp; Joy
                </p>
                <p className="text-[10.5px] text-[#777180] dark:text-[#B8ADC9]">
                  Read · Pray · Play
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Left copy & real auth actions */}
        <section className="lg:col-span-6 lg:order-1 flex flex-col items-start">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#7515E8] dark:text-[#C79BFF] mb-2">
            HOLYVIBE
          </p>

          <h1
            className="font-display text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.08] text-[#171321] dark:text-white max-w-xl"
            style={{ textWrap: 'balance' }}
          >
            Your daily space to grow in faith.
          </h1>

          <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#777180] dark:text-[#B8ADC9] max-w-lg">
            Welcome to your peaceful, joyful study companion — read Scripture, memorize verses, pray deeply, and play trivia anytime, even offline.
          </p>

          {/* Primary Auth Actions */}
          <div className="mt-7 w-full max-w-md space-y-3">
            <button
              type="button"
              onClick={handleGoogle}
              disabled={isBusy}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-full hv-gradient-cta px-6 py-3.5 text-sm font-bold text-white active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 shadow-[0_14px_28px_-10px_rgba(117,21,232,0.5)]"
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white">
                  <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                    />
                  </svg>
                </span>
              )}
              Continue with Google
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleOpenPanel('signin')}
                disabled={isBusy}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full hv-pill-secondary px-4 py-3 text-xs sm:text-sm font-bold hover:bg-[#F5EEFF] dark:hover:bg-[#2C204A] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Mail className="h-4 w-4 text-[#7515E8] dark:text-[#C79BFF] shrink-0" />
                Sign in with email
              </button>

              <button
                type="button"
                onClick={() => handleOpenPanel('signup')}
                disabled={isBusy}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full hv-pill-secondary px-4 py-3 text-xs sm:text-sm font-bold hover:bg-[#F5EEFF] dark:hover:bg-[#2C204A] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4 text-[#D62BEA] shrink-0" />
                Create an account
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 px-1">
              <button
                type="button"
                onClick={onContinueAsGuest}
                disabled={isBusy}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#7515E8] dark:text-[#C79BFF] hover:underline cursor-pointer disabled:opacity-60"
              >
                Continue as Guest
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenPanel('reset')}
                disabled={isBusy}
                className="text-xs font-semibold text-[#777180] dark:text-[#B8ADC9] hover:text-[#7515E8] dark:hover:text-white cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
          </div>

          {authError && authPanel === 'closed' && (
            <div
              role="alert"
              className="mt-3 w-full max-w-md rounded-[18px] border border-[#FF8A32]/35 bg-[#FFF1E6] dark:bg-[#3A2218]/65 px-4 py-3 text-xs leading-relaxed text-[#9A3412] dark:text-[#FED7AA] flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {!cloudAvailable && !authError && (
            <div className="mt-3 w-full max-w-md flex flex-col gap-2.5">
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9] leading-relaxed">
                Start instantly in Guest mode — your streaks, memory verses, journals, and prayers save right on this device and work offline.
              </p>
              <PWAInstallButton />
            </div>
          )}

          {/* Soft pastel feature highlights */}
          <div className="mt-6 grid grid-cols-3 gap-3 max-w-md w-full">
            <div className="rounded-[20px] bg-[#EBF3FF] dark:bg-[#1E2340] p-3.5 text-center border border-white/80 dark:border-white/10">
              <Flame className="h-5 w-5 text-[#FF8A32] mx-auto" aria-hidden="true" />
              <p className="mt-1.5 font-display text-xs font-bold text-[#171321] dark:text-white">41 Stories</p>
              <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9]">OT &amp; NT</p>
            </div>
            <div className="rounded-[20px] bg-[#FCEAF8] dark:bg-[#331B3C] p-3.5 text-center border border-white/80 dark:border-white/10">
              <BookOpen className="h-5 w-5 text-[#D62BEA] mx-auto" aria-hidden="true" />
              <p className="mt-1.5 font-display text-xs font-bold text-[#171321] dark:text-white">110+ Trivia</p>
              <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9]">9 Plans</p>
            </div>
            <div className="rounded-[20px] bg-[#F2E9FF] dark:bg-[#281C45] p-3.5 text-center border border-white/80 dark:border-white/10">
              <ShieldCheck className="h-5 w-5 text-[#7515E8] dark:text-[#C79BFF] mx-auto" aria-hidden="true" />
              <p className="mt-1.5 font-display text-xs font-bold text-[#171321] dark:text-white">Offline App</p>
              <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9]">Install free</p>
            </div>
          </div>

          <p className="mt-4 text-center text-[11px] text-[#777180] dark:text-[#B8ADC9]">
            <a
              href="/privacy.html"
              className="underline decoration-[#7515E8]/40 underline-offset-2 hover:text-[#7515E8] dark:hover:text-[#D8B4FE] transition-colors"
            >
              Privacy Policy
            </a>
          </p>
        </section>
      </main>

      {/* Email Sign-In / Sign-Up / Reset Password Modal */}
      {authPanel !== 'closed' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            authPanel === 'signup'
              ? 'Create HolyVibe Account'
              : authPanel === 'reset'
              ? 'Reset Password'
              : 'Sign in with Email'
          }
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#110C1D]/65 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-[30px] hv-card-elevated p-6 sm:p-7 space-y-5 relative">
            <button
              type="button"
              onClick={() => setAuthPanel('closed')}
              aria-label="Close authentication modal"
              className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-[#D8B4FE] hover:bg-[#EADBFB] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 pr-10">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] hv-gradient-purple text-white">
                {authPanel === 'reset' ? (
                  <KeyRound className="h-5 w-5" />
                ) : authPanel === 'signup' ? (
                  <UserPlus className="h-5 w-5" />
                ) : (
                  <Mail className="h-5 w-5" />
                )}
              </span>
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#171321] dark:text-white">
                  {authPanel === 'signup'
                    ? 'Create an account'
                    : authPanel === 'reset'
                    ? 'Reset your password'
                    : 'Welcome back'}
                </h2>
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                  {authPanel === 'signup'
                    ? 'Start your faith journey and sync across devices.'
                    : authPanel === 'reset'
                    ? 'We will send a password reset link to your email.'
                    : 'Sign in with your HolyVibe email and password.'}
                </p>
              </div>
            </div>

            {!cloudAvailable && (
              <div className="rounded-[18px] border border-[#FF8A32]/35 bg-[#FFF1E6] dark:bg-[#3A2218]/65 px-4 py-3 text-xs leading-relaxed text-[#9A3412] dark:text-[#FED7AA]">
                Firebase Authentication is not yet configured in this environment. You can close this dialog and tap <strong>Continue as Guest</strong> to use every feature locally.
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {authPanel === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#4E4658] dark:text-[#D5C9E6] mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={40}
                    placeholder="e.g. Hannah Grace"
                    autoComplete="name"
                    className="w-full rounded-[16px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-4 py-2.5 text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#4E4658] dark:text-[#D5C9E6] mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-[16px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-4 py-2.5 text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
                />
              </div>

              {authPanel !== 'reset' && (
                <div>
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-[#4E4658] dark:text-[#D5C9E6] mb-1">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authPanel === 'signup' ? 'At least 6 characters' : 'Your password'}
                    autoComplete={authPanel === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full rounded-[16px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-4 py-2.5 text-sm text-[#171321] dark:text-white placeholder:text-[#A39AB0] outline-none focus:ring-2 focus:ring-[#7515E8]"
                  />
                </div>
              )}

              {authError && (
                <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300 flex items-start gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </p>
              )}

              {authSuccess && (
                <p role="status" className="text-xs font-semibold text-[#047857] dark:text-[#6EE7B7] flex items-start gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{authSuccess}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full hv-gradient-cta px-5 py-3 text-sm font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                {authPanel === 'signup'
                  ? 'Create Account'
                  : authPanel === 'reset'
                  ? 'Send Reset Link'
                  : 'Sign In'}
              </button>
            </form>

            <div className="pt-2 border-t border-[#EEE5F2] dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              {authPanel === 'signin' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenPanel('signup')}
                    className="font-bold text-[#7515E8] dark:text-[#C79BFF] hover:underline cursor-pointer"
                  >
                    Need an account? Sign up
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenPanel('reset')}
                    className="text-[#777180] dark:text-[#B8ADC9] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </>
              )}
              {authPanel === 'signup' && (
                <button
                  type="button"
                  onClick={() => handleOpenPanel('signin')}
                  className="font-bold text-[#7515E8] dark:text-[#C79BFF] hover:underline cursor-pointer"
                >
                  Already have an account? Sign in
                </button>
              )}
              {authPanel === 'reset' && (
                <button
                  type="button"
                  onClick={() => handleOpenPanel('signin')}
                  className="font-bold text-[#7515E8] dark:text-[#C79BFF] hover:underline cursor-pointer"
                >
                  Back to Sign in
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
