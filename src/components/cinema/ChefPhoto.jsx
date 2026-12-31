/** The flame-toss photograph, in a frame no larger than the original so it stays sharp. */
export default function ChefPhoto({ className = '' }) {
  return (
    <figure className={`relative mx-auto w-full max-w-[540px] overflow-hidden rounded-tile shadow-[0_40px_80px_-40px_rgb(0_0_0/.65)] ${className}`}>
      <img src="/photos/chef-flame.webp" width="540" height="360" alt="A chef in whites tossing food in a flaming pan" className="kenburns aspect-[3/2] w-full object-cover" />
      <span aria-hidden="true" className="flicker pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_35%,rgb(255_140_40/.35),transparent_55%)] mix-blend-screen" />
    </figure>
  );
}
