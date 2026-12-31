import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAccount } from './AccountProvider.jsx';
import { resetText } from './UpgradeDialog.jsx';
import { Count } from '../ui.jsx';

/** Ring that empties as generations are used. */
export function UsageRing({ usage: u, size = 190 }) {
  const C = 2 * Math.PI * 42, share = u.remaining / u.limit;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${u.remaining} of ${u.limit} generations left`}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90"><circle cx="50" cy="50" r="42" fill="none" stroke="#14382a" strokeOpacity=".1" strokeWidth="9" />
        <motion.circle cx="50" cy="50" r="42" fill="none" stroke={share > .2 ? '#1c6b42' : '#e8833a'} strokeWidth="9" strokeLinecap="round" strokeOpacity={u.remaining ? 1 : 0} initial={{ strokeDasharray: `0 ${C}` }} animate={{ strokeDasharray: `${share * C} ${C}` }} transition={{ duration: 1.1, ease: [.22, 1, .36, 1] }} /></svg>
      <div className="absolute inset-0 grid place-content-center text-center"><Count value={u.remaining} className="font-display text-5xl leading-none" /><span className="mt-1 text-[15px]">left of {u.limit}</span></div>
    </div>
  );
}

/** One line under the recipe search. */
export function UsagePill() {
  const { me } = useAccount();
  if (!me) return null;
  const u = me.usage;
  return <p className="flex w-fit flex-wrap items-center gap-x-2 rounded-full bg-white/70 px-4 py-2 text-[15px]" aria-live="polite"><b><Count value={u.remaining} /> of {u.limit}</b> AI recipes left {u.period === 'day' ? 'today' : 'this month'}{u.remaining === 0 && <>, back {resetText(u)}</>}{u.rank < 2 && <Link to="/pricing" className="font-bold text-leaf underline">Get more</Link>}</p>;
}
