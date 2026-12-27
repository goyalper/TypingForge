// Turns article paragraphs into one clean, typeable passage per difficulty level.
import { toKruti } from '@kovapdf/krutidev-unicode';

export const LEVELS = [
  { id: 1, min: 18, max: 34 },
  { id: 2, min: 35, max: 55 },
  { id: 3, min: 56, max: 78 },
  { id: 4, min: 79, max: 105 },
  { id: 5, min: 106, max: 150 },
];

// Only characters a learner can reach on that language's usual keyboard.
const allow = (letters, marks = `,.;:!?'"()%/&`) => new RegExp('^[' + letters + marks + ' 0-9\\-]+$', 'u');
const TYPEABLE = {
  en: allow('A-Za-z'),
  hi: allow('\\u0900-\\u0963\\u0966-\\u097F\\u200d।'),
};
const DEVANAGARI = /[\u0900-\u0963\u0970-\u097F]/u;

function normalize(text, code) {
  let value = text.normalize('NFC')
    .replace(/[‘’‚‛ʼ′]/gu, "'")
    .replace(/[“”„‟«»″]/gu, '"')
    .replace(/[‐‑‒–—―−]/gu, '-')
    .replace(/…/gu, '...')
    .replace(/[\u00ad\ufeff\u200b\u200c\u200e\u200f\u2060]/gu, '')
    .replace(/\[[^\]]{0,40}\]/gu, '')
    .replace(/\s+/gu, ' ');
  // Devanagari digits need Alt codes in Kruti Dev, so ordinary ones are used.
  if (code === 'hi') value = value.replace(/[०-९]/gu, (digit) => String(digit.charCodeAt(0) - 0x966)).replace(/।(?:\s*।)+/gu, '।').replace(/\|/gu, '।').replace(/\s+।/gu, '।').replace(/।(?=[^\s"')])/gu, '। ').replace(/।(?:\s*।)+/gu, '।');
  // Parentheses mostly hold pronunciations and foreign scripts: awkward to type, safe to drop.
  for (let pass = 0; pass < 3; pass += 1) value = value.replace(/\s?\([^()]*\)/gu, '');
  return value.replace(/।(?:\s*।)+/gu, '।').replace(/\s+([,.;:!?])/gu, '$1').replace(/"\s*"/gu, '').trim();
}

const segmenters = new Map();
function segment(text, locale, granularity) {
  const key = locale + granularity;
  if (!segmenters.has(key)) segmenters.set(key, new Intl.Segmenter(locale, { granularity }));
  return [...segmenters.get(key).segment(text)];
}
function wordsIn(text, locale) {
  return segment(text, locale, 'word').filter((part) => part.isWordLike).map((part) => part.segment);
}

const ABBREVIATION = /(?:^|[\s.\-"'])(?:\p{L}|\d{1,2}|Dr|Mr|Mrs|Ms|St|Sr|Jr|Lt|Col|Gen|Maj|Capt|Prof|Rev|No|vs|approx|ca|cf|ed|al|Mt|Ltd|Inc|Bros|etc)\.$/u;
function isUnfinished(previous, part, code) {
  const text = previous.trimEnd();
  return code === 'hi' ? !/[।!?]["']?$/u.test(text) : ABBREVIATION.test(text) || /^\p{Ll}/u.test(part);
}
function sentencesIn(paragraph, { code, locale }) {
  const merged = [];
  for (const { segment: part } of segment(paragraph, locale, 'sentence')) {
    if (merged.length && isUnfinished(merged.at(-1), part, code)) merged[merged.length - 1] += part;
    else merged.push(part);
  }
  return merged.map((item) => item.trim()).filter(Boolean);
}

function usable(sentence, code) {
  return TYPEABLE[code].test(sentence)
    && /[.!?।]["']?$/u.test(sentence)
    && !/^[,;:.)\-।]/u.test(sentence)
    && !/[,;:]\s*[,;:.]|\.\.|\s-\s*[,.]|\bISBN\b|[()]/u.test(sentence)
    && (sentence.match(/"/gu) || []).length % 2 === 0
    && (sentence.match(/\p{Nd}/gu) || []).length <= sentence.length * 0.08
    && (code !== 'hi' || !DEVANAGARI.test(toKruti(sentence)));
}

export function passagesForArticle(lines, language) {
  const paragraphs = lines.map((line) => sentencesIn(normalize(line, language.code), language));
  const candidates = new Map(LEVELS.map((level) => [level.id, []]));
  paragraphs.forEach((parts, paragraph) => {
    for (let start = 0; start < parts.length; start += 1) {
      let text = '';
      for (let end = start; end < parts.length && usable(parts[end], language.code); end += 1) {
        text += (text ? ' ' : '') + parts[end];
        const words = wordsIn(text, language.locale);
        if (words.length > LEVELS.at(-1).max) break;
        const level = LEVELS.find((item) => words.length >= item.min && words.length <= item.max);
        if (!level) continue;
        const letters = words.reduce((sum, word) => sum + [...word].length, 0) / words.length;
        const symbols = (text.match(/[\p{Nd};:"'\-%/&]/gu) || []).length / text.length;
        candidates.get(level.id).push({ text, words: words.length, paragraph, start, end, effort: letters + words.length / (end - start + 1) / 10 + symbols * 20 });
      }
    }
  });
  const picked = [];
  // Hardest first: long passages have the fewest options.
  for (const level of [...LEVELS].reverse()) {
    const options = candidates.get(level.id);
    if (!options.length) return null;
    const sorted = options.slice().sort((a, b) => a.effort - b.effort);
    const wanted = (level.id - 1) / (LEVELS.length - 1);
    const overlaps = (item) => picked.some((other) => other.paragraph === item.paragraph && other.start <= item.end && item.start <= other.end);
    // Level sets how demanding the text is; opening paragraphs describe the topic best.
    const cost = (item, index) => Math.abs(index / Math.max(1, sorted.length - 1) - wanted)
      + Math.min(item.paragraph, 20) * 0.03 + (item.start ? 0.12 : 0) + (overlaps(item) ? 1 : 0);
    const best = sorted.map((item, index) => ({ item, cost: cost(item, index) })).sort((a, b) => a.cost - b.cost)[0].item;
    picked.push({ ...best, level: level.id });
  }
  return Object.fromEntries(picked.reverse().map(({ level, text, words }) => [level, { text, words }]));
}
