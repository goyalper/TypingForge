import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Settings, Sun } from 'lucide-react';
import Board from './components/Board.jsx';
import Dialog from './components/Dialog.jsx';
import HindiInputDialog from './components/HindiInputDialog.jsx';
import ShareDialog from './components/ShareDialog.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import ArticlesPage from './pages/ArticlesPage.jsx';
import GamesPage from './pages/GamesPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import TypePage from './pages/TypePage.jsx';
import { resetArticleHistory } from './data/articles.js';
import { INPUTS, LANGUAGES, LEVELS, durationLabel, languageName, shortDate } from './lib/languages.js';
import { PASSAGE_LINES } from './lib/messages.js';
import { decodePassageChallenge, decodeShareToken, makePassageChallengeUrl } from './lib/sharing.js';
import { soundChoice, useKeySound } from './lib/sound.js';
import { useTypingSession } from './lib/useTypingSession.js';

const STORE_KEY = 'typingforge-v2';
const PAGES = [['type', 'Type'], ['articles', 'Articles'], ['results', 'Results'], ['analytics', 'Analytics'], ['games', 'Games']];
const clamp = (value, low, high, fallback) => Math.max(low, Math.min(high, Number(value) || fallback));

function readSaved() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
}
function readLink() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('c')) return { kind: 'challenge', challenge: decodePassageChallenge(params.get('c')) };
  if (params.has('r')) return { kind: 'result', result: decodeShareToken(params.get('r')) };
  return null;
}

