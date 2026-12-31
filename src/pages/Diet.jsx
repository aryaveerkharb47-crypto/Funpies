import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, Minus } from 'lucide-react';
import { diets } from '../../shared/diets.js';
import { mealsFor, SLOTS } from '../../shared/meals.js';
import { generateLink } from '../lib/format.js';
import { MacroBar, MacroLegend } from '../components/charts.jsx';
import { Notice, Photo, Rise } from '../components/ui.jsx';

export default function Diet() {
  const { slug } = useParams(), d = diets.find((x) => x.slug === slug);
  useEffect(() => { if (d) document.title = `${d.name} diet | FUNPIES`; }, [d]);
  if (!d) return <div className="px-4 pt-36 pb-20"><Notice title="We do not have that diet yet" action={<Link className="btn btn-main" to="/diets">See all diets</Link>}>Choose one of our guides instead.</Notice></div>;
  const next = diets[(diets.indexOf(d) + 1) % diets.length];
  return (
    <>
      <section className="overflow-hidden pt-32 pb-14 lg:pt-28" style={{ background: d.colour }}><div className="wrap grid items-center gap-10 lg:grid-cols-2">
        <Rise y={24}><h1 className="title-xl">{d.name}</h1><p className="mt-4 text-xl font-semibold">{d.line}</p><p className="mt-3 max-w-xl text-lg">{d.about}</p>
          <Link to={`/planner?diet=${d.slug}`} className="btn btn-main mt-7">Plan {d.name} meals<ArrowRight size={19} /></Link></Rise>
        <Rise className="mx-auto aspect-square w-full max-w-[520px] overflow-hidden rounded-full ring-[14px] ring-cream" initial={{ rotate: -60, opacity: 0 }} whileInView={{ rotate: 0, opacity: 1 }}><Photo src={d.photo} alt={`${d.name} food`} width={1000} eager className="size-full scale-105" /></Rise>
      </div></section>
      <section className="band"><div className="wrap grid gap-10 md:grid-cols-2 lg:gap-20">
        <div><h2 className="title-lg mb-5">Eat plenty of</h2><ul>{d.eat.map((x) => <li key={x} className="flex items-center gap-3 border-b border-ink/12 py-3 text-lg"><Check className="shrink-0 text-leaf" size={22} aria-hidden="true" />{x}</li>)}</ul></div>
        <div><h2 className="title-lg mb-5">Go easy on</h2><ul>{d.limit.map((x) => <li key={x} className="flex items-center gap-3 border-b border-ink/12 py-3 text-lg"><Minus className="shrink-0 text-clay" size={22} aria-hidden="true" />{x}</li>)}</ul></div>
      </div></section>
      <section className="bg-mint band"><div className="wrap">
        <h2 className="title-lg mb-8">What a day can look like</h2>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">{SLOTS.map((s) => (
          <div key={s} className="tile p-6"><h3 className="title-md mb-3 capitalize">{s}</h3><ul>{mealsFor(s, d.tag).slice(0, 4).map((m) => (
            <li key={m.name}><Link to={generateLink(m.name)} className="block border-t border-ink/12 py-3 hover:text-leaf"><b>{m.name}</b><span className="block text-[15px] text-soft">{m.description}</span></Link></li>))}</ul></div>))}
        </div>
      </div></section>
      <section className="band"><div className="wrap grid gap-10 lg:grid-cols-2 lg:gap-20">
        <div><h2 className="title-lg mb-5">The energy mix</h2><MacroBar shares={d.macros} label={d.name} height={46} /><p className="mt-3 mb-4 font-bold tabular-nums">{d.macros[0]}% carbohydrate, {d.macros[1]}% protein, {d.macros[2]}% fat</p><MacroLegend /><p className="mt-4 text-soft">A typical mix, not a target you need to hit.</p></div>
        <div className="grid content-start gap-4"><div className="tile p-6"><h3 className="title-md mb-2">What it’s good for</h3><p>{d.good}</p></div><div className="rounded-tile bg-peach p-6"><h3 className="title-md mb-2">What to watch</h3><p>{d.watch}</p></div></div>
      </div></section>
      <Link to={`/diets/${next.slug}`} className="group block" style={{ background: next.colour }}><span className="wrap flex items-center justify-between gap-6 py-12"><span className="title-lg font-display">Next: {next.name}</span><ArrowRight size={44} className="transition-transform duration-500 group-hover:translate-x-3" aria-hidden="true" /></span></Link>
    </>
  );
}
