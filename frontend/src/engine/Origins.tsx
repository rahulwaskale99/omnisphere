import * as T from 'three';
import { useFrame } from '@react-three/fiber';
import { Stars, useTexture } from '@react-three/drei';
import { useRef, useMemo, Suspense } from 'react';
import { seeded } from './CosmicToCellularCamera';
import { Monument } from './Monuments';
import { wonders } from '../features/Chapters';
const { PI, sin, cos } = Math;
function Earth({ step, xray }: { step: number; xray: boolean }) {
  const planet = useRef<T.Group>(null);
  const [day, cloud] = useTexture(['./assets/day.jpg', './assets/clouds.jpg']);
  day.colorSpace = T.SRGBColorSpace;
  const dust = useRef<T.Points>(null);
  const positions = useMemo(() => {
    const rng = seeded(258),
      buf = [];
    for (let i = 0; i < 7200; i++) {
      const a = rng() * 2 * PI,
        r = 1.1 + 5 * rng();
      buf.push(r * cos(a), (rng() - 0.5) * 0.49, r * sin(a));
    }
    return new Float32Array(buf);
  }, []);
  useFrame((_, dt) => {
    if (dust.current) dust.current.rotation.y += dt * 0.27;
    if (planet.current)
      planet.current.scale.setScalar(
        T.MathUtils.damp(planet.current.scale.x, [0.2, 0.48, 0.76, 0.97, 1][step], 4, dt),
      );
    if (planet.current) planet.current.rotation.y = xray ? -0.64 : planet.current.rotation.y + dt * 0.087;
  });
  const angle = xray ? 1.5 * PI : 2 * PI;
  return (
    <>
      {step < 4 && (
        <group rotation={[0.32, 0.2, -0.184]}>
          <points ref={dust}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[positions, 3]} />
            </bufferGeometry>
            <pointsMaterial
              color="#ffbe6b"
              size={0.027}
              transparent
              opacity={[0.93, 0.72, 0.43, 0.16][step]}
              blending={T.AdditiveBlending}
            />
          </points>
        </group>
      )}
      <group ref={planet} rotation={[0, -0.34, 0.14]}>
        <mesh>
          <sphereGeometry args={[2.21, 128, 80, xray ? PI : 0, angle]} />
          {step > 2 ? (
            <meshStandardMaterial map={day} color={step === 3 ? '#ad8270' : 'white'} roughness={0.77} />
          ) : (
            <shaderMaterial
              uniforms={{ phase: { value: step } }}
              vertexShader={
                'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
              }
              fragmentShader={`varying vec3 p;uniform float phase;void main(){vec3 q=p*5.;float a=sin(q.x+cos(q.y*3.))+sin(q.y+cos(q.z*2.))+cos(q.z+sin(q.x*3.))+.4*sin(q.x*9.+q.y*5.);float c=exp(-abs(a)*2.);gl_FragColor=vec4(vec3(.19,.019,.003)+vec3(3.2,.55,.035)*c*(.6+phase*.36),1.);}`}
            />
          )}
        </mesh>
        {step === 4 && (
          <mesh>
            <sphereGeometry args={[2.235, 128, 64, xray ? PI : 0, angle]} />
            <meshBasicMaterial
              map={cloud}
              blending={T.AdditiveBlending}
              transparent
              opacity={0.55}
              depthWrite={false}
            />
          </mesh>
        )}
        {xray &&
          [0, -PI / 2].map((a) => (
            <group key={a} rotation-y={a}>
              {[0.42, 1.21, 2.16, 2.21].map((r, i) => (
                <mesh key={r}>
                  <ringGeometry args={[[0, 0.42, 1.21, 2.16][i], r, 100, 1, -PI / 2, PI]} />
                  <shaderMaterial
                    side={T.DoubleSide}
                    uniforms={{
                      tone: { value: new T.Color(['#fff8bd', '#ffb42b', '#e45828', '#804c35'][i]) },
                      brightness: { value: a === 0 ? 1.15 : 0.56 },
                      radius: { value: r },
                    }}
                    vertexShader={
                      'varying vec3 local;void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
                    }
                    fragmentShader={
                      'varying vec3 local;uniform vec3 tone;uniform float brightness,radius;void main(){float d=length(local);float a=atan(local.y,local.x); float veins=sin(140.*d+3.*sin(7.*a+10.*d)+sin(39.*a));float rim=exp(-46.*abs(radius-d));float fine=fract(5873.*sin(dot(floor(local.xy*171.),vec2(57.3,9.4))));gl_FragColor=vec4(tone*brightness*(.84+.14*veins+.22*fine+rim*.9)+vec3(.23,.11,.04)*rim,1.);}'
                    }
                  />
                </mesh>
              ))}
            </group>
          ))}
      </group>
    </>
  );
}
function Rubble({ step, xray }: { step: number; xray: boolean }) {
  const root = useRef<T.Group>(null);
  const rock = useMemo(() => {
    const g = new T.IcosahedronGeometry(1, 4),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i);
      v.multiplyScalar(0.93 + 0.19 * sin(v.x * 4 + v.z * 3) * cos(v.y * 7) + 0.088 * sin(v.z * 12 + v.x * 21));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const stones = useMemo(() => {
    const rng = seeded(75);
    return Array.from({ length: 245 }, (_, i) => {
      const a = rng() * PI * 2,
        y = 2 * rng() - 1,
        r = Math.sqrt(1 - y * y),
        k = i < 160 ? 1.73 : 1.22 * Math.cbrt(rng());
      return {
        x: k * r * cos(a) * 1.32,
        y: k * y * 0.861,
        z: k * r * sin(a),
        size: 0.19 + 0.29 * rng(),
        tone: rng(),
        a,
      };
    });
  }, []);
  useFrame((_, dt) => (root.current.rotation.y += dt * (step === 1 ? 0.36 : 0.13)));
  return (
    <group ref={root} rotation-x={0.31}>
      {stones.map(({ x, y, z, size, tone, a }, i) => {
        const d = [1.46, 1.86, 1.34, 1.06, 1][step] * (step < 3 ? 0.62 + tone * 0.77 : 1);
        const shell = xray && i < 160;
        return (
          <mesh
            key={i}
            geometry={rock}
            position={[x * d, y * d, z * d]}
            rotation={[a, y, z]}
            scale={[size, size * 0.91, size * 1.14]}
          >
            <meshStandardMaterial
              flatShading
              roughness={1}
              transparent={shell}
              opacity={shell ? 0.047 : 1}
              depthWrite={!shell}
              color={shell ? '#4eaedd' : new T.Color(xray ? 0xf68b31 : 0x8c796b).multiplyScalar(0.48 + tone)}
              emissive={xray && !shell ? 0x713100 : 0}
            />
          </mesh>
        );
      })}
    </group>
  );
}
export function ChapterScene({ id, step, xray }: { id: string; step: number; xray: boolean }) {
  const built = id in wonders;
  return (
    <>
      <color attach="background" args={[built ? '#061525' : '#010510']} />
      <hemisphereLight args={['#adcfff', '#946444', built ? 1.41 : 0.41]} />
      <directionalLight
        castShadow
        position={[-4, 7, 4]}
        intensity={3.2}
        color="#ffe4be"
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0003}
      />
      <directionalLight position={[3, 3, -5]} intensity={3.4} color="#69cfff" />
      <Stars radius={40} depth={20} count={built ? 680 : 3800} factor={1.55} fade speed={0.44} />
      <group position-y={built ? 0.57 : 0.34}>
        {built ? (
          <>
            <gridHelper args={[30, 60, 0x35768c, 0x173246]} position-y={-2.24} />
            <Monument id={id} step={step} xray={xray} />
          </>
        ) : id === 'earth' ? (
          <Suspense fallback={null}>
            <Earth step={step} xray={xray} />
          </Suspense>
        ) : (
          <Rubble step={step} xray={xray} />
        )}
      </group>
    </>
  );
}
