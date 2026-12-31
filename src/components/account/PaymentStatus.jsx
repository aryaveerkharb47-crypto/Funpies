import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Clock, X } from 'lucide-react';
import { day, rupees } from '../../lib/format.js';
import { useAccount } from './AccountProvider.jsx';
import { SaladPlate } from '../Logo.jsx';
import { Modal } from '../ui.jsx';

const LOOK = {
  opening: { title: 'Setting the table', text: 'Opening Razorpay’s secure payment window.' },
  confirming: { title: 'Confirming with your bank', text: 'Please keep this page open. It usually takes a few seconds.' },
  closing: { title: 'One moment', text: 'Checking with Razorpay before we close the table.' },
  done: { title: 'Welcome to the good table', icon: Check, tone: 'bg-leaf text-white' },
  pending: { title: 'Your bank is still confirming', icon: Clock, tone: 'bg-butter', text: 'Your plan switches on by itself as soon as Razorpay confirms the payment. You do not need to pay again.' },
  already: { title: 'You already have this', icon: Check, tone: 'bg-mint' },
  cancelled: { title: 'Checkout closed', icon: X, tone: 'bg-mist', text: 'No payment was made, and your plan has not changed.' },
  unsure: { title: 'We could not check just now', icon: Clock, tone: 'bg-butter', text: 'If you paid, your plan switches on by itself once Razorpay confirms it. Please check your dashboard before paying again.' },
  failed: { title: 'The payment did not go through', icon: X, tone: 'bg-peach', text: 'Your plan has not changed. If money left your account, your bank normally returns it.' },
};

export default function PaymentStatus({ step, plan, message, onClose }) {
  const { plans, checkout, me, testing } = useAccount(), navigate = useNavigate();
  const { title, text, icon: Icon, tone } = LOOK[step], chosen = plans.find((p) => p.id === plan), name = chosen?.name;
  const until = me?.subscription?.plan === plan && me.subscription.paidUntil;
  const go = (to) => { onClose(); navigate(to); };
  return (
    <Modal title={title} onClose={onClose}>
      <div className="p-8 pt-12 text-center" role="status">
        {Icon ? <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} className={`mx-auto grid size-20 place-items-center rounded-full ${tone}`}><Icon size={38} /></motion.span>
          : <svg viewBox="-36 -36 72 72" className="mx-auto w-24" aria-hidden="true"><g className="plate-spin"><SaladPlate /></g></svg>}
        <h2 className="title-md mt-5">{title}</h2>
        <p className="mt-2 text-soft">{step === 'done' ? `${name} is active${until ? ` until ${day(until)}` : ''}. Your new generations are ready to use.` : message || text}</p>
        {['opening', 'confirming'].includes(step) && chosen && <p className="mx-auto mt-4 w-fit rounded-2xl bg-mist px-4 py-2 font-bold">{name}, {rupees(chosen.price)} a month</p>}
        {testing && <p className="mt-4 text-[14px] font-semibold">Test Mode: no real money moves.</p>}
        {step === 'done' && <div className="mt-6 flex flex-wrap justify-center gap-3"><button className="btn btn-main" onClick={() => go('/generate')}>Start cooking</button><button className="btn btn-soft" onClick={() => go('/account')}>My dashboard</button></div>}
        {['pending', 'unsure', 'already'].includes(step) && <button className="btn btn-main mt-6" onClick={() => go('/account')}>My dashboard</button>}
        {['failed', 'cancelled'].includes(step) && <div className="mt-6 flex flex-wrap justify-center gap-3"><button className="btn btn-main" onClick={() => checkout(plan)}>Try again</button><button className="btn btn-soft" onClick={onClose}>Not now</button></div>}
      </div>
    </Modal>
  );
}
