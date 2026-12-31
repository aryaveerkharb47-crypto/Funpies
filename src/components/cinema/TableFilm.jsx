import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import Clip, { FilmButton } from './Clip.jsx';
import { CLIPS } from './clips.js';

/** A framed film that opens out to fill the screen as you scroll to it. */
export default function TableFilm() {
  const ref = useRef(), calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const side = useTransform(scrollYProgress, [.35, .85], calm ? [0, 0] : [16, 0]), edge = useTransform(scrollYProgress, [.35, .85], calm ? [0, 0] : [12, 0]), round = useTransform(scrollYProgress, [.35, .85], calm ? [0, 0] : [36, 0]);
  const clipPath = useTransform([side, edge, round], ([s, e, r]) => `inset(${e}% ${s}% ${e}% ${s}% round ${r}px)`);
  const zoom = useTransform(scrollYProgress, [.2, 1], calm ? [1, 1] : [1.18, 1]), words = useTransform(scrollYProgress, [.68, .86], calm ? [1, 1] : [0, 1]);
  return (
    <section ref={ref} aria-label="At the table" className="relative h-[170svh] bg-cream">
      <motion.div style={{ clipPath }} className="sticky top-0 h-[100svh] overflow-hidden bg-black text-white">
        <motion.div style={{ scale: zoom }} className="absolute inset-0"><Clip clip={CLIPS.fork} rate={.7} /></motion.div>
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-black/20" />
        <motion.div style={{ opacity: words }} className="wrap absolute inset-x-0 bottom-[12svh]"><p className="sr-only">Hands twirling tagliatelle on a fork at a shared table.</p><h2 className="film-title max-w-3xl">And ends with everyone at the table.</h2></motion.div>
        <motion.div style={{ opacity: words }} className="absolute bottom-6 left-[clamp(18px,4vw,48px)]"><FilmButton /></motion.div>
      </motion.div>
    </section>
  );
}
