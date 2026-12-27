import { useEffect, useMemo, useState } from 'react';
import { STATIONS, draw } from './words.js';
import { guideFor, lettersIn, useGameTyping } from './useGameTyping.jsx';

export default function ExpressGame({ language, input, onEnd, onKey, onScore }) {
  const [trip, setTrip] = useState(() => ({ passed: 0, stop: draw(STATIONS), seen: [] }));
  const { passed, stop } = trip;
  const text = stop[language === 'hi' ? 1 : 0];
  // The first stations are gentle; every one after that comes a little sooner.
  const seconds = useMemo(() => Math.max(1.6, (2.4 + lettersIn(text, input) * 0.5) * 0.955 ** passed) * (language === 'hi' ? 1.25 : 1), [text, input, passed, language]);
  useEffect(() => {
    const timer = window.setTimeout(() => onEnd(passed), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [passed, seconds, onEnd]);
  const targets = useMemo(() => [{ id: passed, text }], [passed, text]);
  const typing = useGameTyping({ targets, language, input, onKey, onHit: () => {
    onScore(passed + 1);
    setTrip(({ seen }) => { const recent = [...seen, stop].slice(-15); return { passed: passed + 1, stop: draw(STATIONS, recent), seen: recent }; });
  } });
  return <div className="stage stage-track" onClick={typing.focus}>
    <div className="station" key={passed}>
      <p className="station-name"><span lang="hi">{stop[1]}</span><b>{stop[0]}</b></p>
      <i /><i />
    </div>
    <div className="stage-type">{input === 'hinglish' && <small>{guideFor(text, input, 'hi-IN')}</small>}{typing.readout}</div>
    <div className="track">
      <div className={'track-signal' + (typing.wrong ? '' : typing.typed ? ' track-signal-go' : '')} aria-hidden="true"><i /><i /></div>
      <div className="track-train" key={'train' + passed} style={{ animationDuration: seconds + 's' }}>
        <svg width="250" height="70" viewBox="0 0 250 70" aria-hidden="true"><path d="M0 60V8q0-6 6-6h110v58zM122 60V2h72q46 6 54 58z" fill="#d2322a" /><path d="M0 42h116v7H0zM122 42h121l3 7H122z" fill="#fff4d6" /><path d="M12 14h18v18H12zM38 14h18v18H38zM64 14h18v18H64zM90 14h18v18H90zM134 14h18v18h-18zM160 14h18v18h-18zM188 14h8q20 4 28 18h-36z" fill="#ffe9a8" />{[22, 94, 144, 216].map((x) => <circle key={x} cx={x} cy="61" r="8" fill="#000" />)}</svg>
      </div>
    </div>
    {typing.field}
  </div>;
}
