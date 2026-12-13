import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  calibrationRatingForExperience,
  generateRoomCode,
  INITIAL_FEN,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeDisplayName,
} from '../chess/engine';
import {
  BLUEPRINT_LIMITS,
  type FirestoreChessGame,
  type GameHistoryItem,
  type OnboardingAnswers,
  type PieceColor,
  type UserProfile,
} from '../chess/types';
import { db, handleFirestoreError, OperationType } from './config';

export async function ensureUserProfile(
  user: User,
  defaults?: Partial<OnboardingAnswers>,
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as Partial<UserProfile>;
      return {
        uid: existing.uid || user.uid,
        displayName: existing.displayName || sanitizeDisplayName(user.displayName || 'Player'),
        photoURL: existing.photoURL || '',
        rating: existing.rating ?? 1200,
        gamesPlayed: existing.gamesPlayed ?? 0,
        wins: existing.wins ?? 0,
        losses: existing.losses ?? 0,
        draws: existing.draws ?? 0,
        experienceLevel: existing.experienceLevel ?? 'casual',
        favoriteStyle: existing.favoriteStyle ?? 'Sharp 1. e4',
        preferredPace: existing.preferredPace ?? 'Blitz 3 | 2',
        onboarded: existing.onboarded ?? false,
        createdAt: existing.createdAt,
        updatedAt: existing.updatedAt,
      };
    }

    const displayName = sanitizeDisplayName(
      defaults?.username || user.displayName || user.email?.split('@')[0] || 'Player',
    );
    const photoURL = (user.photoURL || '').slice(0, BLUEPRINT_LIMITS.PHOTO_URL_MAX);
    const experienceLevel = defaults?.experienceLevel ?? 'casual';
    const payload: UserProfile = {
      uid: user.uid,
      displayName,
      photoURL,
      rating: calibrationRatingForExperience(experienceLevel),
      gamesPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      experienceLevel,
      favoriteStyle: (defaults?.favoriteStyle || 'Sharp 1. e4').slice(
        0,
        BLUEPRINT_LIMITS.FAVORITE_STYLE_MAX,
      ),
      preferredPace: (defaults?.preferredPace || 'Blitz 3 | 2').slice(
        0,
        BLUEPRINT_LIMITS.PREFERRED_PACE_MAX,
      ),
      onboarded: Boolean(defaults?.username),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      ...payload,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveOnboardingProfile(
  user: User,
  answers: OnboardingAnswers,
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const existing = await ensureUserProfile(user, answers);
    const displayName = sanitizeDisplayName(answers.username);
    const updatedFields = {
      displayName,
      experienceLevel: answers.experienceLevel,
      favoriteStyle: answers.favoriteStyle.slice(0, BLUEPRINT_LIMITS.FAVORITE_STYLE_MAX),
      preferredPace: answers.preferredPace.slice(0, BLUEPRINT_LIMITS.PREFERRED_PACE_MAX),
      rating:
        existing.gamesPlayed === 0
          ? calibrationRatingForExperience(answers.experienceLevel)
          : existing.rating,
      onboarded: true,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(ref, updatedFields);
    return {
      ...existing,
      ...updatedFields,
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserAvatar(
  user: User,
  photoURL: string,
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const existing = await ensureUserProfile(user);
    const cleaned = photoURL.slice(0, BLUEPRINT_LIMITS.PHOTO_URL_MAX);
    await updateDoc(ref, {
      photoURL: cleaned,
      updatedAt: serverTimestamp(),
    });
    return {
      ...existing,
      photoURL: cleaned,
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordProfileOutcome(
  user: User,
  outcome: 'win' | 'loss' | 'draw',
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const profile = await ensureUserProfile(user);
    const ratingDelta = outcome === 'win' ? 12 : outcome === 'loss' ? -10 : 1;
    await updateDoc(ref, {
      rating: Math.max(100, Math.min(4000, Math.round((profile.rating || 1200) + ratingDelta))),
      gamesPlayed: (profile.gamesPlayed || 0) + 1,
      wins: (profile.wins || 0) + (outcome === 'win' ? 1 : 0),
      losses: (profile.losses || 0) + (outcome === 'loss' ? 1 : 0),
      draws: (profile.draws || 0) + (outcome === 'draw' ? 1 : 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveGameHistory(
  user: User,
  item: Omit<GameHistoryItem, 'ownerId' | 'createdAt' | 'id'>,
): Promise<void> {
  const path = `users/${user.uid}/history`;
  try {
    await ensureUserProfile(user);
    const sanitized: Omit<GameHistoryItem, 'id'> = {
      ownerId: user.uid,
      mode: item.mode,
      opponentName: sanitizeDisplayName(item.opponentName),
      playerColor: item.playerColor,
      result: item.result,
      resultReason: item.resultReason.slice(0, BLUEPRINT_LIMITS.RESULT_REASON_MAX),
      pgn: item.pgn.slice(0, BLUEPRINT_LIMITS.PGN_MAX),
      finalFen: item.finalFen.slice(0, BLUEPRINT_LIMITS.FEN_MAX),
      moveCount: Math.max(0, Math.min(1000, Math.round(item.moveCount))),
      stockfishLevel: Math.max(0, Math.min(20, Math.round(item.stockfishLevel))),
      createdAt: serverTimestamp(),
    };
    await addDoc(collection(db, 'users', user.uid, 'history'), sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadRecentHistory(uid: string): Promise<GameHistoryItem[]> {
  const path = `users/${uid}/history`;
  try {
    const q = query(
      collection(db, 'users', uid, 'history'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GameHistoryItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFriendMatch(
  user: User,
  preferredSide: 'w' | 'b' | 'random',
  timeControlSeconds: number,
  incrementSeconds: number,
): Promise<FirestoreChessGame> {
  const code = generateRoomCode();
  const path = `games/${code}`;
  const creatorSide: PieceColor =
    preferredSide === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : preferredSide;
  const displayName = sanitizeDisplayName(user.displayName || user.email?.split('@')[0] || 'Player');
  const initialMs = Math.max(0, Math.round(timeControlSeconds * 1000));

  const payload: FirestoreChessGame = {
    code,
    creatorId: user.uid,
    whiteId: creatorSide === 'w' ? user.uid : '',
    whiteName: creatorSide === 'w' ? displayName : '',
    blackId: creatorSide === 'b' ? user.uid : '',
    blackName: creatorSide === 'b' ? displayName : '',
    participantIds: [user.uid],
    status: 'waiting',
    fen: INITIAL_FEN,
    pgn: '',
    movesText: '',
    moveCount: 0,
    lastMove: '',
    turn: 'w',
    timeControlSeconds: Math.round(timeControlSeconds),
    incrementSeconds: Math.round(incrementSeconds),
    whiteTimeMs: initialMs,
    blackTimeMs: initialMs,
    lastMoveAtMs: Date.now(),
    winner: '',
    resultReason: '',
    drawOfferBy: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await ensureUserProfile(user);
    await setDoc(doc(db, 'games', code), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinFriendMatchByCode(
  user: User,
  rawCode: string,
): Promise<{ ok: true; game: FirestoreChessGame } | { ok: false; error: string }> {
  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCode(code)) {
    return { ok: false, error: 'Enter a valid invite code (e.g. PAWN-7K2M).' };
  }

  const path = `games/${code}`;
  const ref = doc(db, 'games', code);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { ok: false, error: 'Match not found. Check the invite code.' };
    }
    const existing = snap.data() as FirestoreChessGame;
    if (existing.participantIds.includes(user.uid)) {
      return { ok: true, game: existing };
    }
    if (existing.status !== 'waiting') {
      return { ok: false, error: 'This match is already full or finished.' };
    }

    const displayName = sanitizeDisplayName(
      user.displayName || user.email?.split('@')[0] || 'Friend',
    );
    const joiningAsBlack = existing.blackId === '';
    const updatedFields = joiningAsBlack
      ? {
          blackId: user.uid,
          blackName: displayName,
          participantIds: [existing.whiteId, user.uid],
          status: 'active' as const,
          lastMoveAtMs: Date.now(),
          updatedAt: serverTimestamp(),
        }
      : {
          whiteId: user.uid,
          whiteName: displayName,
          participantIds: [user.uid, existing.blackId],
          status: 'active' as const,
          lastMoveAtMs: Date.now(),
          updatedAt: serverTimestamp(),
        };

    await updateDoc(ref, updatedFields);
    return {
      ok: true,
      game: {
        ...existing,
        ...updatedFields,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToFriendMatch(
  code: string,
  onData: (game: FirestoreChessGame | null) => void,
): Unsubscribe {
  const path = `games/${code}`;
  return onSnapshot(
    doc(db, 'games', code),
    (snap) => {
      onData(snap.exists() ? (snap.data() as FirestoreChessGame) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export function subscribeToUserGames(
  uid: string,
  onData: (games: FirestoreChessGame[]) => void,
): Unsubscribe {
  const path = 'games';
  const q = query(
    collection(db, 'games'),
    where('participantIds', 'array-contains', uid),
    orderBy('updatedAt', 'desc'),
    limit(15),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as FirestoreChessGame));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function pushFriendMove(
  code: string,
  payload: {
    fen: string;
    pgn: string;
    movesText: string;
    moveCount: number;
    lastMove: string;
    turn: PieceColor;
    whiteTimeMs: number;
    blackTimeMs: number;
    lastMoveAtMs: number;
    status: 'active' | 'finished';
    winner: 'w' | 'b' | 'draw' | '';
    resultReason: string;
  },
): Promise<void> {
  const path = `games/${code}`;
  try {
    await updateDoc(doc(db, 'games', code), {
      fen: payload.fen.slice(0, BLUEPRINT_LIMITS.FEN_MAX),
      pgn: payload.pgn.slice(0, BLUEPRINT_LIMITS.PGN_MAX),
      movesText: payload.movesText.slice(0, BLUEPRINT_LIMITS.MOVES_TEXT_MAX),
      moveCount: Math.max(0, Math.min(1000, Math.round(payload.moveCount))),
      lastMove: payload.lastMove.slice(0, 10),
      turn: payload.turn,
      whiteTimeMs: Math.max(0, Math.round(payload.whiteTimeMs)),
      blackTimeMs: Math.max(0, Math.round(payload.blackTimeMs)),
      lastMoveAtMs: Math.round(payload.lastMoveAtMs),
      status: payload.status,
      winner: payload.winner,
      resultReason: payload.resultReason.slice(0, BLUEPRINT_LIMITS.RESULT_REASON_MAX),
      drawOfferBy: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function offerOrRespondDraw(
  code: string,
  drawOfferBy: 'w' | 'b' | '',
): Promise<void> {
  const path = `games/${code}`;
  try {
    await updateDoc(doc(db, 'games', code), {
      drawOfferBy,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function finishFriendMatch(
  code: string,
  winner: 'w' | 'b' | 'draw',
  resultReason: string,
): Promise<void> {
  const path = `games/${code}`;
  try {
    await updateDoc(doc(db, 'games', code), {
      status: 'finished',
      winner,
      resultReason: resultReason.slice(0, BLUEPRINT_LIMITS.RESULT_REASON_MAX),
      drawOfferBy: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function abortWaitingMatch(code: string): Promise<void> {
  const path = `games/${code}`;
  try {
    await updateDoc(doc(db, 'games', code), {
      status: 'aborted',
      resultReason: 'aborted by host',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
