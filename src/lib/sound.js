import { useCallback, useRef } from 'react';

export const SOUND_OPTIONS = [
  ['thock', 'Thock', 'Deep, rounded and short'],
  ['click', 'Click', 'Crisp, bright switch'],
  ['cream', 'Cream', 'Soft and muted'],
  ['typewriter', 'Typewriter', 'Metal strike'],
  ['pop', 'Pop', 'Light bubble'],
  ['off', 'No sound', 'Type in silence'],
];
// Choices saved before the sounds were rebuilt.
const RENAMED = { asmr: 'thock', mechanical: 'click', soft: 'cream' };
export function soundChoice(saved) {
  const id = RENAMED[saved] || saved;
  return SOUND_OPTIONS.some(([option]) => option === id) ? id : 'thock';
}

// body: a pitched knock that falls quickly. tick: a filtered noise burst that gives the attack.
const KITS = {
  thock: { length: 0.09, body: 190, drop: 0.55, bodyDecay: 60, bodyLevel: 0.95, tick: 1500, width: 0.9, tickDecay: 260, tickLevel: 0.5 },
  click: { length: 0.05, body: 420, drop: 0.7, bodyDecay: 130, bodyLevel: 0.35, tick: 4200, width: 1.6, tickDecay: 330, tickLevel: 0.95, second: 0.013 },
  cream: { length: 0.08, body: 260, drop: 0.7, bodyDecay: 75, bodyLevel: 0.6, tick: 850, width: 0.8, tickDecay: 170, tickLevel: 0.4 },
  typewriter: { length: 0.11, body: 780, drop: 0.92, bodyDecay: 62, bodyLevel: 0.28, tick: 2900, width: 0.8, tickDecay: 150, tickLevel: 0.9, second: 0.021 },
  pop: { length: 0.07, body: 520, drop: 1.9, bodyDecay: 65, bodyLevel: 0.8, tick: 0, width: 1, tickDecay: 1, tickLevel: 0 },
};
const VARIANTS = 6;

// Every key press is rendered ahead of time, so playing one costs nothing and starts at once.
function render(context, kit, pitch) {
  const rate = context.sampleRate;
  const size = Math.ceil(rate * kit.length);
  const buffer = context.createBuffer(1, size, rate);
  const data = buffer.getChannelData(0);
  let phase = 0;
  let low = 0;
  let band = 0;
  const cutoff = 2 * Math.sin(Math.PI * Math.min(kit.tick * pitch, rate / 7) / rate);
  let peak = 0;
  for (let index = 0; index < size; index += 1) {
    const time = index / rate;
    const glide = 1 + (kit.drop - 1) * Math.min(1, time / 0.03);
    phase += 2 * Math.PI * kit.body * pitch * glide / rate;
    const body = Math.sin(phase) * Math.exp(-time * kit.bodyDecay) * kit.bodyLevel;
    let strike = Math.exp(-time * kit.tickDecay);
    if (kit.second && time > kit.second) strike += 0.55 * Math.exp(-(time - kit.second) * kit.tickDecay);
    const high = (Math.random() * 2 - 1) - low - band / kit.width;
    band += cutoff * high;
    low += cutoff * band;
    const attack = Math.min(1, time / 0.0006);
    const release = Math.min(1, (size - index) / (rate * 0.004));
    data[index] = (body + band * strike * kit.tickLevel) * attack * release;
    peak = Math.max(peak, Math.abs(data[index]));
  }
  for (let index = 0; index < size; index += 1) data[index] /= peak || 1;
  return buffer;
}

export function useKeySound(sound, volume) {
  const engine = useRef(null);
  // key: 'letter' | 'space' | 'delete'
  return useCallback((key = 'letter', preview = '') => {
    const id = preview || sound;
    if (!KITS[id]) return;
    try {
      if (!engine.current) {
        const context = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
        const output = context.createDynamicsCompressor();
        output.threshold.value = -14;
        output.attack.value = 0.001;
        output.release.value = 0.06;
        output.connect(context.destination);
        engine.current = { context, output, kits: {}, last: -1 };
      }
      const { context, output, kits } = engine.current;
      if (context.state === 'suspended') context.resume();
      kits[id] ||= {
        letter: Array.from({ length: VARIANTS }, (_, index) => render(context, KITS[id], 0.94 + index * 0.024)),
        space: [render(context, KITS[id], 0.7), render(context, KITS[id], 0.74)],
        delete: [render(context, KITS[id], 1.22)],
      };
      const choices = kits[id][key];
      // Never the same sample twice running: repeats are what make key sounds feel fake.
      let pick = Math.floor(Math.random() * choices.length);
      if (choices.length > 1 && pick === engine.current.last) pick = (pick + 1) % choices.length;
      engine.current.last = pick;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = choices[pick];
      gain.gain.value = volume * (0.86 + Math.random() * 0.14);
      source.connect(gain).connect(output);
      source.start();
    } catch { /* Sound is optional; typing carries on. */ }
  }, [sound, volume]);
}
