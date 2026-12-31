import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, LogOut, ShieldCheck } from 'lucide-react';
import { api, useLoad } from '../lib/api.js';
import { ago, day, rupees } from '../lib/format.js';
import { languages } from '../../shared/languages.js';
import { useAccount } from '../components/account/AccountProvider.jsx';
import SelectedPlan from '../components/account/SelectedPlan.jsx';
import LanguagePicker from '../components/account/LanguagePicker.jsx';
import { UsageRing } from '../components/account/Usage.jsx';
import { resetText } from '../components/account/UpgradeDialog.jsx';
import { LogoLoader } from '../components/Logo.jsx';
import { Modal, Notice, Rise } from '../components/ui.jsx';

const DIETS = ['', 'Vegetarian', 'Vegan', 'High-protein', 'Gluten-free', 'Dairy-free', 'Pescatarian'];
const PAY = { captured: 'Paid', refunded: 'Refunded', failed: 'Failed', authorized: 'Processing', created: 'Started' };
const METHOD = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', emandate: 'Net banking', wallet: 'Wallet' };

/** For people who log in with a code, Google or Apple, this is how they add a password. Also used to change one. */
function Password({ onClose }) {
  const { client } = useAccount();
  const [state, setState] = useState({});
  const save = async (e) => {
    e.preventDefault();
    const { one, two } = Object.fromEntries(new FormData(e.currentTarget));
    if (one !== two) return setState({ error: 'The two passwords are different.' });
    setState({ busy: true });
    const { error } = await client().auth.updateUser({ password: one });
    setState(error ? { error: error.code === 'reauthentication_needed' ? 'For safety, please log out, log in again and then change your password.' : error.message } : { done: true });
  };
  return (
    <Modal title="Set your password" onClose={onClose}>
      <form onSubmit={save} className="grid gap-4 p-7"><h3 className="title-md pr-12">Set your password</h3>
        {[['one', 'New password'], ['two', 'Repeat it']].map(([n, l]) => <label key={n} className="font-semibold">{l}<input name={n} type="password" minLength={8} required autoComplete="new-password" className="field mt-1.5 font-normal" /></label>)}
        {state.error && <p role="alert" className="font-semibold text-clay">{state.error}</p>}
        {state.done && <p role="status" className="rounded-2xl bg-mint p-3 font-semibold">Your password is saved.</p>}
        <button className="btn btn-main" disabled={state.busy}>Save password</button></form>
    </Modal>
  );
}

/* Phone accounts arrive without a name, and Apple's hidden addresses start with random letters. */
const unnamed = (me) => !me.name || (/@privaterelay\.appleid\.com$/i.test(me.email ?? '') && me.name === me.email.split('@')[0].slice(0, 40));

function AskName() {
  const { me, setMe } = useAccount(), key = `fp-noname-${me.id}`;
  const [hidden, setHidden] = useState(() => !!localStorage.getItem(key)), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  if (hidden || !unnamed(me)) return null;
  const save = async (e) => {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get('name').trim();
    if (!name) return setError('Please type a name, or choose Not now.');
    setBusy(true); setError('');
    try { setMe(await api.updateMe({ name })); } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <form onSubmit={save} className="tile mb-4 p-6"><label htmlFor="ask-name" className="title-md block">What should we call you?</label>
      <div className="mt-4 flex flex-wrap gap-3"><input id="ask-name" name="name" maxLength={40} autoComplete="name" placeholder="Your name" className="field min-w-0 flex-[1_1_14rem]" /><button className="btn btn-main" disabled={busy}>Save</button><button type="button" className="btn bg-mist" onClick={() => { localStorage.setItem(key, '1'); setHidden(true); }}>Not now</button></div>
      {error && <p role="alert" className="mt-3 font-semibold text-clay">{error}</p>}</form>
  );
}

