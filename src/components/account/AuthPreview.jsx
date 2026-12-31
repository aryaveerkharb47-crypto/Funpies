import { useState } from 'react';
import { ArrowLeft, Lock, Mail, User } from 'lucide-react';
import { Divider, Field, PhoneField, ProviderButton, Swap, Tabs } from './AuthUI.jsx';

/** Login and sign-up screens for show. Nothing typed here is sent or stored, and nobody is ever logged in. */
export default function AuthPreview({ initial = 'login' }) {
  const [mode, setMode] = useState(initial), [view, setView] = useState('start'), [tried, setTried] = useState('');
  const go = (v) => { setView(v); setTried(''); };
  const submit = (what) => (e) => { e.preventDefault(); e.currentTarget.reset(); setTried(what); };
  const login = mode === 'login';
  return (
    <div className="p-6 sm:p-8">
      <h2 className="title-md px-10 text-center">{view === 'forgot' ? 'Reset your password' : login ? 'Welcome back' : 'Create your account'}</h2>
      <p className="mt-2 text-center text-[15px] text-soft">{login ? 'Log in to your FUNPIES kitchen.' : 'Join FUNPIES and keep your recipes with you.'}</p>
      <p className="mt-4 rounded-2xl bg-butter px-4 py-3 text-[14px] font-semibold">Preview only. Sign-in is not connected yet, so please do not enter a real password.</p>
      {view === 'start' ? <div className="mt-5"><Tabs options={[['login', 'Log in'], ['signup', 'Sign up']]} value={mode} onChange={(v) => { setMode(v); setTried(''); }} /></div>
        : <button type="button" onClick={() => go('start')} className="mt-3 flex min-h-11 items-center gap-2 font-bold"><ArrowLeft size={19} />Back</button>}
      <Swap id={view === 'start' ? `start-${mode}` : view}>
        {view === 'start' && (
          <div className="mt-4 grid gap-3">
            <ProviderButton id="apple" onClick={() => setTried('Apple sign-in is')} />
            <ProviderButton id="google" onClick={() => setTried('Google sign-in is')} />
            <ProviderButton id="phone" onClick={() => go('phone')} />
            <Divider>or use your email</Divider>
            <form onSubmit={submit(login ? 'Email login is' : 'Email sign-up is')} className="grid gap-3">
              {!login && <Field label="Your name" icon={User} maxLength={40} autoComplete="off" />}
              <Field label="Email" icon={Mail} type="email" autoComplete="off" placeholder="you@example.com" />
              <Field label="Password" icon={Lock} type="password" minLength={8} autoComplete="off" hint={login ? undefined : 'At least 8 characters'} />
              {login && <button type="button" onClick={() => go('forgot')} className="min-h-11 justify-self-end text-[15px] font-bold text-leaf underline">Forgot password?</button>}
              <button className="btn btn-main min-h-[52px]">{login ? 'Log in' : 'Create account'}</button>
            </form>
          </div>)}
        {view === 'phone' && <form onSubmit={submit('Phone sign-in is')} className="mt-2 grid gap-4"><PhoneField hint="We would text you a code to confirm the number." /><button className="btn btn-main min-h-[52px]">Send code</button></form>}
        {view === 'forgot' && <form onSubmit={submit('Password reset is')} className="mt-2 grid gap-4"><Field label="Email" icon={Mail} type="email" autoComplete="off" /><button className="btn btn-main min-h-[52px]">Send reset link</button></form>}
      </Swap>
      {tried && <p role="status" className="mt-4 rounded-2xl bg-peach/60 p-4 font-semibold">{tried} not available yet. Nothing was sent or saved.</p>}
    </div>
  );
}
