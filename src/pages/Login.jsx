import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Languages } from 'lucide-react';
import { languages } from '../../shared/languages.js';
import { emailLink } from '../lib/emailLink.js';
import { explainReturn } from '../components/account/authErrors.js';
import { useAccount } from '../components/account/AccountProvider.jsx';
import AuthPreview from '../components/account/AuthPreview.jsx';
import AuthForm from '../components/account/AuthForm.jsx';
import LanguagePicker from '../components/account/LanguagePicker.jsx';
import ChefPhoto from '../components/cinema/ChefPhoto.jsx';
import Logo, { LogoLoader } from '../components/Logo.jsx';

/** Logged in: go back to the page that asked for it or to the homepage, or greet someone who has just confirmed their email. */
function Onward() {
  const [{ to, state }] = useState(() => {
    if (emailLink.type === 'signup') return { to: '/account', state: { note: 'Your email is confirmed. Welcome to FUNPIES!' } };
    const next = sessionStorage.getItem('fp-next') || '/';
    return { to: next.startsWith('/') && !next.startsWith('//') ? next : '/' };
  });
  useEffect(() => { emailLink.type = ''; sessionStorage.removeItem('fp-next'); }, []);
  return <Navigate to={to} state={state} replace />;
}

/** Welcome, language, then login or sign up. Returning visitors start at the form. */
export default function Login() {
  const { ready, auth, signedIn, language, setLanguage } = useAccount(), { state } = useLocation(), [params] = useSearchParams();
  const [step, setStep] = useState(() => (localStorage.getItem('fp-lang') || params.get('mode') === 'login' || emailLink.error ? 'form' : 'language'));
  // Google and Apple leave the site, so where to return to has to survive the trip.
  useEffect(() => { if (state?.next) sessionStorage.setItem('fp-next', state.next); }, [state]);
  const navigate = useNavigate();
  const [linkError, setLinkError] = useState(() => emailLink.error && explainReturn(emailLink)), [oldLink] = useState(() => !!emailLink.error && !emailLink.provider);
  // Said once: a refresh should not repeat an old message.
  useEffect(() => { if (emailLink.error) { emailLink.error = ''; navigate('/login', { replace: true, state }); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const move = (to) => setStep(to);

  if (!ready) return <div className="pt-28"><LogoLoader label="One moment" /></div>;
  if (signedIn) return <Onward />;
  if (!auth) return (
    <section className="bg-mist px-4 pt-32 pb-16">
      <div className="mx-auto max-w-md overflow-hidden rounded-tile bg-cream shadow-[0_30px_70px_-40px_rgb(20_56_42/.6)]"><AuthPreview initial={params.get('mode') === 'signup' ? 'signup' : 'login'} /></div>
      <p className="mt-6 text-center">You can use FUNPIES without an account. <Link className="font-bold text-leaf underline" to="/recipes">Browse recipes</Link></p>
    </section>);
  return (
    <section className="relative overflow-hidden bg-mist pt-28 pb-16">
      <div className="wrap relative grid items-center gap-8 lg:min-h-[640px] lg:grid-cols-2 lg:gap-16">
        <div className="text-center lg:text-left"><Logo decorative className="mx-auto w-56 lg:mx-0" /><p className="title-lg mt-5 font-display">Where wholesome meets wonderful.</p><ChefPhoto className="mt-6 lg:mx-0" /></div>
        <div className="rounded-tile bg-cream p-6 sm:p-9"><AnimatePresence mode="wait" initial={false}><motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: .28 }}>
          {step === 'language' && <><h1 className="title-lg">Choose your language</h1><p className="mt-2 mb-5">Buzo writes recipes and chats in this language. Menus and buttons are in English for now.</p><LanguagePicker value={language} onChange={setLanguage} /><button className="btn btn-main mt-5 w-full" onClick={() => { setLanguage(language); move('welcome'); }}>Continue<ArrowRight size={19} /></button></>}
          {step === 'welcome' && <><h1 className="title-lg">Welcome to Funpies</h1><p className="mt-3 text-lg">Deliciously balanced. Thoughtfully prepared. Entirely yours.</p><p className="mt-4">A free account gives you 4 new AI recipes every day, and keeps your saved recipes and meal plans with you on every device.</p><div className="mt-7 grid gap-3">{auth.methods.signUp && <button className="btn btn-main" onClick={() => { params.set('mode', 'signup'); move('form'); }}>Create free account</button>}<button className="btn btn-soft" onClick={() => { params.set('mode', 'login'); move('form'); }}>I already have one</button></div></>}
          {step === 'form' && <>{linkError && <p role="alert" className="mb-5 rounded-2xl bg-peach/60 p-4 font-semibold">{linkError}</p>}<h1 className="sr-only">Log in or sign up</h1><AuthForm initial={params.get('mode') === 'signup' && auth.methods.signUp ? 'signup' : 'login'} expired={oldLink} onAct={() => setLinkError('')} />
            <button className="mt-5 flex min-h-11 items-center gap-2 font-semibold" onClick={() => move('language')}><Languages size={19} className="text-leaf" />{languages.find((l) => l.code === language)?.native}</button></>}
        </motion.div></AnimatePresence></div>
      </div>
    </section>
  );
}
