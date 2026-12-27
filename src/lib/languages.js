export const LANGUAGES = {
  en: { label: 'English', native: 'English', locale: 'en-IN', sample: 'The Taj Mahal stands on the south bank of the river Yamuna in Agra. Shah Jahan ordered the building of the white marble tomb in memory of his wife, and thousands of artisans worked on it for more than twenty years. Visitors arrive at dawn to see the dome change colour with the light.' },
  hi: { label: 'Hindi', native: 'हिन्दी', locale: 'hi-IN', sample: 'ताजमहल आगरा में यमुना नदी के किनारे बना हुआ है। शाहजहाँ ने अपनी पत्नी की याद में सफेद संगमरमर का यह मकबरा बनवाया था। हजारों कारीगरों ने बीस साल से अधिक समय तक इस पर काम किया। सुबह की रोशनी में इसका रंग बदलता हुआ दिखाई देता है।' },
};
export const LEVELS = [
  { id: 1, name: 'Starter', words: '18–34 words' },
  { id: 2, name: 'Easy', words: '35–55 words' },
  { id: 3, name: 'Steady', words: '56–78 words' },
  { id: 4, name: 'Advanced', words: '79–105 words' },
  { id: 5, name: 'Expert', words: '106–150 words' },
];
export const THEMES = {
  places: 'Cities', states: 'States and regions', monuments: 'Monuments', history: 'History', people: 'People',
  science: 'Science', culture: 'Culture and faith', arts: 'Arts and language', nature: 'Nature', food: 'Food', sport: 'Sport', nation: 'Nation and economy',
};
export const INPUTS = { krutidev: 'Kruti Dev 10', hinglish: 'Hinglish', unicode: 'Hindi keyboard' };

// Results saved or shared before the site moved to Hindi and English still need a name.
const FORMER = { es: 'Spanish', fr: 'French', de: 'German', ta: 'Tamil', ja: 'Japanese' };
export function languageName(code) { return LANGUAGES[code]?.label || FORMER[code] || 'Typing'; }

export function durationLabel(seconds) {
  const total = Math.max(15, Math.round(Number(seconds) || 60));
  if (total < 60 || total % 60) return total + ' second';
  return total / 60 + ' minute';
}
export function clock(value) {
  const seconds = Math.max(0, Math.ceil(value));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
export function shortDate(value) {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
