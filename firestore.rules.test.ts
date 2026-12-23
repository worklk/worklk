import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules includes default-deny global safety net and rules_version 2', () => {
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Dirty Dozen security gates are enforced in WorkLK firestore.rules', () => {
  // 1 & 2: Identity spoofing & self-admin prevention
  assert.match(rulesText, /data\.role in \['customer', 'worker'\]/);
  assert.match(rulesText, /userId == request\.auth\.uid/);
  // 3: Shadow field rejection via hasOnly + affectedKeys().hasOnly()
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  // 4: Worker self-approval & workerCode tampering blocked
  assert.match(rulesText, /incoming\(\)\.verificationStatus == 'pending'/);
  assert.match(rulesText, /incoming\(\)\.verificationStatus == existing\(\)\.verificationStatus/);
  assert.match(rulesText, /isValidWorkerCode/);
  assert.match(rulesText, /incoming\(\)\.workerCode == existing\(\)\.workerCode/);
  // 5: Split-collection PII isolation (Address, NIC, License, Certificate)
  assert.match(rulesText, /match \/private\/\{docId\}/);
  assert.match(rulesText, /docId == 'verification'/);
  assert.match(rulesText, /'address' in incoming\(\)/);
  assert.match(rulesText, /nicFrontImage/);
  assert.match(rulesText, /nicBackImage/);
  // 6: Secure list queries (no blanket allow list: if isSignedIn())
  assert.doesNotMatch(rulesText, /allow list:\s*if isSignedIn\(\);/);
  assert.match(rulesText, /resource\.data\.verificationStatus == 'approved'/);
  // 7: Global consistency & atomicity
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/workers\/\$\(workerId\)\)/);
  assert.match(rulesText, /get\(\/databases\/\$\(database\)\/documents\/workers\/\$\(incoming\(\)\.workerId\)\)\.data\.verificationStatus == 'approved'/);
  // 8: In-app chat Master Gate & message immutability
  assert.match(rulesText, /match \/conversations\/\{conversationId\}/);
  assert.match(rulesText, /match \/messages\/\{messageId\}/);
  assert.match(rulesText, /isConversationParticipant\(conversationId\)/);
  assert.match(rulesText, /incoming\(\)\.senderId == request\.auth\.uid/);
  assert.match(rulesText, /allow update: if false;/);
  // 9: Terminal state locking on serviceRequests
  assert.match(rulesText, /existing\(\)\.status == 'pending'/);
  // 10 & 11: ID validation & strict request.time timestamps
  assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  // 12: Email spoofing guard requires email_verified == true
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  // 13: Mandatory Terms of Use acceptance enforced in rules
  assert.match(rulesText, /data\.termsAccepted == true/);
});

test('All blueprint collections and 25 service categories are synchronized in firestore.rules', () => {
  const collectionNames = Object.keys(blueprint.firestore).map((p) => p.split('/')[1]);
  const uniqueTopLevel = Array.from(new Set(collectionNames));
  for (const col of uniqueTopLevel) {
    assert.ok(
      rulesText.includes(`match /${col}/`),
      `Missing match block for blueprint collection /${col}`,
    );
  }
  const categories: string[] = blueprint.entities.WorkerListing.properties.category.enum;
  assert.equal(categories.length, 25);
  for (const cat of categories) {
    assert.ok(rulesText.includes(`'${cat}'`), `Missing category '${cat}' in firestore.rules`);
  }
});
