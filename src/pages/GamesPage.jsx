import { useCallback, useState } from 'react';
import Choice from '../components/Choice.jsx';
import Scene from '../components/Scene.jsx';
import CricketGame from '../games/CricketGame.jsx';
import ExpressGame from '../games/ExpressGame.jsx';
import KiteGame from '../games/KiteGame.jsx';
import { INPUTS, LANGUAGES } from '../lib/languages.js';

const GAMES = {
  kites: { name: 'Kite fight', Play: KiteGame, unit: ['kite cut', 'kites cut'], rules: 'Type the word on a kite to cut its string. Three kites get away and the round is over.' },
  express: { name: 'Station express', Play: ExpressGame, unit: ['station passed', 'stations passed'], rules: 'Type the station name before the train reaches the signal. Each station comes sooner than the last.' },
  cricket: { name: 'Super over', Play: CricketGame, unit: ['run', 'runs'], rules: 'Six balls, two wickets. Type the word fast for a six, slower for a single, too late and you are bowled. A wrong letter rules out the boundary.' },
};
const count = (game, score) => score + ' ' + GAMES[game].unit[score === 1 ? 0 : 1];

export default function GamesPage({ setup, onSetup, bests, onBest, onSound }) {
  const [game, setGame] = useState(() => { const asked = new URLSearchParams(window.location.search).get('g'); return GAMES[asked] ? asked : 'kites'; });
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState(null);
  const [message, setMessage] = useState('');
  const { language, layout } = setup;
  const input = language === 'hi' ? layout : '';
  const key = game + '-' + language;
  const best = bests[key] || 0;
  const { name, rules, Play } = GAMES[game];

  const stop = () => { setPlaying(false); setLast(null); setMessage(''); };
  const start = () => { setScore(0); setLast(null); setMessage(''); setRound((value) => value + 1); setPlaying(true); };
  const end = useCallback((final) => {
    setPlaying(false);
    setLast({ score: final, record: final > (bests[key] || 0) });
    onBest(key, final);
  }, [bests, key, onBest]);
  const challenge = async () => {
    const text = 'I made ' + count(game, last.score) + ' in ' + name + ' on TypingForge. Bet you cannot beat that. ' + window.location.origin + window.location.pathname + '?g=' + game;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      setMessage('Challenge copied. Paste it to a friend.');
    } catch (error) { if (error?.name !== 'AbortError') window.prompt('Copy this challenge:', text); }
  };

  return <>
    <header className="page-head"><h1>Games</h1><p>Quick rounds for faster fingers. Scores here stay out of your results.</p></header>
    <div className="game-setup">
      <Choice label="Game" name="game" value={game} onChange={(value) => { stop(); setGame(value); }} options={Object.entries(GAMES).map(([id, item]) => [id, item.name])} />
      <Choice label="Language" name="game-language" value={language} onChange={(value) => { stop(); onSetup({ language: value }); }} options={Object.entries(LANGUAGES).map(([id, item]) => [id, item.native])} />
      {language === 'hi' && <Choice label="Typing with" name="game-input" value={layout} onChange={(value) => { stop(); onSetup({ layout: value }); }} options={Object.entries(INPUTS)} />}
    </div>
    <section className="game" aria-label={name}>
      <div className="game-top"><span>{count(game, playing ? score : last?.score ?? 0)}</span><span>Best {Math.max(best, last?.score || 0)}</span></div>
      {playing ? <Play key={round} language={language} input={input} onKey={onSound} onScore={setScore} onEnd={end} /> : <div className="stage stage-rest"><Scene />
        <div className="game-card">
          <h2>{last ? count(game, last.score) : name}</h2>
          <p>{last ? (last.record ? 'A new best. Keep going.' : last.score === 0 ? 'Warm up and have another go.' : 'Your best is ' + best + '.') : rules}</p>
          <div className="actions">
            <button className="button button-main" onClick={start} autoFocus={!last}>{last ? 'Play again' : 'Start'}</button>
            {last?.score > 0 && <button className="button" onClick={challenge}>Challenge a friend</button>}
          </div>
          {message && <p role="status">{message}</p>}
        </div>
      </div>}
    </section>
  </>;
}
