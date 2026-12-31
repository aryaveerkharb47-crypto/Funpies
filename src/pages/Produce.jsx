import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { nutrients, produce } from '../../shared/produce.js';
import photos from '../../shared/produce-photos.json';
import { generateLink, inline, matches } from '../lib/format.js';
import { Bars, MacroDonut } from '../components/charts.jsx';
import { Chips, FilterBox, Modal, Notice, PageHead, Photo } from '../components/ui.jsx';

const pct = (p, k) => Math.round((p[k] / nutrients[k].daily) * 100);

function Detail({ item: p, photo, onClose }) {
  return (
    <Modal title={p.name} onClose={onClose} wide>
      <div className="grid sm:grid-cols-2" style={{ background: p.colour }}>
        <Photo src={photo?.url} alt={p.name} className="h-60 w-full sm:h-full sm:max-h-80" />
        <div className="p-7 sm:py-12"><h2 className="title-lg">{p.name}</h2><p className="mt-3 text-lg">Best in {p.season.toLowerCase() === 'all year' ? 'any season' : p.season.toLowerCase()}</p>
          <div className="mt-6 flex flex-wrap gap-2"><Link className="btn btn-main" to={generateLink(p.name)}>Get a recipe</Link><Link className="btn btn-soft" to={`/nutrition?food=${encodeURIComponent(p.name)}`}>Compare</Link></div></div>
      </div>
      <div className="grid gap-8 p-7 md:grid-cols-2">
        <div><h3 className="title-md mb-4">In 100 g, raw</h3><MacroDonut nutrition={{ ...p, basis: 'per 100 g' }} /></div>
        <div><h3 className="title-md mb-4">Share of daily needs</h3><Bars max={100} rows={['vitC', 'vitA', 'folate', 'fiber', 'potassium'].map((k) => ({ label: nutrients[k].label, value: pct(p, k), text: `${pct(p, k)}%`, note: `${p[k]} ${nutrients[k].unit}` }))} /></div>
        <div><h3 className="title-md mb-2">Choosing and storing</h3><p>{p.pick}</p></div>
        <div><h3 className="title-md mb-2">In the kitchen</h3><p>{p.use}.</p></div>
        {photo?.link && <p className="text-[14px] text-soft md:col-span-2"><a className="underline" href={photo.link} target="_blank" rel="noreferrer">Photo: {photo.credit}</a></p>}
      </div>
    </Modal>
  );
}

export default function Produce() {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(''), [type, setType] = useState('All'), [rank, setRank] = useState('');
  const open = produce.find((p) => p.name === params.get('open'));
  const shown = produce.filter((p) => (type === 'All' || p.type === type) && matches(`${p.name} ${p.season} ${p.use}`, text));
  if (rank) shown.sort((a, b) => b[rank] - a[rank]);
  return (
    <>
      <PageHead photo="1519996529931-28324d5a630e" colour="bg-peach" title="Meet your greens, and reds, and yellows" text="What’s in it, when it’s best, how to pick a good one and what to cook with it.">
        <div className="grid gap-4"><FilterBox value={text} onChange={setText} label="Search fruits and vegetables" placeholder="Search by name, season or dish" />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><Chips label="Type" options={[['All', 'All'], ['Fruit', 'Fruits'], ['Vegetable', 'Vegetables']]} value={type} onChange={setType} />
            <label className="flex items-center gap-2 font-semibold">Richest in<select className="field w-auto" value={rank} onChange={(e) => setRank(e.target.value)}><option value="">Any nutrient</option>{Object.entries(nutrients).map(([k, n]) => <option key={k} value={k}>{n.label}</option>)}</select></label></div></div>
      </PageHead>
      <section className="band"><div className="wrap">
        <motion.ul layout className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4"><AnimatePresence mode="popLayout">{shown.map((p) => (
          <motion.li layout key={p.name} initial={{ opacity: 0, scale: .92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .92 }} transition={{ duration: .4 }}>
            <button onClick={() => setParams({ open: p.name })} className="group block h-full w-full overflow-hidden rounded-tile text-left" style={{ background: p.colour }}>
              <Photo src={photos[p.name]?.url} className="aspect-square w-full transition-transform duration-700 ease-soft group-hover:scale-106" />
              <span className="block p-4 sm:p-5"><span className="title-md block font-display">{p.name}</span><span className="mt-1 block text-[15px] sm:text-base">{rank ? `${p[rank]} ${nutrients[rank].unit} ${inline(nutrients[rank].label)}, ${pct(p, rank)}%` : `${p.calories} kcal, ${p.season.toLowerCase()}`}</span></span>
            </button>
          </motion.li>))}</AnimatePresence></motion.ul>
        {!shown.length && <Notice title="Not in our basket yet" action={text.trim().length > 1 && <Link className="btn btn-main" to={generateLink(text)}>Ask Buzo about {text}</Link>}>Buzo can still tell you all about it.</Notice>}
        <p className="mt-8 text-[15px] text-soft">Typical values per 100 g raw, rounded, based on USDA FoodData Central. Photos from Unsplash and Wikimedia Commons, credited on each item.</p>
      </div></section>
      {open && <Detail item={open} photo={photos[open.name]} onClose={() => setParams({}, { replace: true, state: { keepScroll: true } })} />}
    </>
  );
}
