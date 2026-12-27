import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[data-first]')?.focus();
    return () => {
      dialog.close();
      // Back to typing, so Hindi input tools catch the very first key.
      window.setTimeout(() => { if (!document.querySelector('dialog[open]')) document.querySelector('.ghost')?.focus({ preventScroll: true }); }, 0);
    };
  }, []);
  return <dialog ref={ref} className={'dialog' + (wide ? ' dialog-wide' : '')} aria-labelledby="dialog-title"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="dialog-body">
      <header><h2 id="dialog-title">{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
      {children}
    </div>
  </dialog>;
}
