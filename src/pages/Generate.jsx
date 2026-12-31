import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, SlidersHorizontal } from 'lucide-react';
import { api, useLoad } from '../lib/api.js';
import { generateLink, matches, sized } from '../lib/format.js';
import { produce } from '../../shared/produce.js';
import FoodView from '../components/FoodView.jsx';
import { LogoLoader } from '../components/Logo.jsx';
import RecipeCard from '../components/RecipeCard.jsx';
import { useAccount } from '../components/account/AccountProvider.jsx';
import { UsagePill } from '../components/account/Usage.jsx';
import { FOCUS, PERSONAL, rankOf } from '../../shared/plans.js';
import { Chips, FoodSearch, Notice, PageHead } from '../components/ui.jsx';

const TITLES = { login_required: 'Pull up a chair', limit_reached: 'All cooked up for now', plan_required: 'A little something extra' };

const IDEAS = [['Paneer Tikka', '1567188040759-fb8a883dc6d8'], ['Berry Smoothie', '1553530666-ba11a7da3888'], ['Avocado Egg Toast', '1541519227354-08fa5d50c44d'],
  ['Strawberry', '1464965911861-746a04b4bca6'], ['Orange', '1547514701-42782101795e'], ['Healthy Breakfast', '1490474418585-ba9bad8fd0ea']];
const DIETS = ['', 'Vegetarian', 'Vegan', 'High-protein', 'Gluten-free', 'Dairy-free', 'Pescatarian'];
const TIMES = [[0, 'Any time'], [15, 'Up to 15 min'], [30, 'Up to 30 min'], [60, 'Up to 1 hour']];

const MODES = [['dish', 'A dish or food'], ['ingredients', 'What I have at home']];
const Pick = ({ label, value, onChange, children }) => <label className="font-semibold">{label}<select className="field mt-1.5 font-normal" value={value} onChange={onChange}>{children}</select></label>;

function Options({ value, onChange, rank, onLocked }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="mt-4 max-w-3xl rounded-tile bg-white/65 p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Pick label="Health focus" value={value.focus} onChange={set('focus')}><option value="">No special focus</option>{FOCUS.map((f) => <option key={f}>{f}</option>)}</Pick>
        <Pick label="Diet" value={value.diet} onChange={set('diet')}>{DIETS.map((d) => <option key={d} value={d}>{d || 'Any diet'}</option>)}</Pick>
        <Pick label="Time" value={value.time} onChange={set('time')}>{TIMES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Pick>
        <Pick label="Servings" value={value.servings} onChange={set('servings')}>{[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n}>{n}</option>)}</Pick>
        <label className="font-semibold sm:col-span-2">Leave out<input className="field mt-1.5 font-normal" maxLength={120} placeholder="Nuts, eggs" value={value.avoid} onChange={set('avoid')} /></label>
      </div>
      {['plus', 'pro'].map((plan) => (
        <fieldset key={plan} className="mt-6 border-t-2 border-ink/10 pt-5"><legend className="float-left mb-3 w-full font-bold">{plan === 'plus' ? 'Make it yours, with Plus' : 'Fine-tune it, with Pro'}</legend>
          <div className="clear-both grid gap-4 sm:grid-cols-3">{Object.entries(PERSONAL).filter(([, o]) => o.plan === plan).map(([k, o]) => (rank >= rankOf(plan)
            ? <Pick key={k} label={o.label} value={value[k]} onChange={set(k)}><option value="">Chef’s choice</option>{o.choices.map((c) => <option key={c}>{c}</option>)}</Pick>
            : <div key={k}><span className="font-semibold">{o.label}</span><button type="button" onClick={() => onLocked(plan)} className="field mt-1.5 flex items-center justify-between text-left text-soft">Chef’s choice<Lock size={17} aria-label={`Part of ${plan}`} /></button></div>))}</div></fieldset>))}
    </div>
  );
}

/** Shown when the AI cannot answer: anything useful we already have for the search. */
function FromLibrary({ query }) {
  const { data } = useLoad(api.recipes);
  const found = (data ?? []).filter((r) => matches(`${r.name} ${r.tagline} ${r.cuisine} ${r.diets.join(' ')}`, query)).slice(0, 6);
  const fresh = produce.find((p) => p.name.toLowerCase() === query.toLowerCase().trim() || matches(p.name, query));
  if (!found.length && !fresh) return null;
  return (
    <div className="wrap mt-16">
      <h2 className="title-lg mb-8">Already in our kitchen</h2>
      {fresh && <Link to={`/produce?open=${encodeURIComponent(fresh.name)}`} className="btn btn-main mb-8">See nutrition and tips for {fresh.name.toLowerCase()}</Link>}
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{found.map((r) => <RecipeCard key={r.slug} recipe={r} />)}</div>
    </div>
  );
}

const DEFAULTS = { mode: 'dish', focus: '', diet: '', time: '0', servings: '4', avoid: '', ...Object.fromEntries(Object.keys(PERSONAL).map((k) => [k, ''])) };
/** From the address, then the person's taste profile, then the usual defaults. */
const readOptions = (p, me) => Object.fromEntries(Object.entries({ ...DEFAULTS, ...(me && { diet: me.diet, avoid: me.avoid }) }).map(([k, v]) => [k, p.get(k) ?? v]));

