import * as T from 'three';
import { useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { seeded } from './CosmicToCellularCamera';
import { useOmniStore } from '../store/useOmniStore';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
function landscape(forest: boolean) {
  const rng = seeded(588),
    g = new T.Group(),
    clock = { value: 0 };
  const geo: T.BufferGeometry[] = [];
  function branch(a: T.Vector3, b: T.Vector3, r: number, q: number) {
    const v = b.clone().sub(a),
      m = new T.CylinderGeometry(q, r, v.length(), 8);
    m.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()));
    m.translate(...a.clone().lerp(b, 0.5).toArray());
    geo.push(m);
  }
  for (let i = 0; i < (forest ? 105 : 18); i++) {
    const a = rng() * 6.28,
      d = (forest ? 12 : 15) + rng() * 19;
    const base = new T.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d),
      h = forest ? 11 : 3 + rng() * 4;
    let start = base.clone();
    const lean = rng() * 2 - 1,
      w = 0.063 + rng() * 0.196;
    for (let k = 1; k <= 10; k++) {
      const end = base.clone().add(new T.Vector3(k * lean * 0.17 + 0.078 * Math.sin(k * 0.86), k * h * 0.1, 0));
      branch(start, end, w * (1 - k * 0.05), w * (0.91 - k * 0.05));
      start = end;
      if (k < (forest ? 3 : 5)) continue;
      const side = rng() < 0.5 ? -1 : 1;
      for (let j = 0; j < 3; j++) {
        const c = start
          .clone()
          .add(
            new T.Vector3(
              side * rng() * (forest ? 1.7 : 5),
              forest ? rng() * 0.84 : h * (1 - k * 0.1) + rng(),
              rng() * 3 - 1.5,
            ),
          );
        branch(start, c, forest ? 0.024 : 0.103, 0.008);
        for (let l = 0; l < (forest ? 8 : 5); l++) {
          let ball = new T.SphereGeometry(1, 6, 4);
          ball.scale(
            forest ? 0.34 : 0.52 + rng() * 1.09,
            forest ? 0.04 : 0.18 + rng() * 0.46,
            forest ? 0.12 : 1.1,
          );
          ball.rotateZ((rng() - 0.5) * (forest ? 1.8 : 0.38));
          ball.translate(c.x + rng() - 0.5, c.y + rng() * 0.65, c.z + rng() - 0.5);
          geo.push(ball);
        }
      }
    }
  }
  g.add(new T.Mesh(mergeGeometries(geo), new T.MeshStandardMaterial({ color: forest ? 0x0c2012 : 0x221608 })));
  const pos = [],
    col = [],
    anchors = [];
  for (let i = 0; i < 72000; i++) {
    let x = rng() * 22 - 11,
      z = rng() * 22 - 11;
    let f = Math.min(1, Math.max(0, (Math.abs(z) - 1.74) * 1.5));
    const h = (0.07 + f * (0.36 + 0.17 * Math.sin(x * 2 + z * 4))) * (0.21 + rng()),
      w = 0.008 + rng() * 0.026;
    let color = new T.Color().setHSL(
      forest ? 0.205 + rng() * 0.064 : 0.09 + rng() * 0.047,
      0.5,
      0.11 + rng() * 0.36,
    );
    anchors.push(x, x, x);
    pos.push(x - w, 0, z, x + w, 0, z, x + h * (rng() - 0.5), h, z + 0.07);
    col.push(
      ...color.clone().multiplyScalar(0.116).toArray(),
      ...color.clone().multiplyScalar(0.24).toArray(),
      ...color.toArray(),
    );
  }
  const blades = new T.BufferGeometry();
  blades.setAttribute('anchor', new T.Float32BufferAttribute(anchors, 1));
  blades.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  blades.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.timer = clock;
    s.vertexShader =
      'attribute float anchor;uniform float timer;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x=position.x+timer-22.*floor((anchor+timer+11.)/22.);transformed.x+=position.y*.27*sin(position.x+position.z*2.+timer*3.);',
      );
  };
  g.add(new T.Mesh(blades, mat));
  const shade = new T.Mesh(
    new T.PlaneGeometry(7, 3),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){gl_FragColor=vec4(.013,.005,.002,.87*(1.-smoothstep(.09,.5,length(v-.5))));}',
    }),
  );
  shade.rotation.order = 'YXZ';
  shade.rotation.x = -Math.PI / 2;
  shade.rotation.y = 0.36;
  shade.position.y = 0.015;
  g.add(shade);
  return { g, clock };
}
export function Habitat({ tiger, day }: { tiger: boolean; day: number }) {
  const { g, clock } = useMemo(() => landscape(tiger), [tiger]);
  const wet = useOmniStore((s) => s.rain);
  useFrame((_, dt) => (clock.value += Math.min(0.08, dt) * (useOmniStore.getState().director ? 0.62 : 1.54)));
  useEffect(
    () => () =>
      g.traverse((o: any) => {
        o.geometry?.dispose();
        o.material?.dispose();
      }),
    [g],
  );
  return (
    <>
      <group position-y={-1.835}>
        <primitive object={g} />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[100, 100]} />
          <meshPhysicalMaterial clearcoat={wet ? 0.95 : 0} color={tiger ? '#342817' : '#775231'} />
        </mesh>
      </group>
      <directionalLight
        position={[3, 4, -6]}
        intensity={1.7 + day * 6}
        color={day > 0.05 ? '#ffc589' : '#7ea6ff'}
      />
      <mesh renderOrder={-15}>
        <sphereGeometry args={[60, 48, 32]} />
        <shaderMaterial
          side={T.BackSide}
          depthWrite={false}
          uniforms={{ sun: { value: day }, forest: { value: tiger } }}
          vertexShader={
            'varying vec3 ray;void main(){ray=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
          }
          fragmentShader={`
uniform float sun;uniform bool forest;varying vec3 ray;
void main(){vec3 v=normalize(ray);float d=length(v-normalize(vec3(.39,.194,-1.)));vec3 a=forest?vec3(.119,.271,.21):vec3(1.,.46,.106);
vec3 c=mix(a,forest?vec3(.014,.087,.12):vec3(.18,.15,.25),smoothstep(.02,.54,v.y));c+=vec3(1.,.66,.27)*(.025/(.03+d*d)+4.*(1.-smoothstep(.045,.049,d)));gl_FragColor=vec4(mix(vec3(.007,.016,.043),c,smoothstep(0.,.31,sun)),1.);}`}
        />
      </mesh>
    </>
  );
}
