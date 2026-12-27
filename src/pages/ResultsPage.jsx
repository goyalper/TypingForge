import { useMemo, useState } from 'react';
import { Download, Search, Share2 } from 'lucide-react';
import AdSlot from '../components/AdSlot.jsx';
import { exportResultsCsv, exportResultsJson, openResultsPdfReport } from '../lib/exports.js';
import { INPUTS, LEVELS, clock, languageName, shortDate } from '../lib/languages.js';

export default function ResultsPage({ runs, onShare, onStart }) {
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('all');
  const [level, setLevel] = useState('all');
  const [days, setDays] = useState('all');
  const [sort, setSort] = useState('recent');
  const [analysis, setAnalysis] = useState(true);
  const languages = [...new Set(runs.map((run) => run.language))];
  const shown = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return runs.filter((run) => (!needle || [run.label, run.sourceTitle, run.names?.en, run.names?.hi, run.inputLabel].join(' ').toLocaleLowerCase().includes(needle))
      && (language === 'all' || run.language === language)
      && (level === 'all' || Number(run.difficulty) === Number(level))
      && (days === 'all' || Date.now() - new Date(run.date) < Number(days) * 86400000))
      .sort((a, b) => (sort === 'fastest' ? b.wpm - a.wpm : sort === 'accuracy' ? b.accuracy - a.accuracy : sort === 'oldest' ? new Date(a.date) - new Date(b.date) : new Date(b.date) - new Date(a.date)));
  }, [runs, query, language, level, days, sort]);
  if (!runs.length) return <><header className="page-head"><h1>Results</h1></header><div className="empty"><h2>No results yet</h2><p>Finish a typing test and it will be listed here, ready to share or download.</p><button className="button button-main" onClick={onStart}>Start typing</button></div></>;
  const clear = () => { setQuery(''); setLanguage('all'); setLevel('all'); setDays('all'); };
  return <>
    <header className="page-head"><h1>Results</h1><p>{runs.length} {runs.length === 1 ? 'test' : 'tests'} saved in this browser. Download a copy to keep them elsewhere.</p></header>
    <div className="filters">
      <label className="search"><Search size={18} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by article" aria-label="Search results" /></label>
      <select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label="Language"><option value="all">All languages</option>{languages.map((code) => <option key={code} value={code}>{languageName(code)}</option>)}</select>
      <select value={level} onChange={(event) => setLevel(event.target.value)} aria-label="Level"><option value="all">All levels</option>{LEVELS.map((item) => <option key={item.id} value={item.id}>{item.id} {item.name}</option>)}</select>
      <select value={days} onChange={(event) => setDays(event.target.value)} aria-label="Period"><option value="all">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select>
      <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort"><option value="recent">Newest first</option><option value="oldest">Oldest first</option><option value="fastest">Fastest first</option><option value="accuracy">Most accurate first</option></select>
    </div>
    {shown.length ? <div className="table-wrap"><table>
      <thead><tr><th>Article</th><th>Language</th><th>Level</th><th className="number">Speed</th><th className="number">Accuracy</th><th className="number">Time</th><th>Date</th><th><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{shown.map((run) => <tr key={run.id}>
        <td><b>{run.names?.en || run.sourceTitle || 'Typing test'}</b></td>
        <td>{languageName(run.language)}{run.language === 'hi' && INPUTS[run.layout] && <small>{INPUTS[run.layout]}</small>}</td>
        <td>{run.difficulty}</td><td className="number"><b>{run.wpm}</b> wpm</td><td className="number">{run.accuracy}%</td><td className="number">{clock(run.elapsed)}</td><td>{shortDate(run.date)}</td>
        <td className="row-actions"><button className="icon-button" onClick={() => onShare(run)} aria-label={'Share ' + run.wpm + ' wpm result'} title="Share"><Share2 size={18} /></button><button className="icon-button" onClick={() => openResultsPdfReport([run], { title: 'TypingForge test result', includeAnalysis: false })} aria-label={'PDF of ' + run.wpm + ' wpm result'} title="PDF"><Download size={18} /></button></td>
      </tr>)}</tbody>
    </table></div> : <div className="empty"><h2>No tests match</h2><p>Try fewer filters.</p><button className="button" onClick={clear}>Clear filters</button></div>}
    <section className="downloads">
      <h2>Download</h2>
      <div className="actions">
        <button className="button" disabled={!shown.length} onClick={() => openResultsPdfReport(shown, { title: 'TypingForge results', includeAnalysis: analysis })}>PDF of this list</button>
        <button className="button" onClick={() => openResultsPdfReport(runs, { title: 'TypingForge complete results', includeAnalysis: analysis })}>PDF of everything</button>
        <button className="button" disabled={!shown.length} onClick={() => exportResultsCsv(shown)}>CSV</button>
        <button className="button" disabled={!shown.length} onClick={() => exportResultsJson(shown)}>JSON</button>
        <label className="check"><input type="checkbox" checked={analysis} onChange={(event) => setAnalysis(event.target.checked)} /> Add a summary to PDFs</label>
      </div>
    </section>
    <AdSlot place="results" />
  </>;
}
