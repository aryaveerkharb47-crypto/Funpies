import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { Bookmark, Menu, X } from 'lucide-react';
import Logo from './Logo.jsx';
import { ByBuzo } from './buzo/ByBuzo.jsx';
import { useAccount } from './account/AccountProvider.jsx';
import MoreMenu from './MoreMenu.jsx';
import ServiceMenu from './ServiceMenu.jsx';
import { BAR, SERVICES } from './services.js';
import { Count, FoodSearch } from './ui.jsx';

function AccountButton() {
  const { me, signedIn, auth } = useAccount();
  if (!auth && !signedIn) return <Link to="/saved" aria-label="My Cookbook, saved recipes" title="My Cookbook" className="hidden size-11 shrink-0 place-items-center rounded-full bg-mist text-ink hover:bg-butter xl:grid"><Bookmark size={19} /></Link>;
  if (!signedIn) return <Link to="/login" className="btn btn-main min-h-11 shrink-0 px-5 text-[15px] max-sm:hidden">Log in</Link>;
  return (
    <Link to="/account" aria-label={`My dashboard${me ? `, ${me.usage.remaining} AI recipes left` : ''}`} className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-mist p-1 font-bold text-ink transition-colors hover:bg-butter sm:pr-3.5 max-[430px]:min-h-9 max-[430px]:p-0">
      <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-ink text-white">{(me?.name || 'F')[0].toUpperCase()}</span>{me && <span className="text-[15px] max-sm:hidden" title="AI recipes left"><Count value={me.usage.remaining} /> left</span>}</Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false), [raised, setRaised] = useState(false), button = useRef();
  const shut = useCallback(() => setOpen(false), []);
  const { pathname } = useLocation(), { signedIn, auth, config, selected, plans, me } = useAccount();
  // The chosen plan, shown until it is the plan the person actually has.
  const picked = selected && me?.usage.plan !== selected && plans.find((p) => p.id === selected)?.name.replace('Funpies ', '');
  const { scrollY } = useScroll();
  const film = pathname === '/' && (signedIn || config?.accounts === false && !config.failed); // only the homepage film is dark behind the bar
  const solid = raised || open || !film;
  useMotionValueEvent(scrollY, 'change', (y) => setRaised(y > 24));
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (e.key === 'Escape') { setOpen(false); button.current.focus(); } };
    addEventListener('keydown', close);
    document.documentElement.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', close); document.documentElement.style.overflow = ''; };
  }, [open]);
  return (
    <motion.header layoutRoot className="fixed inset-x-0 top-0 z-40 px-3 pt-3">
      <a href="#main" className="btn btn-main absolute top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className={`mx-auto flex max-w-[1340px] items-center justify-between gap-2 rounded-full py-2 sm:gap-4 pr-2 pl-6 max-[430px]:gap-1 max-[430px]:pl-3 transition-[background-color,box-shadow] duration-500 ${solid ? 'bg-white text-ink shadow-[0_12px_40px_-20px_rgb(18_61_43/.55)]' : 'text-white'}`}>
        <Link to="/" aria-label="FUNPIES by Buzo, home" className="shrink-0 py-0.5"><Logo decorative className="h-[34px] w-auto" /><ByBuzo className="-mt-0.5 justify-end text-[14px]" /></Link>
        <nav aria-label="Main" className="ml-auto hidden xl:block">
          <ul className="flex">
            {BAR.map(({ to, name, about }) => (
              <li key={to}><NavLink to={to} title={about} className="relative block rounded-full px-2 py-2.5 text-[15px] whitespace-nowrap min-[1400px]:px-3.5 min-[1400px]:text-[15.5px] font-semibold hover:opacity-75">
                {({ isActive }) => <>{isActive && <motion.span layoutId="nav-pill" className={`absolute inset-0 rounded-full ${solid ? 'bg-mint' : 'bg-white/20'}`} transition={{ type: 'spring', stiffness: 330, damping: 30 }} />}<span className="relative">{name}</span></>}
              </NavLink></li>
            ))}
          </ul>
        </nav>
        <Link to="/buzo" className={`btn ml-auto min-h-11 shrink-0 gap-2 bg-sage py-1 pr-4 pl-1.5 text-[15px] text-ink hover:bg-mist xl:ml-0 ${signedIn ? 'max-[700px]:pr-1.5 max-[375px]:hidden' : 'max-[460px]:pr-1.5 max-[340px]:hidden'}`}><img src="/buzo-face.webp" alt="" width="36" height="36" className="size-9 rounded-full bg-cream" /><span className={signedIn ? 'max-[700px]:sr-only' : 'max-[460px]:sr-only'}>Ask Buzo</span></Link>
        <AccountButton />
        <MoreMenu />
        <button ref={button} className="btn btn-main relative px-4 max-[430px]:px-3" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu">{open ? <X size={20} /> : <Menu size={20} />}<span className="max-sm:sr-only">{open ? 'Close' : 'Menu'}</span>
          {picked && !open && <span className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full border-2 border-white bg-orange"><span className="sr-only">, {picked} plan selected</span></span>}</button>
      </div>
      <AnimatePresence>
        {open && <ServiceMenu current={pathname} picked={picked} account={signedIn ? ['/account', 'My Dashboard'] : auth ? ['/login', 'Log In or Sign Up'] : null} onClose={shut} />}
      </AnimatePresence>
    </motion.header>
  );
}

export function Footer() {
  const { signedIn, auth } = useAccount();
  const own = [['/buzo', 'Ask Buzo'], ...(signedIn ? [['/account', 'My Dashboard']] : auth ? [['/login', 'Log In'], ['/login?mode=signup', 'Create Account']] : []), ['/pricing#questions', 'Questions']];
  const links = SERVICES.map((x) => [x.to, x.name]);
  const List = ({ title, links }) => <div><h3 className="mb-2 text-lg">{title}</h3><ul>{links.map(([to, l]) => <li key={l}><Link to={to} className="block py-1.5 text-cream/85 hover:text-butter">{l}</Link></li>)}</ul></div>;
  return (
    <footer className="overflow-hidden bg-ink text-cream">
      <div className="wrap pt-16 sm:pt-24">
        <div className="grid gap-12 lg:grid-cols-[5fr_7fr]">
          <div className="max-w-md"><h2 className="title-lg">Where wholesome meets wonderful.</h2><p className="mt-3 mb-6 text-cream/85">What shall we cook next?</p><div className="text-ink"><FoodSearch placeholder="Name any food" /></div></div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:pl-10"><List title="Cook" links={links.slice(0, 5)} /><List title="Savour" links={links.slice(5)} /><List title="Funpies" links={own} /></nav>
        </div>
        <p className="mt-14 max-w-3xl text-[15px] text-cream/80">Nutrition figures are estimates for general information. They are not medical advice. If you have an allergy, a health condition or are pregnant, check labels and speak to a health professional.</p>
        <Logo decorative className="mt-14 w-full" />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4 pb-12"><p className="text-[15px] text-cream/80">© {new Date().getFullYear()} FUNPIES</p><ByBuzo className="text-[clamp(1.5rem,4vw,3.2rem)]" /></div>
      </div>
    </footer>
  );
}
