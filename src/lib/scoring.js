import { toKruti, toUnicode } from '@kovapdf/krutidev-unicode';
import { hinglishWord, mayBecome, soundErrors, soundsRight } from './hinglish.js';

function graphemes(value, locale) {
  if (typeof Intl.Segmenter !== 'function') return Array.from(value);
  return [...new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(value)].map((part) => part.segment);
}
export function krutiPreview(value) {
  if (!value) return '';
  try { return toUnicode(value, { keepEnglish: false }); } catch { return value; }
}

// input is 'krutidev', 'hinglish', or anything else for letters typed exactly as shown.
// Splits a passage into words once, so each keystroke only compares against prepared units.
export function prepareTarget(text, input, locale) {
  const clean = String(text || '').normalize('NFC').replace(/\s+/gu, ' ').trim();
  const words = clean ? clean.split(' ') : [];
  if (input === 'hinglish') {
    return words.map((word) => {
      const spelling = hinglishWord(word);
      return { text: word, shown: [word], units: Array.from(spelling.guide), ...spelling };
    });
  }
  return words.map((word) => ({ text: word, shown: graphemes(word, locale), units: input === 'krutidev' ? Array.from(toKruti(word)) : graphemes(word, locale) }));
}
export function cleanTyped(value) {
  return value.replace(/\s+/gu, ' ').replace(/^ /u, '');
}

// Compares word by word, so one missed letter costs one error instead of shifting every later letter.
export function compareTyping(value, target, input, locale) {
  if (input === 'hinglish') return compareHinglish(value, target);
  const isKruti = input === 'krutidev';
  const typedWords = value ? (isKruti ? value : value.normalize('NFC')).split(' ') : [];
  let correct = 0;
  let errors = 0;
  let typed = 0;
  const marks = typedWords.slice(0, target.length).map((word, index) => {
    const units = isKruti ? Array.from(word) : graphemes(word, locale);
    const expected = target[index].units;
    const finished = index < typedWords.length - 1;
    const states = [];
    typed += units.length + (finished ? 1 : 0);
    if (finished) correct += 1;
    units.forEach((unit, position) => {
      if (unit === expected[position]) { correct += 1; states.push('ok'); }
      // A Hindi letter still waiting for its matra is unfinished, not wrong.
      else if (!isKruti && !finished && position === units.length - 1 && expected[position]?.startsWith(unit)) states.push('partial');
      else { errors += 1; if (position < expected.length) states.push('bad'); }
    });
    if (finished) for (let position = units.length; position < expected.length; position += 1) { errors += 1; states.push('bad'); }
    return { states, finished, extra: units.slice(expected.length).join(''), wrong: states.includes('bad') || units.length > expected.length };
  });
  const last = marks.at(-1);
  const complete = target.length > 0 && marks.length === target.length
    && last.states.length >= target.at(-1).units.length && last.states.at(-1) !== 'partial';
  return { correct, errors, typed, marks, complete, words: marks.length };
}

// Hinglish has many right spellings, so a word is right or wrong as a whole and errors count wrong sounds.
function compareHinglish(value, target) {
  const typedWords = value ? value.split(' ') : [];
  let correct = 0;
  let errors = 0;
  let typed = 0;
  const marks = typedWords.slice(0, target.length).map((word, index) => {
    const expected = target[index];
    const finished = index < typedWords.length - 1;
    const right = finished ? soundsRight(word, expected) : mayBecome(word, expected);
    const wrongSounds = right ? 0 : finished ? soundErrors(word, expected) : 1;
    typed += word.length + (finished ? 1 : 0);
    errors += wrongSounds;
    correct += Math.max(0, word.length - wrongSounds) + (finished ? 1 : 0);
    return { states: Array.from(word, () => (right ? 'ok' : 'bad')), finished, extra: '', wrong: !right };
  });
  const last = marks.at(-1);
  const lastWord = typedWords[target.length - 1] || '';
  const complete = target.length > 0 && marks.length === target.length
    && (last.finished || (lastWord.length >= target.at(-1).guide.length * 0.6 && soundsRight(lastWord, target.at(-1))));
  return { correct, errors, typed, marks, complete, words: marks.length };
}

export function scoreFrom({ correct, errors, typed }, seconds) {
  const elapsed = Math.max(seconds, typed ? 1 : 0);
  const judged = correct + errors;
  return {
    correct, errors, typed,
    accuracy: judged ? Math.round(correct / judged * 100) : 100,
    wpm: elapsed ? Math.round(correct / 5 / (elapsed / 60)) : 0,
  };
}

export function dayKey(date = new Date()) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}
export function streakFor(runs) {
  const days = new Set(runs.map((run) => run.day));
  const cursor = new Date();
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) { streak += 1; cursor.setDate(cursor.getDate() - 1); }
  return streak;
}
