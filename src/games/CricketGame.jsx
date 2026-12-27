import { useEffect, useMemo, useRef, useState } from 'react';
import { WORDS, draw } from './words.js';
import { guideFor, lettersIn, useGameTyping } from './useGameTyping.jsx';

const BALLS = 6;
const WICKETS = 2;
const NAMES = { 6: 'Six!', 4: 'Four!', 2: 'Two runs', 1: 'One run', W: 'Bowled!' };

export default function CricketGame({ language, input, onEnd, onKey, onScore }) {
  const [over, setOver] = useState(() => ({ balls: [], word: draw(WORDS), result: null }));
  const slipped = useRef(false);
  const bowledAt = useRef(0);
  const { balls, word, result } = over;
  const text = word[language === 'hi' ? 1 : 0];
  const seconds = useMemo(() => (1.7 + lettersIn(text, input) * 0.42) * (language === 'hi' ? 1.3 : 1), [text, input, language]);
  const runs = balls.reduce((sum, ball) => sum + (ball === 'W' ? 0 : ball), 0);
  const wickets = balls.filter((ball) => ball === 'W').length;
  const score = (ball) => setOver((current) => (current.result ? current : { ...current, balls: [...current.balls, ball], result: ball }));

  useEffect(() => {
    if (result) return undefined;
    bowledAt.current = performance.now();
    slipped.current = false;
    const timer = window.setTimeout(() => score('W'), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [result, balls.length, seconds]);
  useEffect(() => {
    if (!result) return undefined;
    onScore(runs);
    const timer = window.setTimeout(() => {
      if (balls.length >= BALLS || wickets >= WICKETS) onEnd(runs);
      else setOver((current) => ({ ...current, word: draw(WORDS, [current.word]), result: null }));
    }, 950);
    return () => window.clearTimeout(timer);
  }, [result, balls.length, wickets, runs, onEnd, onScore]);

  const targets = useMemo(() => (result ? [] : [{ id: balls.length, text }]), [result, balls.length, text]);
  const typing = useGameTyping({ targets, language, input, onKey, onSlip: () => { slipped.current = true; }, onHit: () => {
    const used = (performance.now() - bowledAt.current) / 1000 / seconds;
    // A clean word can reach the boundary; one with a slip runs a single.
    score(slipped.current ? 1 : used < 0.42 ? 6 : used < 0.6 ? 4 : used < 0.8 ? 2 : 1);
  } });
  const { clear } = typing;
  useEffect(() => { clear(); }, [result, clear]);
  return <div className="stage stage-pitch" onClick={typing.focus}>
    <ol className="over" aria-label="Balls so far">{Array.from({ length: BALLS }, (_, index) => <li key={index} data-ball={balls[index]}>{balls[index] ?? ''}</li>)}</ol>
    <p className="stage-lives">{'Wickets: ' + wickets + ' of ' + WICKETS}</p>
    <p className={'cricket-word' + (result ? ' cricket-result' : '')} role="status" lang={result ? 'en' : language}>{result ? NAMES[result] : text}{!result && input === 'hinglish' && <small>{guideFor(text, input, 'hi-IN')}</small>}</p>
    <div className="stage-type">{!result && typing.readout}</div>
    <div className="pitch" aria-hidden="true">
      <svg className="stumps" width="46" height="74" viewBox="0 0 46 74"><path d="M4 8h6v66H4zM20 8h6v66h-6zM36 8h6v66h-6zM3 2h18v5H3zM25 2h18v5H25z" fill="#ffe9a8" /></svg>
      <svg className={'bat' + (result && result !== 'W' ? ' bat-hit' : '')} width="26" height="96" viewBox="0 0 26 96"><path d="M10 0h6v34h-6z" fill="#0c2850" /><path d="M3 32h20v56q-10 10-20 0z" fill="#e9c27a" /></svg>
      <i key={balls.length + (result ? 'hit' : 'ball')} className={'ball' + (result ? (result === 'W' ? ' ball-bowled' : ' ball-hit ball-' + result) : '')} style={result ? undefined : { animationDuration: seconds + 's' }} />
    </div>
    {typing.field}
  </div>;
}
