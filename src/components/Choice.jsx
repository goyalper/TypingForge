// A row of mutually exclusive options.
export default function Choice({ label, name, options, value, onChange, hideLabel = false }) {
  return <fieldset className="choice">
    <legend className={hideLabel ? 'sr-only' : undefined}>{label}</legend>
    <div>{options.map(([id, text, title]) => <label key={id} title={title}>
      <input type="radio" name={name} value={id} checked={String(value) === String(id)} onChange={() => onChange(id)} />
      <span lang={/[\u0900-\u097F]/u.test(text) ? 'hi' : undefined}>{text}</span>
    </label>)}</div>
  </fieldset>;
}
