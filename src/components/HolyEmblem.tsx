import { useId } from 'react';

interface HolyEmblemProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  glow?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-20 w-20',
  xl: 'h-28 w-28',
};

export function HolyEmblem({ size = 'md', glow = true, className = '' }: HolyEmblemProps) {
  const uid = useId().replace(/:/g, '');
  const brandGradId = `hv-brand-${uid}`;
  const flameGradId = `hv-flame-${uid}`;

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${SIZE_MAP[size]} ${className}`}>
      {glow && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#7515E8]/40 via-[#D62BEA]/30 to-[#FF8A32]/35 blur-xl animate-hv-aura"
        />
      )}
      <svg
        viewBox="0 0 96 96"
        role="img"
        aria-label="HolyVibe radiant cross and flame emblem"
        className="relative h-full w-full drop-shadow-[0_6px_16px_rgba(117,21,232,0.35)]"
      >
        <defs>
          <linearGradient id={brandGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7815ED" />
            <stop offset="56%" stopColor="#B51CE9" />
            <stop offset="100%" stopColor="#FF9138" />
          </linearGradient>
          <linearGradient id={flameGradId} x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor="#FF8A32" />
            <stop offset="55%" stopColor="#F5BD43" />
            <stop offset="100%" stopColor="#FFF6D6" />
          </linearGradient>
        </defs>

        {/* Rounded square luminous app badge */}
        <rect x="6" y="6" width="84" height="84" rx="26" fill={`url(#${brandGradId})`} />
        <rect
          x="7.5"
          y="7.5"
          width="81"
          height="81"
          rx="24.5"
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="2"
        />

        {/* Soft warm rising flame behind cross */}
        <path
          d="M48 18C54.5 28.5 64 36.5 64 51C64 62 57 71.5 48 74C39 71.5 32 62 32 51C32 41.5 37.5 33.5 41.5 28C42 32.5 43.8 34.8 45.2 35.8C44.8 29 45.8 22.5 48 18Z"
          fill={`url(#${flameGradId})`}
          opacity="0.94"
        />

        {/* Crisp white radiant cross */}
        <path
          d="M45 26H51V42H62V48H51V69H45V48H34V42H45V26Z"
          fill="#FFFFFF"
        />

        {/* Golden center diamond spark */}
        <path d="M48 42.3L50.7 45L48 47.7L45.3 45L48 42.3Z" fill="#7515E8" />
      </svg>
    </div>
  );
}
