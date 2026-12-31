import { motion } from 'framer-motion';

/*
 * The FUNPIES wordmark. Letters are outlines, so it never depends on a font loading.
 * They use currentColor; the plate and the ribbon keep their own colours.
 */
const LETTERS = [
  { x: 0, d: 'M16.6 100Q10.7 100 7.3 96.8Q3.8 93.5 3.8 87.3L3.8 70.4Q3.8 57.6 7.7 51Q11.5 44.4 17.4 41.6L16.8 39.3L14.8 39.3Q9.2 39.3 6.1 35.7Q2.9 32.2 2.8 26.1Q2.6 20.1 5.9 16.5Q9.2 12.9 14.8 12.9L56.8 12.9Q69.6 12.9 69.6 24.9Q69.6 30.3 66.5 33.5Q63.4 36.8 56.8 36.8L33.4 36.8Q28.9 36.8 28.9 41.9L28.9 50.6Q34.6 49 40.7 47Q46.8 44.9 52.4 44.9Q58.4 44.9 61.7 47.9Q65 50.8 65 56.8Q65 62.7 61.7 65.6Q58.4 68.6 52.4 68.7Q46.8 68.8 40.6 66.8Q34.4 64.8 28.8 63.3L28.7 87.3Q28.7 93.5 25.4 96.8Q22.1 100 16.6 100' },
  { x: 67, d: 'M40.3 100.4Q33.1 100.2 26.6 98.4Q20 96.6 14.9 92.6Q9.7 88.5 6.8 81.6Q3.8 74.8 3.8 64.7L3.8 24Q3.8 18.3 7.6 15.5Q11.4 12.6 16.4 12.6Q21.4 12.6 25.2 15.5Q29 18.3 29 24L29 59.1Q29 67.6 33.1 71.6Q37.1 75.5 43.4 75.2Q50.2 74.7 53.1 70Q56 65.3 54.7 57.5Q53.9 52.2 52.9 48.6Q51.8 45 50.8 42.2Q49.8 39.4 49.1 36.6Q48.4 33.8 48 29.9Q47.3 21.9 51.3 17.3Q55.3 12.6 61.9 12.6Q68.5 12.6 72.2 17.1Q76 21.5 76 30.5L76 64.7Q76 74.8 73.1 81.7Q70.3 88.6 65.3 92.7Q60.4 96.9 53.9 98.6Q47.5 100.4 40.3 100.4' },
  { x: 145, d: 'M16.1 100Q10.1 100 7 96.3Q3.8 92.6 3.8 86.3L3.8 30Q3.8 23.8 6.2 19.9Q8.5 16 12.3 14.2Q16.1 12.4 20.5 12.4Q27.1 12.4 31.7 15.9Q36.2 19.4 38.8 28.1L51.7 72.4L53.6 72.4L53.6 26.3Q53.6 20 56.9 16.3Q60.1 12.6 66.1 12.6Q72.4 12.6 75.4 16.3Q78.5 20 78.5 26.3L78.5 80.6Q78.5 90.6 74 95.4Q69.6 100.2 61.6 100.2Q53.4 100.2 48.8 95.9Q44.3 91.6 41.9 83.2L33.4 54Q33.1 52.8 32.5 51.8Q31.8 50.8 30.7 50.8Q29.4 50.8 28.9 51.8Q28.4 52.8 28.4 54L28.4 86.3Q28.4 92.6 25.3 96.3Q22.2 100 16.1 100' },
  { x: 227, plate: true },
  { x: 314, d: 'M16.3 100.2Q10.8 100.2 7.3 96.9Q3.8 93.5 3.8 88.4L3.8 24.9Q3.8 19.6 7.3 16Q10.7 12.4 16.3 12.4Q22.3 12.4 25.7 15.9Q29.2 19.5 29.2 24.6L29.2 88.4Q29.2 93.5 25.5 96.9Q21.8 100.2 16.3 100.2' },
  { x: 346, d: 'M54.6 99.8L33.1 99.8Q27.2 99.8 21.9 98.7Q16.6 97.6 12.5 94.5Q8.5 91.5 6.2 85.7Q3.8 79.8 3.8 70.4Q3.8 61.8 6.1 55.7Q8.4 49.6 11.6 46Q14.8 42.4 17.4 41.6L16.8 39.3L14.8 39.3Q9.2 39.3 6.1 35.7Q2.9 32.2 2.8 26.1Q2.6 20.1 5.9 16.5Q9.2 12.9 14.8 12.9L57.8 12.9Q70.7 12.9 70.7 24.9Q70.7 30.3 67.6 33.5Q64.4 36.8 57.8 36.8L33 36.8Q28.6 36.8 28.6 41.9L28.6 50.9Q34.6 49.6 41.1 47.8Q47.6 46 53.5 46Q59.2 46 62 48.5Q64.8 50.9 64.8 55.1Q64.8 59.4 62 61.9Q59.2 64.4 53.5 64.5Q47.6 64.6 41 62.8Q34.4 61 28.4 59.7L28.4 75.4Q28.4 77.7 29.7 78.6Q31 79.5 33.7 77.9Q39.7 74.4 45.5 72.3Q51.2 70.2 56.8 70.2Q64.6 70.2 68.6 74.3Q72.6 78.4 72.6 85Q72.6 92.1 68.3 95.9Q64.1 99.8 54.6 99.8' },
  { x: 418, d: 'M40.8 100.4Q34.1 100.4 27.3 99Q20.5 97.6 14.8 94.9Q9.1 92.2 5.6 88.3Q2.2 84.4 2.2 79.2Q2.2 72.6 6.4 68.7Q10.6 64.7 16.2 65Q20.6 65.1 25.1 66.8Q29.5 68.6 34.1 70.2Q38.8 71.9 43.4 71.9Q48.1 71.9 49.9 70.7Q51.7 69.5 51.7 67.5Q51.7 65.1 49.2 63.5Q46.7 62 42.8 61.1L37 59.7Q27.8 57.5 20.6 54.8Q13.4 52.1 9.3 47.6Q5.2 43.1 5.2 35.6Q5.2 27.3 9.7 22.1Q14.3 16.8 22.1 14.4Q29.9 12 39.5 12Q49.3 12 56.8 14.1Q64.2 16.1 68.3 20Q72.5 23.8 72.5 29.3Q72.5 35.2 69.3 38.5Q66.1 41.8 60.8 41.8Q57.4 41.8 53.6 40.6Q49.8 39.4 45.7 38.3Q41.5 37.1 36.8 37.1Q32.6 37.1 30.5 38.4Q28.3 39.6 28.3 41.7Q28.3 44.2 31.2 45.4Q34.1 46.6 40.7 48.3L47.4 49.8Q55.7 51.9 61.9 54.8Q68.2 57.6 71.6 62.3Q75.1 67 75.1 74.6Q75.1 83.7 70.8 89.4Q66.5 95.1 58.8 97.7Q51.1 100.4 40.8 100.4' },
];

