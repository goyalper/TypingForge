import { Play } from 'lucide-react';
import Choice from '../components/Choice.jsx';
import { SOUND_OPTIONS } from '../lib/sound.js';

export default function SettingsPage({ name, onName, theme, onTheme, sound, onSound, volume, onVolume, onSample, count, onReset, resetDone }) {
  return <>
    <header className="page-head"><h1>Settings</h1><p>Saved in this browser as you change them.</p></header>
    <div className="settings">
      <section><div><h2>Your name</h2><p>Printed on results you share.</p></div><input className="field" value={name} maxLength={48} onChange={(event) => onName(event.target.value)} placeholder="Add your name" aria-label="Your name" autoComplete="name" /></section>
      <section><div><h2>Appearance</h2></div><Choice label="Appearance" hideLabel name="theme" value={theme} onChange={onTheme} options={[['light', 'Light'], ['dark', 'Dark']]} /></section>
      <section><div><h2>Key sound</h2><p>Choose one to hear it.</p></div><div>
        <div className="sounds" role="radiogroup" aria-label="Key sound">{SOUND_OPTIONS.map(([id, title, detail]) => <label key={id}><input type="radio" name="sound" checked={sound === id} onChange={() => { onSound(id); if (id !== 'off') onSample(id); }} /><span><b>{title}</b>{detail}</span></label>)}</div>
        <div className="volume"><label htmlFor="volume">Volume</label><input id="volume" type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => onVolume(Number(event.target.value))} disabled={sound === 'off'} /><button className="button" onClick={() => onSample(sound)} disabled={sound === 'off'}><Play size={16} /> Play</button></div>
      </div></section>
      <section><div><h2>Practice history</h2><p>{count} saved {count === 1 ? 'test' : 'tests'}. Your typing never leaves this browser.</p></div><div>{resetDone ? <p role="status">History cleared.</p> : <button className="button button-danger" onClick={onReset}>Clear history</button>}</div></section>
    </div>
  </>;
}
