import assert from 'node:assert/strict';
import test from 'node:test';
import { toKruti } from '@kovapdf/krutidev-unicode';
import { cleanTyped, compareTyping, prepareTarget, scoreFrom } from './scoring.js';

const compare = (typed, text, kruti = false, locale = 'en-IN', input = kruti ? 'krutidev' : '') => compareTyping(typed, prepareTarget(text, input, locale), input, locale);

test('a missed letter does not spoil the words after it', () => {
  const result = compare('the rver runs south', 'the river runs south');
  assert.equal(result.marks[1].wrong, true);
  assert.equal(result.marks[2].wrong, false);
  assert.equal(result.marks[3].wrong, false);
  assert.ok(result.complete);
});
test('an exact copy is complete with no errors', () => {
  const result = compare('Mumbai is a city.', 'Mumbai is a city.');
  assert.deepEqual([result.errors, result.correct, result.complete], [0, 17, true]);
  assert.deepEqual([scoreFrom(result, 12).wpm, scoreFrom(result, 12).accuracy], [17, 100]);
});
test('a Hindi letter waiting for its matra is not an error', () => {
  assert.equal(compare('क', 'किताब', false, 'hi-IN').errors, 0);
  assert.equal(compare('क ', 'किताब पढ़ो', false, 'hi-IN').errors > 0, true);
});
test('composed and decomposed Hindi letters match', () => {
  assert.equal(compare('पढ\u093cो', 'प\u095dो', false, 'hi-IN').errors, 0);
});
test('Kruti Dev keystrokes match the Hindi passage', () => {
  const text = 'नियमित अभ्यास से विश्वास बढ़ता है।';
  const result = compare(toKruti(text), text, true, 'hi-IN');
  assert.deepEqual([result.errors, result.complete], [0, true]);
});
test('extra letters count as errors and extra spaces are ignored', () => {
  assert.equal(compare('goaa is', 'goa is').errors, 1);
  assert.equal(cleanTyped('  goa   is '), 'goa is ');
});
test('nothing typed scores zero', () => {
  assert.deepEqual(scoreFrom(compare('', 'goa'), 0), { correct: 0, errors: 0, typed: 0, accuracy: 100, wpm: 0 });
});
