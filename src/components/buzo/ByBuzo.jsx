/** Buzo's mark: his face, in a circle. */
export const BuzoMark = ({ className = 'size-[1.45em]' }) => <img src="/buzo-face.webp" alt="" width="256" height="256" className={`rounded-full bg-white ${className}`} />;

/** The "by Buzo" signature that sits under the FUNPIES logo. Size follows the font size. */
export const ByBuzo = ({ className = '' }) => (
  <span className={`flex items-center gap-[.3em] leading-none font-semibold ${className}`}><span>by <span className="font-bold">Buzo</span></span><BuzoMark /></span>
);
