import { Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { api, useLoad } from '../lib/api.js';
import { useAccount } from '../components/account/AccountProvider.jsx';
import { LogoLoader } from '../components/Logo.jsx';
import { Notice, PageHead, Photo, Rise } from '../components/ui.jsx';

export default function Collections() {
  const { ready, me, openGate } = useAccount();
  const { data, error, retry } = useLoad(api.collections, String(me?.usage.rank));
  return (
    <>
      <PageHead photo="1467003909585-2f8a72700288" colour="bg-butter" title="Premium collections" text="Hand-picked menus with a theme. Buzo follows our kitchen notes for each dish and writes the full recipe." />
      <section className="band"><div className="wrap grid gap-16">
        {error && <Notice title="Collections did not load" action={<button className="btn btn-main" onClick={retry}>Try again</button>}>{error.message}</Notice>}
        {(!data || !ready) && !error && <LogoLoader label="Fetching collections" />}
        {data?.map((c, i) => (
          <Rise key={c.id}><section className="grid gap-7 lg:grid-cols-[5fr_7fr] lg:gap-12"><div className={`relative min-h-64 overflow-hidden rounded-tile ${i % 2 ? 'lg:order-2' : ''}`}><Photo src={c.photo} width={900} className="absolute inset-0 size-full" /></div>
            <div><h2 className="title-lg">{c.title}</h2><p className="mt-2 text-lg text-soft">{c.line}</p>
              {c.dishes ? <ul className="mt-5">{c.dishes.map((d, n) => <li key={d.name}><Link to={`/generate?${new URLSearchParams({ q: d.name, c: `${c.id}/${n}` })}`} className="group flex items-center gap-4 border-t border-ink/12 py-3 hover:text-leaf"><span className="min-w-0 flex-1"><b className="text-lg">{d.name}</b><span className="block text-soft">{d.line}</span></span><ArrowRight size={20} className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></Link></li>)}</ul>
                : <div className="mt-6 rounded-tile bg-mist p-6"><p className="font-semibold">{c.count} dishes, included in Plus and Pro.</p><button className="btn btn-main mt-4" onClick={() => openGate({ code: 'plan_required', plan: 'plus', message: `${c.title} is part of Plus and Pro.` })}><Lock size={18} />Unlock collections</button></div>}
            </div></section></Rise>))}
      </div></section>
    </>
  );
}
