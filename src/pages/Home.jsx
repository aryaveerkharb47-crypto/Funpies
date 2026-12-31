import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, Bookmark, Leaf, Repeat2, Timer } from 'lucide-react';
import { api, useLoad } from '../lib/api.js';
import { generateLink, inline, sized } from '../lib/format.js';
import { diets } from '../../shared/diets.js';
import { examplePlan, SLOTS } from '../../shared/meals.js';
import { nutrients, produce } from '../../shared/produce.js';
import photos from '../../shared/produce-photos.json';
import Logo from '../components/Logo.jsx';
import { ByBuzo } from '../components/buzo/ByBuzo.jsx';
import MeetBuzo from '../components/buzo/MeetBuzo.jsx';
import { useAccount } from '../components/account/AccountProvider.jsx';
import Onboarding from '../components/account/Onboarding.jsx';
import HeroCinema from '../components/cinema/HeroCinema.jsx';
import CookingReel from '../components/cinema/CookingReel.jsx';
import RecipeMarquee from '../components/cinema/RecipeMarquee.jsx';
import FallingFilm from '../components/cinema/FallingFilm.jsx';
import PlateDrift from '../components/cinema/PlateDrift.jsx';
import TableFilm from '../components/cinema/TableFilm.jsx';
import ForkBand from '../components/cinema/ForkBand.jsx';
import RecipeCard from '../components/RecipeCard.jsx';
import SelectedPlan from '../components/account/SelectedPlan.jsx';
import PlanCards from '../components/account/PlanCards.jsx';
import { Faq, Photo, Rise } from '../components/ui.jsx';
import { QUESTIONS } from './Pricing.jsx';

const ease = [.22, 1, .36, 1];

/** The logo reveal. Plays once per visit and can be skipped with a click or key. */
export function Intro({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2300);
    addEventListener('keydown', onDone);
    return () => { clearTimeout(t); removeEventListener('keydown', onDone); };
  }, [onDone]);
  return (
    <motion.div onClick={onDone} className="fixed inset-0 z-50 grid place-items-center bg-leaf text-cream" initial={{ clipPath: 'circle(150% at 50% 50%)' }}
      exit={{ clipPath: 'circle(0% at 72% 52%)' }} transition={{ duration: 1.050, ease: [.76, 0, .24, 1] }}>
      <motion.div exit={{ scale: 1.25, opacity: 0 }} transition={{ duration: .45 }} className="w-[min(78vw,760px)]"><Logo reveal className="w-full" />
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.250, duration: .5, ease }}><ByBuzo className="mt-2 justify-end text-[clamp(1.4rem,4.4vw,2.6rem)]" /></motion.div></motion.div>
    </motion.div>
  );
}

const FACTS = [
  { title: 'The full recipe', text: 'Exact amounts that scale to your table, with steps a first-time cook can follow.', icon: Timer, at: 'lg:top-[16%] lg:left-[4%]' },
  { title: 'What’s inside', text: 'Calories, protein, fibre, vitamins and minerals in charts that are easy to read.', icon: Leaf, at: 'lg:top-[22%] lg:right-[4%]' },
  { title: 'Clever swaps', text: 'No cream? No eggs? See what to use instead and how it changes the dish.', icon: Repeat2, at: 'lg:bottom-[14%] lg:left-[7%]' },
  { title: 'Yours to keep', text: 'Save it, like it, comment on it or send it to a friend in a tap.', icon: Bookmark, at: 'lg:bottom-[10%] lg:right-[6%]' },
];

