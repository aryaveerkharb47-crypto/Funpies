import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { api, useLoad } from '../lib/api.js';
import { day, rupees } from '../lib/format.js';
import { useAccount } from '../components/account/AccountProvider.jsx';
import { Bars } from '../components/charts.jsx';
import { LogoLoader } from '../components/Logo.jsx';
import { Chips, Count, FilterBox, Notice } from '../components/ui.jsx';

const Who = ({ of: p }) => <><b>{p.name || 'No name'}</b><span className="block text-[14px] text-soft">{p.email || (p.phone && `+${p.phone}`) || 'Deleted account'}</span></>;
const Table = ({ head, children, empty }) => <div className="tile overflow-x-auto p-2"><table className="w-full text-left text-[15.5px]"><thead><tr>{head.map((h) => <th key={h} className="p-3 whitespace-nowrap">{h}</th>)}</tr></thead><tbody className="[&_td]:border-t [&_td]:border-ink/10 [&_td]:p-3">{children}</tbody></table>{empty && <p className="p-4 text-soft">{empty}</p>}</div>;

function Columns({ title, rows, text }) {
  const top = Math.max(...rows.map((r) => r.value), 1), [on, setOn] = useState(null), shown = on == null ? null : rows[on];
  return (
    <div className="tile p-6"><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="title-md">{title}</h3><p className="text-[15px] font-semibold tabular-nums" aria-live="polite">{shown ? `${day(shown.day)}: ${text(shown.value)}` : 'Last 30 days'}</p></div>
      <div className="mt-5 flex h-40 items-end gap-[2px]" role="img" aria-label={`${title}, last 30 days. Total ${text(rows.reduce((n, r) => n + r.value, 0))}.`} onPointerLeave={() => setOn(null)}>
        {rows.map((r, i) => <div key={r.day} onPointerEnter={() => setOn(i)} className="flex h-full flex-1 items-end"><motion.i initial={{ height: 0 }} animate={{ height: `${Math.max(1, (r.value / top) * 100)}%` }} transition={{ duration: .7, delay: i * .012 }} className={`block w-full rounded-t-[4px] ${r.value ? on === i ? 'bg-orange' : 'bg-leaf' : 'bg-ink/12'}`} /></div>)}</div>
      <div className="mt-2 flex justify-between text-[14px] text-soft"><span>{day(rows[0].day)}</span><span>{day(rows.at(-1).day)}</span></div></div>
  );
}

