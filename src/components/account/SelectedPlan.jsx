import { useAccount } from './AccountProvider.jsx';

/** Says plainly what selecting a plan means while payments are switched off. */
export default function SelectedPlan({ className = '' }) {
  const { plans, selected, me } = useAccount();
  const plan = plans.find((p) => p.id === selected);
  if (!plan || plan.buyable || me?.usage.plan === plan.id) return null;
  return (
    <p role="status" className={`rounded-2xl bg-butter px-5 py-4 text-ink ${className}`}>
      <b>You’ve selected {plan.name}.</b> {plan.price ? 'Nothing has been charged, and paid features are not switched on. Payments are coming later.' : 'It costs nothing, and you can start cooking now.'}
    </p>
  );
}
