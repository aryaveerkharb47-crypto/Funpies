import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import { useAccount } from '../account/AccountProvider.jsx';

const Context = createContext(null);
export const useBuzo = () => useContext(Context);

/** Holds one conversation for the whole site, so it carries on from page to page. */
export function BuzoProvider({ children }) {
  const [turns, setTurns] = useState([]);       // finished: { role, text } or { role, reply }
  const [draft, setDraft] = useState(null);     // the reply being written
  const [status, setStatus] = useState('idle'); // idle, thinking, writing
  const [error, setError] = useState(null);
  const [cheer, setCheer] = useState(0);        // goes up when Buzo finishes, so he celebrates
  const [page, setPage] = useState(null);       // the recipe on screen: { slug, name }
  const [open, setOpen] = useState(false);
  const abort = useRef(null), loaded = useRef(null), busy = useRef(false);

  /** Brings back today's conversation the first time the chat is opened. */
  const load = useCallback(() => (loaded.current ??= api.chatHistory().then((past) => setTurns((now) => (now.length ? now : past)), () => { loaded.current = null; })), []);

  const send = useCallback(async (text, recipe) => {
    const message = text.trim().slice(0, 600);
    if (!message || busy.current) return;
    busy.current = true;
    await load();
    const ctrl = (abort.current = new AbortController());
    const mine = { role: 'user', text: message };
    setTurns((t) => [...t, mine]); setError(null); setDraft(null); setStatus('thinking');
    try {
      const { reply } = await api.chat({ message, recipe }, { signal: ctrl.signal, onPartial: (part) => { if (part.message) { setStatus('writing'); setDraft(part); } } });
      setTurns((t) => [...t, { role: 'assistant', reply }]);
      setCheer((n) => n + 1);
    } catch (err) {
      setTurns((t) => t.filter((x) => x !== mine)); // Buzo never answered it, so it is not part of the conversation
      if (!ctrl.signal.aborted) setError({ message: err.message, code: err.code, text: message, recipe });
      else setError({ stopped: true, text: message, recipe });
    }
    setDraft(null); setStatus('idle'); busy.current = false;
  }, [load]);

  // Logging in or out switches to that person's own conversation.
  const { me } = useAccount(), who = me?.id ?? '', before = useRef(who);
  useEffect(() => { if (before.current === who) return; before.current = who; abort.current?.abort(); loaded.current = null; setTurns([]); setError(null); }, [who]);

  const stop = useCallback(() => abort.current?.abort(), []);
  const reset = useCallback(async () => {
    abort.current?.abort(); setError(null);
    try { await api.clearChat(); setTurns([]); } catch (err) { setError({ message: err.message }); }
  }, []);
  const openDock = useCallback(() => setOpen(true), []);
  useEffect(() => () => abort.current?.abort(), []);

  const value = useMemo(() => ({ turns, draft, status, error, cheer, page, open, setPage, setOpen, openDock, load, send, stop, reset, mood: { thinking: 'thinking', writing: 'talking', idle: 'idle' }[status] }),
    [turns, draft, status, error, cheer, page, open, openDock, load, send, stop, reset]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