function Overview() {
  const { data: d, error } = useLoad(() => api.admin('overview'));
  if (error) return <p role="alert">{error.message}</p>;
  if (!d) return <LogoLoader label="Counting plates" />;
  const facts = [['Registered users', d.users, `${d.newUsers} new in 30 days`], ['Active subscriptions', d.activeSubscriptions, 'Plus and Pro'], ['AI generations', d.generations, `${d.generationsToday} today, ${d.generationsMonth} this month`], ['Failed payments', d.failedPayments, 'Last 30 days']];
  return (
    <div className="grid gap-4">
      {d.paymentsState !== 'live' && <p className="rounded-2xl bg-butter p-4 font-semibold">{d.paymentsState === 'test' ? 'Razorpay Test Mode. Only owners can check out, and no real money moves.' : d.paymentsState ? 'Live Razorpay keys are in place, but real payments have not been approved, so they are off.' : 'Payments are off. Add the Razorpay keys on the server to open Plus and Pro.'}</p>}
      {d.stuckWebhooks > 0 && <p role="alert" className="rounded-2xl bg-peach p-4 font-semibold">{d.stuckWebhooks} Razorpay {d.stuckWebhooks === 1 ? 'message was' : 'messages were'} not processed. Razorpay retries by itself. If this stays, check the server log.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="rounded-tile bg-ink p-6 text-cream sm:col-span-2"><p>Revenue this month</p><p className="mt-1 font-display text-5xl">{rupees(d.revenueMonth)}</p><p className="mt-2 text-cream/85">{rupees(d.revenue)} in total, before Razorpay fees</p></div>
        {facts.map(([l, v, n]) => <div key={l} className="tile p-6"><p className="text-[15px]">{l}</p><Count value={v} className="mt-1 block font-display text-4xl" /><p className="mt-1 text-[14px] text-soft">{n}</p></div>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-3"><Columns title="Generations" rows={d.daily.map((x) => ({ day: x.day, value: x.generations }))} text={(v) => `${v}`} /><Columns title="Revenue" rows={d.daily.map((x) => ({ day: x.day, value: x.revenue }))} text={rupees} />
        <div className="tile p-6"><h3 className="title-md mb-5">Users by plan</h3><Bars rows={[['free', 'Free'], ['plus', 'Plus'], ['pro', 'Pro']].map(([k, label]) => ({ label, value: d.byPlan[k] ?? 0, colour: '#1c6b42' }))} /></div></div>
    </div>
  );
}

function Users() {
  const [text, setText] = useState(''), [search, setSearch] = useState(''), [page, setPage] = useState(0);
  useEffect(() => { const t = setTimeout(() => { setSearch(text.trim()); setPage(0); }, 300); return () => clearTimeout(t); }, [text]);
  const { data, error, retry } = useLoad(() => api.admin(`users?${new URLSearchParams({ search, offset: page * 50 })}`), `${search}|${page}`), [problem, setProblem] = useState('');
  const suspend = async (u) => { if (!u.suspended && !confirm(`Pause ${u.name || u.email || 'this user'}? They will not be able to create recipes or subscribe. An active subscription keeps billing until you cancel it under Billing.`)) return; try { await api.admin(`users/${u.id}/suspend`, 'POST', { suspended: !u.suspended }); setProblem(''); retry(); } catch (err) { setProblem(err.message); } };
  return (
    <div className="grid gap-4"><FilterBox value={text} onChange={setText} label="Search users" placeholder="Search name, email or phone" />{(error || problem) && <p role="alert" className="font-semibold text-clay">{problem || error.message}</p>}
      <Table head={['User', 'Plan', 'Used', 'All-time recipes', 'Joined', '']} empty={data && !data.length && 'Nobody matches.'}>{data?.map((u) => <tr key={u.id}><td><Who of={u} /></td><td>{u.usage.planName}{u.owner && <span className="block text-[14px] font-semibold text-leaf">Owner</span>}</td><td className="whitespace-nowrap tabular-nums">{u.usage.used} / {u.usage.limit}</td><td className="tabular-nums">{u.generations}</td><td className="whitespace-nowrap">{day(u.since)}</td><td className="text-right">{!u.owner && <button className="btn min-h-11 bg-mist px-4 text-[15px]" onClick={() => suspend(u)}>{u.suspended ? 'Restore' : 'Pause'}</button>}</td></tr>)}</Table>
      <div className="flex gap-2"><button className="btn btn-soft" disabled={!page} onClick={() => setPage(page - 1)}>Newer</button><button className="btn btn-soft" disabled={(data?.length ?? 0) < 50} onClick={() => setPage(page + 1)}>Older</button></div></div>
  );
}

function Billing() {
  const { data, error, setData } = useLoad(() => api.admin('billing')), [failed, setFailed] = useState(false), [problem, setProblem] = useState('');
  const act = async (id, action, ask) => { if (ask && !confirm(ask)) return; try { setData(await api.admin(`subscriptions/${id}/${action}`, 'POST')); setProblem(''); } catch (err) { setProblem(err.message); } };
  if (!data) return error ? <p role="alert">{error.message}</p> : <LogoLoader label="Opening the books" />;
  const payments = data.payments.filter((p) => !failed || p.status === 'failed');
  return (
    <div className="grid gap-10">{problem && <p role="alert" className="font-semibold text-clay">{problem}</p>}
      <section><h2 className="title-md mb-4">Subscriptions</h2><Table head={['User', 'Plan', 'Status', 'Paid until', '']} empty={!data.subscriptions.length && 'No subscriptions yet.'}>{data.subscriptions.map((s) => <tr key={s.id}><td><Who of={s} /></td><td className="capitalize">{s.plan}</td><td className="capitalize">{s.status}{s.cancelling && s.status !== 'cancelled' && ', ending'}</td><td className="whitespace-nowrap">{s.paidUntil ? day(s.paidUntil) : 'Not paid'}</td>
        <td><span className="flex justify-end gap-2"><button className="btn min-h-11 bg-mist px-3" aria-label="Refresh from Razorpay" title="Refresh from Razorpay" onClick={() => act(s.id, 'refresh')}><RefreshCw size={17} /></button>{!s.cancelling && <button className="btn min-h-11 bg-mist px-4 text-[15px]" onClick={() => act(s.id, 'cancel', 'Stop this subscription from renewing? The user keeps the plan until the paid date.')}>End at renewal</button>}</span></td></tr>)}</Table></section>
      <section><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="title-md">Payments</h2><Chips label="Filter" options={[[false, 'All'], [true, 'Failed only']]} value={failed} onChange={setFailed} /></div><Table head={['User', 'Amount', 'Status', 'Method', 'Date', 'Razorpay ID']} empty={!payments.length && 'Nothing here.'}>{payments.map((p) => <tr key={p.id}><td><Who of={p} /></td><td className="tabular-nums">{rupees(p.amount)}</td><td className="capitalize">{p.status}{p.error && <span className="block max-w-60 text-[14px] text-clay normal-case">{p.error}</span>}</td><td className="uppercase">{p.method}</td><td className="whitespace-nowrap">{day(p.paidAt)}</td><td className="text-[14px]">{p.id}</td></tr>)}</Table></section></div>
  );
}

function PlanRow({ plan: p, onSaved }) {
  const [f, setF] = useState({ generations: p.generations, onSale: p.onSale, razorpayPlanId: p.razorpayPlanId ?? '' }), [note, setNote] = useState('');
  const save = async (e) => { e.preventDefault(); setNote(''); try { onSaved(await api.admin(`plans/${p.id}`, 'PUT', { ...f, generations: Number(f.generations) })); setNote('Saved'); } catch (err) { setNote(err.message); } };
  return (
    <form onSubmit={save} className="tile grid content-start gap-4 p-6"><h2 className="title-md">{p.name}, {rupees(p.price)}</h2>
      <label className="font-semibold">Generations per {p.period}<input className="field mt-1.5 font-normal" type="number" min="1" max="10000" required value={f.generations} onChange={(e) => setF({ ...f, generations: e.target.value })} /></label>
      {p.price > 0 && <><label className="font-semibold">Razorpay plan ID<input className="field mt-1.5 font-normal" placeholder="plan_" value={f.razorpayPlanId} onChange={(e) => setF({ ...f, razorpayPlanId: e.target.value.trim() })} /></label><label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-leaf" checked={f.onSale} onChange={(e) => setF({ ...f, onSale: e.target.checked })} />On sale</label></>}
      <button className="btn btn-main justify-self-start">Save</button>{note && <p role="status" className="font-semibold">{note}</p>}</form>
  );
}
function Plans() {
  const { data, error, setData } = useLoad(() => api.admin('plans'));
  if (!data) return error ? <p role="alert">{error.message}</p> : <LogoLoader />;
  return <><p className="mb-5 max-w-3xl">Limits change for everyone at once. The Razorpay plan is checked before it is saved: it must be monthly, in rupees, and match the price shown.</p><div className="grid gap-4 lg:grid-cols-3">{data.map((p) => <PlanRow key={p.id} plan={p} onSaved={setData} />)}</div></>;
}

const TABS = { overview: ['Overview', Overview], users: ['Users', Users], billing: ['Billing', Billing], plans: ['Plans', Plans] };
/** The page only hides things. The server checks the owner role on every request. */
export default function Admin() {
  const { ready, me } = useAccount(), [tab, setTab] = useState('overview'), Tab = TABS[tab][1];
  if (!ready) return <div className="pt-28"><LogoLoader /></div>;
  if (me?.role !== 'owner') return <div className="px-4 pt-36 pb-24"><Notice title="This plate is empty" action={<Link className="btn btn-main" to="/">Go to the homepage</Link>}>The page you were looking for is not here.</Notice></div>;
  return <section className="min-h-screen bg-mist pt-32 pb-24"><div className="wrap"><h1 className="title-lg mb-6">Owner dashboard</h1><div className="mb-8"><Chips label="Section" options={Object.entries(TABS).map(([k, [l]]) => [k, l])} value={tab} onChange={setTab} /></div><Tab /></div></section>;
}
