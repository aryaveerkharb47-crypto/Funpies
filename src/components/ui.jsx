import { Component, useEffect, useRef, useState } from 'react';
import { animate, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Plus, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generateLink, sized } from '../lib/format.js';
import { SaladPlate } from './Logo.jsx';

const ease = [.22, 1, .36, 1];

/** Rises gently into place the first time it is scrolled to. */
export const Rise = ({ delay = 0, y = 24, className, children, ...rest }) => (
  <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '0px 0px 160px' }} transition={{ duration: 1, delay, ease }} {...rest}>{children}</motion.div>
);

/** A food photo. When there is none, the brand plate takes its place. */
export function Photo({ src, alt = '', width = 640, className = '', eager = false, contain = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return (
    <div className={`grid place-items-center bg-mint ${className}`}><svg viewBox="-36 -36 72 72" className="h-3/5 max-w-[60%]" aria-hidden="true"><SaladPlate /></svg></div>
  );
  return <img src={sized(src, width)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)}
    className={`${contain ? 'object-contain' : 'object-cover'} ${className}`} />;
}

export function FoodSearch({ big = false, initial = '', placeholder = 'Try mango or butter chicken', maxLength = 80, onSearch }) {
  const [value, setValue] = useState(initial);
  const navigate = useNavigate();
  useEffect(() => setValue(initial), [initial]);
  const submit = (e) => {
    e.preventDefault();
    const q = value.trim();
    if (q.length < 2) return e.currentTarget.querySelector('input').focus();
    onSearch ? onSearch(q) : navigate(generateLink(q));
  };
  return (
    <form onSubmit={submit} role="search" className={`flex w-full items-center gap-2 rounded-full bg-white p-2 pl-5 shadow-[0_14px_40px_-18px_rgb(18_61_43/.45)] focus-within:ring-4 focus-within:ring-leaf/30 ${big ? 'sm:p-2.5 sm:pl-7' : ''}`}>
      <Search className="shrink-0 text-leaf" size={22} aria-hidden="true" />
      <input value={value} onChange={(e) => setValue(e.target.value)} maxLength={maxLength} aria-label="Search any food, dish or drink" placeholder={placeholder} enterKeyHint="search"
        className={`min-w-0 flex-1 bg-transparent py-2 font-semibold outline-none placeholder:font-medium placeholder:text-[#66796d] ${big ? 'sm:text-xl' : ''}`} />
      <button className="btn btn-main px-5 sm:px-7">Create</button>
    </form>
  );
}

export const FilterBox = ({ value, onChange, label, placeholder }) => (
  <label className="relative block w-full max-w-md">
    <span className="sr-only">{label}</span>
    <Search size={20} className="absolute top-1/2 left-4 -translate-y-1/2 text-leaf" aria-hidden="true" />
    <input className="field rounded-full pl-12" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
  </label>
);

/** A single-choice row of chips. options: [[value, label], ...] */
export const Chips = ({ label, options, value, onChange }) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-2">
    {options.map(([v, text]) => <button type="button" key={v} className="chip" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
  </div>
);

export const Notice = ({ title, children, action }) => (
  <div className="tile mx-auto max-w-xl p-8 text-center [&_.btn-soft]:bg-mint" role="alert">
    <svg viewBox="-36 -36 72 72" className="mx-auto mb-4 w-24" aria-hidden="true"><SaladPlate /></svg>
    <h2 className="title-md mb-2">{title}</h2>
    <div className="text-soft">{children}</div>
    {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
  </div>
);

export function Modal({ title, onClose, children, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; };
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} aria-label={title}
      className={`m-auto max-h-[90dvh] w-[calc(100%-32px)] overflow-y-auto rounded-tile bg-cream p-0 text-ink backdrop:bg-ink/60 ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, ease }} className="relative">
        <button onClick={() => ref.current.close()} aria-label="Close" className="absolute top-4 right-4 z-10 grid size-11 place-items-center rounded-full bg-white hover:bg-butter"><X size={20} /></button>
        {children}
      </motion.div>
    </dialog>
  );
}

/** Page opening with a plate that turns as you scroll. photo is an Unsplash id. */
export function PageHead({ title, text, colour = 'bg-butter', photo, children }) {
  const still = useReducedMotion(), { scrollY } = useScroll();
  const rotate = useTransform(scrollY, [0, 900], still ? [0, 0] : [0, 100]);
  return (
    <section className={`${colour} relative overflow-hidden pt-32 pb-14 sm:pt-40 sm:pb-20`}>
      <motion.div aria-hidden="true" initial={{ x: 220, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1.2, ease }}
        className="absolute top-1/2 right-[max(-120px,calc((100vw-1500px)/2))] mt-10 hidden size-[500px] -translate-y-1/2 lg:block">
        <motion.div style={{ rotate }} className="size-full overflow-hidden rounded-full ring-[14px] ring-cream"><Photo src={`https://images.unsplash.com/photo-${photo}`} width={900} eager className="size-full scale-110" /></motion.div>
      </motion.div>
      <div className="wrap relative">
        <motion.h1 initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: .8, ease }} className="title-xl max-w-3xl">{title}</motion.h1>
        <p className="mt-5 max-w-xl text-lg sm:text-xl">{text}</p>
        {children && <div className="mt-8 max-w-3xl">{children}</div>}
      </div>
    </section>
  );
}

/** Shows a simple replacement if something inside cannot run, such as 3D on an old device. */
export class Fallback extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.instead ?? null : this.props.children; }
}

/** A number that rolls to its new value. */
export function Count({ value, className }) {
  const ref = useRef(), shown = useRef(value);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || shown.current === value) { shown.current = value; ref.current.textContent = value.toLocaleString('en-IN'); return; }
    const run = animate(shown.current, value, { duration: .9, ease, onUpdate: (v) => { shown.current = v; if (ref.current) ref.current.textContent = Math.round(v).toLocaleString('en-IN'); } });
    return () => run.stop();
  }, [value]);
  return <span ref={ref} className={`tabular-nums ${className ?? ''}`}>{value.toLocaleString('en-IN')}</span>;
}

export const Faq = ({ items }) => (
  <div className="grid gap-3">{items.map(([q, a]) => (
    <details key={q} className="tile group px-6 py-1"><summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">{q}<Plus size={22} className="shrink-0 text-leaf transition-transform duration-300 group-open:rotate-45" aria-hidden="true" /></summary><p className="max-w-3xl pb-5 text-soft">{a}</p></details>))}
  </div>
);
