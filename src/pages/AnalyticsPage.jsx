import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import AdSlot from '../components/AdSlot.jsx';
import { Bars, Calendar, LineChart } from '../components/charts.jsx';
import { exportAnalyticsCsv } from '../lib/exports.js';
import { LEVELS, THEMES, languageName, shortDate } from '../lib/languages.js';
import { dayKey, streakFor } from '../lib/scoring.js';

const mean = (runs, field) => (runs.length ? Math.round(runs.reduce((sum, run) => sum + (run[field] || 0), 0) / runs.length) : 0);
const PARTS = [['Morning, 5 to 12', 5, 12], ['Afternoon, 12 to 5', 12, 17], ['Evening, 5 to 9', 17, 21], ['Night, 9 to 5', 21, 29]];
// Qualifying speeds for the SSC CHSL typing test.
const EXAM = { en: 35, hi: 30 };

function spent(seconds) {
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min';
}
function grouped(runs, rows, pick) {
  return rows.map(([key, name]) => {
    const own = runs.filter((run) => pick(run, key));
    return { name, value: mean(own, 'wpm'), count: own.length, note: own.length + (own.length === 1 ? ' test' : ' tests') };
  });
}

export default function AnalyticsPage({ runs, onStart }) {
  const languages = [...new Set(runs.map((run) => run.language))];
  const [language, setLanguage] = useState('all');
  const [range, setRange] = useState('all');
  const shown = useMemo(() => runs.filter((run) => (language === 'all' || run.language === language)
    && (range === 'all' || Date.now() - new Date(run.date) < Number(range) * 86400000)), [runs, language, range]);
  const ordered = useMemo(() => shown.slice().sort((a, b) => new Date(a.date) - new Date(b.date)), [shown]);
  const days = useMemo(() => Array.from({ length: 119 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 118 + index);
    const own = shown.filter((run) => run.day === dayKey(date));
    return { date, tests: own.length, minutes: own.reduce((sum, run) => sum + run.elapsed, 0) / 60 };
  }), [shown]);
  if (!runs.length) return <><header className="page-head"><h1>Analytics</h1></header><div className="empty"><h2>Nothing to measure yet</h2><p>Finish one typing test and your speed, accuracy and habits will be charted here.</p><button className="button button-main" onClick={onStart}>Start typing</button></div></>;

  const best = shown.reduce((top, run) => (run.wpm > (top?.wpm || 0) ? run : top), null);
  const half = Math.floor(ordered.length / 2);
  const change = ordered.length >= 4 ? mean(ordered.slice(half), 'wpm') - mean(ordered.slice(0, half), 'wpm') : null;
  const exam = EXAM[language];
  const average = mean(shown, 'wpm');
  const recent = mean(ordered.slice(-5), 'wpm');
  const misses = {};
  for (const run of shown) if (run.language !== 'hi' || run.layout !== 'krutidev') for (const [letter, count] of Object.entries(run.misses || {})) misses[letter] = (misses[letter] || 0) + count;
  const missed = Object.entries(misses).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topics = grouped(shown, Object.entries(THEMES), (run, key) => run.theme === key).filter((row) => row.count).sort((a, b) => b.value - a.value);
  const points = (field) => ordered.slice(-60).map((run) => ({ value: run[field] || 0, label: shortDate(run.date), detail: languageName(run.language) + ', level ' + run.difficulty }));

  return <>
    <header className="page-head page-head-split"><div><h1>Analytics</h1><p>Everything here is worked out from tests saved in this browser.</p></div>
      <button className="button" onClick={() => exportAnalyticsCsv(shown)} disabled={!shown.length}><Download size={18} /> Download CSV</button></header>
    <div className="filters">
      <select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label="Language"><option value="all">All languages</option>{languages.map((code) => <option key={code} value={code}>{languageName(code)}</option>)}</select>
      <select value={range} onChange={(event) => setRange(event.target.value)} aria-label="Period"><option value="all">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select>
    </div>
    {!shown.length ? <div className="empty"><h2>No tests in this period</h2><p>Choose a longer period or another language.</p></div> : <>
      <dl className="figures figures-wide">
        <div><dt>Average speed</dt><dd>{average} <small>wpm</small></dd></div>
        <div><dt>Best speed</dt><dd>{best?.wpm || 0} <small>wpm</small></dd></div>
        <div><dt>Average accuracy</dt><dd>{mean(shown, 'accuracy')}%</dd></div>
        <div><dt>Tests</dt><dd>{shown.length}</dd></div>
        <div><dt>Time typing</dt><dd>{spent(shown.reduce((sum, run) => sum + run.elapsed, 0))}</dd></div>
        <div><dt>Day streak</dt><dd>{streakFor(runs)}</dd></div>
      </dl>
      <section className="panel chart-main">
        <h2>Speed</h2>
        <p>{change === null ? 'Take four or more tests to see which way your speed is heading.' : change > 0 ? 'You are ' + change + ' words per minute faster in your newer tests than in your older ones.' : change < 0 ? 'Your newer tests are ' + -change + ' words per minute slower than your older ones.' : 'Your newer and older tests average the same speed.'}</p>
        <LineChart name="Speed in words per minute, test by test" points={points('wpm')} unit=" wpm" reference={exam ? { value: exam, label: 'SSC CHSL pass, ' + exam + ' wpm' } : undefined} />
        {exam && <p className="goal">{recent >= exam ? 'Your last five tests average ' + recent + ' wpm, above the SSC CHSL typing standard.' : 'Your last five tests average ' + recent + ' wpm. You need ' + (exam - recent) + ' more for the SSC CHSL typing standard.'}</p>}
      </section>
      <div className="chart-pair">
        <section className="panel"><h2>Accuracy</h2><LineChart name="Accuracy in percent, test by test" points={points('accuracy')} unit="%" max={100} min={Math.min(80, Math.floor(Math.min(...ordered.slice(-60).map((run) => run.accuracy)) / 10) * 10)} /></section>
        <section className="panel"><h2>Practice days</h2><p>The last 17 weeks.</p><Calendar days={days} /></section>
        <section className="panel"><h2>Speed by level</h2><Bars unit=" wpm" rows={grouped(shown, LEVELS.map((item) => [item.id, item.id + ' ' + item.name]), (run, key) => Number(run.difficulty) === key)} /></section>
        <section className="panel"><h2>Speed by time of day</h2><Bars unit=" wpm" rows={PARTS.map(([name, from, to]) => {
          const own = shown.filter((run) => { const hour = new Date(run.date).getHours(); return (hour >= from && hour < to) || (hour + 24 >= from && hour + 24 < to); });
          return { name, value: mean(own, 'wpm'), note: own.length + ' tests' };
        })} /></section>
        <section className="panel"><h2>Letters you miss most</h2>{missed.length ? <Bars unit="×" rows={missed.map(([letter, value]) => ({ name: letter, value, lang: /[\u0900-\u097F]/u.test(letter) ? 'hi' : 'en' }))} /> : <p>No missed letters recorded in this view. Kruti Dev and Hinglish tests are left out because their keys do not match Hindi letters one to one.</p>}</section>
        <section className="panel"><h2>Speed by topic</h2>{topics.length ? <Bars unit=" wpm" rows={topics.slice(0, 8)} /> : <p>Type an article from the library to compare topics.</p>}</section>
      </div>
    </>}
    <AdSlot place="analytics" />
  </>;
}
