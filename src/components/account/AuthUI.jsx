import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Eye, EyeOff, Smartphone } from 'lucide-react';
import { countries } from './dialCodes.js';

/* The building blocks of the login screens, shared by the working form and the preview. */

export const AppleLogo = () => <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.040.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.090 1.013 1.454 2.208 3.090 3.792 3.039 1.520-.065 2.090-.987 3.935-.987 1.831 0 2.350.987 3.960.948 1.637-.026 2.676-1.480 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.220-4.857-.026-3.040 2.480-4.494 2.597-4.559-1.429-2.090-3.623-2.324-4.390-2.376-2-.156-3.675 1.090-4.61 1.090zM15.530 3.830c.843-1.012 1.400-2.427 1.245-3.830-1.207.052-2.662.805-3.532 1.818-.780.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" /></svg>;
export const GoogleLogo = () => <svg viewBox="0 0 48 48" width="21" height="21" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>;

const PROVIDERS = {
  apple: ['Continue with Apple', AppleLogo, 'bg-black text-white hover:bg-[#1d1d1f]'],
  google: ['Continue with Google', GoogleLogo, 'border border-[#747775]/45 bg-white text-[#1f1f1f] hover:bg-[#f7f8f8]'],
  phone: ['Continue with Phone Number', () => <Smartphone size={21} aria-hidden="true" />, 'border border-ink/20 bg-white text-ink hover:bg-mist'],
};
/** One height and one shape for every way of signing in, with the logo held at the left. */
export const ProviderButton = ({ id, ...props }) => {
  const [label, Logo, look] = PROVIDERS[id];
  // On narrow phones the logo sits beside the words, so the label stays on one line.
  return <button type="button" className={`btn relative min-h-[52px] w-full px-12 text-[16px] max-[440px]:gap-2 max-[440px]:px-2 max-[440px]:text-[15px] max-[340px]:text-[14px] ${look}`} {...props}><span className="absolute left-5 grid place-items-center max-[440px]:static"><Logo /></span>{label}</button>;
};

export const Divider = ({ children }) => <p className="flex items-center gap-3 text-[14px] text-soft before:h-px before:flex-1 before:bg-ink/15 after:h-px after:flex-1 after:bg-ink/15">{children}</p>;

export const Tabs = ({ options, value, onChange }) => (
  <div role="group" aria-label="Log in or sign up" className="grid auto-cols-fr grid-flow-col rounded-full bg-mist p-1">
    {options.map(([v, label]) => (
      <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className="relative min-h-11 rounded-full font-bold">
        {value === v && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-full bg-white shadow-sm" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<span className="relative">{label}</span></button>))}
  </div>
);

/** A labelled input with an icon inside. Password fields can be shown. */
export function Field({ label, hint, icon: Icon, type = 'text', ...props }) {
  const [shown, setShown] = useState(false), secret = type === 'password';
  return (
    <div>
      <label className="block text-[15px] font-semibold">{label}
        <span className="relative mt-1.5 block">
          {Icon && <Icon size={19} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-soft" />}
          <input className={`field min-h-[52px] font-normal ${Icon ? 'pl-11' : ''} ${secret ? 'pr-12' : ''}`} required type={secret && shown ? 'text' : type} {...props} />
          {secret && <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown} className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-soft hover:text-ink">{shown ? <EyeOff size={19} /> : <Eye size={19} />}</button>}
        </span>
      </label>
      {hint && <p className="mt-1.5 text-[14px] text-soft">{hint}</p>}
    </div>
  );
}

/** Country code and number. The form receives them as "country" and "phone". */
export function PhoneField({ hint }) {
  const [iso, setIso] = useState('IN'), country = countries.find((c) => c.iso === iso);
  return (
    <div>
      <label htmlFor="auth-phone" className="block text-[15px] font-semibold">Phone number</label>
      <div className="mt-1.5 flex gap-2">
        <div className="relative shrink-0 rounded-2xl focus-within:ring-2 focus-within:ring-leaf">
          <span aria-hidden="true" className="field flex min-h-[52px] items-center gap-1.5 whitespace-nowrap">{country.flag} {country.dial}<ChevronDown size={16} className="text-soft" /></span>
          <select name="country" aria-label="Country code" value={iso} onChange={(e) => setIso(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0">
            {countries.map((c) => <option key={c.iso} value={c.iso}>{c.flag} {c.name} ({c.dial})</option>)}
          </select>
        </div>
        <span className="relative min-w-0 flex-1"><Smartphone size={19} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-soft" />
          <input id="auth-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required placeholder={iso === 'IN' ? '98765 43210' : 'Phone number'} className="field min-h-[52px] pl-11" /></span>
      </div>
      {hint && <p className="mt-1.5 text-[14px] text-soft">{hint}</p>}
    </div>
  );
}

/** Slides the next screen in when the person switches between them. */
export const Swap = ({ id, children }) => (
  <AnimatePresence mode="wait" initial={false}><motion.div key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .2 }}>{children}</motion.div></AnimatePresence>
);
