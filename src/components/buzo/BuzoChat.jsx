import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUp, Clock, Square } from 'lucide-react';
import { generateLink, minutes } from '../../lib/format.js';
import { Photo } from '../ui.jsx';
import { useBuzo } from './BuzoProvider.jsx';

export const STARTERS = ['What can I make with eggs, rice and spinach?', 'How do I stop rice from sticking?', 'What goes well with mango?', 'Plan a balanced lunch for tomorrow'];
const forRecipe = ['Make this vegetarian', 'What can I swap if I am missing something?', 'What should I serve with it?', 'Explain the trickiest step'];
const pop = { initial: { opacity: 0, y: 14, scale: .97 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: .4, ease: [.22, 1, .36, 1] } };

/** Buzo may use **bold** and simple lists. Everything is built as text, never as HTML. */
const inline = (s) => s.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part.replaceAll('**', '')));
const Words = memo(function Words({ text }) {
  const blocks = [];
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const item = /^(?:([-*•])|(\d+)[.)])\s+(.*)/.exec(line), kind = item ? (item[1] ? 'ul' : 'ol') : 'p';
    const last = blocks.at(-1);
    if (item && last?.kind === kind) last.items.push(item[3]);
    else blocks.push(item ? { kind, items: [item[3]], start: Number(item[2]) || 1 } : { kind, text: line });
  }
  return <div dir="auto" className="space-y-2.5 break-words">{blocks.map((b, i) => (b.kind === 'p' ? <p key={i}>{inline(b.text)}</p>
    : <b.kind key={i} {...(b.kind === 'ol' && { start: b.start })} className={`${b.kind === 'ol' ? 'list-decimal' : 'list-disc'} space-y-1 pl-5`}>{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</b.kind>))}</div>;
});

const Face = () => <img src="/buzo-face.webp" alt="" width="40" height="40" className="size-10 shrink-0 self-end rounded-full bg-mist" />;
const Bubble = ({ children }) => <motion.div {...pop} className="flex gap-2.5"><Face /><div className="min-w-0 flex-1 space-y-3">{children}</div></motion.div>;
const Said = ({ children }) => <div className="w-fit max-w-full rounded-3xl rounded-bl-md bg-white px-5 py-3.5">{children}</div>;

const Dish = ({ dish: d, onOpen }) => (
  <motion.li {...pop} className="shrink-0 basis-60 snap-start">
    <Link to={d.slug ? `/recipe/${d.slug}` : generateLink(d.name)} onClick={onOpen} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white">
      <div className="h-32 overflow-hidden"><Photo src={d.photo?.url} width={480} className="size-full transition-transform duration-700 ease-soft group-hover:scale-106" /></div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-xl leading-tight">{d.name}</h3>
        <p className="mt-1 text-[15px] text-soft">{d.tagline}</p>
        <p className="mt-2 text-[15px]">{d.mainIngredients.join(', ')}</p>
        <p className="mt-auto flex flex-wrap items-center gap-x-3 pt-3 text-[14px] font-semibold"><span className="flex items-center gap-1"><Clock size={15} className="text-leaf" aria-hidden="true" />{minutes(d.minutes)}</span><span>{d.diet}</span></p>
        <span className="mt-2 flex items-center gap-1.5 font-bold text-leaf">{d.slug ? 'Open recipe' : 'Create recipe'}<ArrowRight size={17} className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
      </div>
    </Link>
  </motion.li>
);

const Reply = memo(function Reply({ reply, onOpen }) {
  return (
    <Bubble>
      <Said><Words text={reply.message} /></Said>
      {reply.recipes?.length > 0 && <ul className="no-bar -mr-4 flex snap-x gap-3 overflow-x-auto pr-4 pb-1" aria-label="Suggested dishes">{reply.recipes.map((d) => <Dish key={d.name} dish={d} onOpen={onOpen} />)}</ul>}
      {reply.recipes?.some((d) => d.photo?.link) && <p className="text-[13px] text-soft">Photos: {reply.recipes.filter((d) => d.photo?.link).map((d, i) => <span key={d.name}>{i > 0 && '; '}<a className="underline" href={d.photo.link} target="_blank" rel="noreferrer">{d.photo.credit}</a></span>)}</p>}
    </Bubble>
  );
});

