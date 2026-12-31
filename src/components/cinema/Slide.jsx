import { useState } from 'react';
import { shot } from './shots.js';

/**
 * One photograph in a slow push-in. All slides sit on top of each other and crossfade.
 * A slide is only downloaded once it is the current or the next one, and only shown once it has loaded.
 */
export default function Slide({ id, active, near, width = 1920, position = 'center', priority = false }) {
  const [wanted, setWanted] = useState(active || near), [loaded, setLoaded] = useState(false);
  if (!wanted && (active || near)) setWanted(true);
  if (!wanted) return null;
  return (
    <img src={shot(id, Math.min(width, Math.ceil((innerWidth * Math.min(devicePixelRatio, 2)) / 320) * 320))} alt="" onLoad={() => setLoaded(true)} fetchPriority={priority ? 'high' : 'auto'} decoding="async"
      className={`slide absolute inset-0 size-full object-cover ${active && loaded ? 'slide-on' : ''}`} style={{ objectPosition: position }} />
  );
}
