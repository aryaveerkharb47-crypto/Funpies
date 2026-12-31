import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { nutrients, produce } from '../../shared/produce.js';
import { staples } from '../../shared/staples.js';
import { Bars, SERIES } from '../components/charts.jsx';
import { Chips, PageHead } from '../components/ui.jsx';

const foods = [...produce, ...staples].sort((a, b) => a.name.localeCompare(b.name));
const find = (name) => foods.find((f) => f.name === name);
const PANELS = [['calories', 'Energy', 'kcal'], ['protein', 'Protein', 'g'], ['carbs', 'Carbohydrate', 'g'], ['fat', 'Fat', 'g'], ['fiber', 'Fibre', 'g'], ['vitC', 'Vitamin C', 'mg'], ['potassium', 'Potassium', 'mg'], ['folate', 'Folate', 'µg']];

function Compare() {
  const [params] = useSearchParams();
  const first = find(params.get('food'))?.name ?? 'Mango';
  // Each food keeps its slot, so its colour never changes when another is removed.
  const [slots, setSlots] = useState([first, first === 'Lentils, cooked' ? 'Mango' : 'Lentils, cooked', '']);
  const [table, setTable] = useState(false);
  const set = (i, v) => setSlots(slots.map((s, j) => (j === i ? v : s)));
  const chosen = slots.map((name, i) => ({ food: find(name), colour: SERIES[i] })).filter((c) => c.food);
  return (
    <section className="band"><div className="wrap">
      <h2 className="title-lg">Compare foods side by side</h2><p className="mt-2 mb-7 text-lg">Pick up to three. All values are for 100 g.</p>
      <div className="grid gap-3 md:grid-cols-3">{slots.map((name, i) => (
        <div key={i} className="flex items-center gap-2 rounded-2xl bg-white p-2.5"><i className="ml-1 size-4 shrink-0 rounded-full" style={{ background: SERIES[i] }} />
          <select aria-label={`Food ${i + 1}`} className="field min-w-0 border-0" value={name} onChange={(e) => set(i, e.target.value)}><option value="">Add a food</option>{foods.map((f) => <option key={f.name} disabled={slots.includes(f.name) && f.name !== name}>{f.name}</option>)}</select>
          {name && chosen.length > 1 && <button aria-label={`Remove ${name}`} onClick={() => set(i, '')} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-peach"><X size={18} /></button>}</div>))}
      </div>
      <div className="mt-5"><Chips label="View" options={[[false, 'Charts'], [true, 'Table']]} value={table} onChange={setTable} /></div>
      {table ? (
        <div className="tile mt-5 overflow-x-auto p-5"><table className="w-full text-left tabular-nums"><thead><tr><th className="py-2 pr-4">Per 100 g</th>{chosen.map((c) => <th key={c.food.name} className="px-3 py-2 text-right">{c.food.name}</th>)}</tr></thead>
          <tbody>{PANELS.map(([k, l, u]) => <tr key={k} className="border-t border-ink/12"><th className="py-2.5 pr-4 font-semibold">{l}</th>{chosen.map((c) => <td key={c.food.name} className="px-3 text-right whitespace-nowrap">{c.food[k]} {u}</td>)}</tr>)}</tbody></table></div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{PANELS.map(([k, l, u]) => <div key={k} className="tile p-5"><h3 className="title-md mb-4">{l}</h3><Bars key={slots.join()} rows={chosen.map((c) => ({ label: c.food.name, value: c.food[k], text: `${c.food[k]} ${u}`, colour: c.colour }))} /></div>)}</div>
      )}
    </div></section>
  );
}

function Finder() {
  const [key, setKey] = useState('vitC');
  const n = nutrients[key], rows = [...foods].sort((a, b) => b[key] - a[key]).slice(0, 8);
  return (
    <section className="bg-mint band"><div className="wrap grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
      <div><h2 className="title-lg">Where do I get it?</h2><p className="mt-3 mb-6 text-lg">Choose a nutrient to see which of our foods have the most.</p>
        <Chips label="Nutrient" options={Object.entries(nutrients).map(([k, x]) => [k, x.label])} value={key} onChange={setKey} />
        <p className="mt-7 text-xl font-semibold">{n.why}</p><p className="mt-2">Adult daily value: {n.daily.toLocaleString('en')} {n.unit}. Children’s needs are different.</p></div>
      <div className="tile p-6 sm:p-8"><h3 className="title-md mb-5">{n.label} in 100 g</h3><Bars key={key} rows={rows.map((f) => ({ label: f.name, value: f[key], text: `${f[key]} ${n.unit}`, note: `${Math.round((f[key] / n.daily) * 100)}% of daily value` }))} /></div>
    </div></section>
  );
}

const PLATE = [
  { name: 'Vegetables and fruit', share: .5, colour: '#58b04a', text: 'Aim for half your plate and as many colours as you can. Fresh, frozen and tinned all count. Pick tins without added salt or sugar.' },
  { name: 'Wholegrains', share: .25, colour: '#f3b43f', text: 'A quarter of the plate: brown rice, oats, wholewheat roti or pasta, quinoa. They keep the fibre that refined grains lose.' },
  { name: 'Protein foods', share: .25, colour: '#f08a72', text: 'The last quarter: beans, lentils, fish, eggs, tofu, paneer, poultry. Vary them through the week, and go easy on processed meat.' },
];
function BalancedPlate() {
  const [on, setOn] = useState(0);
  let a = 0;
  const point = (t, r = 100) => [Math.cos(t * 2 * Math.PI) * r, Math.sin(t * 2 * Math.PI) * r];
  return (
    <section className="bg-butter band"><div className="wrap grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <svg viewBox="-135 -135 270 270" className="mx-auto w-full max-w-[500px]" role="group" aria-label="A balanced plate">
        <circle r="131" fill="#fffdf6" /><circle r="119" fill="none" stroke="#ffbf99" strokeWidth="3" />
        {PLATE.map((s, i) => {
          const start = a - .25, end = (a += s.share) - .25, [x1, y1] = point(start), [x2, y2] = point(end), [tx, ty] = point((start + end) / 2, 58), [mx, my] = point((start + end) / 2, on === i ? 7 : 1.5);
          return (
            <motion.g key={s.name} role="button" tabIndex={0} aria-pressed={on === i} aria-label={s.name} className="cursor-pointer" animate={{ x: mx, y: my }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              onPointerEnter={() => setOn(i)} onClick={() => setOn(i)} onFocus={() => setOn(i)}>
              <path d={`M0 0L${x1} ${y1}A100 100 0 0 1 ${x2} ${y2}Z`} fill={s.colour} stroke="#fffdf6" strokeWidth="3" strokeLinejoin="round" />
              <text x={tx} y={ty} textAnchor="middle" fontSize="23" fontFamily="var(--font-display)" fill="#123d2b">{['½', '¼', '¼'][i]}</text>
            </motion.g>);
        })}
      </svg>
      <div><h2 className="title-lg mb-6">The plate you can trust</h2><ul className="grid gap-2">{PLATE.map((s, i) => (
        <li key={s.name}><button onClick={() => setOn(i)} aria-expanded={on === i} className={`w-full rounded-tile p-5 text-left transition-colors ${on === i ? 'bg-white' : 'hover:bg-white/50'}`}>
          <span className="title-md flex items-center gap-3 font-display"><i className="size-4 rounded-full" style={{ background: s.colour }} />{s.name}</span>{on === i && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 block text-lg">{s.text}</motion.span>}</button></li>))}</ul>
        <p className="mt-6">This suits most people from about two years old. Appetite, growth and activity change how much you need. For medical advice, see a doctor or registered dietitian.</p></div>
    </div></section>
  );
}

export default function Nutrition() {
  return (
    <>
      <PageHead photo="1512621776951-a57141f2eefd" colour="bg-mint" title="Nutrition without the headache" text="Compare foods, find good sources of each nutrient and see what a balanced plate looks like." />
      <Compare /><BalancedPlate /><Finder />
      <p className="wrap py-10 text-[15px] text-soft">Food values are typical figures, rounded, based on USDA FoodData Central. Daily values are the adult figures used on US food labels.</p>
    </>
  );
}
