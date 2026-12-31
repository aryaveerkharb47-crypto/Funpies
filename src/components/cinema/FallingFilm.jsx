import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import Clip, { FilmButton } from './Clip.jsx';
import { CLIPS } from './clips.js';

const SCENES = [
  [CLIPS.strawberry, 'It begins with something fresh.', .6, 'A strawberry falling through water in slow motion'],
  [CLIPS.avocado, 'Picked ripe. Treated gently.', .6, 'Two avocado halves falling through water in slow motion'],
  [CLIPS.salt, 'Then seasoned by hand.', .75, 'A cook letting salt fall from their fingers'],
];

/** Three slow-motion scenes that hold the screen while you scroll through them. */
export default function FallingFilm() {
  const ref = useRef(), [at, setAt] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (p) => setAt(Math.min(SCENES.length - 1, Math.max(0, Math.floor(p * SCENES.length)))));
  return (
    <section ref={ref} aria-label="Fresh ingredients" className="relative h-[260svh] bg-black text-white">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {SCENES.map(([clip, line, rate], i) => <div key={line} className={`absolute inset-0 transition-opacity duration-[1.4s] ${i === at ? 'opacity-100' : 'opacity-0'}`}><Clip clip={clip} rate={rate} active={i === at} wanted={i <= at + 1} /></div>)}
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/40" />
        <div className="wrap absolute inset-x-0 bottom-[12svh]">
          <p className="sr-only">{SCENES.map((s) => s[3]).join('. ')}.</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.h2 key={at} initial={{ opacity: 0, y: 34 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -22 }} transition={{ duration: .75, ease: [.22, 1, .36, 1] }} className="film-title max-w-4xl">{SCENES[at][1]}</motion.h2>
          </AnimatePresence>
        </div>
        <FilmButton className="absolute bottom-6 left-[clamp(18px,4vw,48px)]" />
      </div>
    </section>
  );
}
