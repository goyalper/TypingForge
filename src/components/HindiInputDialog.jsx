import Dialog from './Dialog.jsx';
import { INPUTS } from '../lib/languages.js';

const CHOICES = [
  ['krutidev', 'The Remington typewriter keys used in many government typing exams.', 'rktegy'],
  ['hinglish', 'Hindi in English letters, spelt the way you would text it.', 'tajmahal'],
  ['unicode', 'For a Hindi keyboard already set up on your computer or phone.', 'ताजमहल'],
];

export default function HindiInputDialog({ current, onChoose, onClose }) {
  return <Dialog title="How do you type Hindi?" onClose={onClose}>
    <div className="inputs">{CHOICES.map(([id, detail, sample]) => <button key={id} type="button" data-first={id === current || undefined} onClick={() => onChoose(id)}>
      <b>{INPUTS[id]}</b><span>{detail}</span><small>To type <i lang="hi">ताजमहल</i>, press <kbd lang={id === 'unicode' ? 'hi' : undefined}>{sample}</kbd></small>
    </button>)}</div>
  </Dialog>;
}
