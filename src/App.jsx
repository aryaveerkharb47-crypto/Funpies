import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Footer, Header } from './components/Layout.jsx';
import { NAV } from './components/services.js';
import { LogoLoader } from './components/Logo.jsx';
import { AccountProvider } from './components/account/AccountProvider.jsx';
import { BuzoProvider } from './components/buzo/BuzoProvider.jsx';
import AuthGate from './components/account/AuthGate.jsx';
import BuzoDock from './components/buzo/BuzoDock.jsx';
import { Notice } from './components/ui.jsx';
import Home from './pages/Home.jsx';

const loaders = [];
const PageFailed = () => <div className="grid min-h-[80vh] place-items-center px-4 pt-28 pb-16"><Notice title="This page did not load" action={<button className="btn btn-main" onClick={() => location.reload()}>Try again</button>}>Please check your connection and try again.</Notice></div>;
/**
 * Loads a page when it is opened. After an update, a tab left open may ask for files that no longer exist,
 * so the first failure loads the new version. If that does not help, people see a message, not a blank screen.
 */
const page = (load) => {
  loaders.push(load);
  return lazy(() => load().catch(() => {
    if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem('fp-reloaded')) < 60_000) return { default: PageFailed };
    sessionStorage.setItem('fp-reloaded', Date.now()); location.reload();
    return new Promise(() => {}); // keep the loader up until the page reloads
  }));
};
const Generate = page(() => import('./pages/Generate.jsx'));
const Recipes = page(() => import('./pages/Recipes.jsx'));
const Recipe = page(() => import('./pages/Recipe.jsx'));
const Diets = page(() => import('./pages/Diets.jsx'));
const Diet = page(() => import('./pages/Diet.jsx'));
const Planner = page(() => import('./pages/Planner.jsx'));
const Produce = page(() => import('./pages/Produce.jsx'));
const Nutrition = page(() => import('./pages/Nutrition.jsx'));
const Collections = page(() => import('./pages/Collections.jsx'));
const Pricing = page(() => import('./pages/Pricing.jsx'));
const Login = page(() => import('./pages/Login.jsx'));
const ResetPassword = page(() => import('./pages/ResetPassword.jsx'));
const Account = page(() => import('./pages/Account.jsx'));
const Admin = page(() => import('./pages/Admin.jsx'));
const AskBuzo = page(() => import('./pages/AskBuzo.jsx'));
const Saved = page(() => import('./pages/Saved.jsx'));

const TITLES = { '/login': 'Log in', '/reset-password': 'New password', '/account': 'My dashboard', '/admin': 'Owner dashboard' };

const NotFound = () => (
  <div className="grid min-h-[80vh] place-items-center px-4 pt-28 pb-16"><Notice title="This plate is empty" action={<Link className="btn btn-main" to="/">Go to the homepage</Link>}>The page you were looking for is not here.</Notice></div>
);

export default function App() {
  const { pathname, state, hash } = useLocation();
  // Links such as /pricing#questions: wait for the page to arrive, then go to that part.
  useEffect(() => { if (!hash || hash.includes('=')) return; const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 500); return () => clearTimeout(t); }, [pathname, hash]);
  useEffect(() => {
    if (!state?.keepScroll) window.scrollTo(0, 0);
    const label = NAV.find(([to]) => to === pathname)?.[1] ?? TITLES[pathname];
    if (label) document.title = pathname === '/' ? 'FUNPIES by Buzo | AI recipes, food and diets' : `${label} | FUNPIES`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  // Once the first page is up, fetch the others quietly so moving between pages does not flash a loader.
  useEffect(() => { const t = setTimeout(() => loaders.forEach((load) => load().catch(() => {})), 2500); return () => clearTimeout(t); }, []);
  return (
    <AccountProvider><BuzoProvider>
      <Header />
      <motion.main id="main" key={state?.keepScroll ? 'kept' : pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .45 }}>
        <Suspense fallback={<div className="pt-28"><LogoLoader /></div>}>
          <AuthGate><Routes>
            <Route path="/" element={<Home />} />
            <Route path="/generate" element={<Generate />} />
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/recipe/:slug" element={<Recipe />} />
            <Route path="/diets" element={<Diets />} />
            <Route path="/diets/:slug" element={<Diet />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/produce" element={<Produce />} />
            <Route path="/nutrition" element={<Nutrition />} />
            <Route path="/saved" element={<Saved />} />
            <Route path="/buzo" element={<AskBuzo />} />
            <Route path="/mimi" element={<Navigate to="/buzo" replace />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/account" element={<Account />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes></AuthGate>
        </Suspense>
      </motion.main>
      <Footer />
      <BuzoDock />
    </BuzoProvider></AccountProvider>
  );
}
