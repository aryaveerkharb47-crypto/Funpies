import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAccount } from '../components/account/AccountProvider.jsx';
import { explain } from '../components/account/authErrors.js';
import { LogoLoader } from '../components/Logo.jsx';
import { Notice } from '../components/ui.jsx';

/** Opened from the reset email, which signs the person in for this one change. */
export default function ResetPassword() {
  const { ready, signedIn, client } = useAccount(), navigate = useNavigate();
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  if (!ready) return <div className="pt-28"><LogoLoader label="Checking your link" /></div>;
  if (!signedIn) return <div className="px-4 pt-36 pb-24"><Notice title="This link has expired" action={<Link className="btn btn-main" to="/login?mode=login">Back to login</Link>}>Reset links work once and only for a short time. Ask for a new one from the login page.</Notice></div>;
  const save = async (e) => {
    e.preventDefault();
    const { one, two } = Object.fromEntries(new FormData(e.currentTarget));
    if (one !== two) return setError('The two passwords are different.');
    setBusy(true); setError('');
    const { error: err } = await client().auth.updateUser({ password: one });
    setBusy(false);
    err ? setError(explain(err)) : navigate('/account', { state: { note: 'Your new password is saved.' } });
  };
  return (
    <section className="bg-mist px-4 pt-36 pb-24"><form onSubmit={save} className="mx-auto grid max-w-md gap-4 rounded-tile bg-cream p-7 sm:p-9">
      <h1 className="title-lg">Choose a new password</h1>
      {[['one', 'New password'], ['two', 'Repeat it']].map(([n, l]) => <label key={n} className="font-semibold">{l}<input name={n} type="password" minLength={8} required autoComplete="new-password" className="field mt-1.5 font-normal" /></label>)}
      {error && <p role="alert" className="font-semibold text-clay">{error}</p>}<button className="btn btn-main" disabled={busy}>Save password</button></form></section>
  );
}
