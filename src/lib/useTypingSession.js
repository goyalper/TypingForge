import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getNextPassage, getPassage } from '../data/articles.js';
import { INPUTS, LANGUAGES, LEVELS, durationLabel } from './languages.js';
import { cleanTyped, compareTyping, dayKey, prepareTarget, scoreFrom } from './scoring.js';

const PACE_STEP = 5;
const EMPTY = { typed: '', startedAt: 0, base: 0, elapsed: 0, paused: false, result: null };

export function useTypingSession({ setup, onKey, onFinish }) {
  const { language, layout, level, duration } = setup;
  const input = language === 'hi' ? layout : '';
  const isKruti = input === 'krutidev';
  const isHinglish = input === 'hinglish';
  const { locale } = LANGUAGES[language];
  const [passages, setPassages] = useState([]);
  const [mode, setMode] = useState('shuffle');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [run, setRun] = useState(EMPTY);
  const request = useRef(0);
  const inputRef = useRef(null);
  const latest = useRef({});
  const record = useRef({ misses: {}, samples: [], errors: 0 });

  const text = useMemo(() => passages.map((item) => item.text).join(' '), [passages]);
  const target = useMemo(() => prepareTarget(text, input, locale), [text, input, locale]);
  const comparison = useMemo(() => compareTyping(run.typed, target, input, locale), [run.typed, target, input, locale]);
  const score = scoreFrom(comparison, run.elapsed);
  const started = run.startedAt > 0 || run.paused;
  latest.current = { run, comparison };

  // Kept for analytics: which letters go wrong, and how pace changes through the test.
  useEffect(() => {
    const log = record.current;
    if (!run.typed) { record.current = { misses: {}, samples: [], errors: 0 }; return; }
    if (comparison.errors > log.errors && !isHinglish) {
      const word = comparison.marks.length - 1;
      const position = (comparison.marks[word]?.states.length || 0) - 1;
      const letter = comparison.marks[word]?.states[position] === 'bad' ? target[word]?.units[position] : '';
      if (letter) log.misses[letter] = (log.misses[letter] || 0) + 1;
    }
    log.errors = comparison.errors;
  }, [comparison, run.typed, target, isHinglish]);
  useEffect(() => {
    const { samples } = record.current;
    if (run.startedAt && run.elapsed >= (samples.length + 1) * PACE_STEP) samples.push(comparison.correct);
  }, [run.elapsed, run.startedAt, comparison.correct]);

  const reset = useCallback(() => setRun(EMPTY), []);

  // next: { mode: 'shuffle' | 'article' | 'challenge' | 'custom', language, level, articleId, text }
  const load = useCallback(async (next) => {
    const id = ++request.current;
    setRun(EMPTY);
    setNotice('');
    setMode(next.mode);
    if (next.mode === 'custom' || next.text) {
      setPassages([{ id: '', title: 'Your own text', text: next.text }]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let passage;
    try {
      if (next.articleId) {
        passage = await getPassage(next.language, next.articleId, next.level);
        if (!passage && id === request.current) {
          setMode('shuffle');
          setNotice(next.mode === 'challenge' ? 'The article in this challenge is no longer available, so here is another one.' : 'That article is not in this language’s top 200, so here is another one.');
        }
      }
      passage ||= await getNextPassage(next.language, next.level);
    } catch {
      passage = { id: '', title: 'Starter passage', text: LANGUAGES[next.language].sample };
      if (id === request.current) setNotice('Articles could not be loaded. Check your connection, then choose New article.');
    }
    if (id !== request.current) return;
    setPassages([passage]);
    setLoading(false);
  }, []);

  // A timed shuffle test keeps going: line up another article before the learner runs out of words.
  const wordsLeft = target.length - comparison.words;
  const wantsMore = mode === 'shuffle' && run.startedAt > 0 && !loading && wordsLeft < 25;
  useEffect(() => {
    if (!wantsMore) return;
    const id = request.current;
    setLoading(true);
    getNextPassage(language, level)
      .then((passage) => { if (id === request.current) setPassages((current) => [...current, passage]); })
      .catch(() => { if (id === request.current) setMode('article'); })
      .finally(() => { if (id === request.current) setLoading(false); });
  }, [wantsMore, language, level]);

  const finish = useCallback((seconds) => {
    const { run: current, comparison: judged } = latest.current;
    if (!current.startedAt && !current.paused) return;
    const time = Math.max(1, seconds ?? (current.startedAt ? current.base + (Date.now() - current.startedAt) / 1000 : current.base));
    const sources = passages.filter((item) => item.sourceUrl).map((item) => ({ title: item.title, url: item.sourceUrl, historyUrl: item.historyUrl, sourceName: item.sourceName, license: item.license }));
    const result = {
      id: Date.now(), date: new Date().toISOString(), day: dayKey(),
      ...scoreFrom(judged, time),
      elapsed: Math.round(time), duration, language, languageName: LANGUAGES[language].label,
      layout, inputLabel: language === 'hi' ? INPUTS[layout] : 'English keyboard',
      difficulty: level, difficultyName: LEVELS[level - 1].name,
      label: durationLabel(duration) + ' typing test',
      articleId: passages[0]?.id || '', theme: passages[0]?.theme || '', names: passages[0]?.names,
      misses: record.current.misses,
      pace: record.current.samples.map((correct, index, all) => Math.max(0, Math.round((correct - (all[index - 1] || 0)) / 5 * (60 / PACE_STEP)))),
      sourceTitle: passages.map((item) => item.title).join(', '), sourceUrl: sources[0]?.url || '', sources,
    };
    request.current += 1;
    setLoading(false);
    setRun((value) => ({ ...value, startedAt: 0, paused: false, elapsed: time, result }));
    onFinish(result);
  }, [passages, duration, language, layout, level, onFinish]);

  useEffect(() => {
    if (!run.startedAt) return undefined;
    const timer = window.setInterval(() => {
      const elapsed = run.base + (Date.now() - run.startedAt) / 1000;
      if (elapsed >= duration) finish(duration);
      else setRun((value) => ({ ...value, elapsed }));
    }, 200);
    return () => window.clearInterval(timer);
  }, [run.startedAt, run.base, duration, finish]);

  // One chosen text ends when it is fully typed; the clock stops there.
  useEffect(() => {
    if (mode !== 'shuffle' && comparison.complete && run.startedAt) finish();
  }, [mode, comparison.complete, run.startedAt, finish]);

  const type = (event) => {
    if (run.paused || run.result || !target.length) return;
    // Rewriting the value while an input method is composing would break the letter being built.
    const typed = event.nativeEvent.isComposing ? event.target.value : cleanTyped(event.target.value);
    const added = typed.length > run.typed.length;
    if (typed !== run.typed) onKey(!added ? 'delete' : typed.endsWith(' ') ? 'space' : 'letter');
    setRun((value) => ({ ...value, typed, startedAt: value.startedAt || (added ? Date.now() : 0) }));
  };
  const pause = useCallback(() => setRun((value) => {
    if (!value.startedAt) return value;
    const base = value.base + (Date.now() - value.startedAt) / 1000;
    return { ...value, base, elapsed: base, startedAt: 0, paused: true };
  }), []);
  const resume = useCallback(() => {
    setRun((value) => (value.paused ? { ...value, paused: false, startedAt: Date.now() } : value));
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 0);
  }, []);

  return { passages, text, target, comparison, score, mode, loading, notice, setNotice, isKruti, isHinglish, locale, started, inputRef, ...run, load, reset, type, pause, resume, finish: () => finish() };
}
