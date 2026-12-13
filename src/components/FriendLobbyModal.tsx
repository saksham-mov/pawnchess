import { useState, type FormEvent } from 'react';
import { Copy, Check, LogIn, Plus, Users, X, ArrowRight, History, Bot } from 'lucide-react';
import type { User } from 'firebase/auth';
import { isValidRoomCode, normalizeRoomCode } from '../chess/engine';
import {
  TIME_CONTROLS,
  type FirestoreChessGame,
  type GameHistoryItem,
  type UserProfile,
} from '../chess/types';

interface FriendLobbyModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  profile: UserProfile | null;
  onSignIn: () => Promise<void>;
  authBusy: boolean;
  authError: string;
  userGames: FirestoreChessGame[];
  recentHistory: GameHistoryItem[];
  onCreateMatch: (
    side: 'w' | 'b' | 'random',
    seconds: number,
    increment: number,
  ) => Promise<FirestoreChessGame | null>;
  onJoinByCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  onOpenMatch: (game: FirestoreChessGame) => void;
  onLoadHistoryGame: (item: GameHistoryItem) => void;
  onFallbackPlayAi: () => void;
  onFallbackPassAndPlay: () => void;
}

export function FriendLobbyModal({
  open,
  onClose,
  user,
  profile,
  onSignIn,
  authBusy,
  authError,
  userGames,
  recentHistory,
  onCreateMatch,
  onJoinByCode,
  onOpenMatch,
  onLoadHistoryGame,
  onFallbackPlayAi,
  onFallbackPassAndPlay,
}: FriendLobbyModalProps) {
  const [tab, setTab] = useState<'play' | 'matches' | 'history'>('play');
  const [preferredSide, setPreferredSide] = useState<'w' | 'b' | 'random'>('random');
  const [timeControlId, setTimeControlId] = useState('blitz-5-0');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [busy, setBusy] = useState(false);
  const [createdMatch, setCreatedMatch] = useState<FirestoreChessGame | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const selectedTc =
    TIME_CONTROLS.find((t) => t.id === timeControlId) || TIME_CONTROLS[3];

  const handleCreate = async () => {
    setBusy(true);
    setJoinError('');
    try {
      const game = await onCreateMatch(
        preferredSide,
        selectedTc.seconds,
        selectedTc.increment,
      );
      if (game) {
        setCreatedMatch(game);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleJoinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(normalized)) {
      setJoinError('Enter a valid invite code, for example PAWN-7K2M.');
      return;
    }
    setBusy(true);
    setJoinError('');
    try {
      const res = await onJoinByCode(normalized);
      if (!res.ok) {
        setJoinError(res.error || "We couldn't join that room. Check the code and try again.");
      } else {
        setJoinCode('');
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  const copyShareUrl = (code: string) => {
    const url = `${window.location.origin}${window.location.pathname}?room=${code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="friend-lobby-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#131317] border border-zinc-200 dark:border-[#282832] rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#22222A] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#F97316]" />
            <h2 id="friend-lobby-title" className="font-display text-lg font-bold text-zinc-900 dark:text-white">
              The Friend Zone
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Friend Lobby"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8E8E98] hover:text-white hover:bg-[#1E1E26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auth Gate or Tabs */}
        {!user ? (
          <div className="p-6 space-y-5">
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-white">
                Sign in to play friends online
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Connect your Google account to keep your rating, live match rooms, and game archive in sync across devices.
              </p>
            </div>

            {authError && (
              <p className="text-xs text-[#FCA5A5] bg-[#26181A] border border-[#472529] rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F97316] text-black text-sm font-semibold hover:bg-[#FB923C] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {authBusy ? 'Signing you in...' : 'Continue with Google'}
            </button>

            <div className="pt-3 border-t border-[#22222A] space-y-2.5">
              <p className="text-xs text-[#8E8E98]">
                Not ready to sign in? No drama. You can still get a game going:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFallbackPlayAi();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#1A1A21] border border-[#2A2A34] text-xs font-medium text-white hover:border-[#F97316]/60 cursor-pointer"
                >
                  <Bot className="w-4 h-4 text-[#F97316]" />
                  Play Stockfish AI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFallbackPassAndPlay();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#1A1A21] border border-[#2A2A34] text-xs font-medium text-white hover:border-[#F97316]/60 cursor-pointer"
                >
                  Pass &amp; Play Locally
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {/* Profile strip + Tabs */}
            <div className="px-5 py-3 bg-[#101014] border-b border-[#22222A] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#A1A1AA]">
                <span className="text-white font-semibold">
                  {profile?.displayName || user.displayName || 'Player'}
                </span>{' '}
                · <span className="font-mono text-[#FB923C] tabular-nums">{profile?.rating ?? 1200} Elo</span>{' '}
                · <span className="tabular-nums">{profile?.wins ?? 0}W / {profile?.losses ?? 0}L / {profile?.draws ?? 0}D</span>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#18181E]">
                <button
                  type="button"
                  onClick={() => setTab('play')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'play' ? 'bg-[#262630] text-white' : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  Create / Join
                </button>
                <button
                  type="button"
                  onClick={() => setTab('matches')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'matches' ? 'bg-[#262630] text-white' : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  Rooms ({userGames.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('history')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'history' ? 'bg-[#262630] text-white' : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  Game Archive
                </button>
              </div>
            </div>

            {tab === 'play' && (
              <div className="p-5 space-y-5">
                {/* Create Match */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#A1A1AA]">
                    Create Invite Room
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1A1A20] border border-[#26262E]">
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
                          onClick={() => setPreferredSide(opt.id)}
                          className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            preferredSide === opt.id
                              ? 'bg-[#282832] text-white'
                              : 'text-[#8E8E98] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <select
                      aria-label="Friend match time control"
                      value={timeControlId}
                      onChange={(e) => setTimeControlId(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-[#1A1A20] border border-[#26262E] text-xs text-white focus:outline-none focus:border-[#F97316]"
                    >
                      {TIME_CONTROLS.map((tc) => (
                        <option key={tc.id} value={tc.id}>
                          {tc.label} ({tc.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  {!createdMatch ? (
                    <button
                      type="button"
                      onClick={handleCreate}
                      disabled={busy}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] text-black text-sm font-semibold hover:bg-[#FB923C] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {busy ? 'Setting up the room...' : 'Create Friend Room'}
                    </button>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-[#18181F] border border-[#F97316]/60 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#A1A1AA]">Send this code to your opponent</div>
                          <div className="font-mono text-lg font-bold text-[#F97316]">
                            {createdMatch.code}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyShareUrl(createdMatch.code)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#24242D] text-xs font-medium text-white hover:bg-[#2E2E39] cursor-pointer"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-[#F97316]" /> : <Copy className="w-3.5 h-3.5" />}
                          {copied ? 'Link Copied!' : 'Copy Invite Link'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenMatch(createdMatch);
                          onClose();
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#F97316] text-black text-xs font-semibold hover:bg-[#FB923C] cursor-pointer"
                      >
                        Enter Match
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Join by Code */}
                <form
                  onSubmit={handleJoinSubmit}
                  className="pt-4 border-t border-[#22222A] space-y-2.5"
                >
                  <label htmlFor="join-room-code" className="block text-xs font-semibold text-[#A1A1AA]">
                    Join with Invite Code
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="join-room-code"
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="PAWN-7K2M"
                      maxLength={16}
                      className="flex-1 px-3 py-2.5 rounded-lg bg-[#0E0E11] border border-[#2A2A34] text-sm font-mono text-white placeholder-[#52525B] focus:outline-none focus:border-[#F97316]"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2.5 rounded-lg bg-[#22222A] border border-[#32323D] text-sm font-semibold text-white hover:border-[#F97316]/70 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Join Room
                    </button>
                  </div>
                  {joinError && <p className="text-xs text-[#F87171]">{joinError}</p>}
                </form>
              </div>
            )}

            {tab === 'matches' && (
              <div className="p-4 max-h-[340px] overflow-y-auto space-y-2">
                {userGames.length === 0 ? (
                  <p className="text-sm text-[#8E8E98] text-center py-8">
                    No active or recent rooms. It's almost suspiciously quiet in here.
                  </p>
                ) : (
                  userGames.map((g) => {
                    const opponent =
                      g.whiteId === user.uid
                        ? g.blackName || 'Waiting for friend'
                        : g.whiteName || 'Waiting for friend';
                    return (
                      <button
                        key={g.code}
                        type="button"
                        onClick={() => {
                          onOpenMatch(g);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#18181E] border border-[#26262F] hover:border-[#F97316]/60 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            vs {opponent}
                          </div>
                          <div className="text-xs text-[#8E8E98] font-mono">
                            {g.code} · {g.status} · {g.moveCount} moves
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#F97316] shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {tab === 'history' && (
              <div className="p-4 max-h-[340px] overflow-y-auto space-y-2">
                {recentHistory.length === 0 ? (
                  <p className="text-sm text-[#8E8E98] text-center py-8">
                    Your game archive is waiting for its first classic. Games you finish while signed in will appear here.
                  </p>
                ) : (
                  recentHistory.map((item, idx) => (
                    <button
                      key={item.id || idx}
                      type="button"
                      onClick={() => {
                        onLoadHistoryGame(item);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#18181E] border border-[#26262F] hover:border-[#F97316]/60 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {item.result.toUpperCase()} vs {item.opponentName}
                        </div>
                        <div className="text-xs text-[#8E8E98]">
                          {item.resultReason} · {item.moveCount} plies
                        </div>
                      </div>
                      <History className="w-4 h-4 text-[#FB923C] shrink-0" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
