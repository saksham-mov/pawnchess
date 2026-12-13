import { useState } from 'react';
import {
  Bot,
  Cpu,
  Crown,
  Flame,
  GraduationCap,
  History,
  LogIn,
  LogOut,
  Sliders,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { CHESS_AVATARS, PlayerAvatar } from '../chess/avatars';
import { createCustomBot, eloFromSkillLevel } from '../chess/engine';
import {
  BOT_PROFILES,
  COACH_TIERS,
  type BotProfile,
  type CoachTier,
  type FirestoreChessGame,
  type GameHistoryItem,
  type GameMode,
  type OnboardingAnswers,
  type ThemeMode,
  type UserProfile,
} from '../chess/types';
import { BrandMark, experienceLabel } from './BrandMark';
import { ThemeToggleButton } from './ThemeToggleButton';

interface ProfileDashboardProps {
  user: User | null;
  profile: UserProfile | null;
  onboarding: OnboardingAnswers;
  selectedAvatarId: string;
  onSelectAvatar: (avatarId: string) => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRenamePlayer: (nextName: string) => void;
  onPlayBot: (bot: BotProfile) => void;
  onOpenCoachSetup: () => void;
  onQuickPlayCoach: (tier: CoachTier) => void;
  onStartMode: (mode: GameMode) => void;
  onOpenFriendsModal: () => void;
  onOpenCustomChallenge: () => void;
  userGames: FirestoreChessGame[];
  recentHistory: GameHistoryItem[];
  onOpenFriendMatch: (game: FirestoreChessGame) => void;
  onLoadHistoryGame: (item: GameHistoryItem) => void;
}

export function ProfileDashboard({
  user,
  profile,
  onboarding,
  selectedAvatarId,
  onSelectAvatar,
  themeMode,
  onToggleTheme,
  onGoogleSignIn,
  onSignOut,
  onRenamePlayer,
  onPlayBot,
  onOpenCoachSetup,
  onQuickPlayCoach,
  onStartMode,
  onOpenFriendsModal,
  onOpenCustomChallenge,
  userGames,
  recentHistory,
  onOpenFriendMatch,
  onLoadHistoryGame,
}: ProfileDashboardProps) {
  const [customSkill, setCustomSkill] = useState(10);
  const [customDepth, setCustomDepth] = useState(8);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [showAvatarDrawer, setShowAvatarDrawer] = useState(false);

  const displayName = profile?.displayName || onboarding.username || 'Player';
  const avatarSource = profile?.photoURL || selectedAvatarId || user?.photoURL || 'preset:crown';
  const rating = profile?.rating ?? 1100;
  const wins = profile?.wins ?? 0;
  const losses = profile?.losses ?? 0;
  const draws = profile?.draws ?? 0;
  const gamesPlayed = profile?.gamesPlayed ?? 0;
  const customElo = eloFromSkillLevel(customSkill);

  return (
    <div className="min-h-screen bg-[#F7F6F3] dark:bg-[#0B0B0D] text-zinc-900 dark:text-[#F5F5F7] flex flex-col transition-colors">
      {/* Clean 3-Zone Header */}
      <header className="border-b border-zinc-200 dark:border-[#22222A] bg-white dark:bg-[#101014] px-5 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
          <BrandMark />

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-[#A1A1AA]">
            <button
              type="button"
              onClick={onOpenCoachSetup}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Play Coach
            </button>
            <button
              type="button"
              onClick={() => onPlayBot(BOT_PROFILES[1])}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Challenge a Bot
            </button>
            <button
              type="button"
              onClick={onOpenFriendsModal}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Friends
            </button>
            <button
              type="button"
              onClick={onOpenCustomChallenge}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Custom Match
            </button>
            <button
              type="button"
              onClick={() => onStartMode('analysis')}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analysis Lab
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggleButton themeMode={themeMode} onToggle={onToggleTheme} compact />
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-100 border border-zinc-300 text-xs font-medium text-zinc-800 hover:text-zinc-950 dark:bg-[#18181E] dark:border-[#282832] dark:text-[#D4D4D8] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F97316] text-black text-xs font-bold hover:bg-[#FB923C] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Connect Google
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-7 space-y-8">
        {/* Player Profile Summary + Quick Launch */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white dark:bg-[#131317] border border-zinc-200 dark:border-[#24242C] rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-xs">
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setShowAvatarDrawer((v) => !v)}
                    title="Pick a new chess alter ego"
                    aria-label="Change Avatar"
                    className="relative group cursor-pointer focus:outline-none"
                  >
                    <PlayerAvatar avatarValue={avatarSource} displayName={displayName} size="lg" />
                  </button>
                  <div>
                    {editingName ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (draftName.trim().length >= 2) {
                            onRenamePlayer(draftName.trim());
                          }
                          setEditingName(false);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          maxLength={32}
                          autoFocus
                          className="px-2.5 py-1 rounded-lg bg-zinc-50 dark:bg-[#0B0B0D] border border-[#F97316] text-sm font-semibold text-zinc-900 dark:text-white focus:outline-none w-40"
                        />
                        <button
                          type="submit"
                          className="px-2.5 py-1 rounded-lg bg-[#F97316] text-black text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-white">
                          {displayName}
                        </h1>
                        <span className="font-mono text-sm font-bold text-[#EA580C] dark:text-[#F97316] tabular-nums">
                          {rating} Elo
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-zinc-500 dark:text-[#A1A1AA] mt-1">
                      {experienceLabel(profile?.experienceLevel || onboarding.experienceLevel)} ·{' '}
                      {profile?.favoriteStyle || onboarding.favoriteStyle} ·{' '}
                      {profile?.preferredPace || onboarding.preferredPace}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAvatarDrawer((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-[#F97316] dark:bg-[#1A1A20] dark:border-[#2A2A34] dark:text-[#D4D4D8] dark:hover:text-white cursor-pointer"
                  >
                    Change Avatar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(displayName);
                      setEditingName((v) => !v);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-[#F97316] dark:bg-[#1A1A20] dark:border-[#2A2A34] dark:text-[#D4D4D8] dark:hover:text-white cursor-pointer"
                  >
                    {editingName ? 'Cancel' : 'Edit Name'}
                  </button>
                </div>
              </div>

              {showAvatarDrawer && (
                <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 dark:bg-[#18181F] dark:border-[#292935] space-y-2">
                  <span className="block text-[11px] font-semibold text-zinc-600 dark:text-[#A1A1AA]">
                    Choose Your Chess Face
                  </span>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {CHESS_AVATARS.map((av) => {
                      const active = av.id === avatarSource;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          title={av.label}
                          onClick={() => {
                            onSelectAvatar(av.id);
                            setShowAvatarDrawer(false);
                          }}
                          className={`aspect-square rounded-lg flex items-center justify-center cursor-pointer ${av.bgClass} ${av.iconColorClass} ${
                            active ? 'ring-2 ring-[#F97316]' : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          {av.renderIcon('w-4 h-4')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-4 gap-3 pt-2 border-t border-zinc-200 dark:border-[#22222A]">
              <div>
                <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">Games</div>
                <div className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
                  {gamesPlayed}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">Wins</div>
                <div className="font-mono text-lg font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                  {wins}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">Losses</div>
                <div className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
                  {losses}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">Draws</div>
                <div className="font-mono text-lg font-bold text-zinc-500 dark:text-[#A1A1AA] tabular-nums">
                  {draws}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Play Modes Panel */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onOpenCoachSetup}
              className="p-4 rounded-2xl bg-[#F97316] text-black hover:bg-[#FB923C] transition-colors flex flex-col justify-between text-left cursor-pointer"
            >
              <GraduationCap className="w-5 h-5" />
              <div className="mt-4">
                <div className="text-sm font-bold">Play Coach</div>
                <div className="text-xs text-black/80 font-medium">
                  Live feedback. Fewer “oh no” moments.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenFriendsModal}
              className="p-4 rounded-2xl bg-white border border-zinc-200 hover:border-[#F97316]/70 dark:bg-[#141419] dark:border-[#26262E] transition-colors flex flex-col justify-between text-left cursor-pointer"
            >
              <Users className="w-5 h-5 text-[#F97316]" />
              <div className="mt-4">
                <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Play a Friend
                </div>
                <div className="text-xs text-zinc-500 dark:text-[#8E8E98]">
                  Send a link. Settle the score.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenCustomChallenge}
              className="p-4 rounded-2xl bg-white border border-zinc-200 hover:border-[#F97316]/70 dark:bg-[#141419] dark:border-[#26262E] transition-colors flex flex-col justify-between text-left cursor-pointer"
            >
              <Sliders className="w-5 h-5 text-[#FB923C]" />
              <div className="mt-4">
                <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Custom Match
                </div>
                <div className="text-xs text-zinc-500 dark:text-[#8E8E98]">
                  Pick your side, clock &amp; starting position.
                </div>
              </div>
            </button>

            <div className="grid grid-rows-2 gap-2.5">
              <button
                type="button"
                onClick={() => onStartMode('analysis')}
                className="px-4 py-2.5 rounded-xl bg-white border border-zinc-200 hover:border-[#F97316]/60 dark:bg-[#141419] dark:border-[#26262E] flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                    Analysis Lab
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                    Stockfish has thoughts.
                  </div>
                </div>
                <Cpu className="w-4 h-4 text-[#F97316] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onStartMode('local')}
                className="px-4 py-2.5 rounded-xl bg-white border border-zinc-200 hover:border-[#F97316]/60 dark:bg-[#141419] dark:border-[#26262E] flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                    Pass &amp; Play
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                    Two players. One screen. No excuses.
                  </div>
                </div>
                <Swords className="w-4 h-4 text-[#FB923C] shrink-0" />
              </button>
            </div>
          </div>
        </section>

        {/* Play With Coach Difficulty Tiers */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
                Meet Your Pawn Whisperer
              </h2>
              <p className="text-xs text-zinc-500 dark:text-[#8E8E98]">
                Play a game and get live move ratings, friendly tips, and the occasional “we should talk about that move.”
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCoachSetup}
              className="text-xs font-semibold text-[#EA580C] dark:text-[#F97316] hover:underline cursor-pointer"
            >
              Set Up Your Coach →
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {COACH_TIERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => onQuickPlayCoach(tier)}
                className="p-4 rounded-xl bg-white border border-zinc-200 hover:border-[#F97316] dark:bg-[#131317] dark:border-[#24242C] dark:hover:border-[#F97316]/75 transition-colors flex flex-col justify-between text-left cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-zinc-900 dark:text-white">
                      {tier.name}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                      {tier.rating}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                    {tier.subtitle}
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-[#A1A1AA] leading-snug pt-1">
                    {tier.guidanceNote}
                  </p>
                </div>
                <div className="mt-3 text-xs font-semibold text-[#EA580C] dark:text-[#F97316]">
                  Play with {tier.name} Coach →
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Featured Bots + Adjustable Custom Stockfish Bot */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-white">
                Meet Your Opponents
              </h2>
              <p className="text-xs text-zinc-500 dark:text-[#8E8E98]">
                From “still learning the horsey moves” to “does this bot ever sleep?”, pick a personality or tune Stockfish yourself.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {BOT_PROFILES.map((bot) => {
              const Icon =
                bot.id === 'magnus'
                  ? Crown
                  : bot.id === 'speedy-naka'
                    ? Zap
                    : bot.id === 'elena'
                      ? Flame
                      : Bot;
              return (
                <button
                  key={bot.id}
                  type="button"
                  onClick={() => onPlayBot(bot)}
                  className="p-4 rounded-xl bg-white border border-zinc-200 hover:border-[#F97316] dark:bg-[#131317] dark:border-[#24242C] dark:hover:border-[#F97316]/75 dark:hover:bg-[#17171D] transition-colors flex flex-col justify-between text-left cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-9 h-9 rounded-lg bg-zinc-100 border border-zinc-200 dark:bg-[#1D1D24] dark:border-[#2D2D38] flex items-center justify-center">
                        <Icon className="w-4 h-4 text-[#F97316]" />
                      </div>
                      <span className="font-mono text-xs font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                        {bot.rating}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-zinc-900 dark:text-white">
                        {bot.name}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                        {bot.title}
                      </div>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-[#A1A1AA] leading-snug">
                      {bot.styleNote}
                    </p>
                  </div>
                  <div className="mt-4 text-xs font-semibold text-[#EA580C] dark:text-[#F97316]">
                    Challenge {bot.name} →
                  </div>
                </button>
              );
            })}

            {/* Custom Adjustable Bot Card */}
            <div className="p-4 rounded-xl bg-orange-50/60 border border-[#F97316]/50 dark:bg-[#151419] dark:border-[#F97316]/45 flex flex-col justify-between space-y-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-zinc-900 dark:text-white">
                    Build Your Own Bot
                  </span>
                  <span className="font-mono text-xs font-bold text-[#EA580C] dark:text-[#F97316] tabular-nums">
                    {customElo} Elo
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-zinc-600 dark:text-[#A1A1AA]">
                    <label htmlFor="dash-custom-skill">Skill Level</label>
                    <span className="font-mono text-zinc-900 dark:text-white tabular-nums">
                      {customSkill}/20
                    </span>
                  </div>
                  <input
                    id="dash-custom-skill"
                    type="range"
                    min={0}
                    max={20}
                    value={customSkill}
                    onChange={(e) => setCustomSkill(Number(e.target.value))}
                    className="w-full accent-[#F97316] cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-zinc-600 dark:text-[#A1A1AA]">
                    <label htmlFor="dash-custom-depth">Search Depth</label>
                    <span className="font-mono text-zinc-900 dark:text-white tabular-nums">
                      d{customDepth}
                    </span>
                  </div>
                  <input
                    id="dash-custom-depth"
                    type="range"
                    min={1}
                    max={18}
                    value={customDepth}
                    onChange={(e) => setCustomDepth(Number(e.target.value))}
                    className="w-full accent-[#F97316] cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => onPlayBot(createCustomBot(customSkill, customDepth))}
                className="w-full py-2 rounded-lg bg-[#F97316] text-black text-xs font-bold hover:bg-[#FB923C] transition-colors cursor-pointer"
              >
                Challenge Custom Bot ({customElo})
              </button>
            </div>
          </div>
        </section>

        {/* Active Friend Rooms + Recent Match Archive */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-zinc-200 dark:bg-[#131317] dark:border-[#24242C] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
                The Hangout
              </h3>
              <button
                type="button"
                onClick={onOpenFriendsModal}
                className="text-xs font-semibold text-[#EA580C] dark:text-[#F97316] hover:underline cursor-pointer"
              >
                Create or Join →
              </button>
            </div>

            {!user ? (
              <div className="py-5 text-xs text-zinc-500 dark:text-[#8E8E98] space-y-2">
                <p>Connect Google to host invite-only rooms, sync clocks, and keep your games together.</p>
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-300 text-zinc-900 font-medium hover:border-[#F97316]/60 dark:bg-[#1C1C24] dark:border-[#2D2D38] dark:text-white cursor-pointer"
                >
                  Sign in with Google
                </button>
              </div>
            ) : userGames.length === 0 ? (
              <p className="py-5 text-xs text-zinc-500 dark:text-[#8E8E98]">
                No one's made a move yet. Create a room and send your friends an invitation to the pawn-derful chaos.
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {userGames.slice(0, 5).map((g) => {
                  const opp =
                    g.whiteId === user.uid
                      ? g.blackName || 'Waiting for friend'
                      : g.whiteName || 'Waiting for friend';
                  return (
                    <button
                      key={g.code}
                      type="button"
                      onClick={() => onOpenFriendMatch(g)}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 hover:border-[#F97316]/60 dark:bg-[#18181E] dark:border-[#26262E] text-left cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                          vs {opp}
                        </div>
                        <div className="text-[11px] font-mono text-zinc-500 dark:text-[#8E8E98]">
                          {g.code} · {g.status} · {g.moveCount} moves
                        </div>
                      </div>
                      <span className="text-xs text-[#EA580C] dark:text-[#F97316] font-semibold">
                        Open Room
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-zinc-200 dark:bg-[#131317] dark:border-[#24242C] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-[#F97316]" />
                Recent Rumbles
              </h3>
              <span className="text-xs text-zinc-500 dark:text-[#8E8E98]">Pick a game to review</span>
            </div>

            {recentHistory.length === 0 ? (
              <p className="py-5 text-xs text-zinc-500 dark:text-[#8E8E98]">
                No games in the history books yet. Finish a match with Coach, a bot, or a friend and your recap will show up here.
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {recentHistory.slice(0, 6).map((item, idx) => (
                  <button
                    key={item.id || idx}
                    type="button"
                    onClick={() => onLoadHistoryGame(item)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 hover:border-[#F97316]/60 dark:bg-[#18181E] dark:border-[#26262E] text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                        {item.result.toUpperCase()} vs {item.opponentName}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                        {item.resultReason} · {item.moveCount} plies
                      </div>
                    </div>
                    <span className="text-xs text-[#EA580C] dark:text-[#FB923C] font-medium">
                      Review
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
