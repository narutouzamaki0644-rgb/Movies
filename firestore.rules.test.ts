import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

test('firestore.rules includes global default-deny and Eight Pillars helpers', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /function isVerifiedUser\(\)/);
  assert.match(rulesContent, /function isAdmin\(\)/);
  assert.match(rulesContent, /email_verified == true/);
  assert.match(rulesContent, /affectedKeys\(\)\.hasOnly/);
  assert.match(rulesContent, /exists\(\/databases\/\$\(database\)\/documents\/titles\/\$\(titleId\)\)/);
});

test('Dirty Dozen structural guards exist for titles, episodes, users, watchlist, and history', () => {
  for (const collectionPath of [
    'match /titles/{titleId}',
    'match /episodes/{episodeId}',
    'match /users/{userId}',
    'match /watchlist/{titleId}',
    'match /history/{historyId}',
    'match /admins/{userId}',
  ]) {
    assert.ok(rulesContent.includes(collectionPath), `Missing rules block for ${collectionPath}`);
  }
});
