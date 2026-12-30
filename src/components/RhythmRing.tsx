interface RhythmRingProps {
  completed: number;
  total: number;
  size?: number;
  onDarkSurface?: boolean;
}

export function RhythmRing({ completed, total, size = 104, onDarkSurface = false }: RhythmRingProps) {
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, Math.max(0, completed / total)) : 0;
  const offset = circumference * (1 - ratio);
  const allDone = completed >= total && total > 0;
  const gradId = onDarkSurface ? 'hvRingGradDark' : 'hvRingGradLight';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Daily rhythm progress: ${completed} of ${total} complete`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={allDone ? '#10B981' : onDarkSurface ? '#F5BD43' : '#7515E8'} />
            <stop offset="55%" stopColor={allDone ? '#34D399' : onDarkSurface ? '#FF8A32' : '#D62BEA'} />
            <stop offset="100%" stopColor={allDone ? '#A7F3D0' : '#FF8A32'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className={onDarkSurface ? 'text-white/20' : 'text-[#EEE5F2] dark:text-white/12'}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span
          className={`font-display text-2xl font-bold tracking-tight tabular-nums ${
            onDarkSurface ? 'text-white' : 'text-[#171321] dark:text-[#F8F4FF]'
          }`}
        >
          {completed}/{total}
        </span>
        <span
          className={`mt-1 text-[11px] font-medium ${
            onDarkSurface ? 'text-white/80' : 'text-[#777180] dark:text-[#B8ADC9]'
          }`}
        >
          {allDone ? 'Complete' : 'Today'}
        </span>
      </div>
    </div>
  );
}
