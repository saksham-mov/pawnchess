import { useState, type FormEvent } from 'react';
import { Bot, Sliders, Users, X } from 'lucide-react';
import { createCustomBot, eloFromSkillLevel, loadGameFromPgnOrFen } from '../chess/engine';
import {
  BOT_PROFILES,
  TIME_CONTROLS,
  type BotProfile,
  type PieceColor,
} from '../chess/types';

interface CustomChallengeModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchAiChallenge: (config: {
    bot: BotProfile;
    side: 'w' | 'b' | 'random';
    timeControlId: string;
    startingFen?: string;
  }) => void;
  onLaunchFriendChallenge: (config: {
    side: 'w' | 'b' | 'random';
    seconds: number;
    increment: number;
  }) => Promise<void>;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
}

export function CustomChallengeModal({
  open,
  onClose,
  onLaunchAiChallenge,
  onLaunchFriendChallenge,
  isSignedIn,
  onRequireSignIn,
}: CustomChallengeModalProps) {
  const [target, setTarget] = useState<'bot' | 'friend'>('bot');
  const [selectedBotId, setSelectedBotId] = useState<string>('magnus');
  const [customSkill, setCustomSkill] = useState(12);
  const [customDepth, setCustomDepth] = useState(10);
  const [side, setSide] = useState<'w' | 'b' | 'random'>('random');
  const [timeControlId, setTimeControlId] = useState('blitz-3-2');
  const [customFen, setCustomFen] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const selectedTc =
    TIME_CONTROLS.find((t) => t.id === timeControlId) || TIME_CONTROLS[2];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (target === 'friend') {
      if (!isSignedIn) {
        onClose();
        onRequireSignIn();
        return;
      }
      setBusy(true);
      try {
        await onLaunchFriendChallenge({
          side,
          seconds: selectedTc.seconds,
          increment: selectedTc.increment,
        });
        onClose();
      } finally {
        setBusy(false);
      }
      return;
    }

    let startingFen: string | undefined;
    if (customFen.trim()) {
      const parsed = loadGameFromPgnOrFen(customFen);
      if (!parsed.ok) {
        setError("That FEN doesn't look valid. Clear the field or check the notation and try again.");
        return;
      }
      startingFen = parsed.fen;
    }

    const bot =
      selectedBotId === 'custom'
        ? createCustomBot(customSkill, customDepth)
        : BOT_PROFILES.find((b) => b.id === selectedBotId) || BOT_PROFILES[3];

    onLaunchAiChallenge({
      bot,
      side,
      timeControlId,
      startingFen,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-challenge-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-white dark:bg-[#131317] border border-zinc-200 dark:border-[#282832] rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#22222A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#F97316]" />
            <h2 id="custom-challenge-title" className="font-display text-lg font-bold text-zinc-900 dark:text-white">
              Build Your Match
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Build Your Match"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8E8E98] hover:text-white hover:bg-[#1E1E26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Opponent Type */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0D0D10] border border-[#24242C]">
            <button
              type="button"
              onClick={() => setTarget('bot')}
              className={`inline-flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                target === 'bot' ? 'bg-[#F97316] text-black' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Bot className="w-4 h-4" />
              Challenge a Bot
            </button>
            <button
              type="button"
              onClick={() => setTarget('friend')}
              className={`inline-flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                target === 'friend' ? 'bg-[#F97316] text-black' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              Invite a Friend
            </button>
          </div>

          {target === 'bot' && (
            <div className="space-y-3">
              <span className="block text-xs font-semibold text-[#A1A1AA]">
                Choose Your Bot
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {BOT_PROFILES.map((bot) => (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => setSelectedBotId(bot.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selectedBotId === bot.id
                        ? 'bg-[#F97316]/15 border-[#F97316] text-white'
                        : 'bg-[#18181E] border-[#26262E] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{bot.name}</div>
                    <div className="text-[11px] font-mono text-[#FB923C] tabular-nums">
                      {bot.rating} Elo
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedBotId('custom')}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    selectedBotId === 'custom'
                      ? 'bg-[#F97316]/15 border-[#F97316] text-white'
                      : 'bg-[#18181E] border-[#26262E] text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold text-white">Custom Bot Settings</div>
                  <div className="text-[11px] font-mono text-[#FB923C] tabular-nums">
                    {eloFromSkillLevel(customSkill)} Elo
                  </div>
                </button>
              </div>

              {selectedBotId === 'custom' && (
                <div className="p-3 rounded-xl bg-[#101014] border border-[#24242C] grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#A1A1AA]">
                      <span>Skill</span>
                      <span className="font-mono text-white">{customSkill}/20</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={20}
                      value={customSkill}
                      onChange={(e) => setCustomSkill(Number(e.target.value))}
                      className="w-full accent-[#F97316] cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#A1A1AA]">
                      <span>Depth</span>
                      <span className="font-mono text-white">d{customDepth}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={18}
                      value={customDepth}
                      onChange={(e) => setCustomDepth(Number(e.target.value))}
                      className="w-full accent-[#F97316] cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Side & Clock */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#A1A1AA]">Choose Your Side</span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#18181E] border border-[#26262E]">
                {(
                  [
                    { id: 'w', label: 'White' },
                    { id: 'random', label: 'Random' },
                    { id: 'b', label: 'Black' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSide(opt.id)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      side === opt.id
                        ? 'bg-[#282832] text-white'
                        : 'text-[#8E8E98] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="custom-tc" className="block text-xs font-semibold text-[#A1A1AA]">
                Pick a Time Control
              </label>
              <select
                id="custom-tc"
                value={timeControlId}
                onChange={(e) => setTimeControlId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#18181E] border border-[#26262E] text-xs text-white focus:outline-none focus:border-[#F97316]"
              >
                {TIME_CONTROLS.map((tc) => (
                  <option key={tc.id} value={tc.id}>
                    {tc.label} ({tc.category})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {target === 'bot' && (
            <div className="space-y-1.5">
              <label htmlFor="custom-fen-input" className="block text-xs font-semibold text-[#A1A1AA]">
                Custom Starting Position (optional)
              </label>
              <input
                id="custom-fen-input"
                type="text"
                value={customFen}
                onChange={(e) => setCustomFen(e.target.value)}
                placeholder="Leave blank for the classic starting position."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-xs font-mono text-white placeholder-[#52525B] focus:outline-none focus:border-[#F97316]"
              />
            </div>
          )}

          {error && <p className="text-xs text-[#F87171]">{error}</p>}
        </div>

        <div className="px-5 py-4 border-t border-[#22222A] bg-[#101014] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-[#F97316] text-black text-xs font-bold hover:bg-[#FB923C] disabled:opacity-60 cursor-pointer"
          >
            {target === 'friend'
              ? busy
                ? 'Creating Room...'
                : 'Create Invite Room'
              : 'Start Match'}
          </button>
        </div>
      </form>
    </div>
  );
}
