import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Check, Copy, Heart, Mail, MessageCircle, Send, Share2, ThumbsUp, Trash2 } from 'lucide-react';
import { api, useLoad } from '../lib/api.js';
import { ago } from '../lib/format.js';
import { Modal } from './ui.jsx';

/** Like and save state for one recipe. Updates at once, and rolls back if the server refuses. */
export function useSocial(recipe) {
  const [state, setState] = useState({ likes: recipe.likes, comments: recipe.comments, liked: recipe.liked, saved: recipe.saved });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toggle = async (what) => {
    if (busy) return;
    const before = state;
    setBusy(true); setError('');
    setState(what === 'like' ? { ...state, liked: !state.liked, likes: state.likes + (state.liked ? -1 : 1) } : { ...state, saved: !state.saved });
    try { setState(await api.toggle(recipe.slug, what)); } catch (err) { setState(before); setError(err.message); }
    setBusy(false);
  };
  return { ...state, error, like: () => toggle('like'), save: () => toggle('save'), setComments: (comments) => setState((s) => ({ ...s, comments })) };
}

export function LikeButton({ social, small = false }) {
  const [burst, setBurst] = useState(0);
  return (
    <button onClick={() => { if (!social.liked) setBurst((n) => n + 1); social.like(); }} aria-pressed={social.liked} aria-label={`Like, ${social.likes} so far`}
      className={`btn ${small ? 'min-h-11 px-3.5' : ''} ${social.liked ? 'bg-sage text-ink' : 'bg-white text-ink hover:bg-sage/40'}`}>
      <span className="relative grid place-items-center">
        <motion.span key={String(social.liked)} initial={{ scale: social.liked && burst ? .3 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 11 }}>
          <Heart size={20} fill={social.liked ? '#c0532f' : 'none'} color={social.liked ? '#c0532f' : 'currentColor'} />
        </motion.span>
        <AnimatePresence>{social.liked && burst > 0 && [0, 1, 2, 3, 4, 5].map((i) => (
          <motion.i key={`${burst}-${i}`} className="absolute size-1.5 rounded-full" style={{ background: ['#c0532f', '#f0a030', '#0f7a45'][i % 3] }}
            initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(i * 1.05) * 26, y: Math.sin(i * 1.05) * 26, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: .65, ease: 'easeOut' }} />
        ))}</AnimatePresence>
      </span>
      <span className="tabular-nums">{social.likes}</span>
    </button>
  );
}

