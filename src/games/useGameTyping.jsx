import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LANGUAGES } from '../lib/languages.js';
import { compareTyping, krutiPreview, prepareTarget } from '../lib/scoring.js';

// targets: [{ id, text }]. Calls onHit(id) when one is typed in full. When several could match, the first wins.
export function useGameTyping({ targets, language, input, onHit, onSlip, onKey }) {
  const [typed, setTyped] = useState('');
  const ref = useRef(null);
  const { locale } = LANGUAGES[language];
  const judge = useCallback((value, text) => {
    const result = compareTyping(value, prepareTarget(language === 'en' ? text.toLowerCase() : text, input, locale), input, locale);
    return { done: result.complete && !result.errors, wrong: result.errors > 0 || value.includes(' ') };
  }, [language, input, locale]);
  const aim = useMemo(() => (typed ? targets.find((target) => !judge(typed, target.text).wrong) : null), [typed, targets, judge]);
  const wrong = Boolean(typed) && targets.length > 0 && !aim;

  const change = (event) => {
    const raw = event.target.value.trimStart();
    const value = language === 'en' ? raw.toLowerCase() : raw;
    onKey(value.length > typed.length ? 'letter' : 'delete');
    // Space clears a word that went wrong, which is quicker than deleting it.
    if (value.endsWith(' ')) { setTyped(''); return; }
    const hit = targets.find((target) => judge(value, target.text).done);
    if (hit) { setTyped(''); onHit(hit.id); return; }
    if (value.length > typed.length && targets.length && targets.every((target) => judge(value, target.text).wrong)) onSlip?.();
    setTyped(value);
  };
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const catchKey = (event) => {
      if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || event.target === ref.current || document.querySelector('dialog[open]')) return;
      ref.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', catchKey);
    return () => window.removeEventListener('keydown', catchKey);
  }, []);
  const clear = useCallback(() => setTyped(''), []);
  const field = <input ref={ref} className="ghost game-field" value={typed} onChange={change} aria-label="Type the word" autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck="false" lang={input && input !== 'unicode' ? 'en' : locale} />;
  const shown = input === 'krutidev' ? krutiPreview(typed) : typed;
  const readout = <p className={'game-typed' + (wrong ? ' game-typed-wrong' : '')} aria-hidden="true">{shown || '\u00a0'}</p>;
  return { typed, aim, wrong, clear, field, readout, focus: () => ref.current?.focus({ preventScroll: true }) };
}

export function guideFor(text, input, locale) { return input === 'hinglish' ? prepareTarget(text, input, locale)[0].guide : ''; }
export const lettersIn = (text, input) => prepareTarget(text, input, 'hi-IN')[0].units.length;
