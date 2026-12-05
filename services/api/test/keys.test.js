'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { generateApiKey, hashApiKey } = require('../src/keys');

describe('keys', () => {
  it('generates a key whose raw form hashes to the stored hash', () => {
    const key = generateApiKey();
    assert.equal(hashApiKey(key.raw), key.hash);
  });

  it('generates a prefix that is a true prefix of the raw key', () => {
    const key = generateApiKey();
    assert.ok(key.raw.startsWith(key.prefix));
  });

  it('never repeats a raw key across calls', () => {
    const a = generateApiKey();
    const b = generateApiKey();
    assert.notEqual(a.raw, b.raw);
    assert.notEqual(a.hash, b.hash);
  });

  it('hashes two different raw keys to two different hashes', () => {
    assert.notEqual(hashApiKey('a'), hashApiKey('b'));
  });

  it('hashes the same raw key to the same hash every time', () => {
    const key = generateApiKey();
    assert.equal(hashApiKey(key.raw), hashApiKey(key.raw));
  });
});
