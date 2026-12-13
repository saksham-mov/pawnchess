import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Bot,
  Cpu,
  FlipVertical2,
  GraduationCap,
  Home,
  LogIn,
  LogOut,
  Palette,
  Sliders,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  applyChessMove,
  calibrationRatingForExperience,
  computeCapturedAndMaterial,
  didMoveSacrificePiece,
  INITIAL_FEN,
  loadGameFromPgnOrFen,
  parseMovesTextToHistory,
  uciMoveToSan,
} from './chess/engine';
import {
  classifyChessMove,
  computeReviewSummary,
  engineScoreToWhiteCp,
} from './chess/review';
import { soundEngine } from './chess/sound';
import { stockfishClient } from './chess/stockfishClient';
import {
  BOARD_THEMES,
  BOT_PROFILES,
  COACH_TIERS,
  TIME_CONTROLS,
  type AppView,
  type BoardThemeId,
  type BotProfile,
  type CoachTier,
  type FirestoreChessGame,
  type GameHistoryItem,
  type GameMode,
  type MoveRecord,
  type OnboardingAnswers,
  type PieceColor,
  type StockfishLine,
  type ThemeMode,
  type UserProfile,
} from './chess/types';
import { BrandMark } from './components/BrandMark';
import { ChessBoard } from './components/ChessBoard';
import { CoachSetupModal } from './components/CoachSetupModal';
import { CustomChallengeModal } from './components/CustomChallengeModal';
import { EvalBar } from './components/EvalBar';
import { FriendLobbyModal } from './components/FriendLobbyModal';
import { GameOverModal } from './components/GameOverModal';
import { OnboardingFlow } from './components/OnboardingFlow';
import { PlayerBar } from './components/PlayerBar';
import { ProfileDashboard } from './components/ProfileDashboard';
import { SidebarPanel } from './components/SidebarPanel';
import { ThemeToggleButton } from './components/ThemeToggleButton';
import { auth, googleProvider } from './firebase/config';
import {
  createFriendMatch,
  ensureUserProfile,
  finishFriendMatch,
  joinFriendMatchByCode,
  loadRecentHistory,
  offerOrRespondDraw,
  pushFriendMove,
  recordProfileOutcome,
  saveGameHistory,
  saveOnboardingProfile,
  subscribeToFriendMatch,
  subscribeToUserGames,
  updateUserAvatar,
} from './firebase/firestoreService';

const ONBOARDING_STORAGE_KEY = 'pawnschess_onboarding_v1';
const GUEST_HISTORY_KEY = 'pawnschess_guest_history_v1';
const THEME_STORAGE_KEY = 'pawnschess_theme_v1';
const AVATAR_STORAGE_KEY = 'pawnschess_avatar_v1';

function readStoredTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function readStoredAvatar(): string {
  try {
    return localStorage.getItem(AVATAR_STORAGE_KEY) || 'preset:crown';
  } catch {
    return 'preset:crown';
  }
}

