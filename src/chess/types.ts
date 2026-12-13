export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type GameMode = 'ai' | 'coach' | 'friend' | 'local' | 'analysis';
export type AppView = 'title' | 'dashboard' | 'playing' | 'gameover';
export type BoardThemeId = 'obsidian' | 'ember' | 'slate';
export type ThemeMode = 'dark' | 'light';
export type ExperienceLevel = 'beginner' | 'casual' | 'tactician' | 'master';
export type CoachTierId = 'beginner' | 'intermediate' | 'advanced' | 'master';

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface MoveReviewData {
  classification: MoveClassification;
  accuracy: number;
  evalBeforeCp: number; // White-perspective centipawns before move
  evalAfterCp: number; // White-perspective centipawns after move
  wpBefore: number; // Mover win probability before move [0..1]
  wpAfter: number; // Mover win probability after move [0..1]
  bestMoveUci: string;
  bestMoveSan: string;
  coachNote: string;
}

export interface GameReviewCounts {
  brilliant: number;
  great: number;
  best: number;
  excellent: number;
  good: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
}

export interface GameReviewSummary {
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteCounts: GameReviewCounts;
  blackCounts: GameReviewCounts;
  evalSeriesCp: number[]; // White-perspective cp per ply (starts at 20 cp before ply 1)
}

export interface CoachTier {
  id: CoachTierId;
  name: string;
  subtitle: string;
  rating: number;
  skillLevel: number;
  depth: number;
  moveTimeMs: number;
  guidanceNote: string;
}

export const COACH_TIERS: CoachTier[] = [
  {
    id: 'beginner',
    name: 'Beginner',
    subtitle: 'Getting the pieces acquainted',
    rating: 650,
    skillLevel: 1,
    depth: 3,
    moveTimeMs: 280,
    guidanceNote: "We'll keep an eye on hanging pieces, basic checkmates, and the fundamentals. One move at a time—you've got this.",
  },
  {
    id: 'intermediate',
    name: 'Intermediate',
    subtitle: 'Tactics are starting to click',
    rating: 1150,
    skillLevel: 5,
    depth: 6,
    moveTimeMs: 420,
    guidanceNote: 'Time to spot forks, pins, central control, and those sneaky tactical opportunities.',
  },
  {
    id: 'advanced',
    name: 'Advanced',
    subtitle: 'Club-player territory',
    rating: 1600,
    skillLevel: 10,
    depth: 9,
    moveTimeMs: 620,
    guidanceNote: 'Expect sharper plans, timely pawn breaks, and endgames that reward a little patience.',
  },
  {
    id: 'master',
    name: 'Master',
    subtitle: 'No more training wheels',
    rating: 2150,
    skillLevel: 15,
    depth: 12,
    moveTimeMs: 850,
    guidanceNote: 'High-precision sparring, with close attention to inaccuracies, missed chances, and blunders.',
  },
];

export const PAWN_STARS_LOGO_PATH =
  '/assets/aistudio/Screenshot_2026-12-12_at_11.55.51_pm_edd916a2.png';

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  lightSquare: string;
  darkSquare: string;
  coordOnLight: string;
  coordOnDark: string;
  highlightLight: string;
  highlightDark: string;
}

export interface TimeControlOption {
  id: string;
  label: string;
  category: 'Bullet' | 'Blitz' | 'Rapid' | 'Untimed';
  seconds: number;
  increment: number;
}

export interface BotProfile {
  id: string;
  name: string;
  title: string;
  rating: number;
  skillLevel: number;
  depth: number;
  moveTimeMs: number;
  styleNote: string;
  isCustom?: boolean;
}

export interface StockfishLine {
  multipv: number;
  depth: number;
  scoreCp: number | null;
  mate: number | null;
  pv: string[];
  sanLine: string[];
  bestMoveUci: string;
}

export interface MoveRecord {
  ply: number;
  san: string;
  uci: string;
  fen: string;
  color: PieceColor;
  from: string;
  to: string;
  review?: MoveReviewData;
}

