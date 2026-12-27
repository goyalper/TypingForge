import { useCallback, useEffect, useRef, useState } from 'react';
import { WORDS, draw } from './words.js';
import { guideFor, useGameTyping } from './useGameTyping.jsx';

const COLORS = ['#d2322a', '#ffc91f', '#ffffff', '#f08a24'];
const LIVES = 3;

export default function KiteGame({ language, input, onEnd, onKey, onScore }) {
  const world = useRef({ kites: [], next: 0.3, cut: 0, lives: LIVES, id: 0, over: false });
  const [, redraw] = useState(0);
  const [targets, setTargets] = useState([]);
  const slow = language === 'hi' ? 1.35 : 1;
  const flying = () => world.current.kites.filter((kite) => !kite.cut);
  // Kites closest to escaping are matched first.
  const publish = useCallback(() => setTargets(flying().sort((a, b) => a.x - b.x).map((kite) => ({ id: kite.id, text: kite.word }))), []);

  useEffect(() => {
    let frame = 0;
    let before = performance.now();
    const tick = (now) => {
      const state = world.current;
      const step = Math.min(0.05, (now - before) / 1000);
      before = now;
      let changed = false;
      state.next -= step;
      if (state.next <= 0 && flying().length < 7) {
        const pair = draw(WORDS, state.kites.map((kite) => kite.pair));
        const lanes = [0, 1, 2, 3].filter((lane) => !flying().some((kite) => kite.lane === lane && kite.x > 72));
        const lane = lanes[Math.floor(Math.random() * lanes.length)] ?? 0;
        state.id += 1;
        state.kites.push({ id: state.id, pair, word: pair[language === 'hi' ? 1 : 0], x: 104, lane, bob: Math.random() * 6, color: COLORS[state.id % COLORS.length], cut: 0 });
        state.next = Math.max(1.1, 2.7 - state.cut * 0.05) * slow;
        changed = true;
      }
      const speed = 108 / (Math.max(6.5, 13 - state.cut * 0.18) * slow);
      for (const kite of state.kites) { if (kite.cut) kite.cut += step; else kite.x -= speed * step; }
      const escaped = flying().filter((kite) => kite.x < -4);
      if (escaped.length) { state.lives -= escaped.length; changed = true; }
      state.kites = state.kites.filter((kite) => kite.x >= -4 && kite.cut < 0.9);
      if (changed) publish();
      if (state.lives <= 0) { if (!state.over) { state.over = true; onEnd(state.cut); } return; }
      redraw((value) => value + 1);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [language, slow, onEnd, publish]);

  const typing = useGameTyping({ targets, language, input, onKey, onHit: (id) => {
    const state = world.current;
    const kite = state.kites.find((item) => item.id === id);
    if (!kite) return;
    kite.cut = 0.01;
    state.cut += 1;
    onScore(state.cut);
    publish();
  } });
  const { kites, lives } = world.current;
  return <div className="stage stage-sky" onClick={typing.focus}>
    <svg className="stage-roofs" viewBox="0 0 1120 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90V52h90V34h60v18h70V20h20l24-18 24 18h20v32h110V40h120v18h90V26h50v32h100V44h70V16h14l22-16 22 16h14v30h120V36h90v54z" /></svg>
    <p className="stage-lives">{'Kites you can lose: ' + Math.max(0, lives)}</p>
    {kites.map((kite) => <div key={kite.id} className={'kite' + (kite.cut ? ' kite-cut' : '') + (typing.aim?.id === kite.id ? ' kite-aim' : '')} style={{ left: kite.x + '%', top: 9 + kite.lane * 17 + Math.sin(kite.bob + kite.x / 7) * 1.6 + '%' }}>
      <svg width="58" height="74" viewBox="0 0 58 74" aria-hidden="true"><path d="M29 2 55 32 29 62 3 32z" fill={kite.color} /><path d="M29 2v60M3 32q26-22 52 0" fill="none" stroke="#0c2850" strokeWidth="2" /><path d="m29 58 9 14H20z" fill={kite.color} /></svg>
      <b lang={language}>{kite.word}{input === 'hinglish' && <small>{guideFor(kite.word, input, 'hi-IN')}</small>}</b>
    </div>)}
    <div className="stage-type">{typing.readout}</div>
    {typing.field}
  </div>;
}