export default function App() {
  const saved = useMemo(readSaved, []);
  const link = useMemo(readLink, []);
  const [page, setPage] = useState(link ? 'link' : new URLSearchParams(window.location.search).has('g') ? 'games' : 'type');
  const [theme, setTheme] = useState(saved.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [name, setName] = useState(saved.learnerName || '');
  const [setup, setSetup] = useState(() => {
    const language = LANGUAGES[saved.language] ? saved.language : (navigator.language || '').startsWith('hi') ? 'hi' : 'en';
    return { language, layout: INPUTS[saved.inputLayout] ? saved.inputLayout : 'krutidev', level: clamp(saved.difficulty, 1, 5, 2), duration: clamp(saved.duration, 15, 3600, 60) };
  });
  const [sound, setSound] = useState(soundChoice(saved.sound));
  // The old volume ran from 0 to 0.4.
  const [volume, setVolume] = useState(saved.soundVersion === 2 ? Number(saved.volume ?? 0.6) : 0.6);
  const [runs, setRuns] = useState(Array.isArray(saved.runs) ? saved.runs : []);
  const [gameBests, setGameBests] = useState(() => Object.fromEntries(Object.entries(saved.gameBests || {}).filter(([key]) => key.includes('-'))));
  const [shareRun, setShareRun] = useState(null);
  const [ownText, setOwnText] = useState(null);
  const [confirm, setConfirm] = useState(null);
  // Set to a function while asking how the learner types Hindi; it runs with their choice.
  const [askInput, setAskInput] = useState(() => (!link && setup.language === 'hi' && !saved.inputLayout ? (layout) => setSetup((current) => ({ ...current, layout })) : null));
  const [rival, setRival] = useState(null);
  const [resetDone, setResetDone] = useState(false);
  const [previousBest, setPreviousBest] = useState(0);
  const opened = useRef(false);

  const playKey = useKeySound(sound, volume);
  const bestSpeed = useMemo(() => runs.reduce((top, run) => Math.max(top, run.wpm || 0), 0), [runs]);
  const onFinish = useCallback((run) => {
    setPreviousBest(bestSpeed);
    setRuns((current) => [run, ...current].slice(0, 500));
    window.scrollTo({ top: 0 });
  }, [bestSpeed]);
  const session = useTypingSession({ setup, onKey: playKey, onFinish });

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ theme, learnerName: name, language: setup.language, inputLayout: setup.layout, difficulty: setup.level, duration: setup.duration, sound, soundVersion: 2, volume, runs, gameBests }));
    } catch { /* Tests still work when storage is full or blocked. */ }
  }, [theme, name, setup, sound, volume, runs, gameBests]);
  useEffect(() => {
    if (opened.current || link) return;
    opened.current = true;
    session.load({ mode: 'shuffle', language: setup.language, level: setup.level });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!session.started) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [session.started]);

  // Anything that would throw away a test in progress asks first.
  const guard = (title, action, label) => {
    if (!session.started) { action(); return; }
    const wasRunning = !session.paused;
    session.pause();
    setConfirm({ title, label, wasRunning, action, detail: 'What you have typed in this test will be discarded.' });
  };
  const goTo = (next) => {
    setPage(next);
    setResetDone(false);
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
    window.scrollTo({ top: 0 });
  };
  const open = (changes, request) => {
    const next = { ...setup, ...changes };
    setSetup(next);
    session.load({ language: next.language, level: next.level, ...request });
    goTo('type');
  };
  const newArticle = () => guard('Skip this article?', () => open({}, { mode: 'shuffle' }), 'Skip article');
  const navigate = (next) => guard('Leave this test?', () => {
    if (next === 'type' && (session.result || !session.passages.length)) open({}, { mode: 'shuffle' });
    else { session.reset(); goTo(next); }
  }, 'Leave test');
  const withInput = (language, action) => {
    if (language === 'hi' && setup.language !== 'hi') setAskInput(() => action);
    else action(setup.layout);
  };
  const changeSetup = (changes) => {
    if (changes.language && !changes.layout && changes.language !== setup.language) { withInput(changes.language, (layout) => changeSetup({ ...changes, layout })); return; }
    const next = { ...setup, ...changes };
    setSetup(next);
    if (session.mode === 'custom' && !changes.language) { session.reset(); return; }
    // A new level or language keeps the same article when that library has it.
    if (changes.level || changes.language) {
      const articleId = session.passages[0]?.id;
      session.load({ language: next.language, level: next.level, articleId, mode: articleId && session.mode !== 'custom' ? session.mode : 'shuffle' });
    } else session.reset();
  };
  const challengeFriend = async () => {
    const article = session.passages[0];
    const url = makePassageChallengeUrl({ ...setup, difficulty: setup.level, passageIds: article.id ? [article.id] : [], passageText: article.id ? '' : article.text });
    const text = (name.trim() ? name.trim() + ' says: ' : '') + PASSAGE_LINES[Math.floor(Math.random() * PASSAGE_LINES.length)] + ' ' + url;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      session.setNotice('Challenge copied. Your friend will get this passage, level and time.');
    } catch (error) { if (error?.name !== 'AbortError') window.prompt('Copy this challenge:', text); }
  };
  const saveGame = useCallback((game, score) => setGameBests((current) => ({ ...current, [game]: Math.max(current[game] || 0, score) })), []);

  return <div className={'app' + (session.started && !session.paused && page === 'type' ? ' app-typing' : '')}>
    <a className="skip" href="#main">Skip to content</a>
    <header className="masthead">
      <button className="brand" onClick={() => navigate('type')}>TypingForge</button>
      <nav aria-label="Main">{PAGES.map(([id, label]) => <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}>{label}</button>)}</nav>
      <div className="masthead-end">
        <button className="icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</button>
        <button className="icon-button" onClick={() => navigate('settings')} aria-current={page === 'settings' ? 'page' : undefined} aria-label="Settings"><Settings size={20} /></button>
      </div>
    </header>
    <main id="main">
      {page === 'type' && <TypePage session={session} setup={setup} rival={rival} best={session.result ? previousBest : bestSpeed} sound={sound}
        onSetup={changeSetup} onNewArticle={newArticle} onRestart={() => guard('Restart this test?', session.reset, 'Restart')} onLeave={() => navigate('articles')}
        onOwnText={() => guard('Leave this test?', () => setOwnText({ text: '', seconds: setup.duration }), 'Leave test')}
        onChallenge={challengeFriend} onShare={setShareRun} onResults={() => navigate('results')} onToggleSound={() => setSound(sound === 'off' ? 'thock' : 'off')} />}
      {page === 'articles' && <ArticlesPage language={setup.language} runs={runs} onLanguage={(language) => withInput(language, (layout) => { setSetup({ ...setup, language, layout }); session.load({ mode: 'shuffle', language, level: setup.level }); })} onOpen={(articleId) => open({}, { mode: 'article', articleId })} />}
      {page === 'results' && <ResultsPage runs={runs} onShare={setShareRun} onStart={() => navigate('type')} />}
      {page === 'analytics' && <AnalyticsPage runs={runs} onStart={() => navigate('type')} />}
      {page === 'games' && <GamesPage setup={setup} onSetup={changeSetup} bests={gameBests} onBest={saveGame} onSound={playKey} />}
      {page === 'settings' && <SettingsPage name={name} onName={setName} theme={theme} onTheme={setTheme} sound={sound} onSound={setSound} volume={volume} onVolume={setVolume} onSample={(id) => ['letter', 'letter', 'space', 'letter'].forEach((key, index) => window.setTimeout(() => playKey(key, id), index * 95))}
        count={runs.length} resetDone={resetDone} onReset={() => setConfirm({ title: 'Clear practice history?', label: 'Clear history', detail: 'This removes every saved result, game score and record of articles typed from this browser. It cannot be undone. Your name and settings stay.', action: () => { setRuns([]); setGameBests({}); resetArticleHistory(); setResetDone(true); } })} />}
      {page === 'link' && <LinkPage link={link} onStart={() => {
        const result = link.result;
        if (!result || !LANGUAGES[result.language]) { open({}, { mode: 'shuffle' }); return; }
        // Race on equal terms: same language, level and time.
        setRival({ name: result.name, wpm: result.wpm, language: result.language });
        withInput(result.language, (layout) => open({ language: result.language, layout, level: clamp(result.difficulty, 1, 5, 2), duration: result.duration }, { mode: 'shuffle' }));
      }} onAccept={(challenge) => open(
        { language: challenge.language, layout: challenge.language === 'en' ? setup.layout : challenge.layout, level: challenge.difficulty, duration: challenge.duration },
        { mode: 'challenge', articleId: challenge.passageIds[0], text: challenge.passageText })} />}
    </main>
    <footer className="foot">
      <span>Made in India. Your results stay in this browser.</span>
      <a href="https://www.linkedin.com/in/umesh-goyal-a1215123a/" target="_blank" rel="noreferrer">Developer on LinkedIn</a>
    </footer>
    {shareRun && <ShareDialog run={shareRun} name={name} onName={setName} onClose={() => setShareRun(null)} />}
    {ownText && <Dialog title="Use my own text" onClose={() => setOwnText(null)}>
      <form className="own-text" onSubmit={(event) => {
        event.preventDefault();
        const text = ownText.text.trim().slice(0, 6000);
        if (!text) return;
        setOwnText(null);
        open({ duration: clamp(ownText.seconds, 15, 3600, 60) }, { mode: 'custom', text });
      }}>
        <label className="stack">Text to type, in {LANGUAGES[setup.language].label}<textarea className="field" rows={7} maxLength={6000} value={ownText.text} onChange={(event) => setOwnText({ ...ownText, text: event.target.value })} required autoFocus /></label>
        <label className="stack">Time in seconds, 15 to 3600<input className="field" type="number" min="15" max="3600" value={ownText.seconds} onChange={(event) => setOwnText({ ...ownText, seconds: event.target.value })} /></label>
        <button className="button button-main">Use this text</button>
      </form>
    </Dialog>}
    {askInput && <HindiInputDialog current={setup.layout} onClose={() => setAskInput(null)} onChoose={(layout) => { setAskInput(null); askInput(layout); }} />}
    {confirm && <Dialog title={confirm.title} onClose={() => { setConfirm(null); if (confirm.wasRunning) session.resume(); }}>
      <p>{confirm.detail}</p>
      <div className="actions">
        <button className="button button-danger" data-first={confirm.label !== 'Clear history' || undefined} onClick={() => { setConfirm(null); confirm.action(); }}>{confirm.label}</button>
        <button className="button" onClick={() => { setConfirm(null); if (confirm.wasRunning) session.resume(); }}>{session.started ? 'Keep typing' : 'Cancel'}</button>
      </div>
    </Dialog>}
  </div>;
}

