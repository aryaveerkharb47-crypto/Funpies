import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { sized } from '../lib/format.js';
import { SERVICES } from './services.js';

const ease = [.22, 1, .36, 1];

/** The full menu: all ten services in order, with a photograph for the one being pointed at. */
export default function ServiceMenu({ current, picked, account, onClose }) {
  const here = Math.max(0, SERVICES.findIndex((s) => (s.to === '/' ? current === '/' : current.startsWith(s.to)) || (s.to === '/recipes' && current.startsWith('/recipe/'))));
  const [on, setOn] = useState(here), [seen, setSeen] = useState(() => new Set([here]));
  const point = (i) => { setOn(i); setSeen((s) => (s.has(i) ? s : new Set(s).add(i))); };
  // On large screens the other photographs arrive quietly once the menu is open, so pointing never shows a gap.
  useEffect(() => { if (!matchMedia('(min-width: 1024px)').matches) return; const t = setTimeout(() => setSeen(new Set(SERVICES.keys())), 700); return () => clearTimeout(t); }, []);
  return (
    <>
      <motion.div aria-hidden="true" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 -z-10 bg-black/55" />
      <motion.nav id="menu" aria-label="All services" initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .45, ease }}
        className="absolute inset-x-3 top-[94px] mx-auto max-h-[calc(100dvh-106px)] max-w-[1340px] overflow-y-auto overscroll-contain rounded-tile bg-ink text-cream shadow-2xl">
        <div className="grid lg:grid-cols-[1fr_340px]">
          <div className="p-4 sm:p-7 lg:p-9">
            <ol className="grid sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-5 sm:gap-x-8">
              {SERVICES.map((s, i) => (
                <motion.li key={s.to} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .06 + i * .035, duration: .5, ease }} className="border-b border-cream/15">
                  <NavLink to={s.to} end={s.to === '/'} onClick={onClose} onPointerEnter={() => point(i)} onFocus={() => point(i)} className="group flex min-h-[60px] items-center gap-4 py-2 sm:min-h-[76px]">
                    {({ isActive }) => (<>
                      <span aria-hidden="true" className={`w-8 shrink-0 font-film text-lg tabular-nums transition-colors ${isActive || on === i ? 'text-butter' : 'text-cream/55'}`}>{String(i + 1).padStart(2, '0')}</span>
                      <span className="min-w-0 flex-1 transition-transform duration-500 ease-soft group-hover:translate-x-1.5">
                        <span className={`block font-film text-[1.4rem] leading-tight sm:text-[1.6rem] ${isActive ? 'text-butter' : ''}`}>{s.name}</span>
                        <span className="block text-[14px] text-cream/75">{s.about}</span>
                      </span>
                      {s.to === '/pricing' && picked && <span className="shrink-0 rounded-full bg-butter px-3 py-1 text-[13px] font-bold text-ink">{picked} selected</span>}
                      <ArrowUpRight size={20} aria-hidden="true" className="shrink-0 text-butter opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                    </>)}
                  </NavLink>
                </motion.li>))}
            </ol>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link to="/buzo" onClick={onClose} className="btn bg-sage py-1 pl-1.5 text-ink hover:bg-white"><img src="/buzo-face.webp" alt="" width="36" height="36" className="size-9 rounded-full bg-cream" />Ask Buzo</Link>
              {account && <Link to={account[0]} onClick={onClose} className="btn bg-cream/12 hover:bg-cream hover:text-ink">{account[1]}</Link>}
            </div>
          </div>
          <div aria-hidden="true" className="relative hidden min-h-full overflow-hidden lg:block">
            {SERVICES.map((s, i) => seen.has(i) && <img key={s.to} src={sized(s.photo, 720)} alt="" className={`absolute inset-0 size-full object-cover transition-[opacity,transform] duration-[1.1s] ease-soft ${on === i ? 'scale-100 opacity-100' : 'scale-110 opacity-0'}`} />)}
            <div className="absolute inset-0 bg-linear-to-t from-ink/90 via-transparent to-transparent" />
            <p className="absolute inset-x-7 bottom-7 font-film text-2xl leading-snug">{SERVICES[on].name}</p>
          </div>
        </div>
      </motion.nav>
    </>
  );
}
