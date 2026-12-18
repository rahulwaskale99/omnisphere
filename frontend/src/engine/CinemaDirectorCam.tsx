import { chapters } from '../features/Chapters';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import * as T from 'three';
import { useOmniStore } from '../store/useOmniStore';
export function soundscape(land: boolean) {
  const ac = new AudioContext(),
    buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
  const samples = buf.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = ac.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  const f = ac.createBiquadFilter(),
    g = ac.createGain(),
    p = ac.createPanner();
  f.type = 'lowpass';
  f.frequency.value = land ? 740 : 186;
  g.gain.value = 0.28;
  noise.connect(f).connect(g).connect(p).connect(ac.destination);
  noise.start();
  const id = setInterval(() => {
    let t = ac.currentTime;
    p.positionX.value = Math.sin(t * 0.43);
    const o = ac.createOscillator(),
      a = ac.createGain();
    const call = Math.floor(t) % 6 === 0;
    o.frequency.setValueAtTime(call ? (land ? 1180 : 265) : 70, t);
    o.frequency.exponentialRampToValueAtTime(call ? (land ? 2020 : 81) : 34, t + (call ? 1.8 : 0.22));
    a.gain.setValueAtTime(0.001, t);
    a.gain.linearRampToValueAtTime(call ? 0.036 : 0.098, t + 0.04);
    a.gain.exponentialRampToValueAtTime(0.0001, t + (call ? 2 : 0.32));
    o.connect(a).connect(p);
    o.start();
    o.stop(t + 2.1);
  }, 1080);
  return () => {
    clearInterval(id);
    ac.close();
  };
}
export function CinemaDirectorCam() {
  const { camera, scene, gl, size } = useThree();
  const director = useOmniStore((s) => s.director);
  const world = useOmniStore((s) => s.world);
  const wide = world === 'lion' || world === 'tiger';
  const portrait = useOmniStore((s) => s.portrait);
  const ideal = Math.max(
    world in chapters ? 10.7 : wide ? 9.3 : world === 'squid' ? 9.5 : 8.6,
    ((wide ? 8.3 : world === 'taj' ? 9.1 : world in chapters ? 7.6 : 5.3) * size.height) / size.width,
  );
  const distance = wide ? Math.min(9.6, ideal) : ideal;
  useEffect(() => {
    if (camera instanceof T.PerspectiveCamera) {
      camera.fov = portrait
        ? 48
        : T.MathUtils.radToDeg(2 * Math.atan((Math.tan((24 * Math.PI) / 180) * ideal) / distance));
      camera.updateProjectionMatrix();
    }
  }, [camera, portrait, ideal, distance]);
  const close = wide && portrait;
  useEffect(() => {
    camera.position.set(
      close ? -3 : 0,
      close ? 0.75 : wide ? 0.08 : 0.4,
      portrait ? Math.max(wide ? 4.1 : 5.6, ((wide ? 2.64 : 3.15) * size.height) / size.width) : distance,
    );
    camera.lookAt(close ? -2 : 0, close ? 0.55 : 0, close ? 0.94 : 0);
  }, [camera, world, distance, wide, portrait, close]);
  const fx = useRef<EffectComposer | null>(null);
  useEffect(() => {
    const pipeline = new EffectComposer(gl);
    pipeline.addPass(new RenderPass(scene, camera));
    const focus = new BokehPass(scene, camera, { focus: 8, aperture: 0.00082, maxblur: 0.006 });
    focus.enabled = director;
    pipeline.addPass(focus);
    const bloom = new UnrealBloomPass(new T.Vector2(size.width, size.height), 0.32, 0.34, 1.18);
    pipeline.addPass(bloom);
    pipeline.addPass(new OutputPass());
    fx.current = pipeline;
    return () => {
      pipeline.passes.forEach((p) => p.dispose());
      pipeline.dispose();
      fx.current = null;
    };
  }, [gl, scene, director, camera, size.width, size.height]);
  useFrame(({ clock }, dt) => {
    if (director) {
      const t = clock.elapsedTime * 0.19,
        r = distance - 0.3 + Math.sin(t * 0.81) * 1.1;
      camera.position.lerp(
        new T.Vector3(Math.sin(t) * r, 1.12 + Math.sin(t * 2.03) * 1.29, Math.cos(t) * r),
        1 - Math.exp(-dt * 1.8),
      );
      camera.lookAt(0, 0.14 * Math.cos(t * 2.1), 0);
    }
    if (fx.current) fx.current.render(dt);
    else gl.render(scene, camera);
  }, 1);
  return (
    <OrbitControls
      key={world + String(portrait)}
      target={close ? [-2, 0.55, 0.94] : [0, 0, 0]}
      enabled={!director}
      minDistance={2.2}
      maxDistance={30}
      enablePan={false}
      enableDamping
    />
  );
}