/** A plate that turns as you scroll while the parts of a FUNPIES answer arrive around it. */
function Turntable() {
  const ref = useRef();
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 70, damping: 22 });
  const rotate = useTransform(smooth, [0, 1], still ? [0, 0] : [-130, 130]);
  const scale = useTransform(smooth, [.05, .45], still ? [1, 1] : [.72, 1]);
  return (
    <section ref={ref} className="overflow-hidden bg-leaf text-cream">
      <div className="wrap relative py-20 lg:grid lg:min-h-[960px] lg:place-items-center">
        <h2 className="title-lg mx-auto mb-10 max-w-3xl text-center lg:absolute lg:inset-x-0 lg:top-16 lg:mb-0">One word in, a whole meal out</h2>
        <motion.div style={{ rotate, scale }} className="mx-auto aspect-square w-[min(86vw,540px)] overflow-hidden rounded-full ring-[14px] ring-cream/95 lg:mt-24">
          <Photo src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c" alt="A colourful bowl of salmon, egg and vegetables seen from above" width={1000} className="size-full scale-[1.32]" />
        </motion.div>
        <ul className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:mt-0 lg:block">
          {FACTS.map(({ title, text, icon: Icon, at }, i) => (
            <li key={title} className={`lg:absolute lg:w-64 ${at}`}><Rise delay={i * .08}><Icon size={30} className="mb-3 text-butter" aria-hidden="true" /><h3 className="title-md mb-1.5">{title}</h3><p className="text-cream/90">{text}</p></Rise></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Popular() {
  const { data, error, retry } = useLoad(api.recipes);
  const top = data && [...data].sort((a, b) => b.likes - a.likes || (a.source === 'kitchen' ? -1 : 1)).slice(0, 5);
  return (
    <section className="band"><div className="wrap">
      <Rise className="mb-10 flex flex-wrap items-end justify-between gap-5"><h2 className="title-lg">Cook something tonight</h2><Link to="/recipes" className="btn btn-main">All recipes<ArrowRight size={19} /></Link></Rise>
      {error && <p>{error.message} <button className="font-bold underline" onClick={retry}>Try again</button></p>}
      <div className="grid min-h-[600px] gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
        {top?.map((r, i) => <Rise key={r.slug} delay={i * .06} className={i ? '' : 'sm:col-span-2 lg:row-span-2'}><RecipeCard recipe={r} tall={!i} /></Rise>)}
      </div>
    </div></section>
  );
}

/** Diet names set large. Pointing at one brings its plate forward. */
function DietList() {
  const [on, setOn] = useState(1);
  return (
    <section className="overflow-hidden bg-peach band"><div className="wrap grid items-center gap-10 lg:grid-cols-2">
      <div>
        <Rise><h2 className="mb-6 text-xl font-sans! leading-snug font-bold">Find a way of eating that fits your life</h2></Rise>
        <ul>{diets.slice(0, 7).map((d, i) => (
          <li key={d.slug}><Link to={`/diets/${d.slug}`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)}
            className={`group flex items-center gap-4 py-1 font-display text-[clamp(2rem,4.6vw,3.7rem)] leading-[1.12] transition-[color,translate] duration-500 ease-soft ${on === i ? 'translate-x-3 text-leaf' : 'text-ink'}`}>
            {d.name}<ArrowRight className={`transition-opacity ${on === i ? 'opacity-100' : 'opacity-0'}`} size={34} aria-hidden="true" /></Link></li>
        ))}</ul>
        <Link to="/diets" className="btn btn-main mt-8">Compare all diets</Link>
      </div>
      <div className="relative mx-auto aspect-square w-full max-w-[560px]">
        <AnimatePresence initial={false}>
          <motion.div key={on} className="absolute inset-0 overflow-hidden rounded-full ring-[14px] ring-cream" initial={{ rotate: 100, x: '60%', opacity: 0 }} animate={{ rotate: 0, x: 0, opacity: 1 }} exit={{ rotate: -70, x: '-40%', opacity: 0 }} transition={{ duration: .9, ease }}>
            <Photo src={diets[on].photo} alt={`Food from a ${diets[on].name} diet`} width={900} className="size-full scale-110" />
          </motion.div>
        </AnimatePresence>
      </div>
    </div></section>
  );
}

function Market() {
  const picks = ['Mango', 'Strawberry', 'Broccoli', 'Orange', 'Avocado', 'Bell Pepper', 'Kiwi', 'Carrot', 'Pomegranate', 'Spinach'].map((n) => produce.find((p) => p.name === n));
  const best = (p) => Object.entries(nutrients).map(([k, n]) => [n.label, Math.round((p[k] / n.daily) * 100)]).sort((a, b) => b[1] - a[1])[0];
  return (
    <section className="band overflow-hidden"><div className="wrap">
      <Rise className="mb-10 flex flex-wrap items-end justify-between gap-5"><h2 className="title-lg max-w-2xl">Straight from the market</h2><Link to="/produce" className="btn btn-main">Fruits and vegetables<ArrowRight size={19} /></Link></Rise>
    </div>
    <ul className="no-bar flex snap-x snap-mandatory scroll-px-(--edge) gap-4 overflow-x-auto px-(--edge) pb-2 [--edge:max(clamp(18px,4vw,48px),calc((100vw-1280px)/2+48px))]" tabIndex={0} aria-label="Fruits and vegetables, scroll sideways for more">
      {picks.map((p) => { const [label, pct] = best(p); return (
        <li key={p.name} className="w-64 shrink-0 snap-start"><Link to={`/produce?open=${encodeURIComponent(p.name)}`} className="group block h-full overflow-hidden rounded-tile" style={{ background: p.colour }}>
          <Photo src={photos[p.name]?.url} alt={p.name} className="h-56 w-full transition-transform duration-700 ease-soft group-hover:scale-105" />
          <div className="p-5"><h3 className="title-md">{p.name}</h3><p className="mt-1">{pct}% of daily {inline(label)} in 100 g</p></div>
        </Link></li>); })}
    </ul></section>
  );
}

function PlannerPeek() {
  const [slug, setSlug] = useState('mediterranean');
  const diet = diets.find((d) => d.slug === slug), day = examplePlan(diet, 1).days[0];
  return (
    <section className="bg-mint band"><div className="wrap grid gap-10 lg:grid-cols-[5fr_7fr] lg:items-center">
      <Rise><h2 className="title-lg">A week of meals, already thought through</h2><p className="mt-4 max-w-md text-lg">Pick a way of eating and get breakfast, lunch, dinner and a snack for a day or a full week.</p>
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Choose a diet">{diets.slice(0, 6).map((d) => <button key={d.slug} className="chip" aria-pressed={d.slug === slug} onClick={() => setSlug(d.slug)}>{d.name}</button>)}</div>
        <Link to={`/planner?diet=${slug}`} className="btn btn-main mt-8">Plan my week<ArrowRight size={19} /></Link></Rise>
      <ul className="grid gap-3 sm:grid-cols-2">{SLOTS.map((s, i) => (
        <li key={s}><AnimatePresence mode="wait" initial={false}><motion.div key={day[s].name} initial={{ opacity: 0, rotateX: -40 }} animate={{ opacity: 1, rotateX: 0 }} exit={{ opacity: 0, rotateX: 40 }} transition={{ duration: .25, delay: i * .04 }} className="tile h-full min-h-44 p-6">
          <p className="font-bold text-leaf capitalize">{s}</p><h3 className="title-md mt-2">{day[s].name}</h3><p className="mt-2 text-soft">{day[s].description}</p></motion.div></AnimatePresence></li>
      ))}</ul>
    </div></section>
  );
}

function Plans() {
  return (
    <section className="relative overflow-hidden band"><div className="wrap relative">
      <Rise className="mb-10 max-w-2xl"><h2 className="title-lg">Deliciously balanced. Thoughtfully prepared. Entirely yours.</h2><p className="mt-3 text-lg">Cook free every day, or give Buzo a bigger kitchen.</p></Rise>
      <SelectedPlan className="mb-6" />
      <PlanCards />
      <div className="mt-20 grid gap-8 lg:grid-cols-[4fr_8fr]"><h2 className="title-lg">Before you ask</h2><Faq items={QUESTIONS.slice(0, 4)} /></div>
    </div></section>
  );
}

export default function Home() {
  const still = useReducedMotion();
  const [intro, setIntro] = useState(() => !still && !sessionStorage.getItem('fp-intro'));
  const { signedIn } = useAccount();
  const [onboard, setOnboard] = useState(() => !localStorage.getItem('fp-onboarded'));
  const welcomed = useRef(() => { localStorage.setItem('fp-onboarded', '1'); setOnboard(false); }).current;
  const welcome = onboard && !signedIn;
  const done = useRef(() => { sessionStorage.setItem('fp-intro', '1'); setIntro(false); }).current;
  return (
    <>
      <AnimatePresence>{intro && <Intro onDone={done} />}</AnimatePresence>
      {welcome && !intro && <Onboarding onDone={welcomed} />}
      <HeroCinema started={!intro && !welcome} />
      <RecipeMarquee />
      <MeetBuzo />
      <FallingFilm />
      <CookingReel />
      <Turntable />
      <PlateDrift />
      <Popular />
      <TableFilm />
      <ForkBand />
      <DietList />
      <Market />
      <PlannerPeek />
      <Plans />
    </>
  );
}