export interface CapturedSummary {
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  whiteAdvantage: number;
  blackAdvantage: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  rating: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  experienceLevel: ExperienceLevel;
  favoriteStyle: string;
  preferredPace: string;
  onboarded: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OnboardingAnswers {
  username: string;
  experienceLevel: ExperienceLevel;
  favoriteStyle: string;
  preferredPace: string;
  avatarId?: string;
}

export interface FirestoreChessGame {
  code: string;
  creatorId: string;
  whiteId: string;
  whiteName: string;
  blackId: string;
  blackName: string;
  participantIds: string[];
  status: 'waiting' | 'active' | 'finished' | 'aborted';
  fen: string;
  pgn: string;
  movesText: string;
  moveCount: number;
  lastMove: string;
  turn: PieceColor;
  timeControlSeconds: number;
  incrementSeconds: number;
  whiteTimeMs: number;
  blackTimeMs: number;
  lastMoveAtMs: number;
  winner: 'w' | 'b' | 'draw' | '';
  resultReason: string;
  drawOfferBy: 'w' | 'b' | '';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GameHistoryItem {
  id?: string;
  ownerId: string;
  mode: 'ai' | 'friend' | 'local';
  opponentName: string;
  playerColor: PieceColor;
  result: 'win' | 'loss' | 'draw';
  resultReason: string;
  pgn: string;
  finalFen: string;
  moveCount: number;
  stockfishLevel: number;
  createdAt?: unknown;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian & Ivory',
    lightSquare: '#EAE2D6',
    darkSquare: '#3A3330',
    coordOnLight: '#4A403A',
    coordOnDark: '#C9BEB0',
    highlightLight: '#F6B97D',
    highlightDark: '#9A541F',
  },
  ember: {
    id: 'ember',
    name: 'Ember & Charcoal',
    lightSquare: '#F2E5D5',
    darkSquare: '#A14E22',
    coordOnLight: '#7D3B18',
    coordOnDark: '#F5DFC9',
    highlightLight: '#FBD38D',
    highlightDark: '#C86428',
  },
  slate: {
    id: 'slate',
    name: 'Carbon Slate',
    lightSquare: '#D8D8DF',
    darkSquare: '#2B2B33',
    coordOnLight: '#3B3B45',
    coordOnDark: '#A8A8B5',
    highlightLight: '#F4A261',
    highlightDark: '#7C431B',
  },
};

export const TIME_CONTROLS: TimeControlOption[] = [
  { id: 'bullet-1-0', label: '1 min', category: 'Bullet', seconds: 60, increment: 0 },
  { id: 'blitz-3-0', label: '3 min', category: 'Blitz', seconds: 180, increment: 0 },
  { id: 'blitz-3-2', label: '3 min + 2 sec', category: 'Blitz', seconds: 180, increment: 2 },
  { id: 'blitz-5-0', label: '5 min', category: 'Blitz', seconds: 300, increment: 0 },
  { id: 'rapid-10-0', label: '10 min', category: 'Rapid', seconds: 600, increment: 0 },
  { id: 'rapid-15-10', label: '15 min + 10 sec', category: 'Rapid', seconds: 900, increment: 10 },
  { id: 'untimed', label: 'No Clock', category: 'Untimed', seconds: 0, increment: 0 },
];

export const BOT_PROFILES: BotProfile[] = [
  {
    id: 'jimmy',
    name: 'Jimmy',
    title: 'Pawn Star Rookie',
    rating: 700,
    skillLevel: 1,
    depth: 3,
    moveTimeMs: 300,
    styleNote: 'Plays with confidence, experiments a lot, and occasionally forgets what the pieces do. A relaxed game, promise.',
  },
  {
    id: 'elena',
    name: 'Elena',
    title: 'Club Tactician',
    rating: 1250,
    skillLevel: 6,
    depth: 7,
    moveTimeMs: 500,
    styleNote: 'Likes forks, pins, and making the centre feel like a very busy place.',
  },
  {
    id: 'speedy-naka',
    name: 'Speedy Naka',
    title: 'GM Blitz Energy',
    rating: 2150,
    skillLevel: 15,
    depth: 12,
    moveTimeMs: 750,
    styleNote: 'Quick ideas, tricky sidelines, and relentless blitz pressure. Blink and the position has changed.',
  },
  {
    id: 'magnus',
    name: 'Magnus',
    title: 'Grandmaster Mode',
    rating: 2820,
    skillLevel: 20,
    depth: 16,
    moveTimeMs: 1100,
    styleNote: 'Calm, precise, and annoyingly good at squeezing every last drop out of an endgame.',
  },
];

// Blueprint validation constants synced with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  DISPLAY_NAME_MAX: 60,
  PHOTO_URL_MAX: 512,
  FAVORITE_STYLE_MAX: 40,
  PREFERRED_PACE_MAX: 24,
  CODE_MIN: 4,
  CODE_MAX: 16,
  CODE_REGEX: /^[A-Z0-9-]+$/,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  FEN_MAX: 120,
  PGN_MAX: 8000,
  MOVES_TEXT_MAX: 4000,
  RESULT_REASON_MAX: 60,
};
