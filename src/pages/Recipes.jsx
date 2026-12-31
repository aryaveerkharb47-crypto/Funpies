import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { api, useLoad } from '../lib/api.js';
import { generateLink, matches } from '../lib/format.js';
import RecipeCard from '../components/RecipeCard.jsx';
import { LogoLoader } from '../components/Logo.jsx';
import { Chips, FilterBox, Notice, PageHead } from '../components/ui.jsx';

const DIETS = ['All', 'Vegetarian', 'Vegan', 'High-protein', 'Gluten-free', 'Dairy-free', 'Pescatarian'].map((d) => [d, d]);
const SORTS = { popular: ['Most liked', (a, b) => b.likes - a.likes], quick: ['Quickest', (a, b) => a.minutes - b.minutes], newest: ['Newest', (a, b) => b.createdAt - a.createdAt], protein: ['Most protein', (a, b) => b.protein - a.protein] };

export default function Recipes() {
  const { data, error, retry } = useLoad(api.recipes);
  const [text, setText] = useState(''), [diet, setDiet] = useState('All'), [cuisine, setCuisine] = useState('All'), [sort, setSort] = useState('popular');
  const cuisines = useMemo(() => ['All', ...new Set((data ?? []).map((r) => r.cuisine))].sort((a, b) => (a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b))), [data]);
  // A vegan dish is also vegetarian.
  const fits = (r) => diet === 'All' || r.diets.includes(diet) || (diet === 'Vegetarian' && r.diets.includes('Vegan'));
  const shown = (data ?? []).filter((r) => fits(r) && (cuisine === 'All' || r.cuisine === cuisine) && matches(`${r.name} ${r.tagline} ${r.cuisine}`, text)).sort(SORTS[sort][1]);
  return (
    <>
      <PageHead photo="1512058564366-18510be2db19" colour="bg-peach" title="Recipes worth repeating" text="Tested favourites from our starter kitchen, joined by every dish Buzo writes.">
        <div className="grid gap-4">
          <FilterBox value={text} onChange={setText} label="Search recipes" placeholder="Search by name or cuisine" />
          <Chips label="Diet" options={DIETS} value={diet} onChange={setDiet} />
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 font-semibold">Cuisine<select className="field w-auto" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>{cuisines.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="flex items-center gap-2 font-semibold">Sort<select className="field w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(SORTS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
          </div>
        </div>
      </PageHead>
      <section className="band"><div className="wrap">
        {error && <Notice title="Recipes did not load" action={<button className="btn btn-main" onClick={retry}>Try again</button>}>{error.message}</Notice>}
        {!data && !error && <LogoLoader label="Fetching recipes" />}
        {data && <p className="mb-7 font-semibold" aria-live="polite">{shown.length} {shown.length === 1 ? 'recipe' : 'recipes'}</p>}
        <motion.ul layout className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">{shown.map((r) => <motion.li layout key={r.slug} initial={{ opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .94 }} transition={{ duration: .4 }}><RecipeCard recipe={r} /></motion.li>)}</AnimatePresence>
        </motion.ul>
        {data && !shown.length && <Notice title="Nothing matches yet" action={<>{text.trim().length > 1 && <Link className="btn btn-main" to={generateLink(text)}>Ask Buzo for {text}</Link>}<button className="btn btn-soft" onClick={() => { setText(''); setDiet('All'); setCuisine('All'); }}>Clear filters</button></>}>Try fewer filters, or let Buzo write it for you.</Notice>}
      </div></section>
    </>
  );
}
