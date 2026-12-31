import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Copy, Lock, RefreshCw, Shuffle, Sparkles, Trash2 } from 'lucide-react';
import { diets } from '../../shared/diets.js';
import { examplePlan, mealsFor, SLOTS } from '../../shared/meals.js';
import { api, useLoad } from '../lib/api.js';
import { useAccount } from '../components/account/AccountProvider.jsx';
import { UsagePill } from '../components/account/Usage.jsx';
import { ago, generateLink } from '../lib/format.js';
import { Bars, SERIES } from '../components/charts.jsx';
import Logo from '../components/Logo.jsx';
import { Chips, PageHead } from '../components/ui.jsx';

const AGES = [['adult', 'Adults'], ['teen', 'Teenagers'], ['child', 'Children'], ['older', 'Over 65']];

function Plan({ plan, writing, onSwap }) {
  const [day, setDay] = useState(0), [copied, setCopied] = useState(false);
  const days = (plan.days ?? []).filter((d) => d?.label), today = days[Math.min(day, days.length - 1)];
  if (!today) return null;
  // Energy figures are left out for young people on purpose.
  const showEnergy = !['teen', 'child'].includes(plan.request?.age);
  const slots = SLOTS.filter((s) => today[s]?.name), sum = (k) => slots.reduce((n, s) => n + (today[s][k] ?? 0), 0);
  const shopping = (plan.shopping ?? []).filter((s) => s?.items?.length);
  const copy = async () => {
    await navigator.clipboard.writeText(shopping.map((s) => `${s.section}\n${s.items.map((i) => `- ${i}`).join('\n')}`).join('\n\n')).catch(() => {});
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div>
      {days.length > 1 && <div role="group" aria-label="Day" className="no-bar -mx-[18px] mb-6 flex gap-2 overflow-x-auto px-[18px]">{days.map((d, i) => <button key={d.label} className="chip" aria-pressed={d === today} onClick={() => setDay(i)}>{d.label}</button>)}</div>}
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <ul className="grid gap-4 sm:grid-cols-2">{slots.map((s) => (
          <li key={s} className="tile flex min-h-52 flex-col p-6">
            <div className="flex items-center justify-between"><p className="font-bold text-leaf capitalize">{s}</p>{onSwap && <button onClick={() => onSwap(days.indexOf(today), s)} className="grid size-11 place-items-center rounded-full hover:bg-mint" aria-label={`Swap this ${s}`} title="Swap this meal"><RefreshCw size={18} /></button>}</div>
            <AnimatePresence mode="wait" initial={false}><motion.div key={today.label + today[s].name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .22 }} className="flex flex-1 flex-col">
              <h3 className="title-md">{today[s].name}</h3><p className="mt-1.5 text-soft">{today[s].description}</p>
              <p className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-[15px]">{showEnergy && today[s].kcal ? <span className="tabular-nums">{today[s].kcal} kcal, {today[s].protein} g protein</span> : <span />}<Link className="font-bold text-leaf underline" to={generateLink(today[s].name)}>Get recipe</Link></p>
            </motion.div></AnimatePresence>
          </li>))}
        </ul>
        <aside className="tile h-fit p-6">
          {showEnergy ? <><h3 className="title-md mb-1">{today.label} at a glance</h3><p className="mb-5 text-soft">About {sum('kcal').toLocaleString('en')} kcal and {sum('protein')} g protein per person. Needs vary, so adjust portions to your appetite.</p>
            <Bars rows={slots.map((s) => ({ label: s[0].toUpperCase() + s.slice(1), value: today[s].kcal ?? 0, text: `${today[s].kcal ?? 0} kcal`, colour: SERIES[0] }))} /></>
            : <><h3 className="title-md mb-2">Built for growing</h3><p>Offer regular meals and let appetite decide the amount. Young people need plenty of energy, calcium and iron, so we leave calorie counts out.</p></>}
          {plan.caution && <div className="mt-6 rounded-2xl bg-peach/60 p-4"><b>Worth knowing</b><p className="mt-1">{plan.caution}</p></div>}
        </aside>
      </div>
      {shopping.length > 0 && <div className="mt-5 rounded-tile bg-mint p-6 sm:p-8"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h3 className="title-lg">Shopping list</h3><button className="btn btn-soft" disabled={writing} onClick={copy}><Copy size={18} />{copied ? 'Copied' : 'Copy list'}</button></div>
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">{shopping.map((s) => <div key={s.section}><h4 className="mb-1.5 font-bold">{s.section}</h4><ul className="space-y-1">{s.items.map((i) => <li key={i}>{i}</li>)}</ul></div>)}</div></div>}
      {plan.tips?.length > 0 && <ul className="mt-6 list-disc space-y-1.5 pl-5 text-lg">{plan.tips.map((t) => <li key={t}>{t}</li>)}</ul>}
    </div>
  );
}

