import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { diets } from '../../shared/diets.js';
import { matches } from '../lib/format.js';
import { MacroBar, MacroLegend } from '../components/charts.jsx';
import { FilterBox, Notice, PageHead, Photo, Rise } from '../components/ui.jsx';

export default function Diets() {
  const [text, setText] = useState('');
  const shown = diets.filter((d) => matches(`${d.name} ${d.line} ${d.about} ${d.eat.join(' ')}`, text));
  return (
    <>
      <PageHead photo="1511690743698-d9d85f2fbf38" colour="bg-mint" title="Eat your way" text="Nine well-known eating patterns, explained plainly: what you eat, what it is good for and what to watch.">
        <FilterBox value={text} onChange={setText} label="Search diets" placeholder="Search diets, such as fish or beans" />
      </PageHead>
      <section className="band"><div className="wrap">
        <ul className="grid gap-5 lg:grid-cols-2">{shown.map((d, i) => (
          <li key={d.slug}><Rise delay={(i % 2) * .08}><Link to={`/diets/${d.slug}`} className="group grid min-h-60 grid-cols-[1fr_42%] overflow-hidden rounded-tile" style={{ background: d.colour }}>
            <span className="flex flex-col p-6 sm:p-8"><span className="title-lg font-display">{d.name}</span><span className="mt-3 text-lg">{d.line}</span><span className="mt-auto flex items-center gap-2 pt-5 font-bold">Explore<ArrowRight size={20} className="transition-transform duration-500 group-hover:translate-x-2" /></span></span>
            <span className="relative"><span className="absolute top-1/2 left-0 aspect-square h-[118%] -translate-y-1/2 overflow-hidden rounded-full ring-8 ring-cream transition-transform duration-[1.2s] ease-soft group-hover:rotate-[20deg]"><Photo src={d.photo} width={560} className="size-full" /></span></span>
          </Link></Rise></li>))}
        </ul>
        {!shown.length && <Notice title={`We have no guide for “${text}” yet`} action={<Link className="btn btn-main" to={`/planner?diet=${encodeURIComponent(text.trim().slice(0, 40))}`}>Plan meals for {text}</Link>}>The meal planner can still ask Buzo for a plan in that style.</Notice>}
      </div></section>
      <section className="bg-butter band"><div className="wrap">
        <h2 className="title-lg">How the plates compare</h2><p className="mt-3 mb-8 max-w-2xl text-lg">A typical share of daily energy from each source. Real meals vary, and any of these can be eaten well or badly.</p>
        <div className="tile p-6 sm:p-9"><MacroLegend />
          <ul className="mt-7 grid gap-5">{diets.map((d) => (
            <li key={d.slug} className="grid items-center gap-x-6 gap-y-1.5 sm:grid-cols-[150px_1fr_190px]"><Link to={`/diets/${d.slug}`} className="font-bold hover:text-leaf">{d.name}</Link><MacroBar shares={d.macros} label={d.name} /><span className="text-[15px] text-soft tabular-nums">{d.macros[0]}% / {d.macros[1]}% / {d.macros[2]}%</span></li>))}
          </ul></div>
      </div></section>
    </>
  );
}
