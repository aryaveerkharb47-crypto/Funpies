import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/*
 * Buzo: a round avocado chef with a splendid moustache, whose belly is the avocado stone.
 * Modelled in code from the brand colours, so he looks the same everywhere.
 */
const C = { skin: '#4d7a3a', flesh: '#c3cf7d', cream: '#f8efb4', stone: '#a5622f', hat: '#fffdf8', scarf: '#ef8f3c', sage: '#9dbb84', ink: '#1d2f26', brow: '#37562b', blush: '#f3ab6b', wood: '#d99a5b', steel: '#e4e7e2' };

const Clay = ({ color, rough = .48, coat = .25 }) => <meshPhysicalMaterial color={color} roughness={rough} clearcoat={coat} clearcoatRoughness={.35} side={THREE.DoubleSide} />;
const Ball = ({ color, seg = 36, rough, coat, ...props }) => <mesh castShadow receiveShadow {...props}><sphereGeometry args={[1, seg, Math.round(seg * .75)]} /><Clay color={color} rough={rough} coat={coat} /></mesh>;

/* The avocado outline, and where its front surface is, so the face always sits on it exactly. */
const outline = new THREE.SplineCurve([[0, -1.95], [.6, -1.86], [1.06, -1.35], [1.12, -.8], [.98, -.15], [.85, .4], [.68, .84], [.36, 1.12], [0, 1.18]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60);
const radius = (y) => { for (let i = 1; i < outline.length; i++) if (outline[i].y >= y) { const a = outline[i - 1], b = outline[i]; return a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y || 1)); } return 0; };
const LAYER = { skin: [1, 1, .84, 0], flesh: [.87, .93, .8, .16], cream: [.74, .86, .76, .25] };
const front = (x, y, [sx, sy, sz, oz] = LAYER.cream) => { const r = radius((y + .4) / sy - .4); return oz + sz * Math.sqrt(Math.max(0, r * r - (x / sx) ** 2)); };

const Hat = (props) => (
  <group {...props}>
    <mesh castShadow><cylinderGeometry args={[.54, .5, .4, 48]} /><Clay color={C.hat} rough={.7} coat={.05} /></mesh>
    <mesh position-y={-.15}><cylinderGeometry args={[.525, .515, .11, 48]} /><Clay color={C.sage} rough={.6} /></mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047 + .5; return <Ball key={i} color={C.hat} rough={.75} coat={.05} position={[Math.sin(a) * .37, .38 + (i % 2) * .05, Math.cos(a) * .37]} scale={.34} />; })}
    <Ball color={C.hat} rough={.75} coat={.05} position={[0, .58, 0]} scale={[.46, .36, .46]} />
  </group>
);

const Whisk = (props) => (
  <group {...props}>
    <mesh castShadow position-y={.2}><cylinderGeometry args={[.05, .06, .62, 14]} /><Clay color={C.wood} rough={.7} coat={.1} /></mesh>
    {[0, .785, 1.571, 2.356].map((r) => <mesh key={r} position-y={.82} rotation-y={r} scale={[.2, .36, .2]}><torusGeometry args={[1, .055, 8, 32]} /><Clay color={C.steel} rough={.25} coat={.8} /></mesh>)}
  </group>
);

const Arm = ({ side, innerRef, children }) => (
  <group ref={innerRef} position={[side * .93, -.42, .12]}>
    <mesh castShadow position={[side * .14, -.12, .02]} rotation-z={side * .9}><capsuleGeometry args={[.125, .24, 8, 18]} /><Clay color={C.skin} rough={.55} /></mesh>
    <group position={[side * .34, -.27, .06]}><Ball color={C.hat} scale={.15} rough={.7} />{children}</group>
  </group>
);

