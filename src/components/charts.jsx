import { useState } from 'react';
import { motion } from 'framer-motion';

/* Colours checked for colour-blind separation; labels always sit beside them. */
export const SERIES = ['#0f7a45', '#f0a030', '#b5502b'];
export const MACROS = [['carbs', 'Carbohydrate', '#f0a030', 4], ['protein', 'Protein', '#0f7a45', 4], ['fat', 'Fat', '#b5502b', 9]];
const grow = { duration: .9, ease: [.22, 1, .36, 1] };

const Dot = ({ colour }) => <i className="inline-block size-3 shrink-0 rounded-full" style={{ background: colour }} />;
export const MacroLegend = () => (
  <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-semibold">{MACROS.map(([k, l, c]) => <li key={k} className="flex items-center gap-2"><Dot colour={c} />{l}</li>)}</ul>
);

/** One 100% bar. shares: [carbohydrate, protein, fat] in percent. */
export const MacroBar = ({ shares, label, height = 30 }) => (
  <div role="img" aria-label={`${label ?? 'Energy'}: ${MACROS.map(([, l], i) => `${l} ${shares[i]}%`).join(', ')}`} className="flex gap-[2px]" style={{ height }}>
    {MACROS.map(([k, l, c], i) => shares[i] > 0 && (
      <motion.span key={k} title={`${l}: ${shares[i]}% of energy`} className="rounded-[4px] first:rounded-l-full last:rounded-r-full" style={{ background: c, transformOrigin: 'left' }}
        initial={{ flexGrow: 0 }} whileInView={{ flexGrow: shares[i] }} viewport={{ once: true }} transition={{ ...grow, delay: i * .1 }} />
    ))}
  </div>
);

/** Donut showing where the energy comes from. Hover or tap a slice for its figures. */
export function MacroDonut({ nutrition: n }) {
  const [on, setOn] = useState(null);
  const kcal = MACROS.map(([k, , , per]) => (n[k] ?? 0) * per);
  const total = kcal.reduce((a, b) => a + b, 0);
  if (!total) return null;
  const R = 78, C = 2 * Math.PI * R;
  let start = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="-100 -100 200 200" className="w-48 shrink-0" role="img" aria-label={`About ${n.calories} calories ${n.basis}`}>
        {MACROS.map(([k, , c], i) => {
          const share = kcal[i] / total, len = Math.max(0, share * C - 4), offset = -start * C;
          start += share;
          return <motion.circle key={k} r={R} fill="none" stroke={c} strokeWidth={on === i ? 34 : 27} transform="rotate(-90)" style={{ transition: 'stroke-width .25s' }}
            initial={{ strokeDasharray: `0 ${C}` }} animate={{ strokeDasharray: `${len} ${C}`, strokeDashoffset: offset }} transition={grow}
            onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)} />;
        })}
        <text textAnchor="middle" y="4" fontSize="40" fill="#123d2b" fontFamily="var(--font-display)">{on == null ? n.calories : `${n[MACROS[on][0]]} g`}</text>
        <text textAnchor="middle" y="27" fontSize="15" fill="#45614f" fontWeight="600">{on == null ? 'kcal' : MACROS[on][1]}</text>
      </svg>
      <dl className="grid min-w-44 flex-1 gap-2">
        {MACROS.map(([k, l, c], i) => (
          <div key={k} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)} className="flex items-center gap-2 border-b border-ink/10 pb-2">
            <Dot colour={c} /><dt className="flex-1">{l}</dt><dd className="font-bold tabular-nums">{n[k]} g</dd><dd className="w-11 text-right text-soft tabular-nums">{Math.round((kcal[i] / total) * 100)}%</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Labelled horizontal bars. rows: [{ label, value, text, colour, note, onClick }] */
export function Bars({ rows, max, unit = '' }) {
  const top = max ?? Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="grid gap-3.5">
      {rows.map((r, i) => (
        <li key={r.label} title={`${r.label}: ${r.text ?? r.value + unit}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="font-semibold">{r.label}{r.note && <span className="ml-2 text-[15px] font-normal text-soft">{r.note}</span>}</span>
            <span className="shrink-0 font-bold tabular-nums">{r.text ?? `${r.value}${unit}`}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-ink/8">
            <motion.div className="h-full rounded-full" style={{ background: r.colour ?? SERIES[0] }} initial={{ width: 0 }} whileInView={{ width: `${Math.min(100, (r.value / top) * 100)}%` }}
              viewport={{ once: true }} transition={{ ...grow, delay: Math.min(i, 8) * .04 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
