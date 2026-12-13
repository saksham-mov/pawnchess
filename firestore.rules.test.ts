import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BLUEPRINT_LIMITS } from './src/chess/types';
import { isValidRoomCode, sanitizeDisplayName } from './src/chess/engine';

const rulesSource = fs.readFileSync('firestore.rules', 'utf8');

test('firestore.rules enforces global deny-all and verified user gate', () => {
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /request\.time/);
});

test('firestore.rules validates all Dirty Dozen security boundaries', () => {
  // 1. Shadow ghost fields blocked via hasOnly
  assert.match(rulesSource, /data\.keys\(\)\.hasOnly\(/);
  // 2. Identity spoofing blocked
  assert.match(rulesSource, /incoming\(\)\.creatorId == request\.auth\.uid/);
  // 3. State shortcutting blocked on create
  assert.match(rulesSource, /incoming\(\)\.status == 'waiting'/);
  // 4. Resource poisoning size checks on strings
  assert.match(rulesSource, /data\.fen is string && data\.fen\.size\(\) >= 10 && data\.fen\.size\(\) <= 120/);
  // 5. List scraping blocked on /users
  assert.match(rulesSource, /match \/users\/\{userId\}[\s\S]*allow list: if false;/);
  // 6. Games list enforces participantIds
  assert.match(rulesSource, /allow list: if isSignedIn\(\) &&\s*request\.auth\.uid in resource\.data\.participantIds;/);
  // 7. Out-of-turn move blocked
  assert.match(rulesSource, /existing\(\)\.turn == 'w' && existing\(\)\.whiteId == request\.auth\.uid/);
  assert.match(rulesSource, /existing\(\)\.turn == 'b' && existing\(\)\.blackId == request\.auth\.uid/);
  // 8. Terminal state lock
  assert.match(rulesSource, /existing\(\)\.status in \['waiting', 'active'\]/);
  // 9. Immutable fields preserved
  assert.match(rulesSource, /incoming\(\)\.creatorId == existing\(\)\.creatorId/);
  assert.match(rulesSource, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  // 10. History requires parent user profile existence
  assert.match(rulesSource, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);
});

test('firestore.rules enforces UserProfile onboarding schema and update bounds', () => {
  assert.match(
    rulesSource,
    /'experienceLevel', 'favoriteStyle', 'preferredPace', 'onboarded'/,
  );
  assert.match(
    rulesSource,
    /data\.experienceLevel in \['beginner', 'casual', 'tactician', 'master'\]/,
  );
  assert.match(rulesSource, /data\.onboarded is bool/);
});

test('TypeScript sanitization matches firebase-blueprint.json bounds', () => {
  const longName = 'A'.repeat(120);
  assert.equal(sanitizeDisplayName(longName).length, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
  assert.equal(isValidRoomCode('PAWN-8X3Z'), true);
  assert.equal(isValidRoomCode('bad code!'), false);
});

