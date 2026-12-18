import { Impact } from './Impact';
import { origins, wonders, chapters, chapterLabels } from '../features/Chapters';
import { ChapterScene } from './Origins';
import * as T from 'three';
import { useState, useMemo, useRef, useEffect, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Sparkles, useGLTF } from '@react-three/drei';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { useOmniStore, World } from '../store/useOmniStore';
import { LayerPeelerDial } from './XRayAnatomyShader';
import { CinemaDirectorCam, soundscape } from './CinemaDirectorCam';
import { seeded } from './CosmicToCellularCamera';
import { animal, reference, discard } from './BiomechanicsXRayShader';
import { Pelagic } from './Pelagic';
import { Habitat } from './Habitat';
import { BigCat } from './Wildlife';
const catWorld = (id: string) => id === 'tiger' || id === 'lion';
const solar = (id: string) => (['jelly', 'squid', 'comb', 'angler'].includes(id) ? 0 : catWorld(id) ? 17 : 16);
const pi = Math.PI,
  { sin, cos } = Math;
const V = (...xyz: [number, number, number]) => new T.Vector3(...xyz);
function surface(nx: number, ny: number, fn: (u: number, v: number) => T.Vector3) {
  const g = new T.PlaneGeometry(1, 1, nx, ny);
  for (let i = 0; i < g.attributes.position.count; i++) {
    const v = fn((i % (nx + 1)) / nx, Math.floor(i / (nx + 1)) / ny);
    g.attributes.position.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
function Medusa() {
  const group = useRef<T.Group>(null),
    clock = useMemo(() => ({ value: 0 }), []);
  const [bell, threads, veins] = useMemo(() => {
    const bellPoint = (u: number, v: number) => {
      const a = u * 2 * pi,
        b = v * 1.74,
        r = 1.73 * sin(b) * (1 + 0.024 * cos(16 * a) * v * v);
      return V(r * cos(a), 0.48 + 1.34 * cos(b) + 0.092 * cos(16 * a) * v ** 5, r * sin(a));
    };
    const appendages = [],
      ribs = [];
    for (let i = 0; i < 64; i++) {
      const a = (i * pi) / 32,
        d = 0.49 + 1.08 * (i % 3 !== 0 ? 1 : 0.07);
      const path = Array.from({ length: 54 }, (_, j) => {
        let t = j / 53,
          r = d + 0.24 * t * sin(11 * t + a) + t * 0.1 * cos(30 * t),
          theta = a + t * 0.69;
        return V(
          r * cos(theta) + 0.51 * t * t,
          0.34 - t * (2.86 + 0.72 * sin(i * 77)),
          r * sin(theta) + 0.143 * sin(t * 13 + a),
        );
      });
      appendages.push(new T.TubeGeometry(new T.CatmullRomCurve3(path), 58, i % 3 ? 0.009 : 0.036, 6));
      if (i % 2 === 0)
        ribs.push(
          new T.TubeGeometry(
            new T.CatmullRomCurve3(
              Array.from({ length: 42 }, (_, j) => bellPoint(i / 64 + 0.009 * sin(j * 0.15), j / 41)),
            ),
            46,
            0.009,
            5,
          ),
        );
    }
    return [surface(192, 72, bellPoint), mergeGeometries(appendages), mergeGeometries(ribs)];
  }, []);
  const material = useMemo(
    () =>
      [0, 1, 2].map(
        (part) =>
          new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            side: T.DoubleSide,
            uniforms: { t: clock, part: { value: part } },
            vertexShader: `
 varying vec3 N,E,P; uniform float t;
 void main(){
 vec3 p=position;float f=sin(2.*t-p.y*.72);float k=smoothstep(0.,3.,-p.y);
 p.xz*=1.+.13*f;p.y+=.1*f;p.x+=k*.34*sin(3.*p.y+t*1.87);p.z+=k*.28*cos(t*1.7+2.*p.y);
 P=p;N=normalMatrix*normal;vec4 eye=modelViewMatrix*vec4(p,1.);E=-eye.xyz;gl_Position=projectionMatrix*eye;}`,
            fragmentShader: `uniform float part,t;varying vec3 N,E,P;
 void main(){
 float rim=pow(1.-abs(dot(normalize(N),normalize(E))),2.3);
 float a=atan(P.z,P.x);
 float grain=fract(sin(dot(floor(P*98.),vec3(17.1,87.72,21.3)))*3482.);
 float glow=pow(max(0.,cos(P.y*5.-t*3.)),9.);
 vec3 c=mix(vec3(.04,.79,1.),vec3(.92,.14,1.),.5+.44*sin(P.y*2.+a*2.+t));
 float shell=.089+.4*rim+.11*pow(cos(a*16.+P.y),8.)+.12*grain;
 float k=part<.5?shell:(part<1.5?.26+.6*glow:.43+.34*glow);
 gl_FragColor=vec4(c*(1.07+rim*1.28+glow*.7),k*smoothstep(-3.68,-1.14,P.y));
 }`,
          }),
      ),
    [],
  );
  useFrame((_, dt) => {
    clock.value += dt * (useOmniStore.getState().director ? 0.46 : 1);
    group.current!.position.y = 0.51 + 0.21 * sin(clock.value * 2);
    group.current!.rotation.z = 0.18 + 0.093 * sin(clock.value * 0.7);
  });
  return (
    <group ref={group}>
      {[bell, threads, veins].map((g, i) => (
        <mesh key={i} geometry={g} material={material[i]} />
      ))}
    </group>
  );
}
function HumanCells() {
  const obj = useRef<T.InstancedMesh>(null),
    progress = useRef(0);
  const peel = useOmniStore((s) => s.peel);
  const [cell, cloud] = useMemo(() => {
    const rng = seeded(),
      cells: T.Vector3[] = [];
    function part(x: number, y: number, z: number, a: number, b: number, c: number, n: number, tilt = 0) {
      for (let j = 0; j < n; j++) {
        const u = rng() * 2 * pi,
          r = Math.acos(2 * rng() - 1),
          v = a * cos(u) * sin(r),
          w = b * cos(r);
        cells.push(
          V(x + cos(tilt) * v - sin(tilt) * w, y + sin(tilt) * v + cos(tilt) * w, z + c * sin(u) * sin(r)),
        );
      }
    }
    part(0, 2.37, 0, 0.38, 0.51, 0.406, 690);
    part(0, 1.86, 0, 0.207, 0.31, 0.208, 170);
    part(0, 1.07, 0, 0.796, 0.806, 0.38, 1430);
    part(0, 0.44, 0, 0.512, 0.811, 0.344, 1050);
    part(0, -0.06, 0, 0.63, 0.456, 0.382, 701);
    for (const d of [-1, 1]) {
      part(0.816 * d, 1.09, 0, 0.214, 0.584, 0.214, 355, d * 0.26);
      part(1.036 * d, 0.252, 0.07, 0.157, 0.52, 0.16, 320, d * 0.22);
      part(1.194 * d, -0.313, 0.09, 0.124, 0.249, 0.137, 139);
      part(0.35 * d, -0.78, 0, 0.279, 0.787, 0.331, 676, d * 0.082);
      part(0.438 * d, -2, 0, 0.201, 0.742, 0.238, 524);
      part(0.44 * d, -2.687, 0.126, 0.188, 0.13, 0.36, 191);
    }
    const geo = surface(20, 12, (u, v) => {
      const a = 2 * pi * u,
        b = v * pi,
        r = sin(b);
      return V(r * cos(a), cos(b) * (0.24 + 0.52 * r * r), r * sin(a));
    });
    return [geo, cells] as const;
  }, []);
  useFrame(({ clock }) => {
    const o = obj.current!,
      p = new T.Object3D(),
      t = clock.elapsedTime;
    progress.current += 0.065 * (peel - progress.current);
    const k = progress.current;
    cloud.forEach((v, i) => {
      const d = k ** 2;
      p.position.copy(v).multiplyScalar(1 + 13 * d);
      p.position.x += d * 3 * sin(i + t * 0.36);
      p.position.y += d * 1.9 * cos(i * 37 + t * 0.5);
      p.position.z += d * 9 * sin(i * 303 + t * 0.44) + 0.017 * sin(i + t);
      p.rotation.set(i + t * 0.26, i * 2.34, t * 0.14 + i);
      p.scale.setScalar(0.039 + 0.016 * sin(i) + 0.69 * d);
      if (i === 0) p.position.lerp(V(0, 0, 0.2), k);
      p.updateMatrix();
      o.setMatrixAt(i, p.matrix);
      if (!o.instanceColor || !o.userData.color)
        o.setColorAt(i, new T.Color().setHSL(0.993 + 0.044 * sin(i), 0.84, 0.35 + 0.16 * sin(73 * i)));
    });
    o.userData.color = true;
    o.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={obj} args={[cell, undefined, cloud.length]} frustumCulled={false}>
      <meshPhysicalMaterial side={T.DoubleSide} roughness={0.43} clearcoat={0.32} emissive="#460011" />
    </instancedMesh>
  );
}
function Sequoia() {
  const { year, peel, rain } = useOmniStore();
  const crown = useRef<T.Group>(null);
  const [trunk, leaves] = useMemo(() => {
    const rng = seeded(4);
    const bark = surface(122, 100, (u, v) => {
      const a = u * 2 * pi,
        r =
          (0.409 + 0.34 * Math.exp(-v * 22)) *
          (1 - v * 0.87) *
          (1 + 0.06 * sin(19 * a + v) + 0.024 * sin(75 * a + v * 14));
      return V(cos(a) * r, v * 7, sin(a) * r);
    });
    const foliage = [];
    for (let i = 0; i < 535; i++) {
      const t = rng(),
        a = i * 2.41,
        r = (0.21 + rng() * 0.91) * (1 - t ** 3);
      const g = new T.IcosahedronGeometry(1, 1);
      g.scale(0.19 + 0.14 * rng(), 0.23 + rng() * 0.22, 0.22).translate(
        r * cos(a),
        2.11 + 4.91 * t,
        r * sin(a),
      );
      foliage.push(g);
    }
    return [bark, mergeGeometries(foliage)] as const;
  }, []);
  useFrame(({ clock }) => {
    if (crown.current) crown.current.rotation.z = 0.018 * sin(clock.elapsedTime * 1.83) * (rain ? 2 : 1);
  });
  const age = (year + 501) / 2527,
    growth = 0.05 + 0.95 * Math.sqrt(age);
  const rings = useMemo(
    () =>
      new T.ShaderMaterial({
        uniforms: { year: { value: year } },
        side: T.DoubleSide,
        vertexShader:
          'varying vec2 xy; void main(){xy=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 xy;uniform float year;void main(){float a=atan(xy.y,xy.x);float r=length(xy)*(.97+.013*cos(a*5.)+.01*sin(a*15.));float g=fract(r*(8.+(year+500.)*.035)+.4*sin(r*48.));gl_FragColor=vec4(mix(vec3(.19,.044,.022),vec3(.96,.62,.27),smoothstep(.01,.48,g)*(1.-r*.19)),1.);}`,
      }),
    [year],
  );
  return (
    <group>
      {peel < 0.57 ? (
        <group position-y={-3.42} scale={growth}>
          <mesh geometry={trunk} castShadow>
            <meshPhysicalMaterial color="#9c5031" side={T.DoubleSide} clearcoat={rain ? 0.88 : 0} />
          </mesh>
          <group ref={crown}>
            <mesh geometry={leaves} castShadow>
              <meshPhysicalMaterial
                color="#295926"
                roughness={0.82}
                clearcoat={rain ? 0.52 : 0}
                onBeforeCompile={(s) => {
                  s.vertexShader = s.vertexShader.replace(
                    '#include <begin_vertex>',
                    '#include <begin_vertex>\ntransformed+=normal*.045*sin(position.y*206.);',
                  );
                  s.fragmentShader = s.fragmentShader.replace(
                    '#include <emissivemap_fragment>',
                    'totalEmissiveRadiance+=vec3(.025,.081,.011)*pow(1.-abs(normal.z),2.);',
                  );
                }}
              />
            </mesh>
          </group>
        </group>
      ) : (
        <mesh material={rings}>
          <circleGeometry args={[1.2 + growth, 160]} />
        </mesh>
      )}
    </group>
  );
}
function Floor({ land, hidden }: { land: boolean; hidden: boolean }) {
  const wet = useOmniStore((s) => s.rain);
  const floor = useMemo(
    () =>
      surface(160, 160, (u, v) => {
        const x = u * 100 - 50,
          z = v * 100 - 50;
        return V(
          x,
          -3.53 + 0.14 * sin(x * 1.3) * cos(z) + 0.22 * cos(x * 0.66 + z) + 0.08 * sin(14 * z + 7 * x),
          z,
        );
      }),
    [],
  );
  const rays = useMemo(
    () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { time: { value: 0 }, green: { value: land ? 1 : 0 } },
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform float time,green;
 void main(){float x=(v.x-.46)/max(.02,1.32-v.y);float s=0.;for(int i=1;i<9;i++){float z=float(i);s+=pow(max(0.,cos((x+.003*sin(time+z))*37.*z+sin(z*7.))),12.)/z;}gl_FragColor=vec4(mix(vec3(.09,.69,.94),vec3(1.,.87,.46),green),.107*s*v.y);}`,
      }),
    [land],
  );
  const rain = useRef<T.Points>(null);
  const seeds = useMemo(() => Float32Array.from({ length: 6900 }, () => Math.random() * 22 - 11), []);
  const rock = useMemo(() => {
    const rng = seeded(61),
      pieces = [];
    for (let i = 0; i < 440; i++) {
      const a = rng() * 6.283,
        r = 4 + rng() * 24,
        x = r * sin(a),
        z = r * cos(a);
      const g = land
        ? new T.CylinderGeometry(0.08, 0.31, 19, 10)
        : new T.IcosahedronGeometry(0.18 + rng() * 0.5, 1);
      g.translate(x, land ? 5.7 : -3.37, z);
      pieces.push(g.index ? g.toNonIndexed() : g);
    }
    return mergeGeometries(pieces);
  }, [land]);
  useFrame(({ clock }) => {
    rays.uniforms.time.value = clock.elapsedTime;
    if (rain.current) rain.current.position.y = 5 - ((clock.elapsedTime * 11) % 10);
  });
  return (
    <>
      <group visible={!hidden}>
        <mesh geometry={floor} receiveShadow>
          <meshPhysicalMaterial
            color={land ? '#524838' : '#124451'}
            clearcoat={wet ? 0.96 : 0.12}
            side={T.DoubleSide}
          />
        </mesh>
        <mesh geometry={rock} castShadow receiveShadow>
          <meshPhysicalMaterial color={land ? '#534331' : '#104259'} clearcoat={wet ? 0.73 : 0} />
        </mesh>
        <mesh position={[0, 1, -7]} material={rays}>
          <planeGeometry args={[34, 26]} />
        </mesh>
      </group>
      {wet && (
        <points ref={rain}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[seeds, 3]} />
          </bufferGeometry>
          <pointsMaterial size={0.037} color="#bce9ff" opacity={0.54} transparent />
        </points>
      )}
    </>
  );
}
const animalKeys = ['whale', 'shark', 'falcon', 'bee', 'bear'];
function Subject({ id }: { id: string }) {
  const specimen = useMemo(() => animal(animalKeys.indexOf(id)), [id]),
    motion = useRef(0);
  useEffect(() => () => discard(specimen.root), [specimen]);
  useFrame((_, dt) => {
    motion.current += dt * (useOmniStore.getState().director ? 0.48 : 1);
    specimen.update({ motion: motion.current, layer: 0, compare: null }, 0);
  });
  return <primitive object={specimen.root} scale={id === 'falcon' ? 0.47 : 0.68} />;
}
function ExternalModel({ url }: { url: string }) {
  const { scene } = useGLTF(url, './assets/draco/');
  return <primitive object={scene} />;
}
export function EcosystemDiorama({
  model,
  step,
  xray,
  seconds,
}: {
  seconds: number;
  model: string;
  step: number;
  xray: boolean;
}) {
  const { world, hour } = useOmniStore();
  const day = Math.max(0, sin(((hour - 6) * pi) / 12)),
    land = catWorld(world) || world === 'sequoia' || world === 'rex';
  const bg =
    catWorld(world) && day > 0.05
      ? world === 'lion'
        ? '#d7985b'
        : '#5d8471'
      : world === 'cells'
        ? '#1c000e'
        : land
          ? day > 0.05
            ? '#3a5544'
            : '#040e19'
          : day > 0.05
            ? '#03566b'
            : '#001426';
  const rex = useMemo(() => reference(2), []);
  if (!model && world === 'impact')
    return (
      <>
        <Suspense fallback={null}>
          <Impact seconds={seconds} />
        </Suspense>
        <CinemaDirectorCam />
      </>
    );
  if (!model && world in chapters)
    return (
      <>
        <ChapterScene key={world} id={world} step={step} xray={xray} />
        <CinemaDirectorCam />
      </>
    );
  return (
    <>
      <color attach="background" args={[bg]} />
      <fogExp2 attach="fog" args={[bg, catWorld(world) ? 0.039 : 0.067]} />
      <ambientLight intensity={0.38 + day * 0.53} />
      <hemisphereLight args={['#e0f9ff', '#332134', 0.63]} />
      <directionalLight
        position={[-6, 1 + day * 8, 3]}
        intensity={0.79 + day * 3}
        color={day > 0.1 ? '#ffdeaa' : '#65cfff'}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight
        position={[1, 2, -2]}
        color={catWorld(world) ? '#ffc476' : world === 'cells' ? '#fe0e43' : '#67e0ff'}
        intensity={18}
      />
      <Suspense fallback={null}>
        <Environment files="./assets/forest.hdr" environmentIntensity={land ? 0.65 : 0.28} />
      </Suspense>
      <Sparkles
        count={catWorld(world) ? 52 : 900}
        size={1.72}
        speed={0.43}
        color={land ? '#fff59a' : '#72eaff'}
        scale={[20, 15, 8]}
      />
      {world !== 'cells' && <Floor land={land} hidden={catWorld(world)} />}
      {catWorld(world) && <Habitat tiger={world === 'tiger'} day={day} />}
      {model ? (
        <Suspense fallback={null}>
          <ExternalModel url={model} />
        </Suspense>
      ) : ['squid', 'comb', 'angler'].includes(world) ? (
        <Pelagic id={world} />
      ) : catWorld(world) ? (
        <BigCat tiger={world === 'tiger'} />
      ) : animalKeys.includes(world) ? (
        <Subject id={world} />
      ) : world === 'jelly' ? (
        <Medusa />
      ) : world === 'cells' ? (
        <group scale={0.86}>
          <HumanCells />
        </group>
      ) : land && world === 'sequoia' ? (
        <group scale={0.82}>
          <Sequoia />
        </group>
      ) : (
        <primitive object={rex} scale={0.58} />
      )}
      <CinemaDirectorCam />
    </>
  );
}
const names = {
  whale: 'Blue Whale',
  shark: 'Great White Shark',
  bee: 'Honeybee',
  bear: 'Tardigrade',
  falcon: 'Peregrine Falcon',
};
const notes = {
  tiger: 'Panthera tigris  ·  Bamboo forest',
  lion: 'Panthera leo  ·  African savanna',
  squid: 'Vampyroteuthis infernalis  ·  Webbed arms',
  angler: 'Melanocetus  ·  A living fishing lure',
  comb: 'Lampocteis cruentiventer  ·  Iridescent comb rows',
};
const labels = {
  tiger: 'Bengal tiger',
  lion: 'African lion',
  squid: 'Vampire squid',
  angler: 'Black seadevil',
  comb: 'Bloody-belly comb jelly',
  jelly: 'Crown jelly',
  cells: 'Human blood',
  sequoia: 'Giant sequoia',
  rex: 'T. rex',
};
function Studio({ exit }: { exit: () => void }) {
  const { world, year, hour, rain, director, portrait, peel, change } = useOmniStore();
  const [model, setModel] = useState('');
  const [step, setStep] = useState(4),
    [xray, setXray] = useState(false),
    [playing, setPlaying] = useState(false);
  const [seconds, setSeconds] = useState(0),
    [running, setRunning] = useState(true);
  const impact = !model && world === 'impact';
  useEffect(() => {
    if (!impact || !running) return;
    let start = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(),
        dt = Math.min(0.16, (now - start) / 1000);
      start = now;
      setSeconds((s) => Math.min(15, s + dt));
    }, 33);
    return () => clearInterval(timer);
  }, [impact, running]);
  useEffect(() => {
    if (seconds >= 15) setRunning(false);
  }, [seconds]);
  const category = world in origins ? 'Origins' : world in wonders ? '7 Wonders' : 'Nature';
  const chapter = model ? null : chapters[world];
  useEffect(() => {
    const jump = () => pick('impact');
    const animal = (e: CustomEvent) => {
      if (Object.hasOwn({ ...names, ...labels }, e.detail)) pick(e.detail);
    };
    window.addEventListener('open-animal', animal);
    window.addEventListener('jump-impact', jump);
    return () => {
      window.removeEventListener('open-animal', animal);
      window.removeEventListener('jump-impact', jump);
    };
  }, []);
  const groups = { Nature: labels, Origins: chapterLabels(origins), '7 Wonders': chapterLabels(wonders) };
  function pick(id: string) {
    setSeconds(0);
    setRunning(true);
    if (id === 'impact') change({ director: false });
    setModel('');
    setStep(4);
    setPlaying(false);
    setXray(false);
    change({ portrait: false, world: id as World, peel: 0, hour: solar(id) });
  }
  useEffect(() => {
    if (!playing) return;
    if (step >= 4) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), 4200);
    return () => clearTimeout(timer);
  }, [playing, step]);
  useEffect(() => {
    if (director && !(world in origins))
      return soundscape(world in wonders || catWorld(world) || world === 'sequoia' || world === 'rex');
  }, [director, world]);
  useEffect(
    () => () => {
      if (model) URL.revokeObjectURL(model);
    },
    [model],
  );
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('world', world);
    history.replaceState(history.state, '', url);
    document.querySelector('#studio .tiles .active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [world]);
  const age = year + 500;
  return (
    <div id="studio">
      <Canvas
        shadows={{ type: T.PCFSoftShadowMap }}
        camera={{ position: [0, 0.4, innerWidth < 650 ? 12 : 8.6], fov: 48 }}
        gl={{ toneMapping: T.ACESFilmicToneMapping, antialias: true }}
        dpr={[0.7, 1.35]}
      >
        <EcosystemDiorama seconds={seconds} model={model} step={step} xray={xray} />
      </Canvas>
      <div className="cinHead">
        <button className="secondary" onClick={exit}>
          ← Atlas
        </button>
        <div className="filmTools">
          <button
            aria-label="Toggle fullscreen"
            title="Fullscreen / auto-hide controls"
            className="secondary cinemaFull"
            onClick={() => document.getElementById('expand').click()}
          >
            <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M2 8V2H8M12 2H18V8M18 12V18H12M8 18H2V12" />
            </svg>
          </button>
          {!director && !model && notes[world] && (
            <button className="secondary" onClick={() => change({ portrait: !portrait })}>
              {portrait ? 'Full view' : 'Close-up'}
            </button>
          )}
          <button className="primary" onClick={() => change({ director: !director, portrait: false })}>
            {director ? 'Exit director' : '▷ Director mode'}
          </button>
        </div>
      </div>
      <div className="cinTitle">
        <div className="micro accent" style={{ textTransform: 'none' }}>
          waskel_Ji / omnisphere
        </div>
        <h2>{model ? 'Local GLB' : (chapter?.name ?? { ...names, ...labels }[world])}</h2>
        <p>
          {model
            ? 'Imported model'
            : (chapter?.place ??
              notes[world] ??
              (animalKeys.includes(world)
                ? 'Orbit study · slow motion'
                : world === 'cells'
                  ? 'A symbolic human figure made of red blood cells. Zoom into the blood.'
                  : world === 'sequoia'
                    ? Math.round(85 * (0.05 + 0.95 * Math.sqrt((age + 1) / 2527))) +
                      ' m · modeled height · ' +
                      (year >= 1969
                        ? 'Moon landing era'
                        : year >= 1440
                          ? 'European printing era'
                          : year >= 79
                            ? 'After the Vesuvius eruption'
                            : 'Antiquity')
                    : world === 'jelly'
                      ? 'Midwater · a bioluminescent study'
                      : 'Late Cretaceous · scale reconstruction'))}
        </p>
        {!model && (
          <button className="guideOpen secondary" onClick={() => window['openFieldGuide'](world)}>
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21" />
            </svg>
            {impact
              ? 'Impact science'
              : chapter
                ? world in wonders
                  ? 'How it was built'
                  : 'How it formed'
                : 'Field guide'}{' '}
            <span>+ Quiz</span>
          </button>
        )}
      </div>
      <div className="cinBar glass">
        <div className="worldTabs">
          {Object.keys(groups).map((k) => (
            <button
              key={k}
              aria-pressed={category === k}
              onClick={() => {
                if (category !== k) pick(Object.keys(groups[k])[0]);
              }}
            >
              {k}
            </button>
          ))}
          <button onClick={() => window['openCollection']('country')}>Countries</button>
          <button onClick={() => window['openCollection']('fossil')}>Fossils</button>
        </div>
        <div className="tiles">
          {Object.entries(groups[category]).map(([id, label]) => (
            <button key={id} className={world === id ? 'active' : ''} onClick={() => pick(id)}>
              {String(label)}
            </button>
          ))}
          {category === 'Nature' && (
            <label>
              + GLB
              <input
                hidden
                type="file"
                accept=".glb"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    change({ portrait: false });
                    setModel(URL.createObjectURL(file));
                  }
                }}
              />
            </label>
          )}
        </div>
        {impact ? (
          <div className="timeline">
            <div>
              <button
                onClick={() => {
                  if (seconds >= 15) setSeconds(0);
                  setRunning(!running);
                }}
              >
                {seconds >= 15 ? 'Replay' : running ? 'Pause' : 'Play'}
              </button>
              <label>
                {seconds.toFixed(1)} s
                <input
                  aria-label="Impact time"
                  type="range"
                  min="0"
                  max="15"
                  step=".05"
                  value={seconds}
                  onChange={(e) => {
                    setRunning(false);
                    setSeconds(+e.target.value);
                  }}
                />
              </label>
              <button
                onClick={() => {
                  setSeconds(0);
                  setRunning(true);
                }}
              >
                Restart
              </button>
            </div>
            <p>{chapter.steps[seconds < 3 ? 0 : seconds < 5 ? 1 : seconds < 6.3 ? 2 : seconds < 10 ? 3 : 4]}</p>
          </div>
        ) : chapter ? (
          <div className="timeline">
            <div>
              <button
                onClick={() => {
                  setXray(false);
                  if (playing) {
                    setPlaying(false);
                  } else {
                    if (step === 4) setStep(0);
                    setPlaying(true);
                  }
                }}
              >
                {playing ? 'Pause' : step === 4 ? 'Replay' : 'Play'}
              </button>
              <label>
                Stage {step + 1}/5
                <input
                  type="range"
                  aria-label="Build stage"
                  min="0"
                  max="4"
                  value={step}
                  onChange={(e) => {
                    setPlaying(false);
                    setXray(false);
                    setStep(+e.target.value);
                  }}
                />
              </label>
              <button
                aria-pressed={xray}
                onClick={() => {
                  setPlaying(false);
                  setStep(4);
                  setXray(!xray);
                }}
              >
                X-ray
              </button>
            </div>
            <p aria-live="polite">{xray ? 'Model / ' + chapter.inside : chapter.steps[step]}</p>
          </div>
        ) : (
          <div className="cinRow">
            {world === 'cells' ? (
              <label>
                Cellular zoom
                <input
                  type="range"
                  value={peel * 100}
                  onChange={(e) =>
                    change({
                      peel: +e.target.value / 100,
                      tier: +e.target.value > 50 ? 'CELLULAR' : 'SPECIMEN',
                    })
                  }
                />
              </label>
            ) : (
              <>
                <label>
                  {String(hour).padStart(2, '0')}:00 ·{' '}
                  {hour === 0 ? 'Midnight' : hour === 17 ? 'Golden hour' : 'Solar time'}
                  <input
                    aria-label="Hour"
                    type="range"
                    min={0}
                    max={23}
                    value={hour}
                    onChange={(e) => change({ hour: +e.target.value })}
                  />
                </label>
                <button onClick={() => change({ rain: !rain })}>
                  {['jelly', 'squid', 'comb', 'angler'].includes(world)
                    ? rain
                      ? 'Clear water'
                      : 'Marine snow'
                    : rain
                      ? 'Clear skies'
                      : 'Monsoon'}
                </button>
              </>
            )}
            {world === 'sequoia' && (
              <>
                <label>
                  {Math.abs(year)} {year < 0 ? 'BC' : 'AD'}
                  <input
                    aria-label="Historical year"
                    type="range"
                    min="-500"
                    max="2026"
                    value={year}
                    onChange={(e) => change({ year: +e.target.value })}
                  />
                </label>
                <LayerPeelerDial value={peel} change={(peel) => change({ peel })} />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
let root;
window['launchWorlds'] = (world: World = 'jelly') => {
  if (root) return;
  const host = document.createElement('div');
  document.body.append(host);
  useOmniStore
    .getState()
    .change({ portrait: false, world, peel: 0, hour: solar(world), director: animalKeys.includes(world) });
  root = createRoot(host);
  root.render(
    <Studio
      exit={() => {
        const url = new URL(location.href);
        url.searchParams.delete('world');
        history.replaceState(history.state, '', url);
        root.unmount();
        root = null;
        host.remove();
      }}
    />,
  );
};
