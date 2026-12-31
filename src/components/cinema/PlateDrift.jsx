import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

/* Dishes photographed from above. pos and zoom crop each photo to the plate itself. */
const PLATES = [
  { id: '1512621776951-a57141f2eefd', pos: '62% 50%', zoom: 1.04, at: 'left-[-5%] top-[7%] w-[clamp(150px,23vw,330px)]', move: 150, turn: 60 },
  { id: '1623428187969-5da2dcea5ebf', pos: '50% 50%', zoom: 1.06, at: 'right-[-4%] top-[3%] w-[clamp(160px,25vw,360px)]', move: 230, turn: -70 },
  { id: '1540189549336-e6e99c3679fe', pos: '52% 50%', zoom: 1.1, at: 'left-[10%] bottom-[3%] w-[clamp(120px,17vw,240px)]', move: 330, turn: 85 },
  { id: '1546069901-ba9599a7e63c', pos: '50% 50%', zoom: 1.32, at: 'right-[11%] bottom-[5%] w-[clamp(130px,18vw,260px)]', move: 90, turn: -50 },
];

function Plate({ plate: p, progress, calm }) {
  const y = useTransform(progress, [0, 1], calm ? [0, 0] : [p.move, -p.move]), rotate = useTransform(progress, [0, 1], calm ? [0, 0] : [-p.turn, p.turn]);
  return (
    <motion.div style={{ y }} className={`absolute aspect-square ${p.at}`}>
      <div className="plate-float size-full rounded-full shadow-[0_50px_70px_-28px_rgb(20_40_28/.6)]" style={{ animationDelay: `${-p.move / 40}s` }}>
        <motion.div style={{ rotate }} className="size-full overflow-hidden rounded-full"><img src={`https://images.unsplash.com/photo-${p.id}?w=720&h=720&fit=crop&q=75&auto=format`} alt="" loading="lazy" decoding="async" className="size-full object-cover" style={{ objectPosition: p.pos, scale: p.zoom }} /></motion.div>
      </div>
    </motion.div>
  );
}

/** Real plates drifting past at different depths around one line of type. */
export default function PlateDrift() {
  const ref = useRef(), calm = useReducedMotion(), { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  return (
    <section ref={ref} className="relative grid min-h-[640px] place-items-center overflow-hidden bg-mist py-52 sm:min-h-[860px]">
      <div aria-hidden="true">{PLATES.map((p) => <Plate key={p.id} plate={p} progress={scrollYProgress} calm={calm} />)}</div>
      <h2 className="film-title relative z-10 max-w-[13ch] px-5 text-center text-ink">Every plate has a story worth tasting.</h2>
    </section>
  );
}