export const SaveButton = ({ social, small = false }) => (
  <button onClick={social.save} aria-pressed={social.saved} aria-label={social.saved ? 'Remove from saved recipes' : 'Save recipe'}
    className={`btn ${small ? 'min-h-11 w-11 px-0' : ''} ${social.saved ? 'bg-butter text-ink' : 'bg-white text-ink hover:bg-butter/60'}`}>
    <motion.span key={String(social.saved)} initial={{ y: social.saved ? -7 : 0 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}><Bookmark size={20} fill={social.saved ? 'currentColor' : 'none'} /></motion.span>
    {!small && (social.saved ? 'Saved' : 'Save')}
  </button>
);

export function ShareButton({ title, text }) {
  const [open, setOpen] = useState(false), [copied, setCopied] = useState(false);
  const url = window.location.href;
  const share = async () => {
    if (navigator.share) {
      try { return await navigator.share({ title, text, url }); } catch (err) { if (err.name === 'AbortError') return; }
    }
    setOpen(true);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch { document.getElementById('share-link').select(); document.execCommand('copy'); }
    setCopied(true); setTimeout(() => setCopied(false), 2200);
  };
  const u = encodeURIComponent(url), t = encodeURIComponent(`${title}. ${text}`);
  const places = [['WhatsApp', MessageCircle, `https://wa.me/?text=${t}%20${u}`], ['Telegram', Send, `https://t.me/share/url?url=${u}&text=${t}`],
    ['Facebook', ThumbsUp, `https://www.facebook.com/sharer/sharer.php?u=${u}`], ['Email', Mail, `mailto:?subject=${encodeURIComponent(title)}&body=${t}%0A${u}`]];
  return (
    <>
      <button className="btn bg-white hover:bg-mint" onClick={share}><Share2 size={20} />Share</button>
      {open && (
        <Modal title="Share this recipe" onClose={() => setOpen(false)}>
          <div className="p-7">
            <h2 className="title-md mb-5 pr-12">Share this recipe</h2>
            <div className="grid grid-cols-2 gap-3">
              {places.map(([name, Icon, href]) => <a key={name} href={href} target="_blank" rel="noreferrer" className="btn btn-soft justify-start"><Icon size={20} className="text-leaf" />{name}</a>)}
            </div>
            <label className="mt-5 mb-2 block font-semibold" htmlFor="share-link">Recipe link</label>
            <div className="flex gap-2">
              <input id="share-link" className="field" readOnly value={url} onFocus={(e) => e.target.select()} />
              <button className="btn btn-main shrink-0" onClick={copy}>{copied ? <Check size={20} /> : <Copy size={20} />}{copied ? 'Copied' : 'Copy'}</button>
            </div>
            <p className="mt-4 text-[15px] text-soft">For Instagram, copy the link and paste it into a story or message. Instagram does not accept links straight from websites.</p>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Comments({ slug, onCount }) {
  const { data, error, loading, retry, setData } = useLoad(() => api.comments(slug), slug);
  const [name, setName] = useState(null), [body, setBody] = useState(''), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  const list = data?.comments ?? [];
  const update = (comments, me = data.me) => { setData({ me, comments }); onCount(comments.length); };
  const who = name ?? data?.me ?? '';

  const post = async (e) => {
    e.preventDefault();
    if (!who.trim() || !body.trim()) return setProblem('Please add your name and a comment.');
    setBusy(true); setProblem('');
    try { const c = await api.addComment(slug, { name: who, body }); update([c, ...list], c.name); setBody(''); } catch (err) { setProblem(err.message); }
    setBusy(false);
  };
  const remove = async (id) => {
    try { await api.removeComment(id); update(list.filter((c) => c.id !== id)); } catch (err) { setProblem(err.message); }
  };
  return (
    <section id="comments" className="bg-peach band">
      <div className="wrap grid gap-10 lg:grid-cols-[5fr_7fr]">
        <div>
          <h2 className="title-lg mb-6">Tell us how it went</h2>
          <form onSubmit={post} className="grid gap-3">
            <label className="font-semibold" htmlFor="c-name">Your name</label>
            <input id="c-name" className="field" maxLength={30} value={who} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
            <label className="font-semibold" htmlFor="c-body">Comment</label>
            <textarea id="c-body" className="field min-h-32" maxLength={600} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What did you change? How did it taste?" />
            {problem && <p role="alert" className="font-semibold text-clay">{problem}</p>}
            <button className="btn btn-main justify-self-start" disabled={busy || loading}>{busy ? 'Posting' : 'Post comment'}</button>
          </form>
        </div>
        <div aria-live="polite">
          {error && <p>{error.message} <button className="font-bold underline" onClick={retry}>Try again</button></p>}
          {data && !list.length && <div className="tile grid min-h-56 place-content-center p-8 text-center"><p className="title-md font-display">No comments yet</p><p className="mt-2 text-soft">Cook it and be the first to share a tip.</p></div>}
          <ul className="grid gap-3">
            <AnimatePresence initial={false}>
              {list.map((c) => (
                <motion.li key={c.id} layout initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className="tile flex gap-4 p-5">
                  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-mint font-display text-lg">{c.name[0].toUpperCase()}</span>
                  <div className="min-w-0 flex-1"><p><b>{c.name}</b> <span className="ml-1 text-[15px] text-soft">{ago(c.createdAt)}</span></p><p className="break-words whitespace-pre-line">{c.body}</p></div>
                  {c.mine && <button onClick={() => remove(c.id)} aria-label="Delete your comment" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-peach"><Trash2 size={18} /></button>}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    </section>
  );
}