const leaf = 'M0 0C-7 -5 -8 -14 0 -20C8 -14 7 -5 0 0Z';

/** The salad plate that forms the bowl of the P, drawn around 0,0 with radius 31. */
export function SaladPlate() {
  return (
    <g>
      <circle r="30" fill="#fffdf6" stroke="#ffab80" strokeWidth="2.4" />
      <g transform="scale(1.24)">
      {[0, 48, 96, 150, 205, 255, 308].map((a, i) => (
        <g key={a} transform={`rotate(${a}) translate(0 -2)`}>
          <path d={leaf} fill={['#58b947', '#2f9a4b', '#86cf55'][i % 3]} />
          <path d="M0 -3V-17" stroke="#fff" strokeOpacity=".45" strokeWidth=".9" />
        </g>
      ))}
      <g transform="translate(-9 6)"><circle r="7.6" fill="#2f9a4b" /><circle r="6.4" fill="#dcf3b4" /><g fill="#9fd07a">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-3.2" rx=".9" ry="1.7" transform={`rotate(${a})`} />)}</g></g>
      <g transform="translate(9 -7)"><circle r="8" fill="#e8443a" /><circle r="6.5" fill="#ff7a66" />{[45, 135, 225, 315].map((a) => <ellipse key={a} cy="-3.6" rx="1.7" ry="2" fill="#ffd0a8" transform={`rotate(${a})`} />)}</g>
      <g transform="translate(8.5 9.5) rotate(20)"><ellipse rx="7.4" ry="6.4" fill="#fff" /><circle r="3.5" fill="#ffc531" /></g>
      <g transform="translate(-8 -9)"><circle r="4.6" fill="#ff9d3c" /><circle r="2" fill="#ffc27d" /></g>
      <circle cx="-1" cy="16" r="3" fill="#b8285f" /><circle cx="0" cy="1" r="2.6" fill="#b8285f" />
      </g>
    </g>
  );
}

