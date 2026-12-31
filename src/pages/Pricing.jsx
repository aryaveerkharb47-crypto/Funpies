import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAccount } from '../components/account/AccountProvider.jsx';
import PlanCards from '../components/account/PlanCards.jsx';
import SelectedPlan from '../components/account/SelectedPlan.jsx';
import { UsagePill } from '../components/account/Usage.jsx';
import { Faq } from '../components/ui.jsx';

export const QUESTIONS = [
  ['What counts as one AI recipe?', 'Each new recipe or meal plan Buzo writes for you uses one generation. Opening a recipe that already exists is free, and so is chatting with Buzo. If Buzo cannot finish, the generation goes back to you.'],
  ['When do my generations reset?', 'On Free, every midnight Indian time. On Plus and Pro, on the day your subscription renews. Unused generations do not carry over.'],
  ['How can I pay?', 'Payments run through Razorpay. Depending on your bank and device you can use UPI, cards or net banking, and you approve it in your own UPI or banking app. FUNPIES never sees your card number or UPI PIN.'],
  ['Can I cancel?', 'Yes, in your dashboard, whenever you like. You keep your plan until the end of the month you paid for, and nothing more is charged.'],
  ['What happens when I move from Plus to Pro?', 'Pro starts with a full set of generations as soon as the payment is confirmed. Your Plus subscription is cancelled at that moment, so you are not charged for both again.'],
  ['Are the recipes right for my allergy or condition?', 'Buzo follows the foods you ask to avoid, but AI can make mistakes. Always check labels, and ask a doctor or dietitian about medical diets.'],
];

export default function Pricing() {
  const { plans, testing } = useAccount(), selling = plans.some((p) => p.buyable);
  return (
    <>
      <section className="relative overflow-hidden bg-mist pt-32 pb-20 sm:pt-40"><div className="wrap relative">
        <h1 className="title-xl max-w-3xl">Good food, on your terms</h1><p className="mt-5 max-w-xl text-lg sm:text-xl">Start free and stay as long as you like. Move up when your kitchen gets busier.</p>
        <div className="mt-6 mb-10"><UsagePill /></div>
        <SelectedPlan className="mb-6" />
        <PlanCards />
        <p className="mt-6 flex items-start gap-2.5"><ShieldCheck size={21} className="mt-0.5 shrink-0 text-leaf" aria-hidden="true" />{testing ? 'Razorpay Test Mode. Only you, the owner, can check out, and no real money moves. Visitors see that payments are not open yet.' : selling ? 'Secure payment by Razorpay. Renews monthly until you cancel.' : 'Payments are not open yet, so selecting a plan only saves your choice. Everything in Free is ready to use.'}</p>
      </div></section>
      <section id="questions" className="band"><div className="wrap grid gap-10 lg:grid-cols-[4fr_8fr]"><div><h2 className="title-lg">Questions, answered</h2><p className="mt-3 text-lg">Something else on your mind? <Link to="/buzo" className="font-bold text-leaf underline">Ask Buzo</Link> about food, any time.</p></div><Faq items={QUESTIONS} /></div></section>
    </>
  );
}
