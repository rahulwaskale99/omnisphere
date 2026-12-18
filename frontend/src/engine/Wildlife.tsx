import * as T from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { seeded } from './CosmicToCellularCamera';
import { useOmniStore } from '../store/useOmniStore';
const { sin, cos, PI } = Math;
const P = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
type Form = [number, number, number, number, number, number, number?, number?];
// Smooth unions of anisotropic volumes sampled only inside each station's support.
function skin(extent: number[], forms: Form[], n = 72) {
  const blank = new T.MeshBasicMaterial();
  const field = new MarchingCubes(n, blank, false, false, 100000);
  field.isolation = 0;
  field.field.fill(-12);
  const h = extent.map((e) => (2 * e) / n);
  for (const [cx, cy, cz, rx, ry, rz, tilt = 0, k = 0.11] of forms) {
    const c = cos(tilt),
      s = sin(tilt),
      ax = Math.abs(rx * c) + Math.abs(ry * s) + k * 2,
      ay = Math.abs(rx * s) + Math.abs(ry * c) + k * 2;
    const l = [cx - ax, cy - ay, cz - rz - 2 * k].map((p, i) => Math.max(1, Math.floor(p / h[i] + n / 2)));
    const u = [cx + ax, cy + ay, cz + rz + 2 * k].map((p, i) => Math.min(n - 2, Math.ceil(p / h[i] + n / 2)));
    for (let z = l[2]; z <= u[2]; z++)
      for (let y = l[1]; y <= u[1]; y++)
        for (let x = l[0]; x <= u[0]; x++) {
          const X = (x - n / 2) * h[0] - cx,
            Y = (y - n / 2) * h[1] - cy,
            Z = (z - n / 2) * h[2] - cz;
          const a =
            (1 - Math.sqrt(((X * c + Y * s) / rx) ** 2 + ((Y * c - X * s) / ry) ** 2 + (Z / rz) ** 2)) *
            Math.min(rx, ry, rz);
          const p = x + n * (y + z * n),
            b = field.field[p];
          field.field[p] = Math.max(a, b) + Math.max(k - Math.abs(a - b), 0) ** 2 / (4 * k);
        }
  }
  field.update();
  const g = new T.BufferGeometry();
  for (const key of ['position', 'normal']) {
    const attr = field.geometry.getAttribute(key);
    g.setAttribute(key, new T.Float32BufferAttribute(attr.array.slice(0, field.count * 3), 3));
  }
  g.scale(extent[0], extent[1], extent[2]);
  field.geometry.dispose();
  blank.dispose();
  return g;
}
function arc(group: T.Object3D, points: T.Vector3[], r: number, mat: T.Material) {
  const mesh = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 18, r, 7), mat);
  group.add(mesh);
  return mesh;
}
function blob(group: T.Object3D, p: number[], scale: number[], mat: T.Material) {
  const g = new T.Mesh(new T.SphereGeometry(1, 30, 21), mat);
  g.position.set(p[0], p[1], p[2]);
  g.scale.set(scale[0], scale[1], scale[2]);
  group.add(g);
  return g;
}
const coat = `
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float grainWild(vec3 x){
 vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(p),h(p+vec3(1,0,0)),f.x),mix(h(p+vec3(0,1,0)),h(p+vec3(1,1,0)),f.x),f.y),
 mix(mix(h(p+vec3(0,0,1)),h(p+vec3(1,0,1)),f.x),mix(h(p+vec3(0,1,1)),h(p+1.),f.x),f.y),f.z);
}
vec3 fur(vec3 p){
 float x=abs(p.x),y=p.y,z=p.z;
 float n=grainWild(p*13.)*.64+grainWild(p*49.)*.36;
 float fuzz=grainWild(p*195.);
 vec3 ivory=vec3(.93,.797,.56),ink=vec3(.014,.008,.004);
 vec3 c=tiger?vec3(.66,.191,.027):vec3(.56,.274,.079);
 if(face){
 float socket=length((vec2(x,y)-vec2(.26,.095))*vec2(.8,1.2));
 float mask=smoothstep(.44,.73,z);
 float pad=smoothstep(.5,.74,z)*(1.-smoothstep(-.19,-.065,y+.14*x));
 c=mix(c,ivory,clamp(pad+.73*smoothstep(.26,.08,socket)+.83*smoothstep(-.21,-.5,y),0.,1.));
 float black=smoothstep(.116,.055,socket);
 float tears=(1.-smoothstep(.005,.037,abs(x-.145-.32*y)))*smoothstep(-.19,.03,y)*(1.-smoothstep(.03,.11,y));
 c=mix(c,ink,mask*max(black,tears));
 if(tiger){
 float wave=sin(50.*(y-.32*x+.105*sin(x*7.)-.26*z)+3.*n);
 float flank=smoothstep(.21,.41,x)*smoothstep(-.55,-.35,y);
 float brow=smoothstep(.18,.41,y)*smoothstep(.015,.095,x);
 float pattern=max(smoothstep(.05,.5,wave)*flank,smoothstep(.31,.64,sin(y*54.+sin(x*12.)*3.+n*3.))*brow);
 c=mix(c,ink,pattern);
 }
 }else{
 float ventral=1.-smoothstep(-.32,-.02,y+.1*n);
 float legs=1.-smoothstep(-.71,-.29,y);
 c=mix(c,ivory,clamp(ventral*(1.-legs)*smoothstep(2.,1.,x)+legs*(1.-smoothstep(.04,.37,abs(z)))+.61*(1.-smoothstep(-1.72,-1.46,y)),0.,1.));
 if(tiger){
 float phase=p.x*12.+sin(y*4.+p.x*2.)*1.26+n*2.7+sin(13.*p.x+z*5.)*1.54+y*(2.5-2.7*p.x);
 float stripes=smoothstep(.23,.51,cos(phase))*smoothstep(-.34,.291,y+.42*sin(9.*p.x));
 stripes+=smoothstep(.42,.81,sin(y*19.+2.7*n+p.x*3.))*legs;
 c=mix(c,ink,clamp(stripes,0.,1.));
 }
 }
 return c*(.59+.4*n+.33*fuzz);
}
`
  .replace('smoothstep(.26,.08,socket)', '(1.-smoothstep(.08,.26,socket))')
  .replace('smoothstep(-.21,-.5,y)', '(1.-smoothstep(-.5,-.21,y))')
  .replace('smoothstep(.116,.055,socket)', '(1.-smoothstep(.055,.116,socket))')
  .replace('smoothstep(2.,1.,x)', '(1.-smoothstep(1.,2.,x))');
