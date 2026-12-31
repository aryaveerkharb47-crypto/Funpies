import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Minus, Plus } from 'lucide-react';
import { amount, generateLink, isRtl, minutes } from '../lib/format.js';
import { Bars, MacroDonut } from './charts.jsx';
import { Photo, Rise } from './ui.jsx';

/**
 * Shows one food page. It also accepts an unfinished object, so AI answers can
 * appear piece by piece while they are being written.
 */
export default function FoodView({ food: f, photo, actions, writing = false }) {
  const [servings, setServings] = useState(null), [ticked, setTicked] = useState({}), [done, setDone] = useState({});
  const base = f.servings || 1, now = servings ?? base;
  const list = (k) => (f[k] ?? []).filter(Boolean);
  const flip = (set) => (i) => set((s) => ({ ...s, [i]: !s[i] }));
  const n = f.nutrition;
  const facts = [
    f.prepMinutes != null && ['Prep', minutes(f.prepMinutes)],
    f.cookMinutes != null && ['Cook', f.cookMinutes ? minutes(f.cookMinutes) : 'None'],
    f.difficulty && ['Level', f.difficulty], f.cuisine && ['Cuisine', f.cuisine],
  ].filter(Boolean);
  const isRecipe = f.kind === 'dish' || !f.kind;

  return (
    <article aria-busy={writing} dir={isRtl(f.summary) ? 'rtl' : undefined}>
      <header className="bg-butter pt-28 sm:pt-32">
        <div className="wrap grid items-end gap-8 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <div className="pb-4 lg:pb-14">
            <h1 className="title-xl">{f.name || 'Writing your recipe'}</h1>
            {f.tagline && <p className="mt-4 text-xl font-semibold">{f.tagline}</p>}
            {f.summary && <p className="mt-3 max-w-xl text-lg">{f.summary}</p>}
            {facts.length > 0 && <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">{facts.map(([k, v]) => <div key={k}><dt className="text-[15px]">{k}</dt><dd className="font-display text-xl">{v}</dd></div>)}</dl>}
            {list('diets').length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{list('diets').map((d) => <li key={d} className="rounded-full bg-white/70 px-3.5 py-1 text-[15px] font-bold">{d}</li>)}</ul>}
            <div className="no-print mt-7 flex flex-wrap gap-2.5">{actions}</div>
          </div>
          <figure className="relative">
            <motion.div initial={{ clipPath: 'inset(100% 0 0 0 round 28px 28px 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0 round 28px 28px 0 0)' }} transition={{ duration: 1.100, ease: [.22, 1, .36, 1] }}>
              {writing ? <div className="grid aspect-[5/4] place-items-center bg-mint"><Photo className="size-2/3 animate-[spin_9s_linear_infinite]" /></div>
                : <Photo src={photo?.url} alt={f.name} width={1200} eager className="aspect-[5/4] w-full" />}
            </motion.div>
            {photo?.link && photo.credit && <figcaption className="absolute right-3 bottom-3 max-w-[85%] truncate rounded-full bg-white/90 px-3 py-0.5 text-[13px]"><a href={photo.link} target="_blank" rel="noreferrer">Photo: {photo.credit}</a></figcaption>}
          </figure>
        </div>
      </header>

      {list('ingredients').length > 0 && (
        <section className="band"><div className="wrap grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h2 className="title-lg">Ingredients</h2>
              <div className="flex items-center gap-1 rounded-full bg-white p-1" role="group" aria-label="Number of servings">
                <button aria-label="Fewer servings" disabled={now <= 1} onClick={() => setServings(now - 1)} className="grid size-11 place-items-center rounded-full hover:bg-mint"><Minus size={18} /></button>
                <span aria-live="polite" className="min-w-24 text-center font-bold tabular-nums">{now} {now === 1 ? 'serving' : 'servings'}</span>
                <button aria-label="More servings" disabled={now >= 24} onClick={() => setServings(now + 1)} className="grid size-11 place-items-center rounded-full hover:bg-mint"><Plus size={18} /></button>
              </div>
            </div>
            {!isRecipe && <p className="mb-4 text-soft">For a simple recipe with {f.kind === 'ideas' ? 'this theme' : (f.name ?? '').toLowerCase()}.</p>}
            <ul>{list('ingredients').map((g, i) => (
              <li key={i} className="border-b border-ink/12">
                <label className={`flex min-h-12 cursor-pointer items-center gap-3 py-2 ${ticked[i] ? 'text-soft line-through' : ''}`}>
                  <input type="checkbox" className="size-5 shrink-0 accent-leaf" checked={!!ticked[i]} onChange={() => flip(setTicked)(i)} />
                  <span><b className="tabular-nums">{amount(g.quantity == null ? null : (g.quantity * now) / base)} {g.unit}</b> {g.item}{g.note && <span className="text-soft">, {g.note}</span>}</span>
                </label>
              </li>))}
            </ul>
            {list('allergens').length > 0 && <p className="mt-6 rounded-2xl bg-peach/60 p-4"><b>Contains:</b> {list('allergens').join(', ')}. Always check labels if you have an allergy.</p>}
          </div>
          <div>
            <h2 className="title-lg mb-6">Method</h2>
            <ol className="grid gap-3">{list('steps').map((s, i) => (
              <li key={i}><button onClick={() => flip(setDone)(i)} aria-pressed={!!done[i]} className={`flex w-full gap-5 rounded-tile p-5 text-left transition-colors duration-300 sm:p-6 ${done[i] ? 'bg-mint' : 'bg-white hover:bg-mint/40'}`}>
                <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-full font-display text-xl ${done[i] ? 'bg-leaf text-white' : 'bg-butter'}`}>{done[i] ? <Check size={22} /> : i + 1}</span>
                <span className="min-w-0 flex-1"><span className="flex flex-wrap items-baseline justify-between gap-x-3"><b className="text-lg">{s.title}</b>{s.minutes > 0 && <span className="text-[15px] font-semibold text-leaf">{minutes(s.minutes)}</span>}</span><span className="mt-1 block">{s.detail}</span></span>
              </button></li>))}
            </ol>
            {list('tips').length > 0 && <div className="mt-8"><h3 className="title-md mb-3">Good to know</h3><ul className="list-disc space-y-1.5 pl-5">{list('tips').map((t) => <li key={t}>{t}</li>)}</ul></div>}
          </div>
        </div></section>
      )}

      {n?.fat != null && (
        <section className="bg-mint band"><div className="wrap">
          <h2 className="title-lg">Nutrition</h2><p className="mt-2 mb-9 text-lg">Estimated {n.basis ?? 'per serving'}. Daily values are for adults.</p>
          <div className="grid gap-5 lg:grid-cols-2">
            <Rise className="tile p-6 sm:p-8"><h3 className="title-md mb-6">Where the energy comes from</h3><MacroDonut nutrition={n} />
              <dl className="mt-7 grid grid-cols-3 gap-3 text-center">{[['Fibre', n.fiber, 'g'], ['Sugar', n.sugar, 'g'], ['Sodium', n.sodiumMg, 'mg']].map(([k, v, u]) => <div key={k} className="rounded-2xl bg-cream py-3"><dt className="text-[15px]">{k}</dt><dd className="font-display text-xl">{v ?? '–'} {u}</dd></div>)}</dl></Rise>
            <Rise delay={.08} className="tile p-6 sm:p-8"><h3 className="title-md mb-6">Vitamins and minerals</h3>
              <Bars max={100} rows={list('micronutrients').filter((m) => m.dailyValue != null).map((m) => ({ label: m.name, value: m.dailyValue, text: `${m.dailyValue}%`, note: m.amount, colour: '#0f7a45' }))} />
              <p className="mt-5 text-[15px] text-soft">Percent of an adult’s daily value. Bars stop at 100%.</p></Rise>
          </div>
        </div></section>
      )}

      {list('benefits').length > 0 && (
        <section className="band"><div className="wrap grid gap-12 lg:grid-cols-[7fr_5fr] lg:gap-20">
          <div><h2 className="title-lg mb-8">Why it’s worth eating</h2>
            <dl className="grid gap-7">{list('benefits').map((b, i) => <Rise key={i} delay={i * .06}><dt className="title-md font-display text-leaf">{b.title}</dt><dd className="mt-1.5 text-lg">{b.detail}</dd></Rise>)}</dl>
            {f.storage && <div className="mt-9 rounded-tile bg-white p-6"><h3 className="title-md mb-2">Choosing and storing</h3><p>{f.storage}</p></div>}
          </div>
          {list('uses').length > 0 && <div><h2 className="title-lg mb-8">Ways to use it</h2><ul>{list('uses').map((u) => <li key={u} className="border-b border-ink/12 py-3 text-lg">{u}</li>)}</ul></div>}
        </div></section>
      )}

      {list('alternatives').length > 0 && (
        <section className="bg-butter band"><div className="wrap">
          <h2 className="title-lg mb-8">Easy swaps</h2>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{list('alternatives').map((a, i) => (
            <li key={i} className="tile p-6"><p className="text-soft">{a.ingredient}</p><p className="title-md mt-1 flex items-center gap-2 font-display"><ArrowRight size={22} className="shrink-0 text-leaf" aria-label="swap for" />{a.swap}</p><p className="mt-2">{a.note}</p></li>))}
          </ul>
        </div></section>
      )}

      {list('related').length > 0 && (
        <section className="band"><div className="wrap">
          <h2 className="title-lg mb-6">{f.kind === 'ideas' ? 'More ideas to try' : 'You might also like'}</h2>
          <ul>{list('related').filter((r) => r.name).map((r) => (
            <li key={r.name} className="border-b-2 border-ink/12"><Link to={generateLink(r.name)} className="group flex flex-wrap items-baseline gap-x-5 py-4 hover:text-leaf">
              <span className="title-md font-display">{r.name}</span><span className="flex-1 text-soft">{r.why}</span><ArrowRight size={22} className="self-center transition-transform duration-500 group-hover:translate-x-2" aria-hidden="true" /></Link></li>))}
          </ul>
        </div></section>
      )}
    </article>
  );
}