function Profile() {
  const { me, setMe, email, language, setLanguage } = useAccount();
  const [form, setForm] = useState({ name: me.name, diet: me.diet, avoid: me.avoid }), [state, setState] = useState(''), [picking, setPicking] = useState(false), [securing, setSecuring] = useState(false);
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setState(''); };
  const save = async (e) => { e.preventDefault(); try { setMe(await api.updateMe(form)); setState('Saved'); } catch (err) { setState(err.message); } };
  return (
    <>
    <form onSubmit={save} className="tile grid content-start gap-4 p-6 sm:p-8"><h2 className="title-md">Your taste profile</h2><p className="-mt-2 text-soft">Buzo uses this for every new recipe.</p>
      <label className="font-semibold">Name<input className="field mt-1.5 font-normal" required maxLength={40} value={form.name} onChange={set('name')} /></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="font-semibold">Diet<select className="field mt-1.5 font-normal" value={form.diet} onChange={set('diet')}>{DIETS.map((d) => <option key={d} value={d}>{d || 'No preference'}</option>)}</select></label>
        <label className="font-semibold">Always leave out<input className="field mt-1.5 font-normal" maxLength={120} placeholder="Peanuts, shellfish" value={form.avoid} onChange={set('avoid')} /></label></div>
      <div className="flex flex-wrap items-center gap-3"><button className="btn btn-main">Save</button><button type="button" className="btn bg-mist" onClick={() => setPicking(true)}>Language: {languages.find((l) => l.code === language)?.native}</button><span role="status" className="font-semibold text-leaf">{state}</span></div>
      {(email || me.phone) && <p className="text-[15px] text-soft">Logged in as {email || `+${me.phone}`}. <button type="button" className="min-h-11 font-bold text-leaf underline" onClick={() => setSecuring(true)}>Set or change password</button></p>}
      {picking && <Modal title="Choose your language" onClose={() => setPicking(false)}><div className="p-6"><h3 className="title-md mb-4 pr-12">Choose your language</h3><LanguagePicker value={language} onChange={setLanguage} className="h-80" /></div></Modal>}
    </form>
    {securing && <Password onClose={() => setSecuring(false)} />}
    </>
  );
}

function PlanCard() {
  const { me, setMe } = useAccount(), s = me.subscription, u = me.usage;
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const paid = u.rank > 0;
  const cancel = async () => { setBusy(true); setError(''); try { setMe(await api.cancelPlan()); setAsking(false); } catch (err) { setError(err.message); } setBusy(false); };
  return (
    <div className="flex flex-col rounded-tile bg-butter p-6 sm:p-8"><h2 className="title-md">{u.planName}</h2>
      <SelectedPlan className="mt-3 bg-white/70!" />
      <p className="mt-3">{!paid ? 'Free, for as long as you like.' : s?.cancelling ? `Ends on ${day(s.paidUntil)}. It will not renew.` : `Renews on ${day(s.paidUntil)}.`}</p>
      {s?.status === 'pending' && !s.cancelling && <p role="alert" className="mt-3 rounded-2xl bg-white/70 p-3 font-semibold">Your last renewal did not go through. Razorpay will try again, or you can approve it in your payment app.</p>}
      {!paid && s && <p className="mt-3 rounded-2xl bg-white/70 p-3">Your last paid plan ended on {day(s.paidUntil)}.</p>}
      <div className="mt-auto flex flex-wrap gap-3 pt-7">{u.rank < 2 && <Link to="/pricing" className="btn btn-main">Upgrade<ArrowRight size={19} /></Link>}{paid && !s?.cancelling && <button className="btn btn-soft" onClick={() => setAsking(true)}>Cancel plan</button>}</div>
      {asking && <Modal title="Cancel your plan?" onClose={() => setAsking(false)}><div className="p-8"><h3 className="title-md pr-10">Cancel {u.planName}?</h3><p className="mt-3">You keep it until {day(s.paidUntil)}. After that you move to Free, and nothing more is charged.</p>{error && <p role="alert" className="mt-3 font-semibold text-clay">{error}</p>}<div className="mt-6 flex flex-wrap gap-3"><button className="btn bg-clay text-white" disabled={busy} onClick={cancel}>{busy ? 'Cancelling' : 'Yes, cancel'}</button><button className="btn btn-soft" onClick={() => setAsking(false)}>Keep my plan</button></div></div></Modal>}
    </div>
  );
}

