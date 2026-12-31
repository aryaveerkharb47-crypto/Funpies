import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Fallback } from '../ui.jsx';

const BuzoStage = lazy(() => import('../../three/BuzoStage.jsx'));

/**
 * The living mascot. A still picture of the same model shows first, and stays if 3D cannot run.
 * Tap him for a wave. He loads when near the screen and rests when out of view.
 */
export default function BuzoFigure({ mood = 'idle', cheer = 0, className = '' }) {
  const ref = useRef();
  const [near, setNear] = useState(false), [visible, setVisible] = useState(false), [ready, setReady] = useState(false), [taps, setTaps] = useState(0);
  useEffect(() => {
    const load = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '300px' });
    const view = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    load.observe(ref.current); view.observe(ref.current);
    return () => { load.disconnect(); view.disconnect(); };
  }, []);
  return (
    <button ref={ref} type="button" onClick={() => setTaps((n) => n + 1)} aria-label="Say hello to Buzo" className={`relative block ${className}`}>
      <img src="/buzo.webp" alt="" width="540" height="800" className={`absolute inset-0 size-full object-contain transition-opacity duration-300 ${ready ? 'opacity-0' : ''}`} />
      {near && <Fallback><Suspense fallback={null}><span className="absolute inset-0"><BuzoStage mood={mood} cheer={cheer + taps} running={visible} onReady={() => setReady(true)} /></span></Suspense></Fallback>}
    </button>
  );
}
