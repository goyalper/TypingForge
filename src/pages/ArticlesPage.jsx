import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import AdSlot from '../components/AdSlot.jsx';
import Choice from '../components/Choice.jsx';
import Scene from '../components/Scene.jsx';
import { loadIndex } from '../data/articles.js';
import { LANGUAGES, THEMES } from '../lib/languages.js';

export default function ArticlesPage({ language, onLanguage, runs, onOpen }) {
  const [index, setIndex] = useState([]);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState('all');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    setIndex([]);
    loadIndex(language).then((items) => { if (active) setIndex(items); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [language, attempt]);
  const best = useMemo(() => {
    const scores = new Map();
    for (const run of runs) if (run.articleId && run.language === language) scores.set(run.articleId, Math.max(scores.get(run.articleId) || 0, run.wpm));
    return scores;
  }, [runs, language]);
  const needle = query.trim().toLocaleLowerCase();
  const shown = index.map((item, position) => ({ ...item, rank: position + 1 }))
    .filter((item) => (theme === 'all' || item.theme === theme) && (!needle || (item.title + ' ' + item.other).toLocaleLowerCase().includes(needle)));
  const typed = index.filter((item) => best.has(item.id)).length;
  return <>
    <Scene />
    <header className="page-head">
      <h1>200 Indian articles</h1>
      <p>The India articles people read most on {LANGUAGES[language].label} Wikipedia over the past two months. Pick one to type it.{typed > 0 && ' You have typed ' + typed + ' so far.'}</p>
    </header>
    <div className="filters">
      <Choice label="Language" hideLabel name="article-language" value={language} onChange={onLanguage} options={Object.entries(LANGUAGES).map(([id, item]) => [id, item.native])} />
      <label className="search"><Search size={18} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search in Hindi or English" aria-label="Search articles" /></label>
      <select value={theme} onChange={(event) => setTheme(event.target.value)} aria-label="Topic"><option value="all">All topics</option>{Object.entries(THEMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
    </div>
    {failed ? <div className="empty"><h2>The article list did not load</h2><p>Check your connection and try again.</p><button className="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button></div>
      : index.length > 0 && !shown.length ? <div className="empty"><h2>No articles match</h2><p>Try a different word or topic.</p><button className="button" onClick={() => { setQuery(''); setTheme('all'); }}>Clear search</button></div>
        : <ol className="timetable">{shown.map((item) => <li key={item.id} value={item.rank}>
          <button onClick={() => onOpen(item.id)}>
            <span className="timetable-rank">{item.rank}</span>
            <span className="timetable-name"><b lang={language}>{item.title}</b>{item.other && <span lang={language === 'en' ? 'hi' : 'en'}>{item.other}</span>}</span>
            <span className="timetable-theme">{THEMES[item.theme]}</span>
            <span className="timetable-best">{best.has(item.id) ? best.get(item.id) + ' wpm' : ''}</span>
          </button>
        </li>)}</ol>}
    <AdSlot place="articles" />
  </>;
}
