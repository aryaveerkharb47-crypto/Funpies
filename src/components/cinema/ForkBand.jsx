import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { generateLink } from '../../lib/format.js';
import { Rise } from '../ui.jsx';
import Clip, { FilmButton } from './Clip.jsx';
import { CLIPS } from './clips.js';
import { shot, SHOTS } from './shots.js';

/** A forkful of pasta lifting out of the dark. The photo's black background melts into the section. */
export default function ForkBand() {
  return (
    <section className="overflow-hidden bg-black text-white"><div className="wrap grid items-center gap-8 py-14 lg:grid-cols-2">
      <Rise><h2 className="title-lg">The first forkful is the best part</h2><p className="mt-4 max-w-md text-lg text-white/85">Ask for the pasta you have been thinking about all day and get the whole method, not just a picture of it.</p>
        <Link to={generateLink('Spaghetti pomodoro')} className="btn mt-7 bg-white text-ink">Make spaghetti tonight<ArrowRight size={19} /></Link></Rise>
      <div className="relative h-[26rem] lg:h-[34rem]">
        <img src={shot(SHOTS.forkPasta, 1100)} alt="" loading="lazy" className="fork-lift absolute inset-0 size-full object-contain mix-blend-screen" />
        {innerWidth >= 1024 && <div className="absolute inset-x-[8%] -top-[4%] bottom-[34%] opacity-80 mix-blend-screen [mask-image:radial-gradient(closest-side,#000_45%,transparent)]"><Clip clip={CLIPS.steam} rate={.8} still={false} /></div>}
        <FilmButton className="absolute bottom-0 left-0 max-lg:hidden" />
      </div>
    </div></section>
  );
}
