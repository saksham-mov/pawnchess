import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../chess/types';

interface ThemeToggleButtonProps {
  themeMode: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
}

export function ThemeToggleButton({
  themeMode,
  onToggle,
  compact = false,
}: ThemeToggleButtonProps) {
  const isDark = themeMode === 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        compact ? 'p-2' : 'px-3 py-2 text-xs font-medium'
      } bg-white border-zinc-300 text-zinc-700 hover:border-[#F97316] hover:text-zinc-950 dark:bg-[#18181E] dark:border-[#282832] dark:text-[#D4D4D8] dark:hover:text-white dark:hover:border-[#F97316]/60`}
    >
      {isDark ? (
        <Sun className="w-3.5 h-3.5 text-[#FB923C]" />
      ) : (
        <Moon className="w-3.5 h-3.5 text-[#EA580C]" />
      )}
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
