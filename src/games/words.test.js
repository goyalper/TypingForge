import assert from 'node:assert/strict';
import test from 'node:test';
import { toKruti } from '@kovapdf/krutidev-unicode';
import { compareTyping, prepareTarget } from '../lib/scoring.js';
import { STATIONS, WORDS } from './words.js';

const done = (typed, text, input, locale) => { const result = compareTyping(typed, prepareTarget(text, input, locale), input, locale); return result.complete && !result.errors; };
test('every game word can be typed in English, Kruti Dev, Hinglish and Hindi', () => {
  for (const [english, hindi] of [...WORDS, ...STATIONS]) {
    assert.ok(done(english.toLowerCase(), english.toLowerCase(), '', 'en-IN'), english);
    assert.ok(done(hindi, hindi, 'unicode', 'hi-IN'), hindi);
    assert.ok(done(toKruti(hindi), hindi, 'krutidev', 'hi-IN'), 'Kruti Dev ' + hindi);
    assert.ok(done(prepareTarget(hindi, 'hinglish', 'hi-IN')[0].guide, hindi, 'hinglish', 'hi-IN'), 'Hinglish ' + hindi);
  }
});
test('station names typed the usual English way are right in Hinglish', () => {
  const wrong = STATIONS.filter(([english, hindi]) => !done(english.toLowerCase(), hindi, 'hinglish', 'hi-IN')).map(([english, hindi]) => english + ' / ' + prepareTarget(hindi, 'hinglish', 'hi-IN')[0].guide);
  assert.deepEqual(wrong, []);
});