/** The signature ribbon, drawn so it can carry the brand pink on every device. */
export function Ribbon() {
  return (
    <g strokeLinejoin="round">
      <path d="M-2 3C-6 9 -9 14 -13 17L-7.5 17.5L-6 22C-2 17 1 10 2 4Z" fill="#f0708f" />
      <path d="M2 3C6 9 9 14 13 17L7.5 17.5L6 22C2 17 -1 10 -2 4Z" fill="#f0708f" />
      <path d="M0 0C-6 -9 -15 -12 -19 -9C-22 -5 -22 6 -18 9C-14 11 -6 7 0 0Z" fill="#ff9db3" />
      <path d="M0 0C6 -9 15 -12 19 -9C22 -5 22 6 18 9C14 11 6 7 0 0Z" fill="#ff9db3" />
      <path d="M-3 0C-8 -4 -13 -5 -16 -3C-14 1 -9 2.500 -3 0Z M3 0C8 -4 13 -5 16 -3C14 1 9 2.500 3 0Z" fill="#e85c80" />
      <rect x="-4.6" y="-5" width="9.200" height="10.500" rx="4" fill="#ff86a2" />
      <path d="M-1.600 -3.200V3" stroke="#ffd3dd" strokeWidth="1.500" strokeLinecap="round" />
    </g>
  );
}

const PLetter = ({ spin }) => (
  <>
    <rect x="3.8" y="12" width="25" height="88.200" rx="12.500" fill="currentColor" />
    <g transform="translate(48 48)">
      <circle r="36.500" fill="currentColor" />
      <g className={spin ? 'plate-spin' : undefined}><SaladPlate /></g>
    </g>
  </>
);

const drop = {
  hidden: { y: -130, rotate: -14, opacity: 0 },
  show: (i) => ({ y: 0, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 190, damping: 15, delay: .1 + i * .075 } }),
};
const roll = {
  hidden: { x: 260, rotate: 400, opacity: 0 },
  show: { x: 0, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 60, damping: 13, delay: .3 } },
};
const tie = {
  hidden: { scale: 0, rotate: -140, opacity: 0 },
  show: { scale: 1, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 260, damping: 12, delay: 1.150 } },
};
const box = { transformBox: 'fill-box', transformOrigin: 'center' };

/** reveal: plays the cinematic entrance. spin: turns the plate, used while loading. */
export default function Logo({ className = '', reveal = false, spin = false, decorative = false }) {
  const motionProps = reveal ? { initial: 'hidden', animate: 'show' } : { initial: false };
  return (
    <motion.svg viewBox="-18 -20 517 126" className={className} overflow="visible" {...motionProps}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'FUNPIES' })}>
      {LETTERS.map((l, i) => (
        <g key={i} transform={`translate(${l.x} 0)`}>
          <motion.g variants={reveal ? (l.plate ? roll : drop) : undefined} custom={i} style={box}>
            {l.plate ? <PLetter spin={spin} /> : <path d={l.d} fill="currentColor" />}
          </motion.g>
        </g>
      ))}
      <g transform="translate(6 7) rotate(-16)">
        <motion.g variants={reveal ? tie : undefined} style={box}><g className="ribbon-bob"><Ribbon /></g></motion.g>
      </g>
    </motion.svg>
  );
}

export function LogoLoader({ label = 'Loading' }) {
  return (
    <div role="status" className="grid min-h-[60vh] place-content-center justify-items-center gap-5 text-ink">
      <Logo spin decorative className="w-52" />
      <p className="font-semibold text-soft">{label}</p>
    </div>
  );
}
