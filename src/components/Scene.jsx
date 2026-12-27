import { useEffect, useRef } from 'react';
import { drawScene } from '../lib/scene.js';

// Plays the train through once, then rests. With reduced motion it shows a still.
export default function Scene({ seconds = 5 }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas.getContext('2d');
    let frame;
    let began;
    const paint = (time) => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const height = canvas.clientHeight;
      const wide = Math.round(canvas.clientWidth * ratio);
      if (canvas.width !== wide) { canvas.width = wide; canvas.height = Math.round(height * ratio); }
      const scale = canvas.height / 470;
      context.setTransform(scale, 0, 0, scale, 0, -90 * scale);
      drawScene(context, { width: canvas.width / scale, ground: 560, time });
    };
    let time = 0.42;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = (now) => {
      began ||= now;
      time = Math.min(0.42, (now - began) / 1000 / seconds);
      // Ease into the platform rather than stopping dead.
      const eased = 0.42 * (1 - (1 - time / 0.42) ** 3);
      paint(eased);
      if (time < 0.42) frame = requestAnimationFrame(tick);
    };
    if (still) paint(0.42); else frame = requestAnimationFrame(tick);
    const resize = new ResizeObserver(() => { if (time >= 0.42 || still) paint(0.42); });
    resize.observe(canvas);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); };
  }, [seconds]);
  return <canvas ref={ref} className="scene" role="img" aria-label="A red train arriving at a platform in front of Indian monuments" />;
}
