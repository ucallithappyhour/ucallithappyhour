const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildAndroidAssetLinks } = require('../lib/androidAssetLinks.cjs');
const twa = require('../android/twa-manifest.json');

test('an unfinished signing setup grants no Android app ownership', () => {
  assert.deepEqual(buildAndroidAssetLinks([]), []);
});

test('real SHA-256 formats normalize to one statement for the Android application', () => {
  const digest = 'a1'.repeat(32);
  const formatted = Array(32).fill('A1').join(':');
  const statements = buildAndroidAssetLinks([digest, formatted]);
  assert.equal(statements.length, 1);
  assert.equal(statements[0].target.package_name, twa.packageId);
  assert.deepEqual(statements[0].target.sha256_cert_fingerprints, [formatted]);
});

test('placeholder, malformed, and SHA-1 fingerprints cannot grant ownership', () => {
  for (const invalid of ['REPLACE_ME', 'AB:CD', '12'.repeat(20), 'ab:'.repeat(32), 123, null]) {
    assert.throws(() => buildAndroidAssetLinks([invalid]), TypeError);
  }
  assert.throws(() => buildAndroidAssetLinks('a1'.repeat(32)), TypeError);
});
