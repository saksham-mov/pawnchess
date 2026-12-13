import type { ExperienceLevel } from '../chess/types';

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="inline-flex items-center select-none whitespace-nowrap shrink-0">
      <span
        className={`font-display font-bold tracking-tight text-zinc-900 dark:text-white ${
          compact ? 'text-lg' : 'text-xl sm:text-2xl'
        }`}
      >
        pawns<span className="text-[#F97316]">chess</span>
      </span>
    </div>
  );
}

export function experienceLabel(level: ExperienceLevel): string {
  switch (level) {
    case 'beginner':
      return 'Fresh off the Opening';
    case 'casual':
      return 'Weekend Blitzer';
    case 'tactician':
      return 'Club-Level Schemer';
    case 'master':
      return 'Endgame Enthusiast';
  }
}
