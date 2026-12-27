import { useLayoutEffect, useRef, useState } from 'react';

const HEIGHT = 220;
const PAD = { left: 40, right: 16, top: 16, bottom: 26 };

// points: [{ value, label, detail }]
export function LineChart({ points, unit, name, max, min = 0, reference }) {
  const ref = useRef(null);
  const [active, setActive] = useState(null);
  const [width, setWidth] = useState(640);
  // Drawn at its real size, so labels stay readable in a narrow panel and on a phone.
  useLayoutEffect(() => {
    const measure = () => setWidth(Math.max(240, Math.round(ref.current.clientWidth)));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  const top = max || Math.max(20, Math.ceil(Math.max(...points.map((point) => point.value), reference?.value || 0) / 10) * 10);
  const x = (index) => PAD.left + (points.length === 1 ? 0.5 : index / (points.length - 1)) * (width - PAD.left - PAD.right);
  const y = (value) => PAD.top + (1 - (Math.max(min, value) - min) / (top - min)) * (HEIGHT - PAD.top - PAD.bottom);
  const move = (event) => {
    const box = ref.current.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width * width - PAD.left) / (width - PAD.left - PAD.right);
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(at * (points.length - 1)))));
  };
  const step = (event) => {
    const change = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!change) return;
    event.preventDefault();
    setActive((value) => Math.max(0, Math.min(points.length - 1, (value ?? points.length) + change)));
  };
  const point = points[active];
  const ticks = [min, min + (top - min) / 2, top];
  return <div className="chart" onPointerMove={move} onPointerLeave={() => setActive(null)} onKeyDown={step} onBlur={() => setActive(null)} tabIndex={0} role="group" aria-label={name + '. Use the left and right arrow keys to read each point.'}>
    <svg ref={ref} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
      {ticks.map((tick) => <g key={tick}><line className="chart-grid" x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} /><text className="chart-text" x={PAD.left - 8} y={y(tick) + 4} textAnchor="end">{Math.round(tick)}</text></g>)}
      {reference && <g><line className="chart-reference" x1={PAD.left} x2={width - PAD.right} y1={y(reference.value)} y2={y(reference.value)} /><text className="chart-text" x={width - PAD.right} y={y(reference.value) - 6} textAnchor="end">{reference.label}</text></g>}
      {point && <line className="chart-cross" x1={x(active)} x2={x(active)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />}
      <polyline className="chart-line" points={points.map((item, index) => x(index) + ',' + y(item.value)).join(' ')} />
      {points.map((item, index) => (points.length <= 24 || index === active || index === points.length - 1) && <circle key={index} className="chart-dot" cx={x(index)} cy={y(item.value)} r={index === active ? 6 : 4} />)}
      <text className="chart-text" x={PAD.left} y={HEIGHT - 6}>{points[0].label}</text>
      {points.length > 1 && <text className="chart-text" x={width - PAD.right} y={HEIGHT - 6} textAnchor="end">{points.at(-1).label}</text>}
    </svg>
    <p className="chart-readout" aria-live="polite">{point ? <><b>{point.value}{unit}</b> {point.label}{point.detail && ', ' + point.detail}</> : <>Latest: <b>{points.at(-1).value}{unit}</b></>}</p>
  </div>;
}

// rows: [{ name, value, note, lang }]
export function Bars({ rows, unit = '' }) {
  const top = Math.max(1, ...rows.map((row) => row.value));
  return <ul className="bars">{rows.map((row) => <li key={row.name} title={row.note}>
    <span className="bars-name" lang={row.lang}>{row.name}</span>
    <span className="bars-track"><i style={{ width: row.value / top * 100 + '%' }} /></span>
    <span className="bars-value">{row.value ? row.value + unit : 'None yet'}</span>
  </li>)}</ul>;
}

// days: [{ date, minutes, tests }] ending today
export function Calendar({ days }) {
  const lead = (days[0].date.getDay() + 6) % 7;
  const shade = (minutes) => (minutes === 0 ? 0 : minutes < 3 ? 1 : minutes < 8 ? 2 : minutes < 15 ? 3 : 4);
  return <>
    <div className="calendar" role="img" aria-label={'Practice on ' + days.filter((day) => day.tests).length + ' of the last ' + days.length + ' days'}>
      {Array.from({ length: lead }, (_, index) => <i key={'lead' + index} className="calendar-blank" />)}
      {days.map((day) => <i key={day.date.toDateString()} data-shade={shade(day.minutes)} title={day.date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + (day.tests ? day.tests + (day.tests === 1 ? ' test, ' : ' tests, ') + Math.max(1, Math.round(day.minutes)) + ' min' : 'no practice')} />)}
    </div>
    <p className="calendar-key">No practice {[0, 1, 2, 3, 4].map((level) => <i key={level} data-shade={level} />)} 15 minutes or more</p>
  </>;
}
