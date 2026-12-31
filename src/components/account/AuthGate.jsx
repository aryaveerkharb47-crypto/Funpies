import { useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, useReducedMotion } from 'framer-motion';
import { useAccount } from './AccountProvider.jsx';
import Onboarding from './Onboarding.jsx';
import { Intro } from '../../pages/Home.jsx';
import { LogoLoader } from '../Logo.jsx';
import { Notice } from '../ui.jsx';
import { emailLink } from '../../lib/emailLink.js';

const OPEN = ['/login', '/reset-password'];

/** A first visit: the logo reveal, then language with log in and sign up. */
function Welcome() {
  const still = useReducedMotion();
  const [intro, setIntro] = useState(() => !still && !sessionStorage.getItem('fp-intro'));
  const done = useRef(() => { sessionStorage.setItem('fp-intro', '1'); setIntro(false); }).current;
  return (
    <div className="min-h-svh bg-mist">
      <AnimatePresence>{intro && <Intro onDone={done} />}</AnimatePresence>
      {!intro && <Onboarding onDone={() => { localStorage.setItem('fp-onboarded', '1'); sessionStorage.setItem('fp-next', '/'); }} />}
    </div>
  );
}

/**
 * Shows the site to people who are logged in, and the login screens to everyone else.
 * This decides what is on screen. The server does its own checks for accounts, limits and the owner dashboard.
 * Without Supabase in .env there is nothing to log in to, so the site stays open as a preview.
 */
export default function AuthGate({ children }) {
  const { ready, config, auth, signedIn } = useAccount(), { pathname, search } = useLocation();
  if (!ready) return <div className="grid min-h-svh place-items-center bg-mist"><LogoLoader label="One moment" /></div>;
  if (config.failed || (config.accounts && !auth))
    return <div className="grid min-h-svh place-items-center bg-mist px-4 pt-28 pb-16"><Notice title="Login is not responding" action={<button className="btn btn-main" onClick={() => location.reload()}>Try again</button>}>We could not reach the login service. Please try again in a minute.</Notice></div>;
  if (!auth || signedIn || OPEN.includes(pathname)) return children;
  if (pathname === '/' && !emailLink.error && !localStorage.getItem('fp-onboarded')) return <Welcome />;
  return <Navigate to="/login" state={{ next: pathname + search }} replace />;
}
