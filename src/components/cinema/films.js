import { useSyncExternalStore } from 'react';

/*
 * One switch for every film on the site, so pausing one pauses them all, and the choice is remembered.
 * Films never start for people who ask for less motion or are saving data: they see the still photograph.
 */
const listeners = new Set();
let paused = localStorage.getItem('fp-films') === 'off';
export const toggleFilms = () => { paused = !paused; localStorage.setItem('fp-films', paused ? 'off' : 'on'); listeners.forEach((l) => l()); };
export const useFilmsPaused = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => paused);
export const filmsAllowed = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData && !/(^|-)2g$/.test(navigator.connection?.effectiveType ?? '');
