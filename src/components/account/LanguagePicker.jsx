import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { languages } from '../../../shared/languages.js';
import { FilterBox } from '../ui.jsx';

/** Searchable by English name, native name or code. */
export default function LanguagePicker({ value, onChange, className = 'h-72' }) {
  const [text, setText] = useState('');
  const shown = useMemo(() => { const q = text.trim().toLowerCase(); return languages.filter((l) => !q || `${l.name} ${l.native} ${l.code}`.toLowerCase().includes(q)); }, [text]);
  return (
    <div>
      <FilterBox value={text} onChange={setText} label="Search languages" placeholder={`Search ${languages.length} languages`} />
      <ul className={`mt-3 grid content-start gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 ${className}`} aria-label="Languages">
        {shown.map((l) => <li key={l.code}><button type="button" aria-pressed={l.code === value} onClick={() => onChange(l.code)} className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-2 text-left transition-colors ${l.code === value ? 'bg-ink text-white' : 'bg-white hover:bg-mist'}`}>
          <span className="min-w-0 flex-1"><span className="block truncate font-bold" lang={l.code} dir="auto">{l.native}</span>{l.native !== l.name && <span className="block truncate text-[14px] opacity-80">{l.name}</span>}</span>{l.code === value && <Check size={19} className="shrink-0" />}</button></li>)}
        {!shown.length && <li className="p-4">No language matches “{text}”.</li>}
      </ul>
    </div>
  );
}