export default function Generate() {
  const [params, setParams] = useSearchParams(), navigate = useNavigate(), key = params.toString();
  const query = params.get('q')?.trim() ?? '';
  const { ready, me, openGate } = useAccount(), rank = me?.usage.rank ?? 0;
  const [options, setOptions] = useState(() => readOptions(params, me));
  const [open, setOpen] = useState(() => [...params.keys()].some((k) => !['q', 'mode', 'c'].includes(k)));
  const [state, setState] = useState({ phase: 'idle' });
  const [round, setRound] = useState(0);
  const view = useRef(state); view.current = state;

  useEffect(() => {
    if (!ready) return;
    setOptions(readOptions(params, me));
    if (query.length < 2) return setState({ phase: 'idle' });
    const abort = new AbortController(), { time, servings, ...o } = readOptions(params, me);
    setState({ phase: 'waiting' });
    window.scrollTo(0, 0);
    (async () => {
      try {
        const result = await api.food({ ...o, query: query.slice(0, 160), collection: params.get('c') ?? '', servings: Number(servings) || 4, maxMinutes: Number(time) || 0 },
          { signal: abort.signal, onPartial: (food) => food.kind !== 'not_food' && food.name && setState({ phase: 'writing', food }) });
        if (result.notFood) return setState({ phase: 'notFood', message: result.notFood });
        const recipe = await api.recipe(result.slug);
        if (!abort.signal.aborted) navigate(`/recipe/${recipe.slug}`, { replace: true, state: { recipe, keepScroll: view.current.phase === 'writing' } });
      } catch (error) { if (!abort.signal.aborted) setState({ phase: 'error', error }); }
    })();
    return () => abort.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, round, ready, me?.id]);

  if (state.phase === 'waiting' || !ready) return <div className="pt-28"><LogoLoader label={query ? `Buzo is thinking about ${query}` : 'One moment'} /></div>;
  if (state.phase === 'writing') return <FoodView writing food={state.food} actions={<p role="status" className="font-bold">Buzo is still writing. New parts appear below.</p>} />;

  const run = (q) => {
    const next = { q };
    for (const k in options) if (String(options[k]).trim() !== readOptions(new URLSearchParams(), me)[k]) next[k] = String(options[k]).trim();
    if (new URLSearchParams(next).toString() === key) setRound((n) => n + 1); else setParams(next);
  };
  const { error } = state;
  return (
    <>
      <PageHead photo="1490474418585-ba9bad8fd0ea" title="Ask for anything edible" text="A dish you love, one lonely vegetable, or just a mood. Buzo writes a complete recipe with nutrition and swaps.">
        <Chips label="Start from" options={MODES} value={options.mode} onChange={(mode) => setOptions({ ...options, mode })} />
        <div className="mt-3 max-w-3xl"><FoodSearch big initial={query} onSearch={run} maxLength={160} placeholder={options.mode === 'dish' ? undefined : 'Eggs, rice, spinach'} /></div>
        <div className="mt-4 flex flex-wrap items-center gap-3"><button className="btn bg-white/65" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={19} />Personalise</button><UsagePill /></div>
        {me && (me.diet || me.avoid) && <p className="mt-3 text-[15px]">Using your taste profile{me.diet && `: ${me.diet}`}{me.avoid && `${me.diet ? ', ' : ': '}without ${me.avoid}`}. <Link to="/account" className="font-bold underline">Change</Link></p>}
        {open && <Options value={options} onChange={setOptions} rank={rank} onLocked={(plan) => openGate({ code: 'plan_required', plan, message: `These options are part of Funpies ${plan === 'pro' ? 'Pro' : 'Plus'}.` })} />}
      </PageHead>
      <section className="band">
        {state.phase === 'notFood' && <div className="px-4"><Notice title="That’s not on the menu">{state.message}</Notice></div>}
        {state.phase === 'error' && (error.code === 'ai_not_configured'
          ? <><div className="px-4"><Notice title="Buzo is not connected yet" action={<><button className="btn btn-main" onClick={() => setRound((n) => n + 1)}>Try again</button><Link className="btn btn-soft" to="/recipes">Browse recipes</Link></>}>We could not write a new recipe for “{query}”. If you run this site, add your AI key to the .env file and restart it. The README has the steps.</Notice></div><FromLibrary query={query} /></>
          : <><div className="px-4"><Notice title={TITLES[error.code] ?? 'That didn’t work'} action={error.code === 'login_required' ? <Link className="btn btn-main" to="/login?mode=signup" state={{ next: `/generate?${key}` }}>Create free account</Link> : ['limit_reached', 'plan_required'].includes(error.code) ? <Link className="btn btn-main" to="/pricing">See plans</Link> : <button className="btn btn-main" onClick={() => setRound((n) => n + 1)}>Try again</button>}>{error.message}</Notice></div><FromLibrary query={query} /></>)}
        {state.phase === 'idle' && (
          <div className="wrap"><h2 className="title-lg mb-8">Need a starting point?</h2>
            <ul className="grid grid-cols-2 gap-5 md:grid-cols-3">{IDEAS.map(([name, id], i) => (
              <li key={name} className={i % 2 ? 'md:translate-y-8' : ''}><Link to={generateLink(name)} className="group block text-center">
                <span className="block aspect-square overflow-hidden rounded-full ring-8 ring-white transition-transform duration-700 ease-soft group-hover:rotate-12"><img src={sized(`https://images.unsplash.com/photo-${id}`, 520)} alt="" loading="lazy" className="size-full scale-110 object-cover" /></span>
                <span className="title-md mt-5 block font-display group-hover:text-leaf">{name}</span></Link></li>))}
            </ul><div className="h-8" /></div>
        )}
      </section>
    </>
  );
}
