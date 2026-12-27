import { languageName } from './languages.js';

// Messages sent with a result. The link is always added at the end.
const RESULT_LINES = [
  ({ score }) => score + '. Your move.',
  ({ score }) => 'I just typed ' + score + '. Think your fingers are faster? Prove it.',
  ({ score }) => score + '. Beat that and the chai is on me. Lose and you are buying.',
  ({ wpm, score }) => score + '. I bet you cannot even reach ' + Math.max(10, Math.round(wpm * 0.8)) + '.',
  ({ score, minutes }) => score + '. You have ' + minutes + ' to take my crown. Go.',
];
const HINDI_LINES = [
  ({ score }) => score + '. दम है तो हराकर दिखाओ!',
  ({ score }) => score + '. Dum hai toh beat karke dikhao!',
  ({ score }) => score + '. Haar gaye toh chai tumhari taraf se!',
];
export const PASSAGE_LINES = [
  'Same passage, same clock. Let us see who types faster.',
  'I have picked your passage. The slower one buys the chai.',
  'Think you type fast? Same words, same time. Prove it.',
];

export function resultMessages(run) {
  const score = run.wpm + ' words a minute in ' + languageName(run.language) + ' with ' + run.accuracy + '% accuracy';
  const seconds = Number(run.duration) || 60;
  const minutes = seconds % 60 ? seconds + ' seconds' : seconds === 60 ? '1 minute' : seconds / 60 + ' minutes';
  const lines = run.language === 'hi' ? [...HINDI_LINES, ...RESULT_LINES] : RESULT_LINES;
  return lines.map((line) => line({ score, wpm: run.wpm, minutes }));
}

// What to say after racing someone from a shared link.
export function rivalLine(rival, result) {
  if (!rival || rival.language !== result.language) return '';
  const gap = Math.abs(result.wpm - rival.wpm);
  if (result.wpm > rival.wpm) return 'You beat ' + rival.name + ' by ' + gap + ' words a minute. Send it back to them.';
  if (result.wpm === rival.wpm) return 'You tied with ' + rival.name + ' at ' + rival.wpm + ' words a minute. Settle it with one more.';
  return rival.name + ' is still ahead by ' + gap + ' words a minute. Try again.';
}
