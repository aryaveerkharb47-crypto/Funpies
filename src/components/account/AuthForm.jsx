import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Mail, User } from 'lucide-react';
import { useAccount } from './AccountProvider.jsx';
import { Divider, Field, PhoneField, ProviderButton, Swap, Tabs } from './AuthUI.jsx';
import { phoneProblem, toNumber } from './dialCodes.js';
import { explain } from './authErrors.js';

export default function AuthForm({ initial = 'login', expired = false, onAct }) {
  const { auth, client } = useAccount(), { methods } = auth;
  const [view, setView] = useState(methods.email ? initial : methods.phone ? 'phone' : initial);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [note, setNote] = useState(''), [phone, setPhone] = useState('');
  const [address, setAddress] = useState(''), [pause, setPause] = useState(0); // who we emailed, and seconds until we may again
  useEffect(() => { if (!pause) return; const t = setTimeout(() => setPause(pause - 1), 1000); return () => clearTimeout(t); }, [pause]);
  const go = (v) => { onAct?.(); setView(v); setError(''); setNote(''); };
  const back = `${location.origin}/login`;

  const run = (job) => async (e) => {
    e?.preventDefault();
    const form = e?.currentTarget?.tagName === 'FORM' ? Object.fromEntries(new FormData(e.currentTarget)) : {};
    onAct?.(); setBusy(true); setError(''); setNote('');
    try { const { error: err, data } = await job(client().auth, form); if (err) throw err; return data; } catch (err) { if (err.code === 'email_not_confirmed') { setAddress(form.email); setView('sent'); } setError(explain(err)); } finally { setBusy(false); }
  };
  // A successful login is noticed by AccountProvider, and the page around this form moves on.
  const login = run((a, f) => a.signInWithPassword({ email: f.email, password: f.password }));
  const signup = run(async (a, f) => {
    const r = await a.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.name.trim() }, emailRedirectTo: back } });
    // Supabase does not call a repeat sign-up an error. It answers with a user who has no identities.
    if (!r.error && r.data.user?.identities?.length === 0) throw { code: 'user_already_exists' };
    if (!r.error && !r.data.session) { setAddress(f.email); setPause(60); setView('sent'); }
    return r;
  });
  const resend = run(async (a, f) => {
    const to = f.email ?? address, r = await a.resend({ type: 'signup', email: to, options: { emailRedirectTo: back } });
    if (!r.error) { setAddress(to); setPause(60); setView('sent'); setNote(`If ${to} is waiting to be confirmed, a new link is on its way.`); }
    return r;
  });
  const forgot = run(async (a, f) => { const r = await a.resetPasswordForEmail(f.email, { redirectTo: `${location.origin}/reset-password` }); if (!r.error) setNote(`If ${f.email} has an account, a reset link is on its way.`); return r; });
  const checked = (f) => { const number = toNumber(f.phone, f.country), code = phoneProblem(number); if (code) throw { code }; return number; };
  const sendCode = run(async (a, f) => {
    const again = !f.phone, number = again ? phone : checked(f);
    const r = await a.signInWithOtp({ phone: number });
    if (r.error?.code === 'validation_failed') throw { code: 'bad_phone' };
    if (!r.error) { setPhone(number); setPause(60); setView('code'); if (again) setNote('A new code is on its way.'); }
    return r;
  });
  const checkCode = run((a, f) => a.verifyOtp({ phone, token: f.code.trim(), type: 'sms' }));
  const phoneLogin = run(async (a, f) => { const r = await a.signInWithPassword({ phone: checked(f), password: f.password }); if (r.error?.code === 'invalid_credentials') throw { code: 'phone_login' }; return r; });
  const social = (provider) => run(async (a) => { sessionStorage.setItem('fp-provider', provider); const r = await a.signInWithOAuth({ provider, options: { redirectTo: back } }); if (r.error) sessionStorage.removeItem('fp-provider'); return r; });

  const email = <Field label="Email" name="email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" />;
  const submit = (text) => <button className="btn btn-main min-h-[52px] w-full" disabled={busy}>{busy ? 'One moment' : text}</button>;
  const start = ['login', 'signup'].includes(view);
  const providers = (methods.apple || methods.google || (methods.phone && methods.email)) && (
    <div className="grid gap-3">
      {methods.apple && <ProviderButton id="apple" disabled={busy} onClick={social('apple')} />}
      {methods.google && <ProviderButton id="google" disabled={busy} onClick={social('google')} />}
      {methods.phone && methods.email && <ProviderButton id="phone" onClick={() => go('phone')} />}
    </div>);
  return (
    <div>
      {start && methods.email && <div className="mb-5"><Tabs options={[['login', 'Log in'], ...(methods.signUp ? [['signup', 'Sign up']] : [])]} value={view} onChange={go} /></div>}
      {!start && (view !== 'phone' || methods.email) && <button type="button" onClick={() => go(['code', 'phonepass'].includes(view) ? 'phone' : 'login')} className="mb-4 flex min-h-11 items-center gap-2 font-bold"><ArrowLeft size={19} />Back</button>}

      <Swap id={view}>
        {start && methods.email && (
          <div className="grid gap-4">
            {providers}
            {providers && <Divider>or use your email</Divider>}
            {view === 'login' && <form onSubmit={login} className="grid gap-4">{email}<Field label="Password" name="password" type="password" icon={Lock} autoComplete="current-password" /><button type="button" onClick={() => go('forgot')} className="min-h-11 justify-self-end text-[15px] font-bold text-leaf underline">Forgot password?</button>{submit('Log in')}{expired && <button type="button" onClick={() => go('resend')} className="min-h-11 font-bold text-leaf underline">Send a new confirmation link</button>}</form>}
            {view === 'signup' && <form onSubmit={signup} className="grid gap-4"><Field label="Your name" name="name" icon={User} maxLength={40} autoComplete="name" />{email}<Field label="Password" name="password" type="password" icon={Lock} minLength={8} autoComplete="new-password" hint="At least 8 characters" />{submit('Create account')}</form>}
          </div>)}
        {view === 'sent' && (
          <div className="grid gap-4">
            <h2 className="title-md">Confirm your email</h2>
            <p>Open the link we sent to <b className="break-words">{address}</b> to finish. It can take a few minutes, so check your spam folder too.</p>
            <button type="button" onClick={resend} disabled={busy || pause > 0} className="btn btn-soft min-h-[52px] w-full">{busy ? 'One moment' : pause ? `Send it again in ${pause}s` : 'Send it again'}</button>
          </div>)}
        {view === 'resend' && <form onSubmit={resend} className="grid gap-4"><p>Tell us your email and we’ll send a new link to confirm your account.</p>{email}{submit('Send new link')}</form>}
        {view === 'forgot' && <form onSubmit={forgot} className="grid gap-4"><p>Tell us your email and we’ll send a link to choose a new password.</p>{email}{submit('Send reset link')}</form>}
        {view === 'phone' && (
          <div className="grid gap-4">
            <form onSubmit={sendCode} className="grid gap-4"><PhoneField hint="We’ll text you a code to confirm the number." />{submit('Send code')}<button type="button" onClick={() => go('phonepass')} className="min-h-11 font-bold text-leaf underline">Log in with a password instead</button></form>
            {!methods.email && (methods.apple || methods.google) && <><Divider>or</Divider>{providers}</>}
          </div>)}
        {view === 'phonepass' && <form onSubmit={phoneLogin} className="grid gap-4"><PhoneField /><Field label="Password" name="password" type="password" icon={Lock} autoComplete="current-password" hint="Set one in your dashboard after your first login with a code" /><button type="button" onClick={() => go('phone')} className="min-h-11 justify-self-start font-bold text-leaf underline">Forgot password? Get a code instead</button>{submit('Log in')}</form>}
        {view === 'code' && <form onSubmit={checkCode} className="grid gap-4"><p>We sent a 6-digit code to <b>{phone}</b>.</p><Field label="Code" name="code" icon={KeyRound} inputMode="numeric" autoComplete="one-time-code" pattern="\s*\d{6}\s*" maxLength={8} autoFocus />{submit('Continue')}<button type="button" onClick={sendCode} disabled={busy || pause > 0} className="btn btn-soft min-h-[52px] w-full">{pause ? `Send again in ${pause}s` : 'Send again'}</button></form>}
      </Swap>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-peach/60 p-4 font-semibold">{error}</p>}
      {note && <p role="status" className="mt-4 rounded-2xl bg-mint p-4 font-semibold">{note}</p>}
    </div>
  );
}