export default function Planner() {
  const [params] = useSearchParams(), asked = params.get('diet') ?? 'balanced';
  const known = diets.find((d) => d.slug === asked);
  const [diet, setDiet] = useState(known?.slug ?? 'custom'), [custom, setCustom] = useState(known ? '' : asked.slice(0, 40));
  const [days, setDays] = useState(7), [age, setAge] = useState('adult'), [people, setPeople] = useState(2), [avoid, setAvoid] = useState('');
  const { me, auth, openGate } = useAccount(), locked = days === 7 && !!auth && (me?.usage.rank ?? 0) < 2;
  useEffect(() => { if (me?.avoid) setAvoid((now) => now || me.avoid); }, [me?.avoid]);
  const chosen = diets.find((d) => d.slug === diet);
  const request = { diet: chosen?.name ?? custom.trim(), days, people, age, avoid: avoid.trim() };
  const [plan, setPlan] = useState(() => (known ? { ...examplePlan(known, 7), request } : null));
  const [phase, setPhase] = useState('idle'), [note, setNote] = useState('');
  const [seed, setSeed] = useState(0);
  const saved = useLoad(api.plans);
  const abort = useRef(), result = useRef();
  useEffect(() => () => abort.current?.abort(), []);
  const show = () => result.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const example = () => {
    abort.current?.abort(); setPhase('idle'); setNote('');
    setPlan({ ...examplePlan(chosen, days, seed + 1), request }); setSeed(seed + 1); show();
  };
  const ask = async () => {
    if (locked && me) return openGate({ code: 'plan_required', plan: 'pro', message: 'Weekly AI meal plans are part of Funpies Pro. One-day plans and all examples are free.' });
    if (request.diet.length < 2) return setNote('Please type the diet you would like.');
    abort.current?.abort();
    const ctrl = (abort.current = new AbortController());
    setPhase('writing'); setNote(''); setPlan(null); show();
    try {
      const { plan: done } = await api.plan(request, { signal: ctrl.signal, onPartial: (p) => setPlan({ ...p, request, source: 'ai' }) });
      setPlan(done); setPhase('idle'); saved.setData([{ ...done, createdAt: Date.now() }, ...(saved.data ?? [])]);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setPhase('idle');
      const fallback = chosen && !request.avoid;
      setPlan(fallback ? { ...examplePlan(chosen, days, seed), request } : null);
      setNote(`${err.message}${fallback ? ' Here is an example plan from our kitchen instead.' : ''}`);
    }
  };
  const swap = (day, slot) => setPlan((p) => {
    const pool = mealsFor(slot, diets.find((d) => d.name === p.request.diet)?.tag ?? ''), at = pool.findIndex((m) => m.name === p.days[day][slot].name);
    return { ...p, id: undefined, days: p.days.map((d, i) => (i === day ? { ...d, [slot]: pool[(at + 1) % pool.length] } : d)) };
  });
  const keep = async () => {
    try { const done = await api.savePlan(plan); setPlan(done); saved.setData([{ ...done, createdAt: Date.now() }, ...(saved.data ?? [])]); setNote(''); } catch (err) { setNote(err.message); }
  };
  const remove = async (id) => { try { await api.removePlan(id); saved.setData(saved.data.filter((p) => p.id !== id)); if (plan?.id === id) setPlan({ ...plan, id: undefined }); } catch (err) { setNote(err.message); } };
  const options = useMemo(() => [...diets.map((d) => [d.slug, d.name]), ['custom', 'Something else']], []);

  return (
    <>
      <PageHead photo="1623428187969-5da2dcea5ebf" title="Plan the week, enjoy the food" text="Choose how you like to eat. Start from an example, or ask Buzo for a plan with a shopping list.">
        <div className="grid gap-6 rounded-tile bg-white/60 p-5 sm:p-7">
          <fieldset><legend className="mb-2 font-bold">Way of eating</legend><Chips label="Way of eating" options={options} value={diet} onChange={setDiet} />
            {diet === 'custom' && <input className="field mt-3 max-w-sm" maxLength={40} aria-label="Type a diet" placeholder="Such as low-FODMAP or Jain" value={custom} onChange={(e) => setCustom(e.target.value)} />}</fieldset>
          <div className="flex flex-wrap gap-x-10 gap-y-5">
            <fieldset><legend className="mb-2 font-bold">Length</legend><Chips label="Length" options={[[1, 'One day'], [7, 'One week']]} value={days} onChange={setDays} /></fieldset>
            <fieldset><legend className="mb-2 font-bold">Who is it for?</legend><Chips label="Who is it for?" options={AGES} value={age} onChange={setAge} /></fieldset>
          </div>
          <div className="grid gap-4 sm:grid-cols-[130px_minmax(0,340px)]">
            <label className="font-bold">People<select className="field mt-1.5" value={people} onChange={(e) => setPeople(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="font-bold">Foods to avoid<input className="field mt-1.5" maxLength={120} placeholder="Peanuts, shellfish" value={avoid} onChange={(e) => setAvoid(e.target.value)} /></label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn btn-main" onClick={ask} disabled={phase === 'writing'}><Sparkles size={19} />{phase === 'writing' ? 'Writing your plan' : 'Create with Buzo'}{locked && <Lock size={16} aria-label="Part of Pro" />}</button>
            <button className="btn btn-soft" onClick={example} disabled={!chosen || !!avoid.trim()}><Shuffle size={19} />Show an example</button>
            <UsagePill />
            {avoid.trim() && <p className="text-[15px]">Examples cannot leave out specific foods. Ask Buzo for those.</p>}
          </div>
        </div>
      </PageHead>
      <section ref={result} className="scroll-mt-24 pt-14 pb-24"><div className="wrap">
        {note && <p role="alert" className="mb-6 rounded-2xl bg-peach p-4 font-semibold">{note}</p>}
        {phase === 'writing' && <p role="status" className="mb-6 flex items-center gap-4 text-lg font-semibold"><Logo spin decorative className="w-28" />Buzo is planning your meals</p>}
        {plan?.days?.length > 0 && <>
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div className="max-w-2xl"><h2 className="title-lg">{plan.title}</h2><p className="mt-2 text-lg">{plan.summary}{plan.source === 'kitchen' && ' This is an example from our kitchen library.'}</p></div>
            {plan.source === 'kitchen' && <button className="btn btn-main" onClick={keep} disabled={!!plan.id}><Bookmark size={19} fill={plan.id ? 'currentColor' : 'none'} />{plan.id ? 'Saved' : 'Save plan'}</button>}</div>
          <Plan key={plan.title} plan={plan} writing={phase === 'writing'} onSwap={plan.source === 'kitchen' ? swap : null} />
        </>}
        {saved.data?.length > 0 && <div id="saved-plans" className="mt-20"><h2 className="title-lg mb-5">Your saved plans</h2><ul>{saved.data.map((p) => (
          <li key={p.id} className="flex items-center gap-4 border-b-2 border-ink/12 py-3"><button className="flex-1 text-left hover:text-leaf" onClick={() => { abort.current?.abort(); setPhase('idle'); setNote(''); setPlan(p); show(); }}><b className="title-md font-display font-normal">{p.title}</b><span className="block text-[15px] text-soft">{p.days.length === 1 ? 'One day' : `${p.days.length} days`}, saved {ago(p.createdAt).toLowerCase()}</span></button>
            <button onClick={() => remove(p.id)} aria-label={`Delete ${p.title}`} className="grid size-11 place-items-center rounded-full hover:bg-peach"><Trash2 size={19} /></button></li>))}</ul></div>}
      </div></section>
    </>
  );
}
