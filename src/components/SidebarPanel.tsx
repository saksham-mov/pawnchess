import { useState } from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Cpu,
  Flag,
  GraduationCap,
  Handshake,
  Lightbulb,
  RotateCcw,
  Undo2,
  Upload,
} from 'lucide-react';
import { createCustomBot, normalizeScoreForWhite } from '../chess/engine';
import { CLASSIFICATION_META } from '../chess/review';
import {
  BOT_PROFILES,
  COACH_TIERS,
  TIME_CONTROLS,
  type BotProfile,
  type CoachTier,
  type FirestoreChessGame,
  type GameMode,
  type MoveRecord,
  type PieceColor,
  type StockfishLine,
} from '../chess/types';
import { GameReviewPanel } from './GameReviewPanel';

interface SidebarPanelProps {
  mode: GameMode;
  moves: MoveRecord[];
  viewPly: number;
  onJumpToPly: (ply: number) => void;
  currentFen: string;
  currentPgn: string;
  sideToMove: PieceColor;
  // AI controls
  selectedBot: BotProfile;
  onChangeBot: (bot: BotProfile) => void;
  playerSide: PieceColor;
  onChangePlayerSide: (side: PieceColor) => void;
  selectedTimeControlId: string;
  onChangeTimeControl: (id: string) => void;
  // Coach controls
  selectedCoachTier: CoachTier;
  onChangeCoachTier: (tier: CoachTier) => void;
  coachEvaluating: boolean;
  onRequestCoachHint: () => void;
  onTakeBackCoachMove: () => void;
  // Post-game review
  reviewRunning: boolean;
  reviewProgress: { done: number; total: number };
  onStartGameReview: () => void;
  // Engine analysis
  analysisEnabled: boolean;
  onToggleAnalysis: () => void;
  showBestMoveArrow: boolean;
  onToggleBestMoveArrow: () => void;
  engineLines: StockfishLine[];
  engineThinking: boolean;
  onPlaySuggestedUci: (uci: string) => void;
  // Friend match state
  friendGame: FirestoreChessGame | null;
  myFriendColor: PieceColor | null;
  onCopyInvite: () => void;
  inviteCopied: boolean;
  onOfferDraw: () => void;
  onAcceptDraw: () => void;
  onDeclineDraw: () => void;
  onResign: () => void;
  onNewGame: () => void;
  onOpenFriendsModal: () => void;
  onSwitchToAnalysis: () => void;
  onImportFenOrPgn: (text: string) => { ok: boolean; error?: string };
  isGameOver: boolean;
}

