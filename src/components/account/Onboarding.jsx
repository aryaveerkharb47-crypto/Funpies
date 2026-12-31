import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useAccount } from './AccountProvider.jsx';
import LanguagePicker from './LanguagePicker.jsx';
import Logo from '../Logo.jsx';
import { ByBuzo } from '../buzo/ByBuzo.jsx';

/** The first screen a new visitor sees, after the logo reveal: language, then log in or sign up. Guests can carry on only while accounts are off. */
export default function Onboarding({ onDone }) {
  const { language, setLanguage, auth } = useAccount(), navigate = useNavigate(), heading = useRef();
  // While this screen is up, the page behind it cannot be scrolled, clicked or reached with the keyboard.
  useEffect(() => {
    const site = document.getElementById('root');
    site.inert = true; document.documentElement.style.overflow = 'hidden'; heading.current.focus({ preventScroll: true });
    return () => { site.inert = false; document.documentElement.style.overflow = ''; };
  }, []);
  const finish = (to) => { setLanguage(language); onDone(); if (to) navigate(to); };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="onboard-title" className="fixed inset-0 z-[45] overflow-y-auto overscroll-contain bg-mist">
      <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .9, ease: [.22, 1, .36, 1] }} className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-center px-4 py-3 sm:py-6">
        <div className="mx-auto w-40 sm:w-56"><Logo decorative className="w-full" /><ByBuzo className="mt-1 justify-end text-lg" /></div>
        <div className="mt-3 sm:mt-5 rounded-tile bg-cream p-4 shadow-[0_30px_70px_-40px_rgb(20_56_42/.6)] sm:p-8">
          <h1 id="onboard-title" ref={heading} tabIndex={-1} className="title-lg outline-none">Choose your language</h1>
          <p className="mt-2 mb-3 text-soft max-sm:text-[15px] sm:mb-4">Buzo writes recipes and chats in this language. Menus and buttons are in English for now.</p>
          <LanguagePicker value={language} onChange={setLanguage} className="h-[min(16rem,24svh)]" />
          <button className="btn btn-main mt-4 w-full" onClick={() => finish(auth && '/login?mode=login')}>Continue<ArrowRight size={19} /></button>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button className="btn bg-white hover:bg-butter" onClick={() => finish('/login?mode=login')}>Log in</button>
            <button className="btn bg-butter hover:bg-white" onClick={() => finish('/login?mode=signup')}>Sign up</button>
          </div>
        </div>
      </motion.div>
    </div>, document.body);
}