function readStoredOnboarding(): OnboardingAnswers | null {
  try {
    const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingAnswers;
    if (parsed && typeof parsed.username === 'string' && parsed.username.trim()) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function readGuestHistory(): GameHistoryItem[] {
  try {
    const raw = localStorage.getItem(GUEST_HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as GameHistoryItem[];
  } catch {
    return [];
  }
}

function getInitialQueryFlags() {
  if (typeof window === 'undefined') {
    return { autostart: false, roomCode: null as string | null };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    autostart: params.get('autostart') === '1',
    roomCode: params.get('room'),
  };
}

export default function App() {
  const initialFlags = useMemo(() => getInitialQueryFlags(), []);
  const initialOnboarding = useMemo(() => readStoredOnboarding(), []);

  // --- Onboarding & Core App View ---
  const [onboarding, setOnboarding] = useState<OnboardingAnswers | null>(initialOnboarding);
  const [appView, setAppView] = useState<AppView>(() => {
    if (initialFlags.autostart || initialFlags.roomCode) return 'playing';
    return initialOnboarding ? 'dashboard' : 'title';
  });
  const [mode, setMode] = useState<GameMode>(() =>
    initialFlags.roomCode ? 'friend' : 'ai',
  );
  const [boardThemeId, setBoardThemeId] = useState<BoardThemeId>('obsidian');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => readStoredTheme());
  const [selectedAvatarId, setSelectedAvatarId] = useState<string>(() => readStoredAvatar());
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [muted, setMuted] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [customChallengeOpen, setCustomChallengeOpen] = useState(false);
  const [coachSetupOpen, setCoachSetupOpen] = useState(false);

  // --- Local / AI / Coach / Analysis Game State ---
  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const movesRef = useRef<MoveRecord[]>(moves);
  movesRef.current = moves;
  const [viewPly, setViewPly] = useState(0);
  const [baseFen, setBaseFen] = useState(INITIAL_FEN);
  const [currentFen, setCurrentFen] = useState(INITIAL_FEN);
  const [currentPgn, setCurrentPgn] = useState('');
  const [selectedBot, setSelectedBot] = useState<BotProfile>(BOT_PROFILES[1]);
  const [selectedCoachTier, setSelectedCoachTier] = useState<CoachTier>(COACH_TIERS[1]);
  const [playerSide, setPlayerSide] = useState<PieceColor>('w');
  const [selectedTimeControlId, setSelectedTimeControlId] = useState('blitz-5-0');
  const [whiteTimeMs, setWhiteTimeMs] = useState(300_000);
  const [blackTimeMs, setBlackTimeMs] = useState(300_000);
  const [gameOutcome, setGameOutcome] = useState<{
    winner: 'w' | 'b' | 'draw' | '';
    reason: string;
  }>({ winner: '', reason: '' });
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const gameSessionRef = useRef(0);

  // --- Stockfish Engine & Review State ---
  const [analysisEnabled, setAnalysisEnabled] = useState(false);
  const [showBestMoveArrow, setShowBestMoveArrow] = useState(true);
  const [engineLines, setEngineLines] = useState<StockfishLine[]>([]);
  const [botThinking, setBotThinking] = useState(false);
  const [analysisThinking, setAnalysisThinking] = useState(false);
  const [coachEvaluating, setCoachEvaluating] = useState(false);
  const [coachHintUci, setCoachHintUci] = useState<string | null>(null);
  const [reviewRunning, setReviewRunning] = useState(false);
  const [reviewProgress, setReviewProgress] = useState({ done: 0, total: 0 });
  const coachPendingMoveRef = useRef<{
    ply: number;
    beforeFen: string;
    afterFen: string;
    playedUci: string;
    playedSan: string;
    moverColor: PieceColor;
    toSquare: string;
  } | null>(null);
  const reviewedFriendGamesRef = useRef(new Set<string>());

  // --- Firebase Auth & Friend Multiplayer State ---
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [friendsModalOpen, setFriendsModalOpen] = useState(() =>
    Boolean(initialFlags.roomCode),
  );
  const [userGames, setUserGames] = useState<FirestoreChessGame[]>([]);
  const [recentHistory, setRecentHistory] = useState<GameHistoryItem[]>(() =>
    readGuestHistory(),
  );
  const [activeFriendCode, setActiveFriendCode] = useState<string | null>(
    initialFlags.roomCode,
  );
  const [friendGame, setFriendGame] = useState<FirestoreChessGame | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [friendClockNow, setFriendClockNow] = useState(() => Date.now());
  const recordedGamesRef = useRef(new Set<string>());
  const pendingRoomHandledRef = useRef(false);

  const selectedTimeControl = useMemo(
    () =>
      TIME_CONTROLS.find((tc) => tc.id === selectedTimeControlId) ||
      TIME_CONTROLS[3],
    [selectedTimeControlId],
  );

  // Sync game state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = appView;
  }, [appView]);

  // Sync Light/Dark theme class on html root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
    localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  }, [themeMode]);

  const toggleThemeMode = useCallback(() => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Keep sound engine synced
  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (inInput) return;

      if (appView !== 'playing' && appView !== 'gameover') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setViewPly((p) => Math.max(0, p - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setViewPly((p) => Math.min(moves.length, p + 1));
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appView, moves.length]);

  // --- Firebase Auth Listener ---
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const stored = readStoredOnboarding();
          const storedAvatar = readStoredAvatar();
          let p = await ensureUserProfile(nextUser, stored || undefined);
          if (storedAvatar && storedAvatar.startsWith('preset:') && p.photoURL !== storedAvatar) {
            p = await updateUserAvatar(nextUser, storedAvatar).catch(() => p);
          }
          setProfile(p);
          if (p.photoURL) {
            setSelectedAvatarId(p.photoURL);
            localStorage.setItem(AVATAR_STORAGE_KEY, p.photoURL);
          }
          if (p.onboarded) {
            const answers: OnboardingAnswers = {
              username: p.displayName,
              experienceLevel: p.experienceLevel,
              favoriteStyle: p.favoriteStyle,
              preferredPace: p.preferredPace,
              avatarId: p.photoURL || storedAvatar,
            };
            setOnboarding(answers);
            localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(answers));
          }
          const hist = await loadRecentHistory(nextUser.uid);
          setRecentHistory(hist);
        } catch (err) {
          console.error('Failed loading profile:', err);
        }
      } else {
        setProfile(null);
        setUserGames([]);
        setRecentHistory(readGuestHistory());
      }
    });
    return unsub;
  }, []);

  // --- Subscribe to User's Active/Recent Friend Games ---
  useEffect(() => {
    if (!authReady || !user) return;
    return subscribeToUserGames(user.uid, (games) => {
      setUserGames(games);
    });
  }, [authReady, user]);

  // --- Auto-join ?room=CODE once authenticated ---
  useEffect(() => {
    if (!authReady || !user || !initialFlags.roomCode || pendingRoomHandledRef.current) {
      return;
    }
    pendingRoomHandledRef.current = true;
    joinFriendMatchByCode(user, initialFlags.roomCode)
      .then((res) => {
        if (res.ok) {
          setActiveFriendCode(res.game.code);
          setMode('friend');
          setAppView('playing');
          setFriendsModalOpen(false);
        }
      })
      .catch(() => {});
  }, [authReady, user, initialFlags.roomCode]);

  // --- Subscribe to Active Friend Match ---
  useEffect(() => {
    if (!authReady || !user || !activeFriendCode || mode !== 'friend') {
      return;
    }
    const unsub = subscribeToFriendMatch(activeFriendCode, (g) => {
      setFriendGame(g);
      if (!g) return;

      const parsedMoves = parseMovesTextToHistory(g.movesText);
      setMoves(parsedMoves);
      setViewPly(parsedMoves.length);
      setBaseFen(INITIAL_FEN);
      setCurrentFen(g.fen);
      setCurrentPgn(g.pgn);

      const myColor: PieceColor | null =
        g.whiteId === user.uid ? 'w' : g.blackId === user.uid ? 'b' : null;
      if (myColor) {
        setFlipped(myColor === 'b');
      }

      if (g.status === 'finished') {
        setGameOutcome({ winner: g.winner, reason: g.resultReason });
        setAppView('gameover');
        setShowGameOverModal(true);

        const recordKey = `friend-${g.code}`;
        if (myColor && !recordedGamesRef.current.has(recordKey)) {
          recordedGamesRef.current.add(recordKey);
          const result: 'win' | 'loss' | 'draw' =
            g.winner === 'draw' ? 'draw' : g.winner === myColor ? 'win' : 'loss';
          const oppName = myColor === 'w' ? g.blackName || 'Friend' : g.whiteName || 'Friend';
          recordProfileOutcome(user, result).catch(() => {});
          saveGameHistory(user, {
            mode: 'friend',
            opponentName: oppName,
            playerColor: myColor,
            result,
            resultReason: g.resultReason || 'completed',
            pgn: g.pgn,
            finalFen: g.fen,
            moveCount: g.moveCount,
            stockfishLevel: 0,
          })
            .then(() => loadRecentHistory(user.uid).then(setRecentHistory))
            .catch(() => {});
        }
        if (parsedMoves.length > 0 && !reviewedFriendGamesRef.current.has(g.code)) {
          reviewedFriendGamesRef.current.add(g.code);
          void runFullGameReview(parsedMoves, INITIAL_FEN, gameSessionRef.current);
        }
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user, activeFriendCode, mode]);

  // --- Derived Displayed Board Position ---
  const displayedFen =
    viewPly === 0
      ? baseFen
      : viewPly <= moves.length
        ? moves[viewPly - 1].fen
        : currentFen;
  const displayedLastMove =
    viewPly > 0 && viewPly <= moves.length ? moves[viewPly - 1].uci : '';
  const isViewingLive = viewPly === moves.length;
  const liveTurn: PieceColor = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';
  const displayedTurn: PieceColor = displayedFen.split(' ')[1] === 'b' ? 'b' : 'w';
  const isGameOver = Boolean(gameOutcome.winner);

  const capturedSummary = useMemo(
    () => computeCapturedAndMaterial(displayedFen),
    [displayedFen],
  );

  const reviewSummary = useMemo(() => {
    const hasAnyReview = moves.some((m) => Boolean(m.review));
    return hasAnyReview ? computeReviewSummary(moves) : null;
  }, [moves]);

  // --- Evaluate Any Position Safely (Checking Terminal Mate/Draw First) ---
  const evaluateFenForWhite = useCallback(
    async (
      fen: string,
      depth: number,
      cache?: Map<string, { whiteCp: number; bestMoveUci: string }>,
    ): Promise<{ whiteCp: number; bestMoveUci: string }> => {
      if (cache?.has(fen)) {
        return cache.get(fen)!;
      }
      const probe = new Chess(fen);
      const turn: PieceColor = probe.turn() === 'b' ? 'b' : 'w';
      if (probe.isCheckmate()) {
        const res = { whiteCp: turn === 'w' ? -10000 : 10000, bestMoveUci: '' };
        cache?.set(fen, res);
        return res;
      }
      if (probe.isDraw() || probe.isStalemate()) {
        const res = { whiteCp: 0, bestMoveUci: '' };
        cache?.set(fen, res);
        return res;
      }
      const engineRes = await stockfishClient.evaluatePositionQuick(fen, depth);
      const whiteCp = engineRes
        ? engineScoreToWhiteCp(engineRes.scoreCp, engineRes.mate, turn)
        : 0;
      const res = { whiteCp, bestMoveUci: engineRes?.bestMoveUci ?? '' };
      cache?.set(fen, res);
      return res;
    },
    [],
  );

  // --- Post-Game Stockfish Review Runner ---
  const runFullGameReview = useCallback(
    async (movesSnapshot: MoveRecord[], startingFen: string, sessionId: number) => {
      if (movesSnapshot.length === 0) return;
      setReviewRunning(true);
      setReviewProgress({ done: 0, total: movesSnapshot.length });
      const posCache = new Map<string, { whiteCp: number; bestMoveUci: string }>();

      try {
        for (let i = 0; i < movesSnapshot.length; i += 1) {
          if (sessionId !== gameSessionRef.current) return;
          const m = movesSnapshot[i];
          if (m.review) {
            setReviewProgress({ done: i + 1, total: movesSnapshot.length });
            continue;
          }

          const beforeFen = i === 0 ? startingFen : movesSnapshot[i - 1].fen;
          const afterFen = m.fen;

          const beforeEval = await evaluateFenForWhite(beforeFen, 7, posCache);
          if (sessionId !== gameSessionRef.current) return;

          const afterEval = await evaluateFenForWhite(afterFen, 7, posCache);
          if (sessionId !== gameSessionRef.current) return;

          const bestMoveSan = beforeEval.bestMoveUci
            ? uciMoveToSan(beforeFen, beforeEval.bestMoveUci)
            : '';
          const isSacrifice = didMoveSacrificePiece(afterFen, m.to, m.color);
          const review = classifyChessMove({
            playedUci: m.uci,
            playedSan: m.san,
            moverColor: m.color,
            evalBeforeCp: beforeEval.whiteCp,
            evalAfterCp: afterEval.whiteCp,
            bestMoveUci: beforeEval.bestMoveUci,
            bestMoveSan,
            isSacrifice,
          });

          setMoves((prev) =>
            prev.map((mv, idx) => (idx === i ? { ...mv, review } : mv)),
          );
          setReviewProgress({ done: i + 1, total: movesSnapshot.length });
        }
      } finally {
        if (sessionId === gameSessionRef.current) {
          setReviewRunning(false);
        }
      }
    },
    [evaluateFenForWhite],
  );

  // --- Start / Reset Non-Friend Game ---
  const resetLocalOrAiGame = useCallback(
    (
      nextMode: GameMode,
      nextSide: PieceColor = playerSide,
      tcId: string = selectedTimeControlId,
      customFen: string = INITIAL_FEN,
      customMoves: MoveRecord[] = [],
      botOverride?: BotProfile,
      coachOverride?: CoachTier,
    ) => {
      gameSessionRef.current += 1;
      stockfishClient.stopSearch();
      setBotThinking(false);
      setCoachEvaluating(false);
      setCoachHintUci(null);
      coachPendingMoveRef.current = null;
      setReviewRunning(false);
      setReviewProgress({ done: 0, total: 0 });
      if (botOverride) setSelectedBot(botOverride);
      if (coachOverride) setSelectedCoachTier(coachOverride);
      setPlayerSide(nextSide);
      setSelectedTimeControlId(tcId);
      setMode(nextMode);
      setMoves(customMoves);
      setViewPly(customMoves.length);
      const nextBaseFen =
        customFen === INITIAL_FEN || customMoves.length > 0 ? INITIAL_FEN : customFen;
      setBaseFen(nextBaseFen);
      const latestFen =
        customMoves.length > 0 ? customMoves[customMoves.length - 1].fen : customFen;
      setCurrentFen(latestFen);
      setCurrentPgn('');
      setGameOutcome({ winner: '', reason: '' });
      setShowGameOverModal(false);
      setAppView('playing');

      const tc = TIME_CONTROLS.find((t) => t.id === tcId) || TIME_CONTROLS[3];
      const ms = tc.seconds * 1000;
      setWhiteTimeMs(ms);
      setBlackTimeMs(ms);

      if (nextMode === 'ai' || nextMode === 'coach') {
        setFlipped(nextSide === 'b');
        setAnalysisEnabled(false);
      } else if (nextMode === 'analysis') {
        setAnalysisEnabled(true);
      } else if (nextMode === 'local') {
        setFlipped(false);
        setAnalysisEnabled(false);
      }
      setEngineLines([]);
    },
    [playerSide, selectedTimeControlId],
  );

  const recordNonFriendOutcome = useCallback(
    (
      winner: 'w' | 'b' | 'draw',
      reason: string,
      finalFen: string,
      pgn: string,
      totalMoves: number,
    ) => {
      if (mode === 'analysis' || mode === 'friend') return;
      const key = `local-${gameSessionRef.current}`;
      if (recordedGamesRef.current.has(key)) return;
      recordedGamesRef.current.add(key);

      const isEngineOpponent = mode === 'ai' || mode === 'coach';
      const myCol = isEngineOpponent ? playerSide : 'w';
      const result: 'win' | 'loss' | 'draw' =
        winner === 'draw' ? 'draw' : winner === myCol ? 'win' : 'loss';

      const newItem: GameHistoryItem = {
        ownerId: user?.uid || 'guest',
        mode: isEngineOpponent ? 'ai' : 'local',
        opponentName:
          mode === 'coach'
            ? `Coach ${selectedCoachTier.name}`
            : mode === 'ai'
              ? selectedBot.name
              : 'Local Opponent',
        playerColor: myCol,
        result,
        resultReason: reason,
        pgn,
        finalFen,
        moveCount: totalMoves,
        stockfishLevel:
          mode === 'coach'
            ? selectedCoachTier.skillLevel
            : mode === 'ai'
              ? selectedBot.skillLevel
              : 0,
      };

      if (user) {
        recordProfileOutcome(user, result)
          .then(() => ensureUserProfile(user).then(setProfile))
          .catch(() => {});
        saveGameHistory(user, newItem)
          .then(() => loadRecentHistory(user.uid).then(setRecentHistory))
          .catch(() => {});
      } else {
        const updated = [newItem, ...readGuestHistory()].slice(0, 15);
        localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(updated));
        setRecentHistory(updated);
      }
    },
    [user, mode, playerSide, selectedBot, selectedCoachTier],
  );

  const finalizeLocalOrAiGame = useCallback(
    (
      winner: 'w' | 'b' | 'draw',
      reason: string,
      finalFen: string,
      pgn: string,
      totalMoves: number,
      movesSnapshot?: MoveRecord[],
    ) => {
      setGameOutcome({ winner, reason });
      setAppView('gameover');
      setShowGameOverModal(true);
      soundEngine.playGameOver();
      recordNonFriendOutcome(winner, reason, finalFen, pgn, totalMoves);
      const snapshot = movesSnapshot ?? movesRef.current;
      if (snapshot.length > 0 && mode !== 'analysis') {
        void runFullGameReview(snapshot, baseFen, gameSessionRef.current);
      }
    },
    [recordNonFriendOutcome, runFullGameReview, baseFen, mode],
  );

  // --- Local / AI / Coach Clock Ticker ---
  useEffect(() => {
    if (
      appView !== 'playing' ||
      mode === 'friend' ||
      mode === 'analysis' ||
      isGameOver ||
      selectedTimeControl.seconds === 0 ||
      moves.length === 0
    ) {
      return;
    }

    const interval = setInterval(() => {
      if (liveTurn === 'w') {
        setWhiteTimeMs((prev) => {
          const next = Math.max(0, prev - 100);
          if (next === 0) {
            finalizeLocalOrAiGame('b', 'time expired', currentFen, currentPgn, moves.length);
          }
          return next;
        });
      } else {
        setBlackTimeMs((prev) => {
          const next = Math.max(0, prev - 100);
          if (next === 0) {
            finalizeLocalOrAiGame('w', 'time expired', currentFen, currentPgn, moves.length);
          }
          return next;
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    appView,
    mode,
    isGameOver,
    selectedTimeControl.seconds,
    moves.length,
    liveTurn,
    currentFen,
    currentPgn,
    finalizeLocalOrAiGame,
  ]);

  // --- Friend Match Live Clock Display & Timeout Claim ---
  useEffect(() => {
    if (
      mode !== 'friend' ||
      !friendGame ||
      friendGame.status !== 'active' ||
      friendGame.timeControlSeconds === 0 ||
      friendGame.moveCount === 0
    ) {
      return;
    }
    const interval = setInterval(() => {
      setFriendClockNow(Date.now());
    }, 150);
    return () => clearInterval(interval);
  }, [mode, friendGame]);

  const friendLiveClocks = useMemo(() => {
    if (!friendGame) return { whiteMs: 0, blackMs: 0 };
    if (
      friendGame.status !== 'active' ||
      friendGame.timeControlSeconds === 0 ||
      friendGame.moveCount === 0
    ) {
      return {
        whiteMs: friendGame.whiteTimeMs,
        blackMs: friendGame.blackTimeMs,
      };
    }
    const elapsed = Math.max(0, friendClockNow - friendGame.lastMoveAtMs);
    return {
      whiteMs:
        friendGame.turn === 'w'
          ? Math.max(0, friendGame.whiteTimeMs - elapsed)
          : friendGame.whiteTimeMs,
      blackMs:
        friendGame.turn === 'b'
          ? Math.max(0, friendGame.blackTimeMs - elapsed)
          : friendGame.blackTimeMs,
    };
  }, [friendGame, friendClockNow]);

  useEffect(() => {
    if (
      mode !== 'friend' ||
      !friendGame ||
      friendGame.status !== 'active' ||
      friendGame.timeControlSeconds === 0 ||
      friendGame.moveCount === 0 ||
      !user
    ) {
      return;
    }
    if (!friendGame.participantIds.includes(user.uid)) return;

    if (friendGame.turn === 'w' && friendLiveClocks.whiteMs <= 0) {
      finishFriendMatch(friendGame.code, 'b', 'time expired').catch(() => {});
    } else if (friendGame.turn === 'b' && friendLiveClocks.blackMs <= 0) {
      finishFriendMatch(friendGame.code, 'w', 'time expired').catch(() => {});
    }
  }, [mode, friendGame, friendLiveClocks, user]);

  // --- Stockfish AI & Coach Move Effect ---
  useEffect(() => {
    if (
      appView !== 'playing' ||
      (mode !== 'ai' && mode !== 'coach') ||
      isGameOver ||
      !isViewingLive ||
      liveTurn === playerSide
    ) {
      return;
    }

    const sessionId = gameSessionRef.current;
    let cancelled = false;
    setBotThinking(true);

    const timer = setTimeout(async () => {
      try {
        // In Coach mode, evaluate the human's latest move sequentially before replying
        if (mode === 'coach' && coachPendingMoveRef.current) {
          const pending = coachPendingMoveRef.current;
          coachPendingMoveRef.current = null;
          setCoachEvaluating(true);
          try {
            const beforeEval = await evaluateFenForWhite(pending.beforeFen, 7);
            if (cancelled || sessionId !== gameSessionRef.current) {
              setCoachEvaluating(false);
              setBotThinking(false);
              return;
            }
            const afterEval = await evaluateFenForWhite(pending.afterFen, 7);
            if (cancelled || sessionId !== gameSessionRef.current) {
              setCoachEvaluating(false);
              setBotThinking(false);
              return;
            }
            const bestMoveSan = beforeEval.bestMoveUci
              ? uciMoveToSan(pending.beforeFen, beforeEval.bestMoveUci)
              : '';
            const isSacrifice = didMoveSacrificePiece(
              pending.afterFen,
              pending.toSquare,
              pending.moverColor,
            );
            const review = classifyChessMove({
              playedUci: pending.playedUci,
              playedSan: pending.playedSan,
              moverColor: pending.moverColor,
              evalBeforeCp: beforeEval.whiteCp,
              evalAfterCp: afterEval.whiteCp,
              bestMoveUci: beforeEval.bestMoveUci,
              bestMoveSan,
              isSacrifice,
            });
            setMoves((prev) =>
              prev.map((mv) => (mv.ply === pending.ply ? { ...mv, review } : mv)),
            );
          } finally {
            if (sessionId === gameSessionRef.current) {
              setCoachEvaluating(false);
            }
          }
        }

        if (cancelled || sessionId !== gameSessionRef.current) {
          setBotThinking(false);
          return;
        }

        const engineConfig = mode === 'coach' ? selectedCoachTier : selectedBot;
        const bestUci = await stockfishClient.getBestBotMove(
          currentFen,
          engineConfig.skillLevel,
          engineConfig.depth,
          engineConfig.moveTimeMs,
        );
        if (cancelled || sessionId !== gameSessionRef.current || !bestUci) {
          setBotThinking(false);
          return;
        }

        const from = bestUci.slice(0, 2);
        const to = bestUci.slice(2, 4);
        const promo = (bestUci[4] as 'q' | 'r' | 'b' | 'n' | undefined) ?? 'q';
        const res = applyChessMove(currentFen, from, to, promo);
        setBotThinking(false);
        if (!res) return;

        if (res.isCheck) soundEngine.playCheck();
        else if (res.isCapture) soundEngine.playCapture();
        else soundEngine.playMove();

        const currentMoves = movesRef.current;
        const nextRecord: MoveRecord = {
          ply: currentMoves.length + 1,
          san: res.san,
          uci: res.uci,
          fen: res.nextFen,
          color: res.color,
          from: res.from,
          to: res.to,
        };
        const updatedMoves = [...currentMoves, nextRecord];
        setMoves(updatedMoves);
        setViewPly(updatedMoves.length);
        setCurrentFen(res.nextFen);
        setCurrentPgn(res.pgn);

        if (selectedTimeControl.increment > 0 && currentMoves.length > 0) {
          const incMs = selectedTimeControl.increment * 1000;
          if (res.color === 'w') setWhiteTimeMs((t) => t + incMs);
          else setBlackTimeMs((t) => t + incMs);
        }

        if (res.isGameOver && res.winner) {
          finalizeLocalOrAiGame(
            res.winner,
            res.resultReason,
            res.nextFen,
            res.pgn,
            updatedMoves.length,
            updatedMoves,
          );
        }
      } catch {
        setCoachEvaluating(false);
        setBotThinking(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    appView,
    mode,
    isGameOver,
    isViewingLive,
    liveTurn,
    playerSide,
    currentFen,
    selectedBot,
    selectedCoachTier,
    selectedTimeControl.increment,
    evaluateFenForWhite,
    finalizeLocalOrAiGame,
  ]);

  // --- Stockfish Live Analysis Effect ---
  useEffect(() => {
    const canAnalyzeNow =
      (appView === 'playing' || appView === 'gameover') &&
      analysisEnabled &&
      !botThinking &&
      (mode !== 'friend' || isGameOver);

    if (!canAnalyzeNow) {
      if (!botThinking) {
        stockfishClient.stopSearch();
      }
      setAnalysisThinking(false);
      return;
    }

    const chess = new Chess(displayedFen);
    if (chess.isGameOver()) {
      setEngineLines([]);
      setAnalysisThinking(false);
      return;
    }

    let cancelled = false;
    setAnalysisThinking(true);
    setEngineLines([]);

    stockfishClient
      .analyzePosition(displayedFen, {
        depth: 15,
        multiPv: 3,
        onUpdate: (lines) => {
          if (cancelled) return;
          setEngineLines(lines);
          if ((lines[0]?.depth ?? 0) >= 15) {
            setAnalysisThinking(false);
          }
        },
      })
      .catch(() => {
        if (!cancelled) setAnalysisThinking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appView, analysisEnabled, botThinking, mode, isGameOver, displayedFen]);

  // --- Handle Human Move on Board ---
  const handleHumanMove = useCallback(
    async (from: string, to: string, promotion: 'q' | 'r' | 'b' | 'n' = 'q') => {
      if (isGameOver) return;

      const sourceFen = mode === 'analysis' ? displayedFen : currentFen;
      if (mode !== 'analysis' && !isViewingLive) {
        setViewPly(moves.length);
        return;
      }

      if ((mode === 'ai' || mode === 'coach') && liveTurn !== playerSide) return;

      if (mode === 'friend') {
        if (!friendGame || !user || friendGame.status !== 'active') return;
        const myColor: PieceColor | null =
          friendGame.whiteId === user.uid
            ? 'w'
            : friendGame.blackId === user.uid
              ? 'b'
              : null;
        if (!myColor || friendGame.turn !== myColor) return;
      }

      const res = applyChessMove(sourceFen, from, to, promotion);
      if (!res) return;

      setCoachHintUci(null);
      if (res.isCheck) soundEngine.playCheck();
      else if (res.isCapture) soundEngine.playCapture();
      else soundEngine.playMove();

      const prefixMoves = mode === 'analysis' ? moves.slice(0, viewPly) : moves;
      const nextRecord: MoveRecord = {
        ply: prefixMoves.length + 1,
        san: res.san,
        uci: res.uci,
        fen: res.nextFen,
        color: res.color,
        from: res.from,
        to: res.to,
      };
      const updatedMoves = [...prefixMoves, nextRecord];
      const movesText = updatedMoves.map((m) => m.san).join(' ');

      if (mode === 'friend' && friendGame) {
        const now = Date.now();
        const elapsed = friendGame.moveCount > 0 ? Math.max(0, now - friendGame.lastMoveAtMs) : 0;
        const incMs = friendGame.incrementSeconds * 1000;
        const nextWhiteMs =
          friendGame.timeControlSeconds === 0
            ? 0
            : res.color === 'w'
              ? Math.max(1000, friendGame.whiteTimeMs - elapsed + incMs)
              : friendGame.whiteTimeMs;
        const nextBlackMs =
          friendGame.timeControlSeconds === 0
            ? 0
            : res.color === 'b'
              ? Math.max(1000, friendGame.blackTimeMs - elapsed + incMs)
              : friendGame.blackTimeMs;

        setMoves(updatedMoves);
        setViewPly(updatedMoves.length);
        setCurrentFen(res.nextFen);
        setCurrentPgn(res.pgn);

        await pushFriendMove(friendGame.code, {
          fen: res.nextFen,
          pgn: res.pgn,
          movesText,
          moveCount: updatedMoves.length,
          lastMove: `${res.from}${res.to}`,
          turn: res.turn,
          whiteTimeMs: nextWhiteMs,
          blackTimeMs: nextBlackMs,
          lastMoveAtMs: now,
          status: res.isGameOver ? 'finished' : 'active',
          winner: res.isGameOver ? res.winner : '',
          resultReason: res.isGameOver ? res.resultReason : '',
        });
        return;
      }

      if (mode === 'coach' && !res.isGameOver) {
        coachPendingMoveRef.current = {
          ply: updatedMoves.length,
          beforeFen: sourceFen,
          afterFen: res.nextFen,
          playedUci: res.uci,
          playedSan: res.san,
          moverColor: res.color,
          toSquare: res.to,
        };
      }

      setMoves(updatedMoves);
      setViewPly(updatedMoves.length);
      setCurrentFen(res.nextFen);
      setCurrentPgn(res.pgn);

      if (selectedTimeControl.increment > 0 && prefixMoves.length > 0 && mode !== 'analysis') {
        const incMs = selectedTimeControl.increment * 1000;
        if (res.color === 'w') setWhiteTimeMs((t) => t + incMs);
        else setBlackTimeMs((t) => t + incMs);
      }

      if (res.isGameOver && res.winner && mode !== 'analysis') {
        finalizeLocalOrAiGame(
          res.winner,
          res.resultReason,
          res.nextFen,
          res.pgn,
          updatedMoves.length,
          updatedMoves,
        );
      }
    },
    [
      isGameOver,
      mode,
      displayedFen,
      currentFen,
      isViewingLive,
      moves,
      viewPly,
      liveTurn,
      playerSide,
      friendGame,
      user,
      selectedTimeControl.increment,
      finalizeLocalOrAiGame,
    ],
  );

  // --- Guest / Auth Landing & Avatar Actions ---
  const handleSelectAvatar = useCallback(
    (avatarId: string) => {
      setSelectedAvatarId(avatarId);
      localStorage.setItem(AVATAR_STORAGE_KEY, avatarId);
      if (onboarding) {
        const updated = { ...onboarding, avatarId };
        setOnboarding(updated);
        localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(updated));
      }
      if (user) {
        updateUserAvatar(user, avatarId)
          .then(setProfile)
          .catch(() => {});
      }
    },
    [onboarding, user],
  );

  const handlePlayAsGuest = () => {
    const guestProfile: OnboardingAnswers = onboarding
      ? { ...onboarding, avatarId: selectedAvatarId }
      : {
          username: 'Guest',
          experienceLevel: 'casual',
          favoriteStyle: 'Sharp 1. e4',
          preferredPace: 'Blitz 3+2',
          avatarId: selectedAvatarId,
        };
    setOnboarding(guestProfile);
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(guestProfile));
    setAppView('dashboard');
  };

  const handleRenamePlayer = async (nextName: string) => {
    const updated: OnboardingAnswers = {
      ...(onboarding || {
        username: nextName,
        experienceLevel: 'casual',
        favoriteStyle: 'Sharp 1. e4',
        preferredPace: 'Blitz 3+2',
      }),
      username: nextName,
      avatarId: selectedAvatarId,
    };
    setOnboarding(updated);
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(updated));
    if (user) {
      try {
        const updatedProfile = await saveOnboardingProfile(user, updated);
        setProfile(updatedProfile);
      } catch (err) {
        console.error('Failed saving name to Firestore:', err);
      }
    }
  };

  // --- Auth Actions ---
  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      if (appView === 'title') {
        setAppView('dashboard');
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Google sign-in didn't stick. No worries—give it another go.",
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    setOnboarding(null);
    setAppView('title');
  };

  // --- Friend Match Actions ---
  const handleCreateFriendMatch = async (
    side: 'w' | 'b' | 'random',
    seconds: number,
    increment: number,
  ): Promise<FirestoreChessGame | null> => {
    if (!user) return null;
    const game = await createFriendMatch(user, side, seconds, increment);
    setActiveFriendCode(game.code);
    setMode('friend');
    setAppView('playing');
    setGameOutcome({ winner: '', reason: '' });
    setShowGameOverModal(false);
    return game;
  };

  const handleJoinFriendCode = async (code: string) => {
    if (!user) return { ok: false, error: 'Sign in first.' };
    const res = await joinFriendMatchByCode(user, code);
    if (res.ok) {
      setActiveFriendCode(res.game.code);
      setMode('friend');
      setAppView('playing');
      setGameOutcome({ winner: '', reason: '' });
      setShowGameOverModal(false);
    }
    return res;
  };

  const handleOpenFriendMatch = (game: FirestoreChessGame) => {
    setActiveFriendCode(game.code);
    setMode('friend');
    setGameOutcome(
      game.status === 'finished'
        ? { winner: game.winner, reason: game.resultReason }
        : { winner: '', reason: '' },
    );
    setShowGameOverModal(false);
    setAppView(game.status === 'finished' ? 'gameover' : 'playing');
  };

  const handleLoadHistoryGame = (item: GameHistoryItem) => {
    const loaded = loadGameFromPgnOrFen(item.pgn || item.finalFen);
    if (loaded.ok) {
      resetLocalOrAiGame('analysis', 'w', 'untimed', loaded.fen, loaded.moves);
    }
  };

  const myFriendColor: PieceColor | null =
    mode === 'friend' && friendGame && user
      ? friendGame.whiteId === user.uid
        ? 'w'
        : friendGame.blackId === user.uid
          ? 'b'
          : null
      : null;

  const handleResign = async () => {
    if (mode === 'friend' && friendGame && myFriendColor) {
      const winner: PieceColor = myFriendColor === 'w' ? 'b' : 'w';
      await finishFriendMatch(friendGame.code, winner, 'resignation');
      return;
    }
    if (mode === 'ai' || mode === 'coach') {
      const winner: PieceColor = playerSide === 'w' ? 'b' : 'w';
      finalizeLocalOrAiGame(winner, 'resignation', currentFen, currentPgn, moves.length);
      return;
    }
    if (mode === 'local') {
      const winner: PieceColor = liveTurn === 'w' ? 'b' : 'w';
      finalizeLocalOrAiGame(winner, 'resignation', currentFen, currentPgn, moves.length);
    }
  };

  const handleRequestCoachHint = async () => {
    if (mode !== 'coach' || isGameOver || !isViewingLive || liveTurn !== playerSide) return;
    const res = await stockfishClient.evaluatePositionQuick(currentFen, 9);
    if (res?.bestMoveUci) {
      setCoachHintUci(res.bestMoveUci);
    }
  };

  const handleTakeBackCoachMove = () => {
    if (mode !== 'coach' || isGameOver) return;
    let lastHumanIdx = -1;
    for (let i = moves.length - 1; i >= 0; i -= 1) {
      if (moves[i].color === playerSide) {
        lastHumanIdx = i;
        break;
      }
    }
    if (lastHumanIdx < 0) return;

    stockfishClient.stopSearch();
    setBotThinking(false);
    setCoachEvaluating(false);
    setCoachHintUci(null);
    coachPendingMoveRef.current = null;
    const sliced = moves.slice(0, lastHumanIdx);
    const nextFen = sliced.length > 0 ? sliced[sliced.length - 1].fen : baseFen;
    setMoves(sliced);
    setViewPly(sliced.length);
    setCurrentFen(nextFen);
    setCurrentPgn('');
  };

  const handleSwitchToAnalysis = () => {
    stockfishClient.stopSearch();
    setShowGameOverModal(false);
    setGameOutcome({ winner: '', reason: '' });
    setMode('analysis');
    setAppView('playing');
    setAnalysisEnabled(true);
  };

  const resolvedPlayerName =
    profile?.displayName || onboarding?.username || user?.displayName || 'You';
  const resolvedAvatar = profile?.photoURL || selectedAvatarId;

  const whiteName =
    mode === 'friend' && friendGame
      ? friendGame.whiteName || 'Waiting for White'
      : mode === 'coach'
        ? playerSide === 'w'
          ? resolvedPlayerName
          : `Coach ${selectedCoachTier.name}`
        : mode === 'ai'
          ? playerSide === 'w'
            ? resolvedPlayerName
            : selectedBot.name
          : mode === 'analysis'
            ? 'White'
            : 'Player 1 (White)';

  const blackName =
    mode === 'friend' && friendGame
      ? friendGame.blackName || 'Waiting for Black'
      : mode === 'coach'
        ? playerSide === 'b'
          ? resolvedPlayerName
          : `Coach ${selectedCoachTier.name}`
        : mode === 'ai'
          ? playerSide === 'b'
            ? resolvedPlayerName
            : selectedBot.name
          : mode === 'analysis'
            ? 'Black'
            : 'Player 2 (Black)';

  const topColor: PieceColor = flipped ? 'w' : 'b';
  const bottomColor: PieceColor = flipped ? 'b' : 'w';

  const getPlayerProps = (color: PieceColor) => {
    const isWhite = color === 'w';
    const isBot = mode === 'ai' && color !== playerSide;
    const isCoach = mode === 'coach' && color !== playerSide;
    const isHumanSide =
      (mode === 'ai' || mode === 'coach') && color === playerSide;
    const isUntimed =
      mode === 'analysis' ||
      (mode === 'friend'
        ? (friendGame?.timeControlSeconds ?? 0) === 0
        : selectedTimeControl.seconds === 0);

    const timeMs =
      mode === 'friend'
        ? isWhite
          ? friendLiveClocks.whiteMs
          : friendLiveClocks.blackMs
        : isWhite
          ? whiteTimeMs
          : blackTimeMs;

    const localRating =
      profile?.rating ??
      (onboarding ? calibrationRatingForExperience(onboarding.experienceLevel) : 1100);

    return {
      name: isWhite ? whiteName : blackName,
      subtitle: isCoach
        ? `${selectedCoachTier.rating} Coach`
        : isBot
          ? `${selectedBot.rating}`
          : isHumanSide
            ? `${localRating}`
            : undefined,
      color,
      isActiveTurn: !isGameOver && displayedTurn === color && isViewingLive,
      isBot,
      isCoach,
      isThinking: (isBot || isCoach) && (botThinking || coachEvaluating),
      timeMs,
      isUntimed,
      photoURL: isHumanSide ? resolvedAvatar : undefined,
      capturedPieces: isWhite
        ? capturedSummary.capturedByWhite
        : capturedSummary.capturedByBlack,
      materialAdvantage: isWhite
        ? capturedSummary.whiteAdvantage
        : capturedSummary.blackAdvantage,
    };
  };

  const boardAllowedColor: PieceColor | 'both' =
    mode === 'ai' || mode === 'coach'
      ? playerSide
      : mode === 'friend'
        ? myFriendColor ?? 'w'
        : 'both';

  const boardInteractive =
    !isGameOver &&
    (mode === 'analysis' || isViewingLive) &&
    (mode !== 'friend' || (friendGame?.status === 'active' && Boolean(myFriendColor)));

  const showEvalBar =
    (analysisEnabled || mode === 'analysis') && (mode !== 'friend' || isGameOver);
  const topLine = engineLines[0];
  const hintArrowUci =
    coachHintUci ||
    (showEvalBar && showBestMoveArrow && topLine ? topLine.bestMoveUci : null);

  const activeOnboarding: OnboardingAnswers = onboarding || {
    username: profile?.displayName || 'Player',
    experienceLevel: 'casual',
    favoriteStyle: 'Sharp 1. e4',
    preferredPace: 'Blitz 3+2',
    avatarId: selectedAvatarId,
  };

  const viewedMoveBadge =
    viewPly > 0 && viewPly <= moves.length
      ? moves[viewPly - 1]?.review?.classification ?? null
      : null;

  if (appView === 'title') {
    return (
      <OnboardingFlow
        authBusy={authBusy}
        authError={authError}
        selectedAvatarId={selectedAvatarId}
        onSelectAvatar={handleSelectAvatar}
        themeMode={themeMode}
        onToggleTheme={toggleThemeMode}
        onLogin={handleSignIn}
        onSignUp={handleSignIn}
        onPlayAsGuest={handlePlayAsGuest}
      />
    );
  }

  if (appView === 'dashboard') {
    return (
      <>
        <ProfileDashboard
          user={user}
          profile={
            profile || {
              uid: 'guest',
              displayName: activeOnboarding.username,
              photoURL: selectedAvatarId,
              rating: calibrationRatingForExperience(activeOnboarding.experienceLevel),
              gamesPlayed: recentHistory.length,
              wins: recentHistory.filter((h) => h.result === 'win').length,
              losses: recentHistory.filter((h) => h.result === 'loss').length,
              draws: recentHistory.filter((h) => h.result === 'draw').length,
              experienceLevel: activeOnboarding.experienceLevel,
              favoriteStyle: activeOnboarding.favoriteStyle,
              preferredPace: activeOnboarding.preferredPace,
              onboarded: true,
            }
          }
          onboarding={activeOnboarding}
          selectedAvatarId={selectedAvatarId}
          onSelectAvatar={handleSelectAvatar}
          themeMode={themeMode}
          onToggleTheme={toggleThemeMode}
          onGoogleSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onRenamePlayer={handleRenamePlayer}
          onPlayBot={(bot) => {
            resetLocalOrAiGame('ai', 'w', selectedTimeControlId, INITIAL_FEN, [], bot);
          }}
          onOpenCoachSetup={() => setCoachSetupOpen(true)}
          onQuickPlayCoach={(tier) => {
            resetLocalOrAiGame('coach', 'w', 'untimed', INITIAL_FEN, [], undefined, tier);
          }}
          onStartMode={(nextMode) => {
            if (nextMode === 'friend') setFriendsModalOpen(true);
            else if (nextMode === 'coach') setCoachSetupOpen(true);
            else resetLocalOrAiGame(nextMode);
          }}
          onOpenFriendsModal={() => setFriendsModalOpen(true)}
          onOpenCustomChallenge={() => setCustomChallengeOpen(true)}
          userGames={userGames}
          recentHistory={recentHistory}
          onOpenFriendMatch={handleOpenFriendMatch}
          onLoadHistoryGame={handleLoadHistoryGame}
        />

        <CoachSetupModal
          open={coachSetupOpen}
          initialTierId={selectedCoachTier.id}
          onClose={() => setCoachSetupOpen(false)}
          onStartCoachMatch={({ tier, side, timeControlId }) => {
            const resolvedSide: PieceColor =
              side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
            resetLocalOrAiGame(
              'coach',
              resolvedSide,
              timeControlId,
              INITIAL_FEN,
              [],
              undefined,
              tier,
            );
          }}
        />

        <FriendLobbyModal
          open={friendsModalOpen}
          onClose={() => setFriendsModalOpen(false)}
          user={user}
          profile={profile}
          onSignIn={handleSignIn}
          authBusy={authBusy}
          authError={authError}
          userGames={userGames}
          recentHistory={recentHistory}
          onCreateMatch={handleCreateFriendMatch}
          onJoinByCode={handleJoinFriendCode}
          onOpenMatch={handleOpenFriendMatch}
          onLoadHistoryGame={handleLoadHistoryGame}
          onFallbackPlayAi={() => resetLocalOrAiGame('ai')}
          onFallbackPassAndPlay={() => resetLocalOrAiGame('local')}
        />

        <CustomChallengeModal
          open={customChallengeOpen}
          onClose={() => setCustomChallengeOpen(false)}
          isSignedIn={Boolean(user)}
          onRequireSignIn={() => setFriendsModalOpen(true)}
          onLaunchAiChallenge={({ bot, side, timeControlId, startingFen }) => {
            const resolvedSide: PieceColor =
              side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
            resetLocalOrAiGame(
              'ai',
              resolvedSide,
              timeControlId,
              startingFen || INITIAL_FEN,
              [],
              bot,
            );
          }}
          onLaunchFriendChallenge={async ({ side, seconds, increment }) => {
            await handleCreateFriendMatch(side, seconds, increment);
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F3] dark:bg-[#0B0B0D] text-zinc-900 dark:text-[#F5F5F7] flex flex-col lg:flex-row transition-colors">
      {/* Compact Chess.com-style Left Rail (desktop) / Two-Row Compact Header (mobile) */}
      <aside className="lg:w-52 bg-white dark:bg-[#111115] border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-[#22222A] px-3 sm:px-4 py-2.5 lg:py-5 flex flex-col lg:justify-between gap-2.5 lg:gap-4 shrink-0">
        <div className="flex items-center justify-between lg:flex-col lg:items-stretch gap-3 lg:gap-6">
          <button
            type="button"
            onClick={() => {
              stockfishClient.stopSearch();
              setAppView('dashboard');
            }}
            className="text-left cursor-pointer focus:outline-none shrink-0"
            aria-label="Back to pawnschess dashboard"
          >
            <BrandMark compact />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex flex-col items-stretch gap-1">
            {(
              [
                { id: 'ai', label: 'Bots & AI', icon: Bot },
                { id: 'coach', label: 'Play Coach', icon: GraduationCap },
                { id: 'friend', label: 'Friends', icon: Users },
                { id: 'analysis', label: 'Analysis Lab', icon: Cpu },
                { id: 'local', label: 'Pass & Play', icon: Swords },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'friend') {
                      setFriendsModalOpen(true);
                    } else if (item.id === 'coach') {
                      setCoachSetupOpen(true);
                    } else {
                      resetLocalOrAiGame(item.id);
                    }
                  }}
                  className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#F97316]/15 text-[#EA580C] dark:text-[#FB923C] border border-[#F97316]/40'
                      : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-[#A1A1AA] dark:hover:text-white dark:hover:bg-[#191920] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setCustomChallengeOpen(true)}
              className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-[#A1A1AA] dark:hover:text-white dark:hover:bg-[#191920] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sliders className="w-4 h-4 shrink-0 text-[#F97316]" />
              <span>Custom Match</span>
            </button>
          </nav>

          {/* Mobile Compact Utility Icons */}
          <div className="flex lg:hidden items-center gap-1.5 relative">
            <ThemeToggleButton themeMode={themeMode} onToggle={toggleThemeMode} compact />
            <button
              type="button"
              aria-label="Custom Match"
              onClick={() => setCustomChallengeOpen(true)}
              className="p-2 rounded-lg bg-zinc-100 border border-zinc-200 text-[#F97316] hover:text-zinc-950 dark:bg-[#18181E] dark:border-[#26262E] dark:text-[#FB923C] dark:hover:text-white cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Flip board"
              onClick={() => setFlipped((f) => !f)}
              className="p-2 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 hover:text-zinc-950 dark:bg-[#18181E] dark:border-[#26262E] dark:text-[#D4D4D8] dark:hover:text-white cursor-pointer"
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={muted ? 'Unmute sounds mobile' : 'Mute sounds mobile'}
              onClick={() => setMuted((m) => !m)}
              className="p-2 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 hover:text-zinc-950 dark:bg-[#18181E] dark:border-[#26262E] dark:text-[#D4D4D8] dark:hover:text-white cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Change board theme"
              onClick={() => setShowThemeMenu((v) => !v)}
              className="p-2 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 hover:text-zinc-950 dark:bg-[#18181E] dark:border-[#26262E] dark:text-[#D4D4D8] dark:hover:text-white cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
            </button>
            {showThemeMenu && (
              <div className="absolute right-0 top-full mt-2 w-44 bg-white dark:bg-[#17171D] border border-zinc-200 dark:border-[#2C2C36] rounded-xl p-1.5 shadow-2xl z-30">
                {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
                  const t = BOARD_THEMES[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setBoardThemeId(id);
                        setShowThemeMenu(false);
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                        id === boardThemeId
                          ? 'bg-zinc-100 text-zinc-950 font-semibold dark:bg-[#262630] dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-50 dark:text-[#A1A1AA] dark:hover:text-white dark:hover:bg-[#1E1E26]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-xs border border-black/40 shrink-0"
                        style={{ backgroundColor: t.darkSquare }}
                      />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Mobile 5-Column Mode Bar */}
        <nav className="grid grid-cols-5 gap-1 lg:hidden">
          {(
            [
              { id: 'ai', label: 'Bots' },
              { id: 'coach', label: 'Coach' },
              { id: 'friend', label: 'Friends' },
              { id: 'analysis', label: 'Analysis' },
              { id: 'local', label: 'Pass & Play' },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'friend') {
                    setFriendsModalOpen(true);
                  } else if (item.id === 'coach') {
                    setCoachSetupOpen(true);
                  } else {
                    resetLocalOrAiGame(item.id);
                  }
                }}
                className={`py-1.5 px-1 rounded-lg text-xs font-medium text-center transition-colors whitespace-nowrap truncate cursor-pointer ${
                  active
                    ? 'bg-[#F97316]/15 text-[#EA580C] dark:text-[#FB923C] border border-[#F97316]/40'
                    : 'bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-[#17171D] dark:text-[#A1A1AA] dark:border-[#24242C]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Desktop Utility Controls & Profile */}
        <div className="hidden lg:flex flex-col items-stretch gap-2">
          <ThemeToggleButton themeMode={themeMode} onToggle={toggleThemeMode} />

          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Flip board"
              title="Flip Board"
              onClick={() => setFlipped((f) => !f)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-zinc-100 border border-zinc-200 text-xs text-zinc-700 hover:text-zinc-950 hover:border-[#F97316]/50 dark:bg-[#18181E] dark:border-[#26262E] dark:text-[#D4D4D8] dark:hover:text-white cursor-pointer"
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
              <span>Flip</span>
            </button>

            <button
              type="button"
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              onClick={() => setMuted((m) => !m)}
              className="p-2 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:border-[#F97316]/50 dark:bg-[#18181E] dark:border-[#26262E] dark:text-[#D4D4D8] dark:hover:text-white cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              aria-label="Board theme"
              onClick={() => setShowThemeMenu((v) => !v)}
              className="p-2 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:border-[#F97316]/50 dark:bg-[#18181E] dark:border-[#26262E] dark:text-[#D4D4D8] dark:hover:text-white cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
            </button>

            {showThemeMenu && (
              <div className="absolute left-0 bottom-full mb-2 w-44 bg-white dark:bg-[#17171D] border border-zinc-200 dark:border-[#2C2C36] rounded-xl p-1.5 shadow-2xl z-30">
                {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
                  const t = BOARD_THEMES[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setBoardThemeId(id);
                        setShowThemeMenu(false);
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                        id === boardThemeId
                          ? 'bg-zinc-100 text-zinc-950 font-semibold dark:bg-[#262630] dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-50 dark:text-[#A1A1AA] dark:hover:text-white dark:hover:bg-[#1E1E26]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-xs border border-black/40 shrink-0"
                        style={{ backgroundColor: t.darkSquare }}
                      />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-zinc-100 border border-zinc-200 dark:bg-[#16161B] dark:border-[#24242C]">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                  {resolvedPlayerName}
                </div>
                <div className="text-[11px] font-mono text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                  {profile?.rating ?? 1200} Elo
                </div>
              </div>
              <button
                type="button"
                aria-label="Sign out"
                onClick={handleSignOut}
                className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200 dark:text-[#8E8E98] dark:hover:text-white dark:hover:bg-[#22222A] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setFriendsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-900 hover:border-[#F97316]/60 dark:bg-[#1A1A22] dark:border-[#2B2B35] dark:text-white cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#F97316]" />
              Sign In
            </button>
          )}

          <button
            type="button"
            aria-label="Return to Profile Dashboard"
            onClick={() => {
              stockfishClient.stopSearch();
              setAppView('dashboard');
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-950 dark:text-[#71717A] dark:hover:text-white cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            Dashboard
          </button>
        </div>
      </aside>

      {/* Main Chess Arena */}
      <main className="flex-1 px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-6 flex items-center justify-center">
        <div className="w-full max-w-[1120px] grid grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_390px] gap-4 lg:gap-6 items-stretch">
          {/* Board Column */}
          <div className="flex flex-col items-center justify-center">
            <div className="w-full max-w-[min(620px,calc(100vh-175px))] flex flex-col gap-2">
              <div className={showEvalBar ? 'pl-9 sm:pl-[42px]' : ''}>
                <PlayerBar {...getPlayerProps(topColor)} />
              </div>

              <div className="flex items-stretch gap-2 sm:gap-2.5">
                {showEvalBar && (
                  <div className="self-stretch">
                    <EvalBar
                      scoreCp={topLine?.scoreCp ?? null}
                      mate={topLine?.mate ?? null}
                      sideToMove={displayedTurn}
                      flipped={flipped}
                      active={Boolean(topLine)}
                    />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <ChessBoard
                    fen={displayedFen}
                    flipped={flipped}
                    theme={BOARD_THEMES[boardThemeId]}
                    interactive={boardInteractive}
                    allowedColor={boardAllowedColor}
                    lastMove={displayedLastMove}
                    moveBadge={viewedMoveBadge}
                    hintArrowUci={hintArrowUci}
                    onMove={handleHumanMove}
                  />
                </div>
              </div>

              <div className={showEvalBar ? 'pl-9 sm:pl-[42px]' : ''}>
                <PlayerBar {...getPlayerProps(bottomColor)} />
              </div>
            </div>
          </div>

          {/* Right Analysis & Match Sidebar */}
          <SidebarPanel
            mode={mode}
            moves={moves}
            viewPly={viewPly}
            onJumpToPly={setViewPly}
            currentFen={displayedFen}
            currentPgn={currentPgn}
            sideToMove={displayedTurn}
            selectedBot={selectedBot}
            onChangeBot={(bot) => {
              resetLocalOrAiGame('ai', playerSide, selectedTimeControlId, INITIAL_FEN, [], bot);
            }}
            playerSide={playerSide}
            onChangePlayerSide={(side) => {
              resetLocalOrAiGame(mode, side, selectedTimeControlId);
            }}
            selectedTimeControlId={selectedTimeControlId}
            onChangeTimeControl={(tcId) => {
              resetLocalOrAiGame(mode, playerSide, tcId);
            }}
            selectedCoachTier={selectedCoachTier}
            onChangeCoachTier={(tier) => {
              resetLocalOrAiGame('coach', playerSide, selectedTimeControlId, INITIAL_FEN, [], undefined, tier);
            }}
            coachEvaluating={coachEvaluating}
            onRequestCoachHint={handleRequestCoachHint}
            onTakeBackCoachMove={handleTakeBackCoachMove}
            reviewRunning={reviewRunning}
            reviewProgress={reviewProgress}
            onStartGameReview={() => {
              void runFullGameReview(moves, baseFen, gameSessionRef.current);
            }}
            analysisEnabled={analysisEnabled}
            onToggleAnalysis={() => setAnalysisEnabled((v) => !v)}
            showBestMoveArrow={showBestMoveArrow}
            onToggleBestMoveArrow={() => setShowBestMoveArrow((v) => !v)}
            engineLines={engineLines}
            engineThinking={analysisThinking}
            onPlaySuggestedUci={(uci) => {
              if (!uci || uci.length < 4) return;
              handleHumanMove(
                uci.slice(0, 2),
                uci.slice(2, 4),
                (uci[4] as 'q' | 'r' | 'b' | 'n' | undefined) ?? 'q',
              );
            }}
            friendGame={friendGame}
            myFriendColor={myFriendColor}
            onCopyInvite={() => {
              if (!friendGame) return;
              const url = `${window.location.origin}${window.location.pathname}?room=${friendGame.code}`;
              navigator.clipboard?.writeText(url).catch(() => {});
              setInviteCopied(true);
              setTimeout(() => setInviteCopied(false), 1800);
            }}
            inviteCopied={inviteCopied}
            onOfferDraw={() => {
              if (friendGame && myFriendColor) {
                offerOrRespondDraw(friendGame.code, myFriendColor).catch(() => {});
              }
            }}
            onAcceptDraw={() => {
              if (friendGame) {
                finishFriendMatch(friendGame.code, 'draw', 'mutual agreement').catch(() => {});
              }
            }}
            onDeclineDraw={() => {
              if (friendGame) {
                offerOrRespondDraw(friendGame.code, '').catch(() => {});
              }
            }}
            onResign={handleResign}
            onNewGame={() => {
              if (mode === 'friend') {
                setFriendsModalOpen(true);
              } else {
                resetLocalOrAiGame(mode);
              }
            }}
            onOpenFriendsModal={() => setFriendsModalOpen(true)}
            onSwitchToAnalysis={handleSwitchToAnalysis}
            onImportFenOrPgn={(text) => {
              const parsed = loadGameFromPgnOrFen(text);
              if (!parsed.ok) return { ok: false, error: parsed.error };
              resetLocalOrAiGame('analysis', 'w', 'untimed', parsed.fen, parsed.moves);
              return { ok: true };
            }}
            isGameOver={isGameOver}
          />
        </div>
      </main>

      <CoachSetupModal
        open={coachSetupOpen}
        initialTierId={selectedCoachTier.id}
        onClose={() => setCoachSetupOpen(false)}
        onStartCoachMatch={({ tier, side, timeControlId }) => {
          const resolvedSide: PieceColor =
            side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
          resetLocalOrAiGame(
            'coach',
            resolvedSide,
            timeControlId,
            INITIAL_FEN,
            [],
            undefined,
            tier,
          );
        }}
      />

      <FriendLobbyModal
        open={friendsModalOpen}
        onClose={() => setFriendsModalOpen(false)}
        user={user}
        profile={profile}
        onSignIn={handleSignIn}
        authBusy={authBusy}
        authError={authError}
        userGames={userGames}
        recentHistory={recentHistory}
        onCreateMatch={handleCreateFriendMatch}
        onJoinByCode={handleJoinFriendCode}
        onOpenMatch={handleOpenFriendMatch}
        onLoadHistoryGame={handleLoadHistoryGame}
        onFallbackPlayAi={() => resetLocalOrAiGame('ai')}
        onFallbackPassAndPlay={() => resetLocalOrAiGame('local')}
      />

      <CustomChallengeModal
        open={customChallengeOpen}
        onClose={() => setCustomChallengeOpen(false)}
        isSignedIn={Boolean(user)}
        onRequireSignIn={() => setFriendsModalOpen(true)}
        onLaunchAiChallenge={({ bot, side, timeControlId, startingFen }) => {
          const resolvedSide: PieceColor =
            side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
          resetLocalOrAiGame(
            'ai',
            resolvedSide,
            timeControlId,
            startingFen || INITIAL_FEN,
            [],
            bot,
          );
        }}
        onLaunchFriendChallenge={async ({ side, seconds, increment }) => {
          await handleCreateFriendMatch(side, seconds, increment);
        }}
      />

      <GameOverModal
        open={showGameOverModal}
        winner={gameOutcome.winner}
        reason={gameOutcome.reason}
        moveCount={moves.length}
        mode={mode}
        whiteName={whiteName}
        blackName={blackName}
        reviewRunning={reviewRunning}
        reviewSummary={reviewSummary}
        onPlayAgain={() => {
          if (mode === 'friend') {
            setShowGameOverModal(false);
            setFriendsModalOpen(true);
          } else {
            resetLocalOrAiGame(mode);
          }
        }}
        onReviewGame={() => {
          setShowGameOverModal(false);
          if (!reviewRunning && moves.length > 0 && !reviewSummary) {
            void runFullGameReview(moves, baseFen, gameSessionRef.current);
          }
        }}
        onAnalyzeGame={handleSwitchToAnalysis}
        onDismiss={() => setShowGameOverModal(false)}
      />
    </div>
  );
}
