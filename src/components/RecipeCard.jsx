import { Link } from 'react-router-dom';
import { Clock, Flame } from 'lucide-react';
import { minutes } from '../lib/format.js';
import { LikeButton, SaveButton, useSocial } from './Social.jsx';
import { Photo } from './ui.jsx';

export default function RecipeCard({ recipe: r, tall = false, onUnsave }) {
  const social = useSocial(r);
  const save = async () => { await social.save(); if (social.saved) onUnsave?.(); };
  return (
    <article className="group relative flex h-full flex-col">
      <Link to={`/recipe/${r.slug}`} className={`block overflow-hidden rounded-tile ${tall ? 'min-h-72 flex-1' : 'aspect-[5/4]'}`} tabIndex={-1} aria-hidden="true">
        <Photo src={r.photo?.url} width={tall ? 1100 : 640} className="size-full transition-transform duration-[1.2s] ease-soft group-hover:scale-105" />
      </Link>
      <div className="flex items-start gap-3 pt-4">
        <div className="min-w-0 flex-1">
          <h3 className={tall ? 'title-lg' : 'title-md'}><Link to={`/recipe/${r.slug}`} className="hover:text-leaf">{r.name}</Link></h3>
          <p className={`mt-1.5 text-soft ${tall ? 'text-lg' : 'line-clamp-2'}`}>{r.tagline}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] font-semibold">
        <span className="flex items-center gap-1.5"><Clock size={17} className="text-leaf" aria-hidden="true" />{minutes(r.minutes)}</span>
        <span className="flex items-center gap-1.5"><Flame size={17} className="text-leaf" aria-hidden="true" />{r.calories} kcal</span>
        <span className="ml-auto flex gap-1.5"><LikeButton social={social} small /><SaveButton social={{ ...social, save }} small /></span>
      </div>
      {social.error && <p role="alert" className="mt-2 text-[15px] font-semibold text-clay">{social.error}</p>}
    </article>
  );
}
