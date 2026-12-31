import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { filmsAllowed, toggleFilms, useFilmsPaused } from './films.js';

/**
 * A silent, looping film. The still shows at once. The video is requested only when the clip is
 * wanted and close to the screen, fades in when it can play, and stops whenever it is out of view.
 */
export default function Clip({ clip, wanted = true, active = true, rate = 1, priority = false, still = true, className = '' }) {
  const box = useRef(), video = useRef(), paused = useFilmsPaused();
  const [near, setNear] = useState(priority), [visible, setVisible] = useState(false), [ready, setReady] = useState(false), [asked, setAsked] = useState(false), [allowed] = useState(filmsAllowed);
  useEffect(() => {
    const load = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '500px 0px' });
    const view = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    load.observe(box.current); view.observe(box.current);
    return () => { load.disconnect(); view.disconnect(); };
  }, []);
  // Let the page settle before the first film starts to download.
  useEffect(() => { if (!allowed || !near || !wanted || asked || paused) return; const t = setTimeout(() => setAsked(true), priority ? 600 : 0); return () => clearTimeout(t); }, [allowed, near, wanted, asked, paused, priority]);
  const play = asked && visible && active && !paused;
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = true; v.defaultPlaybackRate = v.playbackRate = rate;
    play ? v.play().catch(() => {}) : v.pause();
  }, [play, rate]);
  const large = innerWidth >= 768;
  return (
    <div ref={box} aria-hidden="true" className={`absolute inset-0 overflow-hidden ${className}`}>
      {still && near && wanted && <img src={clip.poster(large ? 1400 : 700)} alt="" fetchPriority={priority ? 'high' : 'auto'} decoding="async" className="absolute inset-0 size-full object-cover" style={{ objectPosition: clip.focus }} />}
      {asked && <video ref={video} src={large ? clip.hd : clip.sd} muted loop playsInline disablePictureInPicture preload="auto" tabIndex={-1} onPlaying={() => setReady(true)} className={`absolute inset-0 size-full object-cover transition-opacity duration-[1.4s] ${ready ? 'opacity-100' : 'opacity-0'}`} style={{ objectPosition: clip.focus }} />}
    </div>
  );
}

/** Pauses or plays every film on the site. */
export const FilmButton = ({ className = '' }) => {
  const paused = useFilmsPaused();
  if (!filmsAllowed()) return null;
  return <button type="button" onClick={toggleFilms} aria-label={paused ? 'Play films' : 'Pause films'} className={`grid size-11 place-items-center rounded-full border border-white/40 bg-black/30 text-white transition-colors hover:bg-white hover:text-ink ${className}`}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>;
};