function History() {
  const { data, error, retry } = useLoad(api.history);
  if (error) return <p>{error.message} <button className="font-bold underline" onClick={retry}>Try again</button></p>;
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <section><h2 className="title-lg mb-5">Generation history</h2>{data && !data.generations.length && <p className="tile p-6">Nothing yet. <Link to="/generate" className="font-bold text-leaf underline">Create your first recipe</Link>.</p>}
        <ul>{data?.generations.map((g) => <li key={g.id} className="flex items-center gap-4 border-b border-ink/12 py-3"><div className="min-w-0 flex-1">{g.slug ? <Link to={`/recipe/${g.slug}`} className="font-bold hover:text-leaf">{g.title}</Link> : g.kind === 'meal_plan' && g.status === 'succeeded' ? <Link to="/planner#saved-plans" className="font-bold hover:text-leaf">{g.title}</Link> : <b>{g.query}</b>}<p className="text-[15px] text-soft">{g.kind === 'meal_plan' ? 'Meal plan' : 'Recipe'}, {ago(new Date(g.createdAt)).toLowerCase()}</p></div>{g.status !== 'succeeded' && <span className="text-[15px] font-semibold">{g.status === 'running' ? 'Cooking now' : 'Not finished, returned'}</span>}</li>)}</ul></section>
      <section><h2 className="title-lg mb-5">Payment history</h2>{data && !data.payments.length && <p className="tile p-6">No payments. You are on the house.</p>}
        <ul>{data?.payments.map((p) => <li key={p.id} className="flex items-center gap-4 border-b border-ink/12 py-3"><div className="min-w-0 flex-1"><b>{rupees(p.amount)}</b> {p.plan && <span className="capitalize">for {p.plan}</span>}<p className="truncate text-[15px] text-soft">{day(p.paidAt)}, {METHOD[p.method] ?? 'Razorpay'}, {p.id}</p></div><span className={`font-semibold ${p.status === 'failed' ? 'text-clay' : 'text-leaf'}`}>{PAY[p.status]}</span></li>)}</ul></section>
    </div>
  );
}

export default function Account() {
  const { ready, signedIn, me, meError, refresh, signOut } = useAccount(), { state } = useLocation();
  if (!ready) return <div className="pt-28"><LogoLoader label="Opening your dashboard" /></div>;
  if (!signedIn) return <Navigate to="/login" state={{ next: '/account' }} replace />;
  if (!me) return <div className="px-4 pt-36 pb-24"><Notice title="Your dashboard did not load" action={<><button className="btn btn-main" onClick={refresh}>Try again</button><button className="btn btn-soft" onClick={signOut}>Log out</button></>}>{meError?.message}</Notice></div>;
  const u = me.usage;
  return (
    <>
      <section className="bg-mist pt-32 pb-14 sm:pt-36"><div className="wrap">
        {state?.note && <p role="status" className="mb-6 rounded-2xl bg-mint p-4 font-semibold">{state.note}</p>}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h1 className="title-xl">Hello, {unnamed(me) ? 'chef' : me.name}</h1><div className="flex flex-wrap gap-2">{me.role === 'owner' && <Link to="/admin" className="btn btn-soft"><ShieldCheck size={19} />Owner dashboard</Link>}<button className="btn btn-soft" onClick={signOut}><LogOut size={19} />Log out</button></div></div>
        <AskName />
        <div className="grid gap-4 lg:grid-cols-[7fr_5fr]">
          <Rise className="tile flex flex-wrap items-center gap-7 p-6 sm:p-8"><UsageRing usage={u} /><div className="min-w-52 flex-1"><h2 className="title-md">{u.remaining ? 'AI recipes ready to cook' : 'All cooked up'}</h2><p className="mt-2">You have used {u.used} of {u.limit} {u.period === 'day' ? 'today' : 'this month'}. They refill {resetText(u)}.</p><Link to="/generate" className="btn btn-main mt-5">Create a recipe<ArrowRight size={19} /></Link></div></Rise>
          <PlanCard />
          <Profile key={unnamed(me) ? 'new' : 'named'} />
          <Rise className="flex flex-col justify-between gap-5 rounded-tile bg-ink p-6 text-cream sm:p-8"><div><h2 className="title-md">Your kitchen</h2><p className="mt-2 text-cream/85">Saved recipes and meal plans follow this account to every device.</p></div><div className="grid gap-1">{[['/saved', 'Saved recipes'], ['/planner#saved-plans', 'Meal plans'], ['/collections', 'Premium collections'], ['/buzo', 'Ask Buzo']].map(([to, l]) => <Link key={to} to={to} className="group flex min-h-12 items-center justify-between border-t border-cream/20 font-bold">{l}<ArrowRight size={19} className="transition-transform group-hover:translate-x-1" /></Link>)}</div></Rise>
        </div>
      </div></section>
      <section className="band"><div className="wrap"><History key={u.used} /></div></section>
    </>
  );
}
