import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, RefreshCw, Share2 } from 'lucide-react';
import Dialog from './Dialog.jsx';
import { resultMessages } from '../lib/messages.js';
import { createResultGif, createResultPoster, downloadPoster, makeShareUrl } from '../lib/sharing.js';

export default function ShareDialog({ run, name, onName, onClose }) {
  const [draft, setDraft] = useState(name);
  const [poster, setPoster] = useState(null);
  const [gif, setGif] = useState(null);
  const [format, setFormat] = useState('gif');
  const [message, setMessage] = useState('');
  const shown = draft.trim() || 'A TypingForge typist';
  const link = makeShareUrl(run, shown);
  const lines = useMemo(() => resultMessages(run), [run]);
  const [line, setLine] = useState(0);
  const [words, setWords] = useState(lines[0]);
  const text = (words.trim() ? words.trim() + '\n' : '') + link;
  const nextLine = () => { const next = (line + 1) % lines.length; setLine(next); setWords(lines[next]); };

  useEffect(() => {
    let active = true;
    let url = '';
    const timer = window.setTimeout(async () => {
      setMessage('');
      setGif(null);
      try {
        const still = await createResultPoster(run, shown);
        if (!active) return;
        setPoster(still);
        const blob = await createResultGif(run, shown);
        if (!active) return;
        url = URL.createObjectURL(blob);
        setGif({ blob, url });
      } catch { if (active) setMessage('The picture could not be made in this browser. You can still copy the link.'); }
    }, poster ? 500 : 0);
    return () => { active = false; window.clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, shown]);

  const moving = format === 'gif';
  const blob = moving ? gif?.blob : poster?.blob;
  const fileName = 'typingforge-' + run.wpm + 'wpm.' + (moving ? 'gif' : 'png');
  const copy = async (value, done) => {
    try { await navigator.clipboard.writeText(value); setMessage(done); } catch { window.prompt('Copy this:', value); }
  };
  const kind = moving ? 'GIF' : 'picture';
  const file = blob && new File([blob], fileName, { type: blob.type });
  const canAttach = Boolean(file && navigator.canShare?.({ files: [file] }));
  const onPhone = window.matchMedia('(pointer: coarse)').matches;
  // The file itself goes to the chosen app, with the message as its caption.
  const share = async () => {
    try {
      if (canAttach) { await navigator.share({ files: [file], text }); return; }
    } catch (error) { if (error?.name === 'AbortError') return; }
    downloadPoster(blob, fileName);
    await copy(text, 'This browser cannot attach files, so the ' + kind + ' was downloaded and the message copied. Attach and paste them in any chat.');
  };
  // Websites cannot put a file into WhatsApp Web or LinkedIn, so save it ready to attach.
  const shareIn = (app, url) => {
    downloadPoster(blob, fileName);
    window.open(url, '_blank', 'noopener,noreferrer');
    setMessage('The ' + kind + ' is in your downloads as ' + fileName + '. Attach it in ' + app + ' before you send.');
  };
  return <Dialog title="Share your result" onClose={onClose} wide>
    <div className="share">
      <div className="share-picture">
        {moving && gif ? <img src={gif.url} alt={'Animated poster: ' + shown + ', ' + run.wpm + ' words per minute'} /> : poster ? <img src={poster.dataUrl} alt={'Poster: ' + shown + ', ' + run.wpm + ' words per minute'} /> : <span>Drawing your poster…</span>}
        {moving && poster && !gif && <small role="status">Animating…</small>}
      </div>
      <div className="share-side">
        <label className="stack">Name on the poster<input className="field" value={draft} maxLength={48} onChange={(event) => { setDraft(event.target.value); onName(event.target.value); }} placeholder="Add your name" /></label>
        <div className="share-message"><label className="stack">Your challenge<textarea className="field" rows={3} maxLength={300} value={words} onChange={(event) => setWords(event.target.value)} /></label>
          <button type="button" className="link" onClick={nextLine}><RefreshCw size={16} /> Try another line</button></div>
        <fieldset className="choice"><legend>Picture</legend><div>{[['gif', 'Animated'], ['png', 'Still']].map(([id, label]) => <label key={id}><input type="radio" name="format" checked={format === id} onChange={() => setFormat(id)} /><span>{label}</span></label>)}</div></fieldset>
        <div className="actions">
          <button className="button button-main" onClick={share} disabled={!blob}><Share2 size={18} /> Share {kind}</button>
          <button className="button" onClick={() => downloadPoster(blob, fileName)} disabled={!blob}><Download size={18} /> Download</button>
        </div>
        {canAttach && <p className="share-note">The {kind} is sent as an attachment, with your challenge and the link.</p>}
        <div className="actions">
          {!(canAttach && onPhone) && <>
            <button className="button" disabled={!blob} onClick={() => shareIn('WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(text))}>WhatsApp</button>
            <button className="button" disabled={!blob} onClick={() => shareIn('LinkedIn', 'https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(text))}>LinkedIn</button>
          </>}
          <button className="button" onClick={() => copy(link, 'Link copied.')}><Copy size={18} /> Copy link</button>
          <button className="button" onClick={() => copy(text, 'Message copied.')}><Copy size={18} /> Copy message</button>
        </div>
        {message && <p className="notice" role="status">{message}</p>}
      </div>
    </div>
  </Dialog>;
}
