import { Link } from 'react-router-dom';
import { api, useLoad } from '../../lib/api.js';
import { minutes, sized } from '../../lib/format.js';
import { shot, SHOTS } from './shots.js';

const Card = ({ r, copy }) => (
  <Link to={`/recipe/${r.slug}`} tabIndex={copy ? -1 : undefined} aria-hidden={copy || undefined} className={`group relative block h-72 w-60 shrink-0 overflow-hidden rounded-tile sm:w-72 ${copy ? 'marquee-copy' : ''}`}>
    <img src={sized(r.photo.url, 640)} alt="" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-[2s] ease-soft group-hover:scale-110" />
    <span className="absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent" />
    <span className="absolute inset-x-0 bottom-0 p-5 text-white"><span className="block font-display text-xl leading-tight">{r.name}</span><span className="mt-1 block text-[15px] text-white/85">{minutes(r.minutes)}, {r.calories} kcal</span></span>
  </Link>
);

const Row = ({ items, reverse }) => (
  <div className="marquee"><div className={`marquee-track ${reverse ? 'marquee-reverse' : ''}`} style={{ animationDuration: `${items.length * 14}s` }}>
    {items.map((r) => <Card key={r.slug} r={r} />)}
    {items.map((r) => <Card key={`${r.slug}-2`} r={r} copy />)}
  </div></div>
);

/** Two slowly drifting rows of real recipes. They pause under the pointer or keyboard focus. */
export default function RecipeMarquee() {
  const { data } = useLoad(api.recipes);
  const all = (data ?? []).filter((r) => r.photo?.url);
  return (
    <section className="relative overflow-hidden band">
      <img src={shot(SHOTS.fork, 700)} alt="" loading="lazy" aria-hidden="true" className="fork-float pointer-events-none absolute -top-4 right-[3%] w-72 mix-blend-multiply max-md:hidden" />
      <div className="wrap mb-10"><h2 className="title-lg max-w-xl">Tonight’s possibilities, on a slow turn</h2></div>
      <div className="grid min-h-[37rem] gap-4">{all.length > 1 && <><Row items={all.filter((_, i) => i % 2 === 0)} /><Row items={all.filter((_, i) => i % 2)} reverse /></>}</div>
    </section>
  );
}
