import type { ReactNode } from 'react';
import { Crown, Flame, Shield, Sparkles, Swords, Target, Trophy, Zap } from 'lucide-react';

export interface ChessAvatarOption {
  id: string;
  label: string;
  bgClass: string;
  iconColorClass: string;
  renderIcon: (cls: string) => ReactNode;
}

export const CHESS_AVATARS: ChessAvatarOption[] = [
  {
    id: 'preset:crown',
    label: 'Crown Enthusiast',
    bgClass: 'bg-gradient-to-br from-[#F97316] to-[#C2410C]',
    iconColorClass: 'text-black',
    renderIcon: (cls) => <Crown className={cls} />,
  },
  {
    id: 'preset:swords',
    label: 'Fork Artist',
    bgClass: 'bg-gradient-to-br from-[#1E1E26] to-[#111116] border border-[#F97316]/60',
    iconColorClass: 'text-[#F97316]',
    renderIcon: (cls) => <Swords className={cls} />,
  },
  {
    id: 'preset:bolt',
    label: 'Blitz Gremlin',
    bgClass: 'bg-gradient-to-br from-[#FB923C] to-[#EA580C]',
    iconColorClass: 'text-black',
    renderIcon: (cls) => <Zap className={cls} />,
  },
  {
    id: 'preset:shield',
    label: 'Castle Keeper',
    bgClass: 'bg-gradient-to-br from-[#27272A] to-[#18181B]',
    iconColorClass: 'text-[#FDBA74]',
    renderIcon: (cls) => <Shield className={cls} />,
  },
  {
    id: 'preset:flame',
    label: 'Gambit Goblin',
    bgClass: 'bg-gradient-to-br from-[#EA580C] to-[#7C2D12]',
    iconColorClass: 'text-white',
    renderIcon: (cls) => <Flame className={cls} />,
  },
  {
    id: 'preset:target',
    label: 'Endgame Eagle Eye',
    bgClass: 'bg-gradient-to-br from-[#0F172A] to-[#1E293B]',
    iconColorClass: 'text-[#FB923C]',
    renderIcon: (cls) => <Target className={cls} />,
  },
  {
    id: 'preset:trophy',
    label: 'Clubhouse Legend',
    bgClass: 'bg-gradient-to-br from-[#F59E0B] to-[#D97706]',
    iconColorClass: 'text-black',
    renderIcon: (cls) => <Trophy className={cls} />,
  },
  {
    id: 'preset:sparkles',
    label: 'Big Brain Energy',
    bgClass: 'bg-gradient-to-br from-[#0891B2] to-[#0E7490]',
    iconColorClass: 'text-white',
    renderIcon: (cls) => <Sparkles className={cls} />,
  },
];

export function isPresetAvatar(value?: string | null): boolean {
  return Boolean(value && value.startsWith('preset:'));
}

export function PlayerAvatar({
  avatarValue,
  displayName,
  size = 'md',
}: {
  avatarValue?: string | null;
  displayName: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeCls =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg text-xs'
      : size === 'lg'
        ? 'w-16 h-16 rounded-2xl text-2xl'
        : 'w-10 h-10 rounded-xl text-sm';

  const iconSizeCls =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  const preset = CHESS_AVATARS.find((a) => a.id === avatarValue);
  if (preset) {
    return (
      <div
        className={`${sizeCls} ${preset.bgClass} ${preset.iconColorClass} shrink-0 flex items-center justify-center shadow-sm`}
      >
        {preset.renderIcon(iconSizeCls)}
      </div>
    );
  }

  if (avatarValue && !isPresetAvatar(avatarValue)) {
    return (
      <div
        className={`${sizeCls} overflow-hidden bg-zinc-200 dark:bg-[#1A1A22] border border-zinc-300 dark:border-[#2C2C36] shrink-0`}
      >
        <img
          src={avatarValue}
          alt={displayName}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const initial = displayName.trim().charAt(0).toUpperCase() || 'P';
  return (
    <div
      className={`${sizeCls} bg-orange-500/15 border border-orange-500/40 shrink-0 flex items-center justify-center font-display font-bold text-[#F97316]`}
    >
      {initial}
    </div>
  );
}
