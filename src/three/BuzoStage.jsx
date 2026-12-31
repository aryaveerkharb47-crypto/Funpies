import { useLayoutEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import Buzo from './Buzo.jsx';

/** Steps back on narrow screens so his arms are never cut off. */
function Fit() {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => { camera.position.z = 10.2 * Math.max(1, .66 / (size.width / size.height)); camera.updateProjectionMatrix(); invalidate(); }, [camera, size, invalidate]);
  return null;
}

/** The lit stage Buzo stands on. running: false pauses drawing while he is out of view. */
export default function BuzoStage({ running = true, onReady, preserve = false, ...buzo }) {
  const still = !!useReducedMotion() || buzo.pose;
  return (
    <Canvas shadows="percentage" dpr={[1, 2]} frameloop={still ? 'demand' : running ? 'always' : 'never'} camera={{ position: [0, .02, 10.2], fov: 30 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: preserve }} eventSource={document.body} eventPrefix="client" style={{ pointerEvents: 'none' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; onReady?.(); }}>
      <Fit />
      <hemisphereLight args={['#ffffff', '#f4dcae', 2.1]} />
      <directionalLight position={[-3.5, 6, 7]} intensity={1.7} color="#fff5e4" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-.0005} shadow-normalBias={.03}>
        <orthographicCamera attach="shadow-camera" args={[-2.6, 2.6, 2.8, -2.8, 1, 18]} />
      </directionalLight>
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={1.8} position={[0, 5, 4]} scale={[8, 4, 1]} />
        <Lightformer intensity={1.1} position={[-6, 1, 3]} rotation-y={Math.PI / 2} scale={[6, 6, 1]} color="#fff0cf" />
        <Lightformer intensity={.9} position={[6, 0, 3]} rotation-y={-Math.PI / 2} scale={[6, 6, 1]} color="#e2f7d2" />
      </Environment>
      <Buzo {...buzo} still={still} />
    </Canvas>
  );
}
