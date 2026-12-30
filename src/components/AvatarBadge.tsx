import { BookOpen, Compass, Crown, Flame, Shield, Sun } from 'lucide-react';
import { AVATAR_OPTIONS } from '../data/content';

interface AvatarBadgeProps {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const CONTAINER_SIZES = {
  sm: 'h-8 w-8 rounded-[11px]',
  md: 'h-10 w-10 rounded-[14px]',
  lg: 'h-14 w-14 rounded-[18px]',
};

const ICON_SIZES = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

export function AvatarBadge({ avatarId, size = 'md', className = '' }: AvatarBadgeProps) {
  const option = AVATAR_OPTIONS.find((item) => item.id === avatarId) ?? AVATAR_OPTIONS[0];
  const iconClass = `${ICON_SIZES[size]} ${option.textClass}`;

  const renderIcon = () => {
    switch (option.id) {
      case 'crown':
        return <Crown className={iconClass} aria-hidden="true" />;
      case 'compass':
        return <Compass className={iconClass} aria-hidden="true" />;
      case 'book':
        return <BookOpen className={iconClass} aria-hidden="true" />;
      case 'sun':
        return <Sun className={iconClass} aria-hidden="true" />;
      case 'shield':
        return <Shield className={iconClass} aria-hidden="true" />;
      case 'flame':
      default:
        return <Flame className={iconClass} aria-hidden="true" />;
    }
  };

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 border border-[#EEE5F2] dark:border-white/12 shadow-sm ${CONTAINER_SIZES[size]} ${option.bgClass} ${className}`}
    >
      {renderIcon()}
    </span>
  );
}
