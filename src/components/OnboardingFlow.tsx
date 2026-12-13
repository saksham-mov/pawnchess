import { LogIn, UserPlus } from 'lucide-react';
import { CHESS_AVATARS } from '../chess/avatars';
import type { ThemeMode } from '../chess/types';
import { BrandMark } from './BrandMark';
import { ThemeToggleButton } from './ThemeToggleButton';

interface OnboardingFlowProps {
  authBusy: boolean;
  authError: string;
  selectedAvatarId: string;
  onSelectAvatar: (avatarId: string) => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onLogin: () => Promise<void>;
  onSignUp: () => Promise<void>;
  onPlayAsGuest: () => void;
}

export function OnboardingFlow({
  authBusy,
  authError,
  selectedAvatarId,
  onSelectAvatar,
  themeMode,
  onToggleTheme,
  onLogin,
  onSignUp,
  onPlayAsGuest,
}: OnboardingFlowProps) {
  return (
    <div className="min-h-screen bg-[#F7F6F3] dark:bg-[#0B0B0D] text-zinc-900 dark:text-[#F5F5F7] flex flex-col justify-between px-5 sm:px-10 py-6 lg:py-8 transition-colors">
      {/* Top Header with App Name + Light/Dark + Log In / Sign Up */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <BrandMark />
        <div className="flex items-center gap-2">
          <ThemeToggleButton themeMode={themeMode} onToggle={onToggleTheme} compact />
          <button
            type="button"
            onClick={onLogin}
            disabled={authBusy}
            className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-medium text-zinc-800 hover:border-[#F97316]/70 dark:border-[#2A2A34] dark:bg-[#141419] dark:text-white disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Log In
          </button>
          <button
            type="button"
            onClick={onSignUp}
            disabled={authBusy}
            className="px-3.5 py-2 rounded-lg bg-[#F97316] text-black text-xs font-bold hover:bg-[#FB923C] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign Up
          </button>
        </div>
      </header>

      {/* Clean Centered Hero with Profile Picture Picker + Simple Log In & Sign Up */}
      <main className="max-w-xl w-full mx-auto my-auto py-10 text-center space-y-7">
        <div className="space-y-3">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-zinc-950 dark:text-white [text-wrap:balance]">
            Your friends. Your rivals.{' '}
            <span className="text-[#F97316]">Your next questionable move.</span>
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-[#A1A1AA] max-w-md mx-auto leading-relaxed">
            Play your people, challenge some seriously committed bots, or let Coach help you stop hanging pieces. All the chess, none of the boring.
          </p>
        </div>

        <div className="bg-white dark:bg-[#131317] border border-zinc-200 dark:border-[#24242C] rounded-2xl p-6 sm:p-7 space-y-5 shadow-sm">
          {/* Profile Picture Picker at Login / Sign Up */}
          <div className="space-y-2.5 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-700 dark:text-[#D4D4D8]">
                Choose your chess alter ego
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                {CHESS_AVATARS.find((a) => a.id === selectedAvatarId)?.label || 'Crown Enthusiast'}
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2" data-testid="avatar-picker">
              {CHESS_AVATARS.map((avatar) => {
                const selected = avatar.id === selectedAvatarId;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    title={avatar.label}
                    aria-label={`Choose ${avatar.label} avatar`}
                    aria-pressed={selected}
                    onClick={() => onSelectAvatar(avatar.id)}
                    className={`aspect-square rounded-xl flex items-center justify-center transition-all cursor-pointer ${avatar.bgClass} ${avatar.iconColorClass} ${
                      selected
                        ? 'ring-2 ring-[#F97316] ring-offset-2 ring-offset-white dark:ring-offset-[#131317] scale-105'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {avatar.renderIcon('w-5 h-5')}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onLogin}
              disabled={authBusy}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-zinc-100 border border-zinc-300 text-sm font-semibold text-zinc-900 hover:border-[#F97316] dark:bg-[#1B1B22] dark:border-[#2E2E3A] dark:text-white dark:hover:border-[#F97316]/70 dark:hover:bg-[#22222B] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#F97316]" />
              {authBusy ? 'Getting you back to the board...' : 'Log In'}
            </button>

            <button
              type="button"
              onClick={onSignUp}
              disabled={authBusy}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#F97316] text-black text-sm font-bold hover:bg-[#FB923C] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              {authBusy ? 'Setting up your side of the board...' : 'Sign Up'}
            </button>
          </div>

          {authError && (
            <p className="text-xs text-red-600 dark:text-[#FCA5A5]">{authError}</p>
          )}

          <div className="pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onPlayAsGuest}
              className="text-xs font-medium text-zinc-500 hover:text-[#EA580C] dark:text-[#8E8E98] dark:hover:text-[#FB923C] transition-colors cursor-pointer"
            >
              Just browsing? Play as a guest →
            </button>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-zinc-500 dark:text-[#71717A] flex items-center justify-between gap-4">
        <span>pawnschess · by ThePawnStars</span>
        <span>Built for good games, friendly rivalries &amp; the occasional blunder.</span>
      </footer>
    </div>
  );
}