function LinkPage({ link, onStart, onAccept }) {
  const { challenge, result } = link;
  if (challenge) return <>
    <Board english="You have been challenged" progress={0} />
    <section className="panel platform"><p className="finish-line">Type the same passage as your friend, with the same settings: {languageName(challenge.language)}{challenge.language === 'hi' ? ' (' + INPUTS[challenge.layout] + ')' : ''}, level {challenge.difficulty} ({LEVELS[challenge.difficulty - 1].name}), {durationLabel(challenge.duration)}{challenge.duration % 60 ? 's' : challenge.duration > 60 ? 's' : ''}.</p><div className="actions"><button className="button button-main" onClick={() => onAccept(challenge)}>Accept challenge</button></div></section>
  </>;
  if (result) return <>
    <Board english={result.wpm + ' words per minute'} aside={<><b>{result.accuracy}% accurate</b><span>{languageName(result.language)}, level {result.difficulty}</span></>} progress={100} />
    <section className="panel platform"><p className="finish-line">{result.name} set this on {shortDate(result.date)} and thinks you cannot beat it. You get the same language, level and time.</p><div className="actions"><button className="button button-main" onClick={onStart}>Beat {result.wpm}</button></div></section>
  </>;
  return <div className="empty"><h1>This link is not complete</h1><p>Ask your friend to copy it again, or start a test of your own.</p><button className="button button-main" onClick={onStart}>Start typing</button></div>;
}
