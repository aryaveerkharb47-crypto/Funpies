import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { generateLink, sized } from '../../lib/format.js';
import { FoodSearch } from '../ui.jsx';
import { SHOTS } from './shots.js';
import Clip from './Clip.jsx';
import { CLIPS } from './clips.js';
import Slide from './Slide.jsx';
import { useSlides } from './useSlides.js';

const FILM = innerWidth / innerHeight < .8 ? CLIPS.chefFlame : CLIPS.flame;
const SLIDES = [[null, '', 'Flames leaping around a wok in a restaurant kitchen'], [SHOTS.flame, '70% 40%', 'A chef tossing a pan over an open flame'], [SHOTS.tattoo, 'center', 'A chef plating a dish'], [SHOTS.pour, 'center', 'Sauce being spooned over a plated dish'], [SHOTS.apron, '50% 30%', 'A chef finishing plates under copper lamps']];
const FLOATING = [
  { slug: 'rainbow-rotini-pasta-salad', name: 'Rotini Pasta Salad', img: '/photos/pasta-salad.webp', at: 'right-[2%] top-[17%] w-56 rotate-3', delay: '0s' },
  { slug: 'butter-chicken', name: 'Butter Chicken', img: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398', at: 'right-[19%] top-[46%] w-48 -rotate-3', delay: '-3s' },
  { slug: 'seared-salmon-noodles', name: 'Salmon Noodles', img: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2', at: 'right-[3%] bottom-[9%] w-44 rotate-2', delay: '-6s' },
];
const ease = [.22, 1, .36, 1];

export default function HeroCinema({ started }) {
  const { at, setAt, playing, toggle } = useSlides(SLIDES.length, (i) => (i ? 8000 : 13000));
  const show = (i) => ({ initial: { y: 36, opacity: 0 }, animate: started ? { y: 0, opacity: 1 } : {}, transition: { duration: 1.2, delay: .2 + i * .14, ease } });
  return (
    <section className="relative isolate overflow-hidden bg-[#0d1a12] text-white">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <div className={`absolute inset-0 transition-opacity duration-[2.4s] ${at === 0 ? 'opacity-100' : 'opacity-0'}`}><Clip clip={FILM} rate={.7} active={at === 0 && playing} priority /></div>
        {SLIDES.map(([id, position], i) => id && <Slide key={id} id={id} position={position} active={i === at} near={i === (at + 1) % SLIDES.length} />)}
        <div className="absolute inset-0 bg-linear-to-r from-[#07110b]/90 via-[#07110b]/55 to-[#07110b]/15" />
        <div className="absolute inset-0 bg-linear-to-b from-[#07110b]/70 via-transparent to-[#07110b]/80" />
      </div>
      <p className="sr-only">{SLIDES[at][2]}</p>
      <div className="wrap relative flex min-h-[100svh] flex-col justify-center pt-28 pb-24">
        <div className="max-w-2xl">
          <motion.h1 {...show(0)} className="title-xl">Name a food. We’ll cook up the rest.</motion.h1>
          <motion.p {...show(1)} className="mt-5 max-w-lg text-lg text-white/90 sm:text-xl">Type any dish, fruit, vegetable or drink. FUNPIES writes the recipe, the nutrition and the clever swaps.</motion.p>
          <motion.div {...show(2)} className="mt-8 max-w-xl text-ink"><FoodSearch big /></motion.div>
          <motion.div {...show(3)} className="no-bar -mx-[18px] mt-5 flex gap-2 overflow-x-auto px-[18px] sm:mx-0 sm:flex-wrap sm:px-0">
            {['Butter Chicken', 'Mango', 'Berry Smoothie', 'Healthy Breakfast'].map((q) => <Link key={q} to={generateLink(q)} className="chip shrink-0 border border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white hover:text-ink">{q}</Link>)}
          </motion.div>
        </div>
        <div className="hidden xl:block">{FLOATING.map((c, i) => (
          <motion.div key={c.slug} initial={{ opacity: 0, y: 70 }} animate={started ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1.8, delay: .7 + i * .35, ease }} className={`absolute ${c.at}`}>
            <Link to={`/recipe/${c.slug}`} style={{ animationDelay: c.delay }} className="drift-slow group block rounded-3xl bg-white/95 p-2.5 text-ink shadow-[0_30px_60px_-20px_rgb(0_0_0/.7)]">
              <img src={sized(c.img, 480)} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover" /><span className="block px-1.5 pt-2 pb-0.5 font-display text-[1.05rem] group-hover:text-leaf">{c.name}</span></Link>
          </motion.div>))}
        </div>
        <div className="absolute bottom-6 left-[clamp(18px,4vw,48px)] flex items-center gap-2">
          <button onClick={toggle} aria-label={playing ? 'Pause the slideshow' : 'Play the slideshow'} className="grid size-11 place-items-center rounded-full border border-white/40 bg-black/25 backdrop-blur hover:bg-white hover:text-ink">{playing ? <Pause size={18} /> : <Play size={18} />}</button>
          {SLIDES.map((s, i) => <button key={i} onClick={() => setAt(i)} aria-label={`Show scene ${i + 1}`} aria-pressed={i === at} className="grid h-11 w-9 place-items-center"><span className={`h-1 w-7 rounded-full transition-colors ${i === at ? 'bg-white' : 'bg-white/35'}`} /></button>)}
        </div>
      </div>
    </section>
  );
}
