import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AudioLines, FileText, Pause, Play, RotateCcw, Shuffle, Square, Swords, Volume2, VolumeX } from 'lucide-react';
import AdSlot from '../components/AdSlot.jsx';
import Board from '../components/Board.jsx';
import Choice from '../components/Choice.jsx';
import Scene from '../components/Scene.jsx';
import { LineChart } from '../components/charts.jsx';
import { INPUTS, LANGUAGES, LEVELS, THEMES, clock, durationLabel } from '../lib/languages.js';
import { rivalLine } from '../lib/messages.js';
import { krutiPreview } from '../lib/scoring.js';

const TIMES = [60, 180, 300, 600];

// The passage is the typing surface. A transparent field sits under the current letter so
// phone keyboards and Hindi input methods open and suggest in the right place.
function Passage({ session, language, onKeyDown, onKeyUp }) {
  const boxRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const { target, comparison, isKruti, isHinglish, locale, inputRef, paused, started } = session;
  // These inputs are judged a word at a time, since their keys do not match the Hindi letters one to one.
  const byWord = isKruti || isHinglish;
  const { marks } = comparison;
  const openWord = !marks.length ? 0 : marks.at(-1).finished ? marks.length : marks.length - 1;
  useLayoutEffect(() => {
    const box = boxRef.current;
    const word = box?.querySelector('.word-now');
    if (!word) return;
    const field = inputRef.current;
    const letter = word.querySelector('.letter-next') || word;
    field.style.left = letter.offsetLeft + 'px';
    field.style.top = letter.offsetTop + 'px';
    const line = word.offsetHeight;
    if (word.offsetTop < box.scrollTop + 4 || word.offsetTop + line * 2.5 > box.scrollTop + box.clientHeight) box.scrollTo({ top: Math.max(0, word.offsetTop - line - 8), behavior: 'smooth' });
  }, [openWord, comparison, target, inputRef]);

  // Any typing key starts the test, wherever the focus happens to be on the page.
  useEffect(() => {
    const catchKey = (event) => {
      const field = inputRef.current;
      if (!field || field.disabled || event.target === field || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.('dialog, textarea, select, input:not([type="radio"])') || document.querySelector('dialog[open]')) return;
      const printable = event.key.length === 1 || event.key === 'Process' || event.key === 'Unidentified';
      if (!printable || (event.key === ' ' && event.target.closest?.('button, a, input'))) return;
      field.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', catchKey);
    return () => window.removeEventListener('keydown', catchKey);
  }, [inputRef]);

  return <div className={'passage' + (paused ? ' passage-paused' : '') + (focused || !started ? '' : ' passage-away')} ref={boxRef} lang={locale} onClick={() => inputRef.current?.focus({ preventScroll: true })}>
    <p id="passage-text">{target.map((word, index) => {
      const mark = marks[index];
      const now = index === openWord;
      let content = word.text;
      let state = '';
      if (mark && (byWord || (mark.finished && !mark.wrong))) state = mark.wrong ? 'word-bad' : mark.finished ? 'word-ok' : '';
      else if (mark || now) {
        const states = mark?.states || [];
        content = word.shown.map((letter, position) => {
          const next = now && position === states.filter((item) => item !== 'partial').length;
          return <span key={position} className={next ? 'letter-next' : states[position] ? 'letter-' + states[position] : undefined}>{letter}</span>;
        });
        if (mark?.extra) content.push(<span key="extra" className="letter-extra">{mark.extra}</span>);
      }
      // A caret on the gap once the whole word is typed.
      const atGap = now && !byWord && mark && mark.states.length >= word.units.length && mark.states.at(-1) !== 'partial';
      return <span key={index}><span className={['word', state, now ? 'word-now' : '', now && byWord ? 'word-kruti' : ''].filter(Boolean).join(' ')}>{content}</span><span className={atGap ? 'letter-next' : undefined}>{' '}</span></span>;
    })}</p>
    <textarea
      ref={inputRef} className="ghost" value={session.typed} onChange={session.type} rows={1} autoFocus
      onFocus={(event) => { setFocused(true); event.target.setSelectionRange(event.target.value.length, event.target.value.length); }} onBlur={() => setFocused(false)}
      onKeyDown={(event) => { if (/^(Arrow|Home|End|Page)/u.test(event.key)) event.preventDefault(); onKeyDown(event); }} onKeyUp={onKeyUp}
      onPaste={(event) => event.preventDefault()} onDrop={(event) => event.preventDefault()}
      autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck="false"
      lang={byWord ? 'en' : locale} disabled={paused || !target.length} aria-describedby="passage-text"
      aria-label={'Type the ' + LANGUAGES[language].label + ' passage'}
    />
  </div>;
}

export default function TypePage({ session, setup, onSetup, onNewArticle, onRestart, onLeave, onOwnText, onChallenge, onShare, onResults, sound, onToggleSound, best, rival }) {
  const { language, layout, level, duration } = setup;
  const { passages, result, started, paused, score, loading, isKruti, isHinglish, target } = session;
  const [locks, setLocks] = useState({});
  const [reading, setReading] = useState(false);
  const article = passages[0];

  useEffect(() => { window.speechSynthesis?.cancel(); setReading(false); return () => window.speechSynthesis?.cancel(); }, [session.text, paused, result]);
  const readAloud = () => {
    window.speechSynthesis.cancel();
    if (reading) { setReading(false); return; }
    const speech = new SpeechSynthesisUtterance(session.text);
    speech.lang = LANGUAGES[language].locale;
    speech.onend = () => setReading(false);
    speech.onerror = () => setReading(false);
    window.speechSynthesis.speak(speech);
    setReading(true);
  };
  const checkLocks = (event) => {
    if (typeof event.getModifierState !== 'function') return;
    setLocks({ caps: event.getModifierState('CapsLock'), num: event.getModifierState('NumLock') });
  };

  const versus = result ? rivalLine(rival, result) : '';
  if (result) return <>
    <Scene />
    <div className="scene-board">
    <Board hindi={article?.names?.hi} english={result.wpm + ' words per minute'} small aside={<><b>{result.accuracy}% accurate</b><span>{article?.names?.en || article?.title}</span></>} progress={100} />
    </div>
    <section className="panel platform finish">
      {versus && <p className="finish-line">{versus}</p>}
      <p className={versus ? undefined : 'finish-line'}>{best && result.wpm > best ? 'That is your fastest test yet, up from ' + best + '.' : best ? 'Your best is ' + best + ' words per minute.' : 'This is your first result. Beat it next time.'}</p>
      <dl className="figures">
        <div><dt>Correct keys</dt><dd>{result.correct}</dd></div>
        <div><dt>Errors</dt><dd>{result.errors}</dd></div>
        <div><dt>Time</dt><dd>{clock(result.elapsed)}</dd></div>
        <div><dt>Level</dt><dd>{result.difficultyName}</dd></div>
      </dl>
      {result.pace.length > 1 && <div className="finish-pace"><h2>Your pace</h2><LineChart name="Speed through this test" unit=" wpm" points={result.pace.map((value, index) => ({ value, label: 'at ' + clock((index + 1) * 5) }))} /></div>}
      <div className="actions">
        <button className="button button-main" onClick={onNewArticle}><Shuffle size={18} /> New article</button>
        <button className="button" onClick={session.reset}><RotateCcw size={18} /> Type this again</button>
        <button className="button" onClick={() => onShare(result)}>Share result</button>
        <button className="link" onClick={onResults}>See all results</button>
      </div>
      <Sources passages={passages} />
    </section>
    <AdSlot place="result" />
  </>;

  const custom = session.mode === 'custom' || (article && !article.names);
  const progress = target.length ? session.comparison.words / target.length * 100 : 0;
  return <>
    <Board
      hindi={custom ? '' : article?.names.hi} english={article ? (custom ? article.title : article.names.en) : 'Loading'}
      aside={article?.rank ? <><b>{THEMES[article.theme]}</b><span>Ranked {article.rank} of {article.total} by readers</span><span>{article.words} words</span></> : undefined}
      progress={progress}
    />
    <div className="platform panel type-panel">
      {!started ? <div className="setup">
        <Choice label="Language" name="language" value={language} onChange={(value) => onSetup({ language: value })} options={Object.entries(LANGUAGES).map(([id, item]) => [id, item.native])} />
        {language === 'hi' && <Choice label="Typing with" name="layout" value={layout} onChange={(value) => onSetup({ layout: value })} options={Object.entries(INPUTS)} />}
        <Choice label={'Level: ' + LEVELS[level - 1].name} name="level" value={level} onChange={(value) => onSetup({ level: value })} options={LEVELS.map((item) => [item.id, String(item.id), item.name + ', ' + item.words])} />
        <Choice label="Minutes" name="time" value={duration} onChange={(value) => onSetup({ duration: value })} options={[...(TIMES.includes(duration) ? [] : [[duration, durationLabel(duration)]]), ...TIMES.map((value) => [value, String(value / 60)])]} />
      </div> : <div className="setup setup-running">
        {paused ? <button className="button button-main" onClick={session.resume}><Play size={18} /> Resume</button> : <button className="button" onClick={session.pause}><Pause size={18} /> Pause</button>}
        <button className="button" onClick={onRestart}><RotateCcw size={18} /> Restart</button>
        <button className="button" onClick={session.finish}><Square size={16} /> Finish now</button>
        {paused && <button className="link" onClick={onLeave}>Leave test</button>}
      </div>}

      <div className="type-grid">
        <div className="type-main">
          {target.length ? <Passage session={session} language={language} onKeyUp={checkLocks} onKeyDown={(event) => {
            checkLocks(event);
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && started) { event.preventDefault(); onRestart(); }
            if (event.key === 'Enter') event.preventDefault();
          }} /> : <div className="passage passage-empty">Loading an article…</div>}
          <p className="type-hint">
            {paused ? 'Paused' : !started ? (isKruti ? 'Start typing with your Kruti Dev keys. The clock starts with the first one.' : window.matchMedia('(pointer: coarse)').matches ? 'Tap the passage and start typing.' : isHinglish ? 'Type each Hindi word in English letters. Any usual spelling counts.' : 'Start typing. The clock starts with your first key.')
              : isHinglish ? <SpellingHint typed={session.typed} target={target} /> : language === 'hi' ? <>You typed <b lang="hi">{(isKruti ? krutiPreview(session.typed) : session.typed).trimEnd().split(' ').slice(-4).join(' ')}</b></> : 'Press Esc to restart.'}
            {locks.caps && <strong>Caps Lock is on</strong>}{isKruti && locks.num === false && <span>Num Lock is off</span>}
          </p>
          {session.notice && <p className="notice" role="status">{session.notice}</p>}
        </div>
        <dl className="meter" aria-label="Live score">
          <div className={started && duration - session.elapsed <= 10 ? 'meter-time meter-low' : 'meter-time'}><dt>Time left</dt><dd>{clock(duration - session.elapsed)}</dd></div>
          <div><dt>Words a minute</dt><dd>{started ? score.wpm : 0}</dd></div>
          <div><dt>Accuracy</dt><dd>{score.accuracy}%</dd></div>
          <div><dt>Errors</dt><dd>{score.errors}</dd></div>
        </dl>
      </div>

      <div className="toolbar">
        <button className="button button-main" onClick={onNewArticle} disabled={loading && !target.length}><Shuffle size={18} /> New article</button>
        <button className="button" onClick={onOwnText}><FileText size={18} /> Use my own text</button>
        <button className="button" onClick={onChallenge} disabled={!article || loading}><Swords size={18} /> Challenge a friend</button>
        <span className="toolbar-end">
          {'speechSynthesis' in window && <button className="icon-button" onClick={readAloud} disabled={!article} aria-pressed={reading} aria-label={reading ? 'Stop reading aloud' : 'Read passage aloud'} title={reading ? 'Stop reading aloud' : 'Read passage aloud'}><AudioLines size={20} /></button>}
          <button className="icon-button" onClick={onToggleSound} aria-label={sound === 'off' ? 'Turn key sounds on' : 'Turn key sounds off'} title={sound === 'off' ? 'Turn key sounds on' : 'Turn key sounds off'}>{sound === 'off' ? <VolumeX size={20} /> : <Volume2 size={20} />}</button>
        </span>
      </div>
      <Sources passages={passages} />
    </div>
  </>;
}

// Shows what has been typed for this word and one way to spell it, with the next word ready.
function SpellingHint({ typed, target }) {
  const words = typed.split(' ');
  const at = words.length - 1;
  return <>You typed <b>{words[at] || words[at - 1]}</b><span>Spell it <b>{target[at]?.guide}</b> {target[at + 1]?.guide}</span></>;
}

function Sources({ passages }) {
  const sources = passages.filter((item) => item.sourceUrl);
  if (!sources.length) return null;
  return <p className="sources">Shortened from {sources.map((item, index) => <span key={item.id}>{index > 0 && ', '}<a href={item.sourceUrl} target="_blank" rel="noreferrer" lang={item.language}>{item.title}</a> (<a href={item.historyUrl} target="_blank" rel="noreferrer">authors</a>)</span>)} on Wikipedia, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</p>;
}
