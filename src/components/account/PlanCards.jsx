import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { PLAN_COPY, rankOf } from '../../../shared/plans.js';
import { rupees } from '../../lib/format.js';
import { useAccount } from './AccountProvider.jsx';

const LOOK = { free: 'bg-white', plus: 'bg-butter', pro: 'bg-ink text-cream' };

/** only: show just the plans above this rank. compact: for the pop-up. */
export default function PlanCards({ only = -1, compact = false }) {
  const { plans, auth, signedIn, me, checkout, selected, choosePlan } = useAccount();
  const shown = plans.filter((p) => p.rank > only), name = (p) => p.name.replace('Funpies ', '');
  const action = (p) => {
    const dark = p.id === 'pro', main = `btn w-full ${dark ? 'bg-butter text-ink hover:bg-white' : 'btn-main'}`;
    if (signedIn && me?.usage.plan === p.id) return <p className={`btn w-full cursor-default ${dark ? 'bg-white/15' : 'bg-mist'}`}><Check size={19} />Your plan now</p>;
    if (signedIn && me?.usage.rank > rankOf(p.id)) return <p className="px-2 text-center text-[15px]">Included in your plan</p>;
    if (p.buyable) return <button className={main} onClick={() => { choosePlan(p.id); checkout(p.id); }}>Choose {name(p)}</button>;
    const on = selected === p.id;
    return (
      <>
        <button className={`${main} ${on ? 'ring-4 ring-orange/70' : ''}`} aria-pressed={on} onClick={() => choosePlan(p.id)}>{on ? <><Check size={19} />{name(p)} selected</> : `Select ${name(p)}`}</button>
        {p.id === 'free' && on && !compact && <Link to={auth && !signedIn ? '/login?mode=signup' : '/generate'} className="mt-3 block text-center font-bold text-leaf underline">{auth && !signedIn ? 'Create your free account' : 'Start cooking'}</Link>}
      </>
    );
  };
  return (
    <ul className={`grid gap-4 ${shown.length > 2 ? 'lg:grid-cols-3' : 'sm:grid-cols-2'} ${shown.length === 1 ? 'sm:grid-cols-1!' : ''}`}>
      {shown.map((p, i) => (
        <motion.li key={p.id} initial={compact ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px 160px' }} transition={{ duration: .8, delay: i * .08, ease: [.22, 1, .36, 1] }}
          className={`lift flex flex-col rounded-tile ${compact ? 'p-5' : 'p-7 sm:p-8'} ${LOOK[p.id]} ${selected === p.id ? 'outline-4 outline-orange' : ''}`}>
          <h3 className="title-md">{p.name}</h3>
          <p className={`mt-1 text-[15px] ${p.id === 'pro' ? 'text-cream/85' : 'text-soft'}`}>{PLAN_COPY[p.id].line}</p>
          <p className="mt-5 flex items-baseline gap-1.5"><span className={`font-display ${compact ? 'text-4xl' : 'text-5xl'}`}>{rupees(p.price)}</span>{p.price > 0 && <span>a month</span>}</p>
          <p className={`mt-4 rounded-2xl px-4 py-3 font-bold ${p.id === 'pro' ? 'bg-white/12' : p.id === 'plus' ? 'bg-white/60' : 'bg-mist'}`}>{p.generations} AI recipes every {p.period}</p>
          <ul className="my-6 grid gap-2.5">{PLAN_COPY[p.id].features.map((f) => <li key={f} className="flex gap-2.5"><Check size={20} className={`mt-0.5 shrink-0 ${p.id === 'pro' ? 'text-butter' : 'text-leaf'}`} aria-hidden="true" />{f}</li>)}</ul>
          <div className="mt-auto">{action(p)}</div>
        </motion.li>))}
    </ul>
  );
}
