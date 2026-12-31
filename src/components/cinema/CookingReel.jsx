import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Clip from './Clip.jsx';
import { CLIPS } from './clips.js';
import { useSlides } from './useSlides.js';

const STAGES = [
  ['Prep', CLIPS.chop, 'Everything chopped before the pan is hot', 'A calm board makes a calm cook. Read the recipe once, then cut, measure and line it all up.'],
  ['Cook', innerWidth < 640 ? CLIPS.wok : CLIPS.toss, 'Heat does the heavy lifting', 'Let the pan get properly hot and give food room. Colour is flavour.'],
  ['Plate', CLIPS.plate, 'Finish with a little care', 'Something fresh, something crunchy and a squeeze of lemon turn dinner into an occasion.'],
  ['Serve', CLIPS.serve, 'Bring it to the table', 'Taste once more, scatter the herbs and serve while it is at its best.'],
];
const MS = 7000;

/** A slow, film-like walk through cooking a meal, filmed in real kitchens. */
export default function CookingReel() {
  const { at, setAt, playing, toggle } = useSlides(STAGES.length, MS);
  const ref = useRef(), [near, setNear] = useState(false);
  useEffect(() => { const seen = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px' }); seen.observe(ref.current); return () => seen.disconnect(); }, []);
  const [, , title, text] = STAGES[at];
  return (
    <section ref={ref} className="bg-[#101c14] text-cream band"><div className="wrap">
      <h2 className="title-lg mb-8 max-w-2xl">From board to table</h2>
      <div className="relative isolate overflow-hidden rounded-tile bg-black">
        <div className="relative aspect-[4/5] max-h-[calc(100svh-190px)] min-h-[380px] w-full sm:aspect-[16/9]">{near && STAGES.map(([name, clip], i) => <div key={name} className={`absolute inset-0 transition-opacity duration-[1.4s] ${i === at ? 'opacity-100' : 'opacity-0'}`}><Clip clip={clip} rate={.75} active={i === at && playing} wanted={i === at || i === (at + 1) % STAGES.length} /></div>)}<div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/15 to-transparent" /></div>
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-9">
          <AnimatePresence mode="wait" initial={false}><motion.div key={at} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .7 }} className="max-w-xl"><h3 className="title-md">{title}</h3><p className="mt-2 text-white/85">{text}</p></motion.div></AnimatePresence>
          <div className="mt-6 flex items-end gap-2 sm:gap-4">
            <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink">{playing ? <Pause size={18} /> : <Play size={18} />}</button>
            {STAGES.map(([name], i) => <button key={name} onClick={() => setAt(i)} aria-pressed={i === at} className="min-h-11 flex-1 text-left font-bold"><span className={i === at ? '' : 'text-white/60'}>{name}</span>
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-white/25"><span key={`${at}-${playing}`} className={`block h-full bg-white ${i < at ? 'w-full' : i > at ? 'w-0' : playing ? 'reel-fill' : 'w-full'}`} style={{ animationDuration: `${MS}ms` }} /></span></button>)}
          </div>
        </div>
      </div>
    </div></section>
  );
}
