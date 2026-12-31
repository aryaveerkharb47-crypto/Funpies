import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { api, useLoad } from '../lib/api.js';
import { LogoLoader } from '../components/Logo.jsx';
import RecipeCard from '../components/RecipeCard.jsx';
import { Notice, PageHead } from '../components/ui.jsx';

export default function Saved() {
  const { data, error, retry, setData } = useLoad(api.saved);
  const { data: plans } = useLoad(api.plans);
  return (
    <>
      <PageHead photo="1547592180-85f173990554" title="Your recipe box" text="Everything you bookmark waits here. It is kept for this browser, with no account needed." />
      <section className="band"><div className="wrap">
        {error && <Notice title="Your recipes did not load" action={<button className="btn btn-main" onClick={retry}>Try again</button>}>{error.message}</Notice>}
        {!data && !error && <LogoLoader label="Opening your recipe box" />}
        {data && !data.length && <Notice title="Nothing saved yet" action={<><Link className="btn btn-main" to="/recipes">Browse recipes</Link><Link className="btn btn-soft" to="/generate">Create one with Buzo</Link></>}>Tap the bookmark on any recipe and it will appear here.</Notice>}
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"><AnimatePresence mode="popLayout">{data?.map((r) => (
          <motion.li layout key={r.slug} exit={{ opacity: 0, scale: .9 }}><RecipeCard recipe={r} onUnsave={() => setData(data.filter((x) => x.slug !== r.slug))} /></motion.li>))}</AnimatePresence></ul>
        {plans?.length > 0 && <Link to="/planner#saved-plans" className="group mt-16 flex items-center justify-between gap-4 rounded-tile bg-mint p-7"><span className="title-md font-display">You have {plans.length} saved meal {plans.length === 1 ? 'plan' : 'plans'}</span><ArrowRight className="transition-transform group-hover:translate-x-2" aria-hidden="true" /></Link>}
      </div></section>
    </>
  );
}
