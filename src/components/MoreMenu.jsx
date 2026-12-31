import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Languages, LogOut, MoreHorizontal, UserRound } from 'lucide-react';
import { useAccount } from './account/AccountProvider.jsx';
import AuthPreview from './account/AuthPreview.jsx';
import LanguagePicker from './account/LanguagePicker.jsx';
import { Modal } from './ui.jsx';

/** The ⋯ button in the top bar. */
export default function MoreMenu() {
  const { language, setLanguage, config, signedIn, signOut } = useAccount(), navigate = useNavigate(), { pathname } = useLocation();
  const [open, setOpen] = useState(false), [panel, setPanel] = useState(null);
  const box = useRef(), button = useRef();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e) => !box.current.contains(e.target) && setOpen(false);
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); button.current.focus(); } };
    addEventListener('pointerdown', away); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', key); };
  }, [open]);
  const show = (next) => {
    setOpen(false);
    if (next === 'logout') return signOut();
    // Once real accounts are switched on, the working login page takes over from the preview.
    if (next === 'account' && (config?.accounts || config?.failed)) return navigate('/login');
    setPanel(next);
  };
  return (
    <div ref={box} className="relative shrink-0">
      <button ref={button} type="button" onClick={() => setOpen(!open)} aria-label="More options" aria-expanded={open} className="grid size-11 place-items-center rounded-full max-[430px]:size-9 bg-current/10 transition-colors hover:bg-current/20"><MoreHorizontal size={22} /></button>
      <AnimatePresence>
        {open && (
          <motion.ul initial={{ opacity: 0, y: -8, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: .96 }} transition={{ duration: .18 }}
            className="absolute top-[calc(100%+14px)] right-0 w-60 origin-top-right rounded-3xl bg-white p-2 text-ink shadow-[0_24px_50px_-20px_rgb(20_56_42/.55)]">
            {[['language', 'Change Language', Languages], signedIn ? ['logout', 'Log Out', LogOut] : ['account', 'Login / Sign Up', UserRound]].map(([id, label, Icon]) => (
              <li key={id}><button type="button" onClick={() => show(id)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left font-bold hover:bg-mist"><Icon size={19} className="text-leaf" />{label}</button></li>))}
          </motion.ul>
        )}
      </AnimatePresence>
      {panel && createPortal(
        <Modal title={panel === 'language' ? 'Change language' : 'Log in or sign up'} onClose={() => setPanel(null)}>
          {panel === 'account' ? <AuthPreview /> : (
            <div className="p-6"><h2 className="title-md pr-12">Change language</h2><p className="mt-2 mb-4 text-[15px] text-soft">Buzo writes recipes and chats in this language. Menus and buttons stay in English for now.</p><LanguagePicker value={language} onChange={setLanguage} className="h-[min(20rem,42svh)]" /></div>
          )}
        </Modal>, document.body)}
    </div>
  );
}
