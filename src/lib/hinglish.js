// Hinglish: Hindi typed in English letters. People spell it many ways, so words are compared by
// sound: में accepts "mein", "me" and "men"; यमुना accepts "yamuna" and "yamunaa".

const CONSONANTS = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'f', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v',
  श: 'sh', ष: 'sh', स: 's', ह: 'h', ऩ: 'n', ऱ: 'r',
};
const NUKTA = { क: 'q', ख: 'kh', ग: 'g', ज: 'z', ड: 'd', ढ: 'dh', फ: 'f', य: 'y' };
const VOWELS = { अ: 'a', आ: 'aa', इ: 'i', ई: 'i', उ: 'u', ऊ: 'oo', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e' };
const SIGNS = { 'ा': 'aa', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' };
const COMMON = {
  में: ['mein', 'me', 'main'], मैं: ['main', 'mai'], यह: ['yah', 'yeh', 'ye'], वह: ['vah', 'woh', 'wo'], नहीं: ['nahin', 'nahi', 'nai'],
  दिल्ली: ['dilli', 'delhi'], कोलकाता: ['kolkata', 'calcutta'], इंदौर: ['indore'], लखनऊ: ['lakhnau', 'lucknow'], ग्वालियर: ['gwalior'], हावड़ा: ['howrah', 'havda'],
  मैसूरु: ['mysuru', 'mysore'], हैदराबाद: ['hyderabad'], बेंगलुरु: ['bengaluru', 'bangalore'], इंडिया: ['india'], गाँधी: ['gandhi'], गांधी: ['gandhi'],
  हैं: ['hain'], हूँ: ['hoon', 'hu'], बहुत: ['bahut', 'bohot'], ज्ञान: ['gyan'], क्या: ['kya'], और: ['aur', 'or'],
};
// Keyed after normalising, since letters such as ड़ can be stored in two ways.
const LISTED = new Map(Object.entries(COMMON).map(([word, spellings]) => [word.normalize('NFC'), spellings]));
const VIRAMA = '्';
const punctuation = (letter) => ({ '।': '.', '॥': '.', '|': '.', '“': '"', '”': '"', '‘': "'", '’': "'", '–': '-', '—': '-' }[letter] || letter);

// Splits a Hindi word into sounds: { onset, vowel, nasal }. A vowel of null is the unwritten "a".
function soundsOf(word, flap) {
  const letters = Array.from(word.normalize('NFD'));
  const sounds = [];
  for (let index = 0; index < letters.length; index += 1) {
    const letter = letters[index];
    const last = sounds.at(-1);
    if (CONSONANTS[letter]) {
      let onset = CONSONANTS[letter];
      if (letters[index + 1] === '़') { onset = flap && (letter === 'ड' || letter === 'ढ') ? (letter === 'ड' ? 'r' : 'rh') : NUKTA[letter] || onset; index += 1; }
      if (letter === 'ज' && letters[index + 1] === VIRAMA && letters[index + 2] === 'ञ') { onset = 'gy'; index += 2; }
      const joined = last?.joins ? sounds.pop() : null;
      const sound = { onset: (joined?.onset || '') + onset, vowel: null, cluster: Boolean(joined), tail: onset };
      if (letters[index + 1] === VIRAMA) { sound.joins = true; index += 1; }
      else if (SIGNS[letters[index + 1]]) { sound.vowel = SIGNS[letters[index + 1]]; index += 1; }
      sounds.push(sound);
    } else if (VOWELS[letter]) sounds.push({ onset: '', vowel: VOWELS[letter] });
    else if (letter === 'ं' || letter === 'ँ') { if (last) last.nasal = true; }
    else if (letter === 'ः') { if (last) last.after = 'h'; }
    else if (letter >= '०' && letter <= '९') sounds.push({ plain: String(letter.charCodeAt(0) - 0x966) });
    else if (!/[\u200c\u200d]/u.test(letter)) sounds.push({ plain: punctuation(letter) });
  }
  return sounds;
}

function spell(word, { flap = false, endNasal = true } = {}) {
  const sounds = soundsOf(word, flap);
  // Spoken Hindi drops many unwritten vowels: यमुना is "yamuna" but बदलता is "badalta".
  const isSound = (sound) => sound && sound.plain === undefined;
  for (let index = sounds.length - 1; index >= 0; index -= 1) {
    const sound = sounds[index];
    if (!isSound(sound) || sound.vowel !== null) continue;
    if (sound.joins) { sound.vowel = ''; continue; }
    const before = sounds[index - 1];
    const after = sounds[index + 1];
    if (!isSound(after)) sound.vowel = isSound(before) && !sound.nasal && !(sound.cluster && /[yrv]$/u.test(sound.tail)) ? '' : 'a';
    else if (isSound(before) && before.vowel !== '' && !before.nasal && !sound.nasal && !sound.cluster && !after.cluster && after.onset && after.onset !== 'h' && after.vowel !== '') sound.vowel = '';
    else sound.vowel = 'a';
  }
  return sounds.map((sound, index) => {
    if (!isSound(sound)) return sound.plain;
    const after = sounds[index + 1];
    const nasal = !sound.nasal || (!endNasal && !isSound(after)) ? '' : isSound(after) && /^[pbm]/u.test(after.onset) ? 'm' : 'n';
    // "aa" and "oo" read better in the middle of short words; plain letters elsewhere.
    const vowel = sound.vowel === 'aa' ? 'a' : sound.vowel === 'oo' ? (isSound(after) ? 'u' : 'oo') : sound.vowel;
    return sound.onset + vowel + nasal + (sound.after || '');
  }).join('');
}

// Folds different spellings of one sound together.
export function soundKey(value) {
  return Array.from(value.toLowerCase()).map(punctuation).join('')
    .replace(/x/gu, 'ks').replace(/chh?/gu, 'C').replace(/ck|c|q/gu, 'k')
    .replace(/ph/gu, 'f').replace(/z/gu, 'j').replace(/w/gu, 'v').replace(/sh/gu, 's')
    .replace(/m(?=[pbf])/gu, 'n')
    .replace(/ee/gu, 'i').replace(/oo/gu, 'u').replace(/aa+/gu, 'a')
    .replace(/iy(?=[aeiou])/gu, 'i').replace(/uv(?=[aeiou])/gu, 'u').replace(/([aeou])y(?=[ie])/gu, '$1')
    .replace(/a[iye](?![aeiou])|ei|ey(?![aeiou])/gu, 'e').replace(/a[uv](?=[^aeiou]|$)|ou/gu, 'o')
    .replace(/eh/gu, 'ah')
    .replace(/([a-z])\1+/giu, '$1')
    .replace(/(?<=[a-zC])a(?=[a-zC])/gu, '');
}

export function hinglishWord(word) {
  const [, before, core, after] = word.match(/^([^\u0900-\u0963\u0966-\u097f\w]*)(.*?)([^\u0900-\u0963\u0966-\u097f\w]*)$/su);
  const plain = (text) => Array.from(text).map(punctuation).join('');
  const listed = LISTED.get(core.normalize('NFC')) || [];
  const guide = plain(before) + (listed[0] || spell(core)) + plain(after);
  const spellings = [...listed, spell(core), spell(core, { flap: true }), spell(core, { endNasal: false }), spell(core, { flap: true, endNasal: false })];
  const keys = [...new Set(spellings.map((item) => soundKey(plain(before) + item + plain(after))))];
  return { guide, keys };
}

// "yoga" and "yog" are both right, so a spare "a" after the last consonant is ignored.
const withoutSpareA = (typed) => typed.replace(/([aeiou](?:[bcdgjkpst]?h|[a-z]))a(?=\W*$)/iu, '$1');
export function soundsRight(typed, { keys }) {
  return keys.includes(soundKey(typed)) || keys.includes(soundKey(withoutSpareA(typed)));
}
// While a word is unfinished its last letters may still change sound: "s" becomes "sh", "a" becomes "ai".
export function mayBecome(typed, { keys, guide }) {
  if (guide.startsWith(typed.toLowerCase())) return true;
  if (soundsRight(typed, { keys })) return true;
  return [typed, typed.slice(0, -1)].some((part) => {
    const key = soundKey(part.replace(/a+$/iu, ''));
    return keys.some((item) => item.startsWith(key));
  });
}
// How many sounds differ, for counting errors in a wrong word.
export function soundErrors(typed, { keys }) {
  const from = soundKey(typed);
  const distance = (to) => {
    let row = Array.from({ length: to.length + 1 }, (_, index) => index);
    for (let i = 1; i <= from.length; i += 1) {
      const next = [i];
      for (let j = 1; j <= to.length; j += 1) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (from[i - 1] === to[j - 1] ? 0 : 1));
      row = next;
    }
    return row[to.length];
  };
  return Math.max(1, Math.min(...keys.map(distance)));
}
