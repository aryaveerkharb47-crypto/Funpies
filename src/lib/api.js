import { useCallback, useEffect, useState } from 'react';
import { parse } from 'partial-json';

export class ApiError extends Error {
  constructor(message, code, extra = {}) { super(message); this.code = code; this.extra = extra; }
}
/** Filled in by the account provider, so every request carries the login and limits are noticed in one place. */
export const hooks = { token: async () => null, language: () => 'en', gate: () => {}, usage: () => {} };
const OFFLINE = 'We could not reach the kitchen. Please check your connection and try again.';

async function request(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    const token = path === '/config' ? null : await hooks.token();
    const headers = { ...(method !== 'GET' && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) };
    res = await fetch(`/api${path}`, { method, signal, headers, ...(method !== 'GET' && { body: JSON.stringify(body ?? {}) }) });
  } catch (err) {
    throw err.name === 'AbortError' ? err : new ApiError(OFFLINE, 'offline');
  }
  if (!res.ok) {
    const info = await res.json().catch(() => ({}));
    const error = new ApiError(info.message ?? 'Something went wrong. Please try again.', info.code ?? res.status, info);
    if (info.usage) hooks.usage(info.usage);
    if (['login_required', 'limit_reached', 'plan_required'].includes(info.code)) hooks.gate(error);
    throw error;
  }
  return res;
}
const json = async (...args) => { const res = await request(...args); return res.status === 204 ? null : res.json(); };

/**
 * Runs an AI request. Calls onPartial with the object so far while text arrives,
 * and resolves with the final message.
 */
async function streamAi(path, body, { signal, onPartial }) {
  const res = await request(path, { method: 'POST', body, signal });
  if (!res.headers.get('content-type').includes('ndjson')) return res.json(); // answered from the library
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '', text = '', lastPaint = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const msg = JSON.parse(line);
        if (msg.type === 'error') throw new ApiError(msg.message, msg.code);
        if (msg.type === 'done') { if (msg.usage) hooks.usage(msg.usage); return msg; }
        text += msg.text;
      }
      if (text && performance.now() - lastPaint > 120) {
        lastPaint = performance.now();
        try { onPartial(parse(text)); } catch { /* not enough text yet */ }
      }
    }
  } catch (err) {
    if (err.name === 'AbortError' || err instanceof ApiError) throw err;
    throw new ApiError(OFFLINE, 'offline');
  }
  throw new ApiError('The connection dropped before the answer finished. Please try again.', 'cut');
}

export const api = {
  // The site waits for these two before showing anything, so they must always end.
  config: () => json('/config', { signal: AbortSignal.timeout?.(15_000) }),
  me: () => json('/me', { signal: AbortSignal.timeout?.(15_000) }),
  updateMe: (body) => json('/me', { method: 'PUT', body }),
  history: () => json('/me/history'),
  collections: () => json('/collections'),
  subscribe: (plan) => json('/billing/subscribe', { method: 'POST', body: { plan } }),
  verifyPayment: (body) => json('/billing/verify', { method: 'POST', body }),
  checkPayment: () => json('/billing/check', { method: 'POST' }),
  cancelPlan: () => json('/billing/cancel', { method: 'POST' }),
  admin: (path, method, body) => json(`/admin/${path}`, method && { method, body }),
  recipes: () => json('/recipes'),
  saved: () => json('/saved'),
  recipe: (slug) => json(`/recipes/${encodeURIComponent(slug)}`),
  toggle: (slug, what) => json(`/recipes/${encodeURIComponent(slug)}/${what}`, { method: 'POST' }),
  comments: (slug) => json(`/recipes/${encodeURIComponent(slug)}/comments`),
  addComment: (slug, body) => json(`/recipes/${encodeURIComponent(slug)}/comments`, { method: 'POST', body }),
  removeComment: (id) => json(`/comments/${id}`, { method: 'DELETE' }),
  food: (body, opts) => streamAi('/ai/food', { language: hooks.language(), ...body }, opts),
  plan: (body, opts) => streamAi('/ai/plan', { language: hooks.language(), ...body }, opts),
  chat: (body, opts) => streamAi('/chat', { language: hooks.language(), ...body }, opts),
  chatHistory: () => json('/chat'),
  clearChat: () => json('/chat', { method: 'DELETE' }),
  plans: () => json('/plans'),
  savePlan: (body) => json('/plans', { method: 'POST', body }),
  removePlan: (id) => json(`/plans/${id}`, { method: 'DELETE' }),
};

/** Loads data once per key. Returns { data, error, loading, retry, setData }. */
export function useLoad(load, key = '') {
  const [state, setState] = useState({ loading: true });
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ loading: true });
    load().then((data) => live && setState({ data, loading: false }), (error) => live && setState({ error, loading: false }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, round]);
  const setData = useCallback((data) => setState({ data, loading: false }), []);
  return { ...state, setData, retry: () => setRound((n) => n + 1) };
}