const gait = `
 vec3 p=position;
 float leg=(1.-smoothstep(-1.32,.52,p.y))*smoothstep(.34,1.12,abs(p.x))*smoothstep(.005,.24,abs(p.z));
 float hind=step(0.,p.x);
 float stepPhase=walk+step(0.,p.z)*3.14159+hind*1.16;
 float shift=sin(stepPhase);
 float lift=max(0.,-cos(stepPhase));
 transformed.x+=leg*(.56*shift+lift*mix(.23,-.27,hind)*(1.-smoothstep(.03,.47,abs(p.y+.65))));
 transformed.y+=leg*lift*.248+.043*sin(walk*2.+p.x*.33)*(1.-leg);
 transformed.z+=.041*sin(walk+p.x*.52)*(1.-leg);
`;
function furMat(tiger: boolean, face: boolean, clock: { value: number }, hair = false) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.89, side: T.DoubleSide });
  mat.customProgramCacheKey = () => [tiger, face, hair].join('-');
  mat.onBeforeCompile = (s) => {
    s.uniforms.walk = clock;
    s.vertexShader =
      'uniform float walk;varying vec3 site;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsite=position;' + (face ? '' : gait),
      );
    s.fragmentShader =
      'varying vec3 site;const bool tiger=' +
      tiger +
      ';const bool face=' +
      face +
      ';\n' +
      coat +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb=fur(site)*' + (hair ? '.96;' : '1.;'),
      );
  };
  return mat;
}
function shortFur(surface: T.BufferGeometry, n: number, isHead: boolean) {
  const rng = seeded(77),
    pos = surface.getAttribute('position'),
    norm = surface.getAttribute('normal');
  const geo = new T.BufferGeometry(),
    p = [],
    ns = [];
  for (let j = 0; j < n; j++) {
    const i = Math.floor((rng() * pos.count) / 3) * 3;
    let a = rng(),
      b = rng();
    if (a + b > 1) {
      a = 1 - a;
      b = 1 - b;
    }
    const mix = (attribute: T.BufferAttribute | T.InterleavedBufferAttribute) =>
      new T.Vector3()
        .fromBufferAttribute(attribute, i)
        .multiplyScalar(a)
        .addScaledVector(new T.Vector3().fromBufferAttribute(attribute, i + 1), b)
        .addScaledVector(new T.Vector3().fromBufferAttribute(attribute, i + 2), 1 - a - b);
    const N = mix(norm).normalize(),
      v = mix(pos),
      l = (0.45 + rng()) * (isHead ? 0.021 : 0.04),
      d = isHead ? P(v.x, -0.55, -0.38) : P(0.81, -0.57, 0.03);
    if (isHead && v.z > 0.48 && Math.abs(v.y - 0.12) < 0.12) continue;
    d.addScaledVector(N, -d.dot(N))
      .normalize()
      .addScaledVector(N, 0.48 + rng() * 0.46);
    const w = d
      .clone()
      .cross(N)
      .normalize()
      .multiplyScalar(l * 0.125);
    v.addScaledVector(N, -0.002);
    p.push(...v.clone().sub(w).toArray(), ...v.clone().add(w).toArray(), ...v.addScaledVector(d, l).toArray());
    for (let k = 0; k < 3; k++) ns.push(...N.toArray());
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(ns, 3));
  return geo;
}
function mane() {
  const rng = seeded(131),
    pos = [],
    colors = [],
    idx = [];
  for (let i = 0; i < 18200; i++) {
    const a = rng() * 2 * PI,
      r = 0.49 + rng() * 0.24,
      z = rng() * 0.75 - 0.46,
      x = cos(a) * r,
      y = sin(a) * r;
    const l = (0.28 + rng() * 0.48) * (0.85 + Math.max(0, -sin(a)) * 0.59);
    const color = new T.Color().setHSL(
      0.058 + rng() * 0.035,
      0.51 + rng() * 0.29,
      0.105 + rng() * 0.28 + 0.08 * sin(a),
    );
    const phi = rng() * 6,
      base = pos.length / 3;
    for (let j = 0; j <= 5; j++) {
      const t = j / 5,
        f = 0.54 * t + 0.06 * sin(t * 6 + phi) * t,
        w = (0.002 + rng() * 0.009) * (1 - t);
      for (const d of [-1, 1]) {
        pos.push(
          x + cos(a) * f + sin(a) * d * w,
          y + sin(a) * f - 0.91 * l * t * t - cos(a) * d * w,
          z - t * l * 0.79 + 0.05 * sin(t * 7 + phi),
        );
        colors.push(
          ...color
            .clone()
            .multiplyScalar(0.44 + 0.83 * t)
            .toArray(),
        );
      }
      const k = base + j * 2;
      if (j) idx.push(k - 2, k, k - 1, k, k + 1, k - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.94 }),
  );
}
function cat(tiger: boolean) {
  const group = new T.Group(),
    head = new T.Group(),
    clock = { value: 0 },
    rng = seeded();
  const forms: Form[] = [
    [-0.81, 0.37, 0, 1.34, 0.844, 0.731],
    [0.538, 0.422, 0, 1.47, 0.667, 0.566, 0.09],
    [1.49, 0.453, 0, 0.847, 0.802, 0.646],
    [-1.69, 0.796, 0, 0.996, 0.678, 0.629, -0.436],
    [-2.09, 0.992, 0, 0.628, 0.562, 0.58],
  ];
  const skull: Form[] = [
    [0, 0.057, 0, 0.63, 0.66, 0.674],
    [0, -0.206, 0.337, 0.458, 0.374, 0.412],
    [0, -0.079, 0.559, 0.194, 0.298, 0.31],
    [0, -0.433, 0.65, 0.288, 0.135, 0.245],
  ];
  for (const d of [-1, 1]) {
    forms.push(
      [-1.314, 0.342, d * 0.436, 0.506, 0.84, 0.372, -0.17],
      [-1.213, -0.346, d * 0.444, 0.298, 0.642, 0.26, 0.226],
      [-1.346, -0.981, d * 0.455, 0.182, 0.59, 0.177, -0.11],
      [-1.39, -1.408, d * 0.455, 0.17, 0.249, 0.165, 0.11],
      [-1.515, -1.574, d * 0.453, 0.295, 0.155, 0.232],
      [1.483, 0.356, d * 0.421, 0.585, 0.87, 0.414, -0.28],
      [1.25, -0.181, d * 0.416, 0.384, 0.586, 0.31, -0.391],
      [1.56, -0.693, d * 0.46, 0.224, 0.638, 0.207, 0.671],
      [1.781, -1.197, d * 0.459, 0.156, 0.457, 0.155, -0.196],
      [1.592, -1.564, d * 0.46, 0.28, 0.162, 0.22],
    );
    for (let k = -1; k <= 1; k++)
      for (const x of [-1.689, 1.421])
        forms.push([x, -1.606, d * 0.46 + k * 0.12, 0.143, 0.112, 0.092, 0, 0.045]);
    skull.push(
      [d * 0.385, -0.075, 0.196, 0.317, 0.372, 0.313],
      [d * 0.175, -0.262, 0.732, 0.197, 0.18, 0.228, 0, 0.046],
      [d * 0.265, 0.224, 0.499, 0.239, 0.124, 0.139, 0.289 * d, 0.052],
      [d * 0.463, 0.543, -0.062, 0.219, 0.262, 0.107, -d * 0.38, 0.05],
    );
  }
  for (const [parent, geo, face] of [
    [group, skin([3, 2.05, 1.02], forms, 100), false],
    [head, skin([1, 1, 1.15], skull, 80), true],
  ] as const) {
    const solid = new T.Mesh(geo, furMat(tiger, face, clock));
    if (!face) {
      const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
      depth.onBeforeCompile = (s) => {
        s.uniforms.walk = clock;
        s.vertexShader =
          'uniform float walk;\n' +
          s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + gait);
      };
      solid.customDepthMaterial = depth;
      group.addEventListener('removed', () => depth.dispose());
    }
    solid.castShadow = true;
    solid.receiveShadow = true;
    parent.add(solid);
    parent.add(new T.Mesh(shortFur(geo, face ? 27000 : 64000, face), furMat(tiger, face, clock, true)));
  }
  group.add(head);
  head.position.set(-2.374, 1.096, 0);
  head.rotation.y = -0.864;
  if (!tiger) head.add(mane());
  const black = new T.MeshStandardMaterial({ color: 0x1c120f }),
    eye = new T.MeshPhysicalMaterial({ color: 0xe8ac43, roughness: 0.191, clearcoat: 0.98 });
  const ivory = new T.MeshBasicMaterial({ color: 0xffebc7 }),
    white = new T.MeshStandardMaterial({ color: 0xf6ead3 }),
    pink = new T.MeshStandardMaterial({ color: tiger ? 0x994b3a : 0x452823 });
  const eyes = [];
  for (const d of [-1, 1]) {
    blob(head, [0.458 * d, 0.582, 0.026], [0.156, 0.169, 0.043], black).rotation.z = -d * 0.34;
    blob(head, [0.456 * d, 0.58, 0.048], [0.113, 0.133, 0.043], pink);
    const e = new T.Group();
    e.position.set(0.267 * d, 0.094, 0.587);
    e.rotation.y = 0.442 * d;
    e.rotation.z = 0.233 * d;
    head.add(e);
    eyes.push(e);
    blob(e, [0, 0, 0], [0.118, 0.062, 0.054], black);
    blob(e, [0, 0, 0.018], [0.068, 0.048, 0.049], eye);
    blob(e, [0, 0, 0.06], [0.032, 0.041, 0.021], black);
    blob(e, [-0.022, 0.027, 0.078], [0.01, 0.01, 0.006], ivory);
    arc(
      head,
      [P(0.132 * d, 0.071, 0.654), P(0.141 * d, -0.04, 0.699), P(0.166 * d, -0.119, 0.733)],
      0.015,
      black,
    );
    arc(
      head,
      [
        P(0.01 * d, -0.352, 0.896),
        P(0.136 * d, -0.432, 0.866),
        P(0.315 * d, -0.36, 0.832),
        P(0.426 * d, -0.269, 0.516),
      ],
      0.018,
      black,
    );
    for (let j = 0; j < 21; j++) {
      const x = 0.082 + rng() * 0.194,
        y = -0.323 + 0.129 * rng(),
        z = 0.737 + 0.214 * Math.sqrt(Math.max(0, 1 - ((x - 0.175) / 0.2) ** 2 - ((y + 0.261) / 0.175) ** 2));
      blob(head, [x * d, y, z], [0.011, 0.009, 0.01], black);
      if (j % 2 === 0)
        arc(
          head,
          [
            P(x * d, y, z),
            P((x + 0.27) * d, y + rng() * 0.093, z + 0.044),
            P((x + 0.528 + rng() * 0.212) * d, y - 0.15 + rng() * 0.36, z - 0.106),
          ],
          0.0032,
          white,
        );
    }
  }
  const nose = skin(
    [0.278, 0.19, 0.171],
    [
      [0, 0.018, 0, 0.182, 0.077, 0.084],
      [0, -0.031, 0.014, 0.104, 0.071, 0.064, 0, 0.024],
    ],
    44,
  );
  nose.translate(0, -0.142, 0.915);
  head.add(new T.Mesh(nose, pink));
  for (const d of [-1, 1])
    blob(head, [0.098 * d, -0.156, 0.977], [0.054, 0.027, 0.022], black).rotation.z = d * 0.334;
  arc(head, [P(0, -0.198, 0.945), P(0, -0.296, 0.935), P(0, -0.36, 0.885)], 0.014, black);
  const tail = new T.Group();
  group.add(tail);
  tail.position.set(1.93, 0.731, 0);
  const p = [
    P(0, 0, 0),
    P(0.58, -0.34, 0),
    P(1.03, -1.255, 0.15),
    P(1.613, -1.963, 0.18),
    P(2.26, -1.822, 0.08),
    P(2.39, -1.431, -0.03),
  ];
  const path = new T.CatmullRomCurve3(p);
  const tube = new T.TubeGeometry(path, 100, 0.096, 13);
  const color = [];
  for (let i = 0; i < tube.attributes.position.count; i++) {
    const t = tube.attributes.uv.getX(i);
    color.push(
      ...new T.Color(
        tiger && (cos(52 * t) > 0.34 || t > 0.966) ? 0x1b1312 : tiger ? 0xc67c33 : 0xaa6a31,
      ).toArray(),
    );
  }
  tube.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  tail.add(new T.Mesh(tube, new T.MeshStandardMaterial({ vertexColors: true })));
  if (!tiger) blob(tail, p.at(-1)!.toArray(), [0.154, 0.264, 0.157], black);
  group.rotation.y = 0.361;
  group.scale.setScalar(0.896);
  group.position.set(-0.03, -0.296, 0);
  return {
    group,
    animate(t: number) {
      clock.value = t;
      tail.rotation.x = 0.295 * sin(t * 0.526);
      tail.rotation.y = 0.176 * cos(t * 0.53);
      head.position.y = 1.075 + 0.054 * sin(t * 2 - 0.51);
      head.rotation.y = -0.683 + 0.16 * sin(t * 0.31);
      head.rotation.x = 0.058 + 0.051 * sin(2 * t);
      for (const e of eyes) e.scale.y = 1 - 0.885 * Math.pow(Math.max(0, cos(t * 0.46)), 156);
    },
  };
}
export function BigCat({ tiger }: { tiger: boolean }) {
  const model = useMemo(() => cat(tiger), [tiger]),
    time = useRef(1.73);
  useFrame((_, dt) => {
    time.current += Math.min(0.081, dt) * (useOmniStore.getState().director ? 1.46 : 3.88);
    model.animate(time.current);
  });
  useEffect(
    () => () =>
      model.group.traverse((m: any) => {
        m.geometry?.dispose();
        m.material?.dispose();
      }),
    [model],
  );
  return <primitive object={model.group} />;
}
