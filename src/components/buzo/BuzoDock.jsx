import { lazy, Suspense, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import { useBuzo } from './BuzoProvider.jsx';

const BuzoChat = lazy(() => import('./BuzoChat.jsx'));
const spring = { type: 'spring', stiffness: 260, damping: 26 };

/** The round button in the corner, and the chat it opens over any page. */
export default function BuzoDock() {
  const { open, setOpen, turns, status, reset } = useBuzo();
  const { pathname } = useLocation(), launcher = useRef(), used = useRef(false);
  const away = ['/buzo', '/login', '/reset-password', '/admin'].includes(pathname); // the full chat, or a form that needs the space
  const small = () => matchMedia('(max-width: 639px)').matches;
  useEffect(() => { if (away) setOpen(false); }, [away, setOpen]);
  useEffect(() => {
    if (!open) { if (used.current) launcher.current?.focus({ preventScroll: true }); return; }
    used.current = true;
    const key = (e) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', key);
    if (small()) document.documentElement.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', key); document.documentElement.style.overflow = ''; };
  }, [open, setOpen]);
  if (away) return null;
  return (
    <div className="no-print">
      <AnimatePresence>
        {!open && (
          <motion.button ref={launcher} key="launcher" onClick={() => setOpen(true)} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0, transition: { ...spring, delay: .5 } }} exit={{ scale: 0 }} whileHover={{ y: -4 }} whileTap={{ scale: .94 }}
            aria-label="Chat with Buzo" className="fixed right-4 bottom-4 z-30 size-[70px] rounded-full bg-sage shadow-[0_14px_34px_-12px_rgb(18_61_43/.6)] ring-4 ring-cream sm:right-6 sm:bottom-6">
            <img src="/buzo-face.webp" alt="" width="70" height="70" className="size-full rounded-full" />
          </motion.button>
        )}
        {open && (
          <motion.section key="panel" role="dialog" aria-label="Chat with Buzo" initial={{ opacity: 0, y: 60, scale: .92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 40, scale: .95 }} transition={spring} style={{ transformOrigin: '100% 100%' }}
            className="fixed inset-0 z-50 flex flex-col bg-cream sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(720px,calc(100dvh-48px))] sm:w-[430px] sm:overflow-hidden sm:rounded-tile sm:shadow-[0_30px_80px_-20px_rgb(18_61_43/.55)]">
            <header className="flex shrink-0 items-center gap-1 bg-mist pr-2">
              <img src="/buzo-face.webp" alt="" width="56" height="56" className="my-3 ml-4 mr-2 size-14 shrink-0 rounded-full bg-cream" />
              <div className="min-w-0 flex-1"><h2 className="flex items-center gap-2 font-display text-[1.7rem] leading-tight">Buzo</h2><p className="text-[15px] font-semibold" aria-live="polite">{{ thinking: 'Thinking it over', writing: 'Writing to you', idle: 'Your AI chef' }[status]}</p></div>
              {turns.length > 0 && <button onClick={reset} aria-label="Start a new chat" title="Start a new chat" className="grid size-11 place-items-center rounded-full hover:bg-sage"><RotateCcw size={19} /></button>}
              <button onClick={() => setOpen(false)} aria-label="Close chat" className="grid size-11 place-items-center rounded-full hover:bg-sage"><X size={22} /></button>
            </header>
            <Suspense fallback={<div className="flex-1" />}><BuzoChat autoFocus onOpenDish={() => small() && setOpen(false)} /></Suspense>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
