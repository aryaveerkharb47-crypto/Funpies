/*
 * What an email link, Google or Apple brought back in the address, such as #type=signup or #error_code=otp_expired.
 * provider is set when this visit is a return from Google or Apple, so its errors are not mistaken for an old email link.
 * Read as the site starts, because Supabase tidies the address once it has used it. The login itself is never kept here.
 */
const parts = [new URLSearchParams(location.hash.slice(1)), new URLSearchParams(location.search)];
const read = (name) => parts.map((p) => p.get(name)).find(Boolean) ?? '';
export const emailLink = { type: read('type'), error: read('error_code') || read('error'), reason: read('error'), provider: sessionStorage.getItem('fp-provider') ?? '' };
sessionStorage.removeItem('fp-provider');
