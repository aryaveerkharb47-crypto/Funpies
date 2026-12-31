import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Clock, X } from 'lucide-react';
import { useAccount } from './AccountProvider.jsx';
import { SaladPlate } from '../Logo.jsx';
import { Modal } from '../ui.jsx';

const LOOK = {
  opening: { title: 'Setting the table', text: 'Opening Razorpay’s secure payment window.' },
  confirming: { title: 'Confirming with your bank', text: 'Please keep this page open. It usually takes a few seconds.' },
  done: { title: 'Welcome to the good table', icon: Check, tone: 'bg-leaf text-white' },
  pending: { title: 'Your bank is still confirming', icon: Clock, tone: 'bg-butter', text: 'Your plan switches on by itself as soon as Razorpay confirms the payment. You do not need to pay again.' },
  failed: { title: 'The payment did not go through', icon: X, tone: 'bg-peach', text: 'Your plan has not changed. If money left your account, your bank normally returns it.' },
};

export default function PaymentStatus({ step, plan, message, onClose }) {
  const { plans, checkout } = useAccount(), navigate = useNavigate();
  const { title, text, icon: Icon, tone } = LOOK[step], name = plans.find((p) => p.id === plan)?.name;
  const go = (to) => { onClose(); navigate(to); };
  return (
    <Modal title={title} onClose={onClose}>
      <div className="p-8 pt-12 text-center" role="status">
        {Icon ? <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} className={`mx-auto grid size-20 place-items-center rounded-full ${tone}`}><Icon size={38} /></motion.span>
          : <svg viewBox="-36 -36 72 72" className="mx-auto w-24" aria-hidden="true"><g className="plate-spin"><SaladPlate /></g></svg>}
        <h2 className="title-md mt-5">{title}</h2>
        <p className="mt-2 text-soft">{step === 'done' ? `${name} is active. Your new generations are ready to use.` : message || text}</p>
        {step === 'done' && <div className="mt-6 flex flex-wrap justify-center gap-3"><button className="btn btn-main" onClick={() => go('/generate')}>Start cooking</button><button className="btn btn-soft" onClick={() => go('/account')}>My dashboard</button></div>}
        {step === 'pending' && <button className="btn btn-main mt-6" onClick={() => go('/account')}>My dashboard</button>}
        {step === 'failed' && <div className="mt-6 flex flex-wrap justify-center gap-3"><button className="btn btn-main" onClick={() => checkout(plan)}>Try again</button><button className="btn btn-soft" onClick={onClose}>Not now</button></div>}
      </div>
    </Modal>
  );
}
