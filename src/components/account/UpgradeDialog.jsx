import { Link } from 'react-router-dom';
import { rankOf } from '../../../shared/plans.js';
import { useAccount } from './AccountProvider.jsx';
import PlanCards from './PlanCards.jsx';
import { Modal } from '../ui.jsx';

export const resetText = (usage) => {
  const at = new Date(usage.resetsAt);
  if (usage.period === 'month') return `on ${at.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}`;
  const hours = Math.max(1, Math.round((at - Date.now()) / 3600_000));
  return `in about ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
};

/** Appears when the server refuses something: not logged in, limit reached, or part of a bigger plan. */
export default function UpgradeDialog({ gate, onClose }) {
  const { me } = useAccount(), usage = gate.usage ?? me?.usage;
  const login = gate.code === 'login_required', limit = gate.code === 'limit_reached';
  const from = gate.plan ? rankOf(gate.plan) - 1 : usage?.rank ?? 0, top = limit && usage?.rank >= 2;
  const title = login ? 'Pull up a chair' : limit ? 'You’ve cooked up every recipe' : 'A little something extra';
  return (
    <Modal title={title} onClose={onClose} wide={!login && !top}>
      <div className="p-6 pt-8 sm:p-9">
        <div className="flex items-center gap-5 pr-12"><img src="/buzo-face.webp" alt="" width="84" height="84" className="size-[84px] shrink-0 rounded-full bg-mist" />
          <div><h2 className="title-md">{title}</h2>
            <p className="mt-1">{gate.message}{limit && usage && ` You get ${usage.limit} more ${resetText(usage)}.`}</p></div></div>
        {login ? <div className="mt-7 flex flex-wrap gap-3"><Link to="/login?mode=signup" state={{ next: location.pathname + location.search }} onClick={onClose} className="btn btn-main">Create free account</Link><Link to="/login" state={{ next: location.pathname + location.search }} onClick={onClose} className="btn btn-soft">Log in</Link></div>
          : !top && <div className="mt-7"><PlanCards only={from} compact /></div>}
      </div>
    </Modal>
  );
}