/** mood: idle, thinking, talking or happy. Each change of cheer makes him hop and wave. */
export default function Buzo({ mood = 'idle', cheer = 0, still = false, pose = false }) {
  const root = useRef(), lean = useRef(), eyes = useRef(), brows = useRef(), tash = useRef(), mouth = useRef(), wave = useRef(), hold = useRef(), stone = useRef(), hat = useRef();
  const body = useMemo(() => new THREE.LatheGeometry(outline, 72), []);
  const t0 = useRef(null), hop = useRef(-9), blink = useRef(1.6);
  useEffect(() => { if (cheer) hop.current = -1; }, [cheer]);

  useFrame(({ clock, pointer }, dt) => {
    const now = clock.elapsedTime, damp = (o, k, to, speed = 7) => { o[k] = still ? to : THREE.MathUtils.damp(o[k], to, speed, Math.min(dt, .05)); };
    t0.current ??= now;
    const age = still ? 99 : now - t0.current, t = still ? 0 : now;
    if (hop.current === -1) hop.current = now;

    // Entrance: he springs up with a twirl, then settles.
    const e = Math.min(1, age / 1.1), spring = 1 - Math.pow(2, -9 * e) * Math.cos(e * 9);
    const jump = now - hop.current, leap = jump < .7 ? Math.sin((jump / .7) * Math.PI) : 0;
    root.current.position.y = (1 - spring) * -4.2 + leap * .4;
    root.current.rotation.y = Math.pow(1 - e, 3) * 5.5;
    const squash = leap ? leap * .06 : Math.sin(t * 2.1) * .012;
    root.current.scale.set(1 - squash, 1 + squash, 1 - squash);

    const thinking = mood === 'thinking', talking = mood === 'talking';
    damp(lean.current.rotation, 'y', thinking ? Math.sin(t * .9) * .2 + .18 : pointer.x * .32, 4);
    damp(lean.current.rotation, 'x', thinking ? -.1 : -pointer.y * .1 + (talking ? Math.sin(t * 6) * .02 : 0), 4);
    damp(lean.current.rotation, 'z', thinking ? .09 : Math.sin(t * .9) * .035, 4);
    hat.current.position.y = 1.16 + leap * .16 + (talking ? Math.abs(Math.sin(t * 6)) * .015 : 0);
    const belly = 1 + (leap ? leap * .08 : Math.sin(t * 2.1) * .015);
    stone.current.scale.set(.43 * belly, .45 * belly, .3);

    // Blink every few seconds, sometimes twice.
    if (now > blink.current + .16) blink.current = now + (Math.random() < .25 ? .12 : 2 + Math.random() * 2.6);
    const b = still ? 0 : THREE.MathUtils.clamp((now - blink.current) / .16, 0, 1);
    eyes.current.scale.y = 1 - Math.sin(b * Math.PI) * .92;
    damp(brows.current.position, 'y', thinking || leap || pose ? .07 : talking ? Math.max(0, Math.sin(t * 2.4)) * .05 : 0, 9);

    const open = talking ? .35 + Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) * .75 : leap || pose ? .95 : .3;
    damp(mouth.current.scale, 'y', open * .1, 18);
    tash.current.rotation.z = talking ? Math.sin(t * 9) * .05 : Math.sin(t * 1.3) * .015;

    // Wave hello on arrival, when greeted, and once in a while.
    const waving = pose || (age > .7 && age < 3.9) || jump < 2.4 || (mood === 'idle' && t % 13 > 11);
    damp(wave.current.rotation, 'z', waving ? 1.5 + (pose ? .1 : Math.sin(t * 9) * .3) : thinking ? 1.7 : Math.sin(t * 1.6) * .06, 9);
    damp(wave.current.rotation, 'x', thinking ? -.7 : 0, 6);
    damp(hold.current.rotation, 'z', talking ? -.32 + Math.sin(t * 5) * .16 : -.2 + Math.sin(t * 1.6 + 1) * .05, 7);
  });

  const eyeY = .5, tashY = .2;
  return (
    <group ref={root}>
      {[-1, 1].map((s) => <Ball key={s} color={C.scarf} position={[s * .38, -1.98, .16]} scale={[.27, .15, .35]} />)}
      <group ref={lean}>
        {[['skin', C.skin, .6], ['flesh', C.flesh, .5], ['cream', C.cream, .5]].map(([k, colour, rough]) => {
          const [sx, sy, sz, oz] = LAYER[k];
          return <mesh key={k} geometry={body} castShadow receiveShadow position={[0, -.4 * (1 - sy), oz]} scale={[sx, sy, sz]}><Clay color={colour} rough={rough} /></mesh>;
        })}
        <mesh ref={stone} castShadow position={[0, -1.02, front(0, -1.02) - .02]}><sphereGeometry args={[1, 44, 32]} /><Clay color={C.stone} rough={.25} coat={.9} /></mesh>
        <Arm side={1} innerRef={wave} />
        <Arm side={-1} innerRef={hold}><Whisk position={[-.02, -.06, .08]} rotation={[.14, 0, .28]} /></Arm>

        {/* Neckerchief */}
        <mesh position={[0, -.27, .1]} rotation-x={Math.PI / 2} scale={[1.01, .97, 1]}><torusGeometry args={[.985, .085, 16, 64]} /><Clay color={C.scarf} /></mesh>
        <group position={[0, -.33, 1.13]}>
          <Ball color={C.scarf} scale={[.13, .11, .1]} />
          {[-1, 1].map((s) => <Ball key={s} color="#dd7c2b" position={[s * .12, -.15, 0]} rotation-z={s * .55} scale={[.075, .17, .05]} />)}
        </group>

        {/* Face */}
        <group ref={eyes} position-y={eyeY}>{[-1, 1].map((s) => (
          <group key={s} position={[s * .25, 0, front(s * .25, eyeY) - .015]} rotation-y={s * .3}>
            <Ball color={C.ink} scale={[.115, .152, .045]} rough={.12} coat={1} />
            <Ball color="#fff" position={[-.032, .056, .04]} scale={[.042, .049, .013]} rough={.2} />
            <Ball color="#fff" position={[.034, -.045, .04]} scale={[.018, .021, .009]} rough={.2} />
          </group>))}
        </group>
        <group ref={brows}>{[-1, 1].map((s) => <Ball key={s} color={C.brow} position={[s * .27, .73, front(s * .27, .73) + .015]} rotation={[-.3, s * .4, s * -.22]} scale={[.115, .032, .03]} rough={.8} coat={0} />)}</group>
        {[-1, 1].map((s) => <Ball key={s} color={C.blush} position={[s * .43, .27, front(s * .43, .27) - .02]} rotation-y={s * .85} scale={[.1, .065, .03]} rough={.8} coat={0} />)}
        <group ref={mouth} position={[0, .055, front(0, .055) - .015]} scale={[.1, .03, .045]}><mesh><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color="#8c3524" roughness={.6} /></mesh><mesh position={[0, -.45, .5]} scale={[.62, .45, .6]}><sphereGeometry args={[1, 18, 14]} /><meshStandardMaterial color="#ee8d6c" roughness={.6} /></mesh></group>
        <group ref={tash} position={[0, tashY, front(0, tashY) + .025]}>{[-1, 1].map((s) => (
          <group key={s} scale={[s, 1, 1]}>
            <Ball color={C.brow} position={[.085, -.005, 0]} rotation-z={-.28} scale={[.115, .058, .05]} rough={.75} coat={.1} />
            <Ball color={C.brow} position={[.2, -.012, -.03]} rotation-z={.32} scale={[.09, .04, .04]} rough={.75} coat={.1} />
            <Ball color={C.brow} position={[.275, .036, -.06]} rotation-z={1} scale={[.05, .026, .03]} rough={.75} coat={.1} />
          </group>))}
        </group>
        <group ref={hat} position={[.08, 1.16, 0]} rotation={[-.06, 0, -.13]}><Hat /></group>
      </group>
    </group>
  );
}