/** The conversation itself. Used on the Ask Buzo page and in the pop-up on every other page. */
export default function BuzoChat({ autoFocus = false, onOpenDish }) {
  const { turns, draft, status, error, page, load, send, stop } = useBuzo();
  const [text, setText] = useState('');
  const list = useRef(), field = useRef(), follow = useRef(true);
  const busy = status !== 'idle';
  useEffect(() => { load(); if (autoFocus) field.current.focus({ preventScroll: true }); }, [load, autoFocus]);
  // Keep the newest words in view, unless the visitor has scrolled up to read.
  useEffect(() => { if (follow.current) list.current.scrollTo({ top: list.current.scrollHeight, behavior: status === 'writing' ? 'auto' : 'smooth' }); }, [turns, draft, status, error]);
  useEffect(() => { const el = field.current; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 140)}px`; }, [text]);
  // A message Buzo could not answer goes back into the box, so nothing typed is lost.
  useEffect(() => { if (error?.text) setText((t) => t || error.text); }, [error]);

  const say = (message) => { follow.current = true; setText(''); send(message, page?.slug); };
  const submit = (e) => { e?.preventDefault(); if (!busy && text.trim()) say(text); };
  const last = turns.at(-1), ideas = last?.reply?.suggestions?.length ? last.reply.suggestions : turns.length ? [] : page ? forRecipe : STARTERS;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={list} role="log" aria-label="Conversation with Buzo" aria-busy={busy} tabIndex={0} onScroll={(e) => { const el = e.currentTarget; follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90; }}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
        <Bubble><Said><p>Hello, I’m Buzo, your AI chef. Think of me as the friend who always knows what to do with half a cauliflower. What are we cooking today?</p></Said>
          {page && !turns.length && <Said><p>I can see you’re looking at <b>{page.name}</b>. Ask me anything about it.</p></Said>}</Bubble>
        {turns.map((t, i) => (t.role === 'user'
          ? <motion.p key={i} dir="auto" {...pop} className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-leaf px-5 py-3 break-words whitespace-pre-line text-white">{t.text}</motion.p>
          : <Reply key={i} reply={t.reply} onOpen={onOpenDish} />))}
        {status === 'thinking' && <Bubble><div role="status" className="typing flex w-fit items-center gap-1.5 rounded-3xl rounded-bl-md bg-white px-5 py-5"><span className="sr-only">Buzo is thinking</span>{[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-clay" style={{ animationDelay: `${i * .16}s` }} />)}</div></Bubble>}
        {status === 'writing' && draft && <Bubble><Said><Words text={draft.message} /></Said>{draft.recipes?.length > 0 && <p className="font-semibold text-soft">Plating up a few ideas</p>}</Bubble>}
        {error && !error.stopped && (
          <Bubble><div role="alert" className="w-fit rounded-3xl rounded-bl-md bg-mist px-5 py-3.5"><p className="font-semibold">{error.message}</p>
            {error.code === 'ai_not_configured' && <p className="mt-1">If you run this site, the README explains how to connect me.</p>}
            {error.text && <button className="mt-1 min-h-11 font-bold underline" onClick={() => say(error.text)}>Try again</button>}</div></Bubble>)}
        <AnimatePresence>{!busy && !error && ideas.length > 0 && (
          <motion.div key={turns.length + (page?.slug ?? '')} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: .25 } }} exit={{ opacity: 0 }} className="flex flex-wrap gap-2 pl-[50px]" role="group" aria-label="Suggested questions">
            {ideas.map((q) => <button key={q} onClick={() => say(q)} className="min-h-11 rounded-3xl bg-mist px-4 py-2 text-left font-semibold transition-colors hover:bg-sage">{q}</button>)}
          </motion.div>)}</AnimatePresence>
      </div>
      <form onSubmit={submit} className="p-3 pt-1 sm:p-4 sm:pt-1">
        <div className="flex items-end gap-2 rounded-[28px] border-2 border-sage bg-white p-1.5 pl-5 transition-colors focus-within:border-leaf">
          <textarea ref={field} rows={1} value={text} maxLength={600} onChange={(e) => setText(e.target.value)} aria-label="Message to Buzo" placeholder={page ? `Ask about ${page.name}` : 'Ask me anything about food'} enterKeyHint="send"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} className="min-w-0 flex-1 resize-none bg-transparent py-2.5 leading-snug outline-none placeholder:text-[#66796d]" />
          {busy ? <button type="button" onClick={stop} aria-label="Stop" className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white"><Square size={16} fill="currentColor" /></button>
            : <button aria-label="Send" disabled={!text.trim()} className="grid size-11 shrink-0 place-items-center rounded-full bg-leaf text-white transition-colors hover:bg-ink"><ArrowUp size={22} /></button>}
        </div>
        <p className="mt-2 px-2 text-center text-[13px] text-soft">Buzo is an AI and can make mistakes. Check allergens and cooking temperatures.</p>
      </form>
    </div>
  );
}
