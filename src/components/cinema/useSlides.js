import { useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/** Advances through slides while the tab is visible and the visitor has not paused it. */
export function useSlides(count, ms) {
  const still = useReducedMotion();
  const [at, setAt] = useState(0), [playing, setPlaying] = useState(!still), [visible, setVisible] = useState(!document.hidden);
  useEffect(() => { const seen = () => setVisible(!document.hidden); document.addEventListener('visibilitychange', seen); return () => document.removeEventListener('visibilitychange', seen); }, []);
  useEffect(() => {
    if (!playing || !visible) return;
    const t = setTimeout(() => setAt((n) => (n + 1) % count), typeof ms === 'function' ? ms(at) : ms);
    return () => clearTimeout(t);
    // ms never changes while a slideshow is on the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, playing, visible, count]);
  const toggle = useCallback(() => setPlaying((p) => !p), []);
  return { at, setAt, playing, toggle, still };
}