export function SidebarPanel({
  mode,
  moves,
  viewPly,
  onJumpToPly,
  currentFen,
  currentPgn,
  sideToMove,
  selectedBot,
  onChangeBot,
  playerSide,
  onChangePlayerSide,
  selectedTimeControlId,
  onChangeTimeControl,
  selectedCoachTier,
  onChangeCoachTier,
  coachEvaluating,
  onRequestCoachHint,
  onTakeBackCoachMove,
  reviewRunning,
  reviewProgress,
  onStartGameReview,
  analysisEnabled,
  onToggleAnalysis,
  showBestMoveArrow,
  onToggleBestMoveArrow,
  engineLines,
  engineThinking,
  onPlaySuggestedUci,
  friendGame,
  myFriendColor,
  onCopyInvite,
  inviteCopied,
  onOfferDraw,
  onAcceptDraw,
  onDeclineDraw,
  onResign,
  onNewGame,
  onOpenFriendsModal,
  onSwitchToAnalysis,
  onImportFenOrPgn,
  isGameOver,
}: SidebarPanelProps) {
  const [copiedType, setCopiedType] = useState<'pgn' | 'fen' | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [customSkill, setCustomSkill] = useState(selectedBot.skillLevel);

  const movePairs: {
    moveNumber: number;
    white?: MoveRecord;
    black?: MoveRecord;
  }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    movePairs.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  const handleCopy = (type: 'pgn' | 'fen', text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 1600);
  };

  const handleImportSubmit = () => {
    const res = onImportFenOrPgn(importText);
    if (!res.ok) {
      setImportError(res.error || "That notation doesn't look valid. Check it and try again.");
    } else {
      setImportError('');
      setShowImport(false);
      setImportText('');
    }
  };

  const topDepth = engineLines[0]?.depth ?? 0;
  const isPreviewingHistory = moves.length > 0 && viewPly < moves.length;

  // Latest human move review for Coach live feedback
  const activeViewedMove = viewPly > 0 ? moves[viewPly - 1] : null;
  const latestHumanMoveWithReview =
    activeViewedMove?.review
      ? activeViewedMove
      : [...moves].reverse().find((m) => m.color === playerSide && m.review) || null;

  const showGameReviewSection =
    isGameOver || (mode === 'analysis' && moves.some((m) => Boolean(m.review)));

  return (
    <aside className="w-full bg-white dark:bg-[#131317] border border-zinc-200 dark:border-[#24242C] rounded-xl flex flex-col overflow-hidden h-full max-h-[820px] shadow-sm">
      {/* Mode Configuration Header */}
      <div className="p-4 border-b border-zinc-200 dark:border-[#22222A] space-y-3">
        {mode === 'ai' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-500 dark:text-[#A1A1AA]">
                Bot Opponent
              </span>
              <span className="text-xs font-mono text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                {selectedBot.rating} Elo
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {BOT_PROFILES.map((bot) => {
                const active = bot.id === selectedBot.id;
                const shortLabel = bot.name.split(' ')[0];
                return (
                  <button
                    key={bot.id}
                    type="button"
                    title={`${bot.name} (${bot.rating})`}
                    onClick={() => onChangeBot(bot)}
                    className={`py-1.5 px-1 rounded-md text-[11px] font-medium transition-colors truncate cursor-pointer ${
                      active
                        ? 'bg-[#F97316] text-black font-semibold'
                        : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900 dark:bg-[#1A1A20] dark:text-[#A1A1AA] dark:hover:text-white'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onChangeBot(createCustomBot(customSkill))}
                className={`py-1.5 px-1 rounded-md text-[11px] font-medium transition-colors truncate cursor-pointer ${
                  selectedBot.isCustom
                    ? 'bg-[#F97316] text-black font-semibold'
                    : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900 dark:bg-[#1A1A20] dark:text-[#A1A1AA] dark:hover:text-white'
                }`}
              >
                Custom
              </button>
            </div>

            {selectedBot.isCustom && (
              <div className="flex items-center gap-2.5 pt-0.5">
                <label
                  htmlFor="sidebar-custom-skill"
                  className="text-[11px] text-zinc-600 dark:text-[#A1A1AA] shrink-0"
                >
                  Skill {customSkill}/20
                </label>
                <input
                  id="sidebar-custom-skill"
                  type="range"
                  min={0}
                  max={20}
                  value={customSkill}
                  onChange={(e) => {
                    const nextSkill = Number(e.target.value);
                    setCustomSkill(nextSkill);
                    onChangeBot(createCustomBot(nextSkill));
                  }}
                  className="flex-1 accent-[#F97316] cursor-pointer"
                />
              </div>
            )}

            <p className="text-xs text-zinc-600 dark:text-[#8E8E98] leading-snug">
              <strong className="text-zinc-900 dark:text-[#F5F5F7] font-medium">
                {selectedBot.name}
              </strong>{' '}
              · {selectedBot.styleNote}
            </p>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-100 border border-zinc-200 dark:bg-[#1A1A20] dark:border-[#26262E]">
                {(['w', 'b'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => onChangePlayerSide(side)}
                    className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      playerSide === side
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#262630] dark:text-white'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-[#8E8E98] dark:hover:text-white'
                    }`}
                  >
                    {side === 'w' ? 'Play White' : 'Play Black'}
                  </button>
                ))}
              </div>

              <select
                aria-label="Time control"
                value={selectedTimeControlId}
                onChange={(e) => onChangeTimeControl(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 dark:bg-[#1A1A20] dark:border-[#26262E] dark:text-white focus:outline-none focus:border-[#F97316]"
              >
                {TIME_CONTROLS.map((tc) => (
                  <option key={tc.id} value={tc.id}>
                    {tc.label} ({tc.category})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {mode === 'coach' && (
          <div className="space-y-3" data-testid="coach-sidebar-header">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#F97316]" />
                <span className="text-xs font-bold text-zinc-900 dark:text-white">
                  Coach · {selectedCoachTier.name}
                </span>
              </div>
              <span className="text-xs font-mono text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                {selectedCoachTier.rating} Elo
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {COACH_TIERS.map((tier) => {
                const active = tier.id === selectedCoachTier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onChangeCoachTier(tier)}
                    className={`py-1.5 px-1 rounded-md text-[11px] font-medium transition-colors truncate cursor-pointer ${
                      active
                        ? 'bg-[#F97316] text-black font-semibold'
                        : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900 dark:bg-[#1A1A20] dark:text-[#A1A1AA] dark:hover:text-white'
                    }`}
                  >
                    {tier.name}
                  </button>
                );
              })}
            </div>

            {/* Coach Feedback Card */}
            <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 dark:bg-[#181820] dark:border-[#292934] space-y-2">
              {coachEvaluating ? (
                <p className="text-xs text-zinc-500 dark:text-[#A1A1AA]">
                  Coach is thinking about that move...
                </p>
              ) : latestHumanMoveWithReview?.review ? (
                <>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold shrink-0"
                      style={{
                        backgroundColor:
                          CLASSIFICATION_META[
                            latestHumanMoveWithReview.review.classification
                          ].bgHex,
                        color:
                          CLASSIFICATION_META[
                            latestHumanMoveWithReview.review.classification
                          ].textHex,
                      }}
                    >
                      {
                        CLASSIFICATION_META[
                          latestHumanMoveWithReview.review.classification
                        ].symbol
                      }
                    </span>
                    <span className="text-xs font-bold text-zinc-900 dark:text-white">
                      {latestHumanMoveWithReview.san} ·{' '}
                      {
                        CLASSIFICATION_META[
                          latestHumanMoveWithReview.review.classification
                        ].label
                      }
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-[#B4B4BE] leading-snug">
                    {latestHumanMoveWithReview.review.coachNote}
                  </p>
                </>
              ) : (
                <p className="text-xs text-zinc-600 dark:text-[#A1A1AA] leading-snug">
                  {selectedCoachTier.guidanceNote} Make your move and I'll give you instant feedback. No judgement. Mostly.
                </p>
              )}

              {!isGameOver && (
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={onRequestCoachHint}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-800 hover:border-[#F97316] dark:bg-[#111116] dark:border-[#2C2C36] dark:text-[#E4E4E7] cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-[#F97316]" />
                    Give Me a Hint
                  </button>
                  <button
                    type="button"
                    onClick={onTakeBackCoachMove}
                    disabled={moves.length === 0}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-800 hover:border-[#F97316] disabled:opacity-40 dark:bg-[#111116] dark:border-[#2C2C36] dark:text-[#E4E4E7] cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5 text-[#FB923C]" />
                    Undo That Move
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {mode === 'friend' && (
          <div className="space-y-2.5">
            {friendGame ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-zinc-500 dark:text-[#8E8E98]">
                      Friend Match Code
                    </div>
                    <div className="font-mono text-base font-bold text-[#F97316] tracking-wide">
                      {friendGame.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCopyInvite}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-900 hover:border-[#F97316]/60 dark:bg-[#1D1D24] dark:border-[#2C2C36] dark:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {inviteCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#F97316]" />
                        Link Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#FB923C]" />
                        Copy Invite Link
                      </>
                    )}
                  </button>
                </div>

                {friendGame.status === 'waiting' && (
                  <p className="text-xs text-zinc-600 dark:text-[#A1A1AA]">
                    Room ready! Share the code{' '}
                    <span className="font-mono text-zinc-900 dark:text-white">
                      {friendGame.code}
                    </span>
                     and your opponent can join the fun.
                  </p>
                )}

                {friendGame.status === 'active' &&
                  friendGame.drawOfferBy &&
                  friendGame.drawOfferBy !== myFriendColor && (
                    <div className="p-2.5 rounded-lg bg-orange-50 border border-[#F97316]/50 dark:bg-[#1C1917] flex items-center justify-between gap-2">
                      <span className="text-xs text-orange-900 dark:text-[#FED7AA]">
                        Your opponent offers a draw. Call it a day?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onAcceptDraw}
                          className="px-2.5 py-1 rounded-md bg-[#F97316] text-black text-xs font-semibold cursor-pointer"
                        >
                          Accept Draw
                        </button>
                        <button
                          type="button"
                          onClick={onDeclineDraw}
                          className="px-2 py-1 rounded-md bg-zinc-200 text-zinc-900 dark:bg-[#26262E] dark:text-white text-xs cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  )}
              </>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-zinc-600 dark:text-[#A1A1AA]">
                  Create a room or join a friend's game to get the match started.
                </p>
                <button
                  type="button"
                  onClick={onOpenFriendsModal}
                  className="px-3 py-1.5 rounded-lg bg-[#F97316] text-black text-xs font-semibold hover:bg-[#FB923C] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Lobby
                </button>
              </div>
            )}
          </div>
        )}

        {mode === 'local' && (
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                Pass &amp; Play
              </div>
              <div className="text-xs text-zinc-500 dark:text-[#8E8E98]">
                Local two-player showdown
              </div>
            </div>
            <select
              aria-label="Time control"
              value={selectedTimeControlId}
              onChange={(e) => onChangeTimeControl(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 dark:bg-[#1A1A20] dark:border-[#26262E] dark:text-white focus:outline-none focus:border-[#F97316]"
            >
              {TIME_CONTROLS.map((tc) => (
                <option key={tc.id} value={tc.id}>
                  {tc.label} ({tc.category})
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === 'analysis' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Analysis Lab
                </div>
                <div className="text-xs text-zinc-500 dark:text-[#8E8E98]">
                  Explore positions. Test ideas. Blame the engine.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-800 hover:border-[#F97316]/60 dark:bg-[#1B1B22] dark:border-[#2B2B35] dark:text-[#E4E4E7] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#F97316]" />
                Load FEN/PGN
              </button>
            </div>

            {showImport && (
              <div className="space-y-2 pt-1">
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste FEN or PGN notation here..."
                  rows={3}
                  className="w-full rounded-lg bg-zinc-50 border border-zinc-300 px-2.5 py-2 text-xs font-mono text-zinc-900 placeholder-zinc-400 dark:bg-[#0E0E11] dark:border-[#2A2A34] dark:text-white dark:placeholder-[#52525B] focus:outline-none focus:border-[#F97316]"
                />
                {importError && (
                  <p className="text-xs text-red-500 dark:text-[#F87171]">
                    {importError}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImport(false)}
                    className="px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-900 dark:text-[#A1A1AA] dark:hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleImportSubmit}
                    className="px-3 py-1 rounded-md bg-[#F97316] text-black text-xs font-semibold hover:bg-[#FB923C] cursor-pointer"
                  >
                    Load Position
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Post-Game Review Summary & Move Classifications */}
      {showGameReviewSection && (
        <GameReviewPanel
          moves={moves}
          viewPly={viewPly}
          reviewRunning={reviewRunning}
          reviewProgress={reviewProgress}
          onJumpToPly={onJumpToPly}
          onStartReview={onStartGameReview}
          onPlayBestMove={mode === 'analysis' ? onPlaySuggestedUci : undefined}
        />
      )}

      {/* Stockfish Live Analysis Section (Disabled during active friend match for fair play) */}
      {mode !== 'friend' || isGameOver ? (
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-[#22222A] bg-zinc-50 dark:bg-[#101014] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#F97316]" />
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                Stockfish Engine
              </span>
              {analysisEnabled && topDepth > 0 && (
                <span className="text-[11px] font-mono text-zinc-500 dark:text-[#8E8E98] tabular-nums">
                  d{topDepth}
                </span>
              )}
              {analysisEnabled && engineThinking && topDepth === 0 && (
                <span className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                  calculating
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {analysisEnabled && (
                <button
                  type="button"
                  onClick={onToggleBestMoveArrow}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showBestMoveArrow
                      ? 'bg-orange-100 text-[#EA580C] dark:bg-[#262630] dark:text-[#FB923C]'
                      : 'bg-zinc-200 text-zinc-600 dark:bg-[#191920] dark:text-[#8E8E98] dark:hover:text-white'
                  }`}
                >
                  {showBestMoveArrow ? 'Hide Best-Move Arrow' : 'Show Best-Move Arrow'}
                </button>
              )}
              <button
                type="button"
                aria-pressed={analysisEnabled}
                onClick={onToggleAnalysis}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  analysisEnabled
                    ? 'bg-[#F97316] text-black'
                    : 'bg-zinc-200 text-zinc-800 hover:bg-zinc-300 dark:bg-[#1E1E26] dark:text-[#D4D4D8] dark:hover:text-white'
                }`}
              >
                {analysisEnabled ? 'Analysis On' : 'Start Analysis'}
              </button>
            </div>
          </div>

          {analysisEnabled && (
            <div className="space-y-1.5" data-testid="engine-lines">
              {engineLines.length === 0 ? (
                <div className="text-xs text-zinc-500 dark:text-[#71717A] py-1">
                  Stockfish is crunching the position...
                </div>
              ) : (
                engineLines.slice(0, 3).map((line) => {
                  const score = normalizeScoreForWhite(
                    line.scoreCp,
                    line.mate,
                    sideToMove,
                  );
                  return (
                    <button
                      key={line.multipv}
                      type="button"
                      onClick={() => onPlaySuggestedUci(line.bestMoveUci)}
                      className="w-full flex items-baseline gap-2.5 px-2 py-1 rounded-md bg-white hover:bg-zinc-100 border border-zinc-200 dark:bg-[#16161C] dark:hover:bg-[#1E1E26] dark:border-[#23232C] text-left transition-colors cursor-pointer"
                    >
                      <span
                        className={`font-mono text-xs font-bold tabular-nums w-12 shrink-0 ${
                          score.advantageSide === 'w'
                            ? 'text-zinc-900 dark:text-[#F5F5F7]'
                            : score.advantageSide === 'b'
                              ? 'text-[#EA580C] dark:text-[#FB923C]'
                              : 'text-zinc-500 dark:text-[#A1A1AA]'
                        }`}
                      >
                        {score.display}
                      </span>
                      <span className="font-mono text-xs text-zinc-700 dark:text-[#D4D4D8] truncate">
                        {line.sanLine.join(' ')}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-[#22222A] bg-zinc-50 dark:bg-[#101014] text-xs text-zinc-500 dark:text-[#8E8E98] flex items-center justify-between">
          <span>Engine analysis is off during live friend matches.</span>
          <span className="font-mono text-[11px]">Fair Play First</span>
        </div>
      )}

      {/* Move History Table */}
      <div
        className="flex-1 min-h-[140px] overflow-y-auto px-3 py-2"
        data-testid="move-list"
      >
        {movePairs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-zinc-400 dark:text-[#71717A] py-8">
            The board is yours. Make the first move.
          </div>
        ) : (
          <div className="space-y-0.5">
            {movePairs.map((pair) => (
              <div
                key={pair.moveNumber}
                className="grid grid-cols-[32px_1fr_1fr] items-center text-xs font-mono"
              >
                <span className="text-zinc-400 dark:text-[#6B6B76] tabular-nums pl-1">
                  {pair.moveNumber}.
                </span>
                {pair.white ? (
                  <button
                    type="button"
                    onClick={() => onJumpToPly(pair.white!.ply)}
                    className={`px-2 py-1 rounded text-left transition-colors flex items-center justify-between gap-1 cursor-pointer ${
                      viewPly === pair.white.ply
                        ? 'bg-[#F97316]/20 text-[#EA580C] dark:text-[#FB923C] font-semibold'
                        : 'text-zinc-800 hover:bg-zinc-100 dark:text-[#E4E4E7] dark:hover:bg-[#1E1E26]'
                    }`}
                  >
                    <span className="truncate">{pair.white.san}</span>
                    {pair.white.review && (
                      <span
                        className="px-1 rounded text-[10px] font-bold shrink-0"
                        style={{
                          backgroundColor:
                            CLASSIFICATION_META[pair.white.review.classification]
                              .bgHex,
                          color:
                            CLASSIFICATION_META[pair.white.review.classification]
                              .textHex,
                        }}
                      >
                        {
                          CLASSIFICATION_META[pair.white.review.classification]
                            .symbol
                        }
                      </span>
                    )}
                  </button>
                ) : (
                  <span />
                )}
                {pair.black ? (
                  <button
                    type="button"
                    onClick={() => onJumpToPly(pair.black!.ply)}
                    className={`px-2 py-1 rounded text-left transition-colors flex items-center justify-between gap-1 cursor-pointer ${
                      viewPly === pair.black.ply
                        ? 'bg-[#F97316]/20 text-[#EA580C] dark:text-[#FB923C] font-semibold'
                        : 'text-zinc-800 hover:bg-zinc-100 dark:text-[#E4E4E7] dark:hover:bg-[#1E1E26]'
                    }`}
                  >
                    <span className="truncate">{pair.black.san}</span>
                    {pair.black.review && (
                      <span
                        className="px-1 rounded text-[10px] font-bold shrink-0"
                        style={{
                          backgroundColor:
                            CLASSIFICATION_META[pair.black.review.classification]
                              .bgHex,
                          color:
                            CLASSIFICATION_META[pair.black.review.classification]
                              .textHex,
                        }}
                      >
                        {
                          CLASSIFICATION_META[pair.black.review.classification]
                            .symbol
                        }
                      </span>
                    )}
                  </button>
                ) : (
                  <span />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Preview Indicator Banner when inspecting past moves mid-game */}
      {isPreviewingHistory && !isGameOver && mode !== 'analysis' && (
        <div
          className="px-3 py-1.5 border-t border-orange-300 dark:border-[#F97316]/40 bg-orange-50 dark:bg-[#1F150E] flex items-center justify-between gap-2 text-xs"
          data-testid="preview-banner"
        >
          <span className="text-orange-900 dark:text-[#FED7AA] font-medium">
            Viewing move {viewPly}/{moves.length} — the live game is unchanged.
          </span>
          <button
            type="button"
            onClick={() => onJumpToPly(moves.length)}
            className="px-2 py-0.5 rounded bg-[#F97316] text-black font-bold text-[11px] hover:bg-[#FB923C] cursor-pointer"
          >
            Back to Live Game
          </button>
        </div>
      )}

      {/* History Stepping (Preview Undo/Redo) + Copy Controls */}
      <div className="px-3 py-2 border-t border-zinc-200 dark:border-[#22222A] bg-zinc-50 dark:bg-[#101014] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="First move"
            title="Back to the starting position"
            onClick={() => onJumpToPly(0)}
            disabled={viewPly === 0}
            className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200 dark:text-[#A1A1AA] dark:hover:text-white dark:hover:bg-[#1E1E26] disabled:opacity-30 cursor-pointer"
          >
            <ChevronFirst className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Previous move"
            title="Previous move (ArrowLeft)"
            onClick={() => onJumpToPly(Math.max(0, viewPly - 1))}
            disabled={viewPly === 0}
            className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200 dark:text-[#A1A1AA] dark:hover:text-white dark:hover:bg-[#1E1E26] disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next move"
            title="Next move (ArrowRight)"
            onClick={() => onJumpToPly(Math.min(moves.length, viewPly + 1))}
            disabled={viewPly === moves.length}
            className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200 dark:text-[#A1A1AA] dark:hover:text-white dark:hover:bg-[#1E1E26] disabled:opacity-30 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Latest move"
            title="Jump to latest move"
            onClick={() => onJumpToPly(moves.length)}
            disabled={viewPly === moves.length}
            className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200 dark:text-[#A1A1AA] dark:hover:text-white dark:hover:bg-[#1E1E26] disabled:opacity-30 cursor-pointer"
          >
            <ChevronLast className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleCopy('pgn', currentPgn || moves.map((m) => m.san).join(' '))}
            className="px-2 py-1 rounded-md bg-white border border-zinc-200 text-[11px] font-mono text-zinc-600 hover:text-zinc-950 dark:bg-[#1A1A20] dark:border-[#26262E] dark:text-[#A1A1AA] dark:hover:text-white cursor-pointer"
          >
            {copiedType === 'pgn' ? 'Copied!' : 'Copy PGN'}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('fen', currentFen)}
            className="px-2 py-1 rounded-md bg-white border border-zinc-200 text-[11px] font-mono text-zinc-600 hover:text-zinc-950 dark:bg-[#1A1A20] dark:border-[#26262E] dark:text-[#A1A1AA] dark:hover:text-white cursor-pointer"
          >
            {copiedType === 'fen' ? 'Copied!' : 'Copy FEN'}
          </button>
        </div>
      </div>

      {/* Bottom Match Actions */}
      <div className="p-3 border-t border-zinc-200 dark:border-[#22222A] grid grid-cols-2 gap-2">
        {mode === 'friend' && friendGame?.status === 'active' && !isGameOver ? (
          <>
            <button
              type="button"
              onClick={onOfferDraw}
              disabled={friendGame.drawOfferBy === myFriendColor}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-900 hover:border-[#F97316]/60 dark:bg-[#1B1B22] dark:border-[#2A2A34] dark:text-[#E4E4E7] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Handshake className="w-3.5 h-3.5 text-[#FB923C]" />
              {friendGame.drawOfferBy === myFriendColor ? 'Draw Offered' : 'Offer Draw'}
            </button>
            <button
              type="button"
              onClick={onResign}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 hover:bg-red-100 dark:bg-[#26181A] dark:border-[#472529] dark:text-[#FCA5A5] dark:hover:bg-[#331E21] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              Resign
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onNewGame}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#F97316] text-black text-xs font-semibold hover:bg-[#FB923C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Game
            </button>
            {mode !== 'analysis' ? (
              <button
                type="button"
                onClick={isGameOver ? onSwitchToAnalysis : onResign}
                disabled={!isGameOver && moves.length === 0}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-900 hover:border-[#F97316]/60 dark:bg-[#1B1B22] dark:border-[#2A2A34] dark:text-[#E4E4E7] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGameOver ? (
                  <>
                    <Cpu className="w-3.5 h-3.5 text-[#F97316]" />
                    Full Analysis
                  </>
                ) : (
                  <>
                    <Flag className="w-3.5 h-3.5 text-[#FB923C]" />
                    Resign
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenFriendsModal}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-900 hover:border-[#F97316]/60 dark:bg-[#1B1B22] dark:border-[#2A2A34] dark:text-[#E4E4E7] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Play a Friend
              </button>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
