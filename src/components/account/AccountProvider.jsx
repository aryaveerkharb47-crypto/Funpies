import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, hooks } from '../../lib/api.js';
import '../../lib/emailLink.js'; // must read the address before Supabase does
import { DEFAULT_PLANS } from '../../../shared/plans.js';
import UpgradeDialog from './UpgradeDialog.jsx';
import PaymentStatus from './PaymentStatus.jsx';

const Context = createContext(null);
export const useAccount = () => useContext(Context);

const savedLanguage = () => localStorage.getItem('fp-lang') || 'en';
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

let script;
const loadRazorpay = () => (script ??= new Promise((done, fail) => {
  const el = Object.assign(document.createElement('script'), { src: 'https://checkout.razorpay.com/v1/checkout.js', onload: () => done(window.Razorpay), onerror: () => { script = null; el.remove(); fail(new Error('The payment window could not load. Please check your connection or ad blocker.')); } });
  document.head.append(el);
}));

/** Who is logged in, what their plan allows, and the pop-ups for upgrading and paying. */
export function AccountProvider({ children }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);    // sign-in methods and plans
  const [session, setSession] = useState(undefined); // undefined while checking
  const [me, setMe] = useState(null), [meError, setMeError] = useState(null);
  const [gate, setGate] = useState(null);        // why the upgrade pop-up is open
  const [payment, setPayment] = useState(null);  // { step, plan, message }
  const [language, setLang] = useState(savedLanguage);
  // The plan a visitor has picked. It is only a preference: what they can use is decided by the server.
  const [selected, setSelected] = useState(() => { const s = localStorage.getItem('fp-plan'); return ['free', 'plus', 'pro'].includes(s) ? s : null; });
  const choosePlan = useCallback((id) => { localStorage.setItem('fp-plan', id); setSelected(id); }, []);
  useEffect(() => { const sync = (e) => e.key === 'fp-plan' && setSelected(e.newValue); addEventListener('storage', sync); return () => removeEventListener('storage', sync); }, []);
  const client = useRef(null), starting = useRef(null);

  // Start once. Requests made meanwhile wait for the login check, so none go out half signed in.
  useEffect(() => {
    starting.current = (async () => {
      const broken = { auth: null, accounts: false, plans: DEFAULT_PLANS, failed: true };
      let found = await api.config().catch(() => broken);
      if (found.auth) try {
        const { createClient } = await import('@supabase/supabase-js');
        const sb = (client.current = createClient(found.auth.url, found.auth.key));
        const { data } = await Promise.race([sb.auth.getSession(), wait(15_000).then(() => { throw new Error('The login service took too long.'); })]);
        setSession(data.session);
        sb.auth.onAuthStateChange((event, next) => {
          setSession(next);
          if (event === 'PASSWORD_RECOVERY') setTimeout(() => navigate('/reset-password'), 0);
        });
      } catch (err) { console.error('Login could not start:', err.message); client.current = null; found = broken; setSession(null); } // the page then offers "Try again"
      else setSession(null);
      setConfig(found);
    })();
    hooks.token = async () => { await starting.current; return (await client.current?.auth.getSession())?.data.session?.access_token ?? null; };
    hooks.language = savedLanguage;
    hooks.gate = (error) => setGate({ code: error.code, message: error.message, plan: error.extra.plan, usage: error.extra.usage });
    hooks.usage = (usage) => setMe((m) => m && { ...m, usage });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const userId = session?.user?.id;
  const refresh = useCallback(async () => {
    try { const fresh = await api.me(); setMe(fresh); setMeError(null); return fresh; } catch (err) { setMeError(err); return null; }
  }, []);
  useEffect(() => {
    if (!userId) { setMe(null); setMeError(null); return; }
    refresh().then((fresh) => {
      if (!fresh) return;
      // The choice made before signing up wins the first time, then the account remembers it.
      if (fresh.language === 'en' && savedLanguage() !== 'en') api.updateMe({ language: savedLanguage() }).then(setMe, () => {});
      else { localStorage.setItem('fp-lang', fresh.language); setLang(fresh.language); }
    });
  }, [userId, refresh]);

  const setLanguage = useCallback((code) => {
    localStorage.setItem('fp-lang', code); setLang(code);
    if (userId) api.updateMe({ language: code }).then(setMe, () => {});
  }, [userId]);
  const signOut = useCallback(async () => {
    const { error } = (await client.current?.auth.signOut()) ?? {};
    // Supabase could not be reached, so it kept the login. Forget it on this device anyway.
    if (error) { Object.keys(localStorage).filter((k) => /^sb-.+-auth-token/.test(k)).forEach((k) => localStorage.removeItem(k)); location.assign('/'); return; }
    setMe(null); navigate('/');
  }, [navigate]);

  /** Opens Razorpay. The plan only changes once the server has confirmed the payment with Razorpay. */
  const checkout = useCallback(async (plan) => {
    setGate(null);
    if (!userId) return navigate('/login', { state: { next: '/pricing' } });
    setPayment({ step: 'opening', plan });
    try {
      const [order, Razorpay] = await Promise.all([api.subscribe(plan), loadRazorpay()]);
      let failure = '';
      const confirm = async (answer) => {
        setPayment({ step: 'confirming', plan });
        try {
          let { active, account } = await api.verifyPayment({ subscriptionId: order.subscriptionId, paymentId: answer.razorpay_payment_id, signature: answer.razorpay_signature });
          for (let i = 0; !active && i < 10; i++) { await wait(4000); account = (await refresh()) ?? account; active = account.usage.plan === plan; }
          setMe(account);
          setPayment({ step: active ? 'done' : 'pending', plan });
        } catch (err) { setPayment({ step: 'pending', plan, message: err.message }); refresh(); }
      };
      const box = new Razorpay({
        key: order.keyId, subscription_id: order.subscriptionId, name: 'FUNPIES', description: `${order.planName}, monthly`, image: `${location.origin}/buzo-face.webp`,
        prefill: order.prefill, theme: { color: '#1c6b42' }, handler: confirm,
        modal: { ondismiss: () => setPayment(failure ? { step: 'failed', plan, message: failure } : null) },
      });
      box.on('payment.failed', (r) => { failure = r.error?.description || 'The payment did not go through.'; });
      setPayment(null); // our pop-up must close first, or it would sit on top of Razorpay's window
      box.open();
    } catch (err) { setPayment({ step: 'failed', plan, message: err.message }); }
  }, [userId, navigate, refresh]);

  const ready = !!config && session !== undefined && (!userId || !!me || !!meError);
  const value = useMemo(() => ({ ready, config, auth: config?.auth ?? null, plans: config?.plans ?? DEFAULT_PLANS, signedIn: !!userId, email: session?.user?.email, me, meError, setMe, refresh, language, setLanguage, signOut, checkout, selected, choosePlan, openGate: setGate, client: () => client.current }),
    [ready, config, userId, session, me, meError, refresh, language, setLanguage, signOut, checkout, selected, choosePlan]);
  return (
    <Context.Provider value={value}>
      {children}
      {gate && <UpgradeDialog gate={gate} onClose={() => setGate(null)} />}
      {payment && <PaymentStatus {...payment} onClose={() => setPayment(null)} />}
    </Context.Provider>
  );
}
