# Security Specification — pawnschess Firestore Rules

## 1. Data Invariants
1. **Identity Integrity**: A `UserProfile` document at `/users/{userId}` can only be created or updated by `request.auth.uid == userId` with verified email, and never contains PII fields (`email`, `phone`, `address`).
2. **Invite-Only Friend Matches**: A `ChessGame` at `/games/{gameId}` can only be created by an authenticated, verified user (`creatorId == request.auth.uid`) in `'waiting'` status with `participantIds` containing solely the creator.
3. **Turn & Seat Integrity**: Only a non-participant can join a `'waiting'` game into the open seat (`whiteId` or `blackId`), transitioning `status` to `'active'` and `participantIds` to size 2. Only active participants may submit moves, and only on their own turn (`w` -> `whiteId`, `b` -> `blackId`).
4. **Terminal State Locking**: Once a game reaches `'finished'` or `'aborted'`, no further updates are permitted by any client.
5. **History Ownership**: `/users/{userId}/history/{historyId}` requires an existing parent `/users/{userId}` profile and strict `ownerId == request.auth.uid == userId`.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable thereafter; `updatedAt` must equal `request.time` on every write.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Ghost Field on Game Create**: Payload adds `isAdmin: true` to `/games/{gameId}` -> rejected by `hasOnly(...)`.
2. **Identity Spoofing on Game Create**: `creatorId` set to another user's UID -> rejected by `creatorId == request.auth.uid`.
3. **State Shortcutting on Create**: Creating a game directly with `status: 'finished'` and `winner: 'w'` -> rejected by `status == 'waiting'`.
4. **1MB String Resource Poisoning**: `fen` > 120 chars or `displayName` > 60 chars or `gameId` with invalid characters -> rejected by `isValidId` and `.size()`.
5. **List Scraping on Users**: `list` query on `/users` -> rejected by `allow list: if false`.
6. **Unauthorized List on Games**: `list` query on `/games` without `participantIds` matching `request.auth.uid` -> rejected by `request.auth.uid in resource.data.participantIds`.
7. **Out-of-Turn Move Hijack**: Black player attempts to submit a move when `existing().turn == 'w'` -> rejected by turn ownership gate.
8. **Post-Finish Tampering**: Attempting to change `winner` or `fen` after `status == 'finished'` -> rejected by terminal lock (`existing().status in ['waiting', 'active']`).
9. **Immutable Field Overwrite**: Attempting to modify `creatorId`, `code`, `createdAt`, or `timeControlSeconds` during a move update -> rejected by `affectedKeys().hasOnly(...)`.
10. **Value Poisoning on Winner**: Setting `winner: 12345` or `winner: 'invalid'` during game finish -> rejected by `isValidChessGame(incoming())`.
11. **Timestamp Forgery**: Providing a past client timestamp for `createdAt` or `updatedAt` instead of `request.time` -> rejected by `== request.time`.
12. **Orphaned History Write**: Creating `/users/{userId}/history/{historyId}` for a different `userId` or without an existing parent `/users/{userId}` -> rejected by `exists(...)` and `ownerId == request.auth.uid`.
