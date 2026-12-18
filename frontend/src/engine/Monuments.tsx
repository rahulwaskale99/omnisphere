import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { useMemo, useEffect } from 'react';
import { seeded } from './CosmicToCellularCamera';
const { sin, cos, PI } = Math;
// Each batch groups one material layer and build step into one draw call.
function model(id: string) {
  const rng = seeded(47),
    batches = new Map<number, T.BufferGeometry[]>();
  let stage = 0,
    inside = false;
  const sand = 0xd4a276,
    stone = 0xa18772,
    cream = 0xfff3de,
    gold = 0xda9943,
    dark = 0x402e2d,
    rose = 0xd48459,
    green = 0x749055;
  function add(g: T.BufferGeometry, c: number, x: number, y: number, z: number, a = 0, roll = 0) {
    g.rotateZ(roll);
    g.rotateY(a);
    g.translate(x, y, z);
    const geo = g.index ? g.toNonIndexed() : g;
    const values = [],
      color = new T.Color(c).multiplyScalar(0.86 + 0.14 * rng());
    for (let i = 0; i < geo.attributes.position.count; i++) values.push(color.r, color.g, color.b);
    geo.setAttribute('color', new T.Float32BufferAttribute(values, 3));
    geo.deleteAttribute('uv');
    const key = stage + (inside ? 10 : 0);
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(geo);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, a = 0, r = 0) {
    add(new T.BoxGeometry(w, h, d), c, x, y, z, a, r);
  }
  function pillar(x: number, y: number, z: number, r: number, h: number, c: number, top = r, n = 32) {
    add(new T.CylinderGeometry(top, r, h, n), c, x, y, z);
  }
  function globe(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    add(new T.SphereGeometry(1, 40, 24).scale(w, h, d), c, x, y, z);
  }
  function dome(x: number, y: number, z: number, r: number, c: number) {
    const line = [
      [1, 0],
      [1.06, 0.24],
      [1, 0.57],
      [0.75, 0.91],
      [0.33, 1.17],
      [0.022, 1.49],
    ];
    add(
      new T.LatheGeometry(
        new T.SplineCurve(line.map(([a, b]) => new T.Vector2(a * r, b * r))).getPoints(40),
        64,
      ),
      c,
      x,
      y,
      z,
    );
    pillar(x, y + r * 1.57, z, r * 0.044, r * 0.28, gold, 0.002);
  }
  function arch(x: number, y: number, z: number, w: number, h: number, a: number, c: number) {
    const contour = new T.Shape();
    contour.moveTo(-w / 2, 0);
    contour.lineTo(-w / 2, h * 0.64);
    contour.quadraticCurveTo(-w / 2, h * 0.89, 0, h);
    contour.quadraticCurveTo(w / 2, h * 0.89, w / 2, h * 0.64);
    contour.lineTo(w / 2, 0);
    add(new T.ShapeGeometry(contour), c, x, y, z, a);
  }
  if (id === 'taj') {
    box(0, 0.14, 0, 5.15, 0.28, 5.15, cream);
    box(0, 0.28, 0, 5.23, 0.063, 5.23, cream);
    stage = 1;
    pillar(0, 1.023, 0, 1.86, 1.46, cream, 1.86, 8);
    inside = true;
    pillar(0, 1.02, 0, 0.85, 1.44, stone, 0.85, 8);
    inside = false;
    stage = 2;
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2;
      const face = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
        box(x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a), w, h, d, c, a);
      face(0, 1.16, 1.68, 1.26, 1.73, 0.34, cream);
      for (const k of [-1, 1]) {
        face(k * 0.623, 1.27, 1.85, 0.042, 1.92, 0.06, cream);
        for (let i = 0; i < 2; i++) {
          face(0.991 * k, 0.68 + i * 0.714, 1.306, 0.716, 0.724, 0.43, cream);
          arch(
            0.992 * k * cos(a) + 1.525 * sin(a),
            0.36 + i * 0.72,
            1.525 * cos(a) - 0.992 * k * sin(a),
            0.406,
            0.586,
            a,
            0x624946,
          );
        }
      }
      arch(1.855 * sin(a), 0.32, 1.855 * cos(a), 0.99, 1.47, a, stone);
      arch(1.86 * sin(a), 0.32, 1.86 * cos(a), 0.92, 1.415, a, 0x896f60);
      arch(1.87 * sin(a), 0.32, 1.87 * cos(a), 0.39, 0.665, a, dark);
      face(0, 2.04, 1.69, 1.34, 0.062, 0.43, cream);
    }
    stage = 3;
    pillar(0, 2, 0, 0.943, 0.5, cream);
    dome(0, 2.23, 0, 0.962, cream);
    inside = true;
    globe(0, 1.71, 0, 0.86, 0.75, 0.86, cream);
    inside = false;
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        stage = 3;
        pillar(x, 1.974, z, 0.262, 0.48, cream);
        dome(x, 2.19, z, 0.29, cream);
        stage = 4;
        const u = 2.31 * x,
          v = 2.31 * z;
        pillar(u, 1.52, v, 0.153, 2.48, cream, 0.102);
        for (const y of [1.11, 1.89, 2.68]) pillar(u, y, v, 0.146, 0.083, cream, 0.183);
        pillar(u, 2.83, v, 0.091, 0.24, stone);
        dome(u, 2.96, v, 0.14, cream);
      }
  } else if (id === 'colosseum') {
    const oval = (r: number, y: number, h: number, c: number) =>
      add(new T.CylinderGeometry(r, r, h, 96).scale(1, 0.999, 0.789), c, 0, y, 0);
    oval(3.1, 0.1, 0.2, stone);
    for (let i = 0; i < 52; i++) {
      const a = (i * 2 * PI) / 52,
        x = 2.96 * sin(a),
        z = 2.34 * cos(a),
        angle = Math.atan2(0.79 * sin(a), cos(a)),
        w = 0.355 * Math.hypot(cos(a), 0.79 * sin(a));
      for (let k = 0; k < 3; k++) {
        if (k === 2 && cos(a) > 0.46) continue;
        stage = k === 0 ? 1 : 3;
        const y = 0.2 + k * 0.68;
        box(x, y + 0.2, z, w * 0.32, 0.41, 0.26, sand, angle);
        box(x, y + 0.575, z, w * 1.05, 0.21, 0.27, sand, angle);
        box(x, y + 0.659, z, w * 1.06, 0.06, 0.34, cream, angle);
        for (const side of [-1, 1])
          box(
            x + side * w * 0.195 * cos(angle),
            y + 0.427,
            z - side * w * 0.195 * sin(angle),
            0.106,
            0.18,
            0.26,
            sand,
            angle,
            side * -0.47,
          );
        if (k === 2) box(x, y + 0.9, z, w * 1.05, 0.47, 0.28, sand, angle);
      }
    }
    stage = 2;
    for (let j = 0; j < 14; j++)
      add(
        new T.TorusGeometry(1.22 + j * 0.096, 0.088, 6, 96).rotateX(PI / 2).scale(1, 1, 0.79),
        sand,
        0,
        0.52 + 0.083 * j,
        0,
      );
    oval(1.26, 0.45, 0.104, sand);
    stage = 4;
    inside = true;
    for (let i = -5; i <= 5; i++) box(i * 0.205, 0.34, 0, 0.065, 0.4, 1.74 * Math.sqrt(1 - (i / 6) ** 2), gold);
    for (let i = -1; i <= 1; i++) box(0, 0.34, i * 0.51, 2, 0.4, 0.056, sand);
  } else if (id === 'chichen') {
    for (let i = 0; i < 9; i++) {
      stage = i === 0 ? 0 : i < 5 ? 1 : 2;
      const r = 3 - i * 0.225;
      add(
        new T.CylinderGeometry((r - 0.09) * 1.414, r * 1.414, 0.33, 4).rotateY(PI / 4),
        sand,
        0,
        0.165 + i * 0.33,
        0,
      );
      box(0, 0.307 + i * 0.33, 0, 2 * r, 0.072, 2 * r, stone);
    }
    stage = 3;
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2;
      for (let i = 0; i < 53; i++) {
        const r = 3.06 - 0.037 * i;
        box(r * sin(a), i * 0.056 + 0.035, r * cos(a), 0.87, 0.075, 0.104, cream, a);
      }
      for (const d of [-1, 1])
        for (let i = 0; i < 28; i++) {
          const r = 3.07 - 0.071 * i;
          box(
            r * sin(a) + d * 0.49 * cos(a),
            0.106 * i + 0.064,
            r * cos(a) - d * 0.49 * sin(a),
            0.126,
            0.16,
            0.144,
            sand,
            a,
          );
        }
    }
    stage = 4;
    box(0, 3.36, 0, 1.51, 0.81, 1.51, sand);
    box(0, 3.8, 0, 1.66, 0.12, 1.66, cream);
    for (const i of [-1, 0, 1]) box(i * 0.316, 3.3, 0.764, 0.185, 0.64, 0.025, dark);
    inside = true;
    stage = 1;
    for (let i = 0; i < 7; i++) box(0, 0.14 + i * 0.28, 0, 3.6 - i * 0.36, 0.28, 3.6 - i * 0.36, gold);
    box(0, 2.18, 0, 0.9, 0.46, 0.9, cream);
  } else if (id === 'wall') {
    for (let i = -34; i <= 34; i++) {
      const x = i * 0.101,
        y = 0.5 + 0.42 * sin(i * 0.128),
        z = 0.73 * cos(i * 0.119);
      const a = Math.atan(0.86 * sin(i * 0.119));
      stage = 0;
      box(x, y * 0.5, z, 0.16, y, 1.48, green, a);
      stage = 1;
      box(x, y + 0.138, z, 0.16, 0.29, 1, stone, a);
      stage = 2;
      inside = true;
      box(x, y + 0.58, z, 0.159, 0.78, 0.68, sand, a);
      inside = false;
      stage = 3;
      for (const d of [-1, 1])
        box(
          x + d * 0.39 * sin(a),
          y + 0.72,
          z + d * 0.39 * cos(a),
          0.17,
          0.99 + (i % 3 === 0 ? 0.24 : 0),
          0.158,
          stone,
          a,
        );
      stage = 4;
      box(x, y + 0.977, z, 0.16, 0.08, 0.78, cream, a);
      if (i % 26 === 0) {
        box(x, y + 1.46, z, 1.15, 1.31, 1.15, stone, a);
        for (let j = 0; j < 4; j++) {
          const b = a + (j * PI) / 2;
          arch(x + 0.58 * sin(b), y + 1.2, z + 0.58 * cos(b), 0.36, 0.62, b, dark);
        }
        box(x, y + 2.14, z, 1.38, 0.12, 1.38, dark, a);
        add(new T.CylinderGeometry(0.27, 1, 0.42, 4).rotateY(PI / 4), 0x51433e, x, y + 2.4, z, a);
      }
    }
  } else if (id === 'petra') {
    for (let i = -16; i <= 16; i++) {
      const h = 4.65 + rng() * 0.78;
      box(i * 0.17, h / 2, -0.91, 0.21, h, 1.33 + rng() * 0.32, rose);
    }
    stage = 1;
    box(0, 2.14, 0, 3.97, 4.28, 0.31, rose);
    box(0, 0.09, 0.55, 4.64, 0.18, 1.51, sand);
    stage = 2;
    box(0, 1.09, 0.16, 0.923, 1.86, 0.02, dark);
    for (const x of [-1.75, -1.17, -0.64, 0.64, 1.17, 1.75]) {
      for (let k = 0; k < 2; k++) {
        stage = 2 + k;
        const y = 0.18 + k * 2;
        pillar(x, y + 0.87, 0.48, 0.124, 1.75, sand, 0.099);
        for (let i = 0; i < 14; i++) {
          const a = (i * PI) / 7;
          pillar(x + 0.109 * cos(a), y + 0.87, 0.48 + 0.109 * sin(a), 0.012, 1.57, rose);
        }
        for (const t of [0.08, 1.7]) {
          pillar(x, y + t, 0.48, 0.176, 0.135, rose);
          box(x, y + t, 0.48, 0.31, 0.059, 0.31, sand);
        }
      }
    }
    stage = 3;
    for (const y of [2, 3.96]) box(0, y, 0.42, 4.17, 0.186, 0.69, sand);
    for (const d of [-1, 1]) box(d * 0.62, 2.31, 0.85, 1.36, 0.11, 0.21, sand, 0, -d * 0.326);
    pillar(0, 3.1, 0.6, 0.43, 1.76, rose);
    pillar(0, 4.22, 0.6, 0.55, 0.46, sand, 0);
    globe(0, 4.58, 0.6, 0.119, 0.208, 0.119, sand);
    stage = 4;
    inside = true;
    box(0, 0.95, -0.63, 2.46, 1.63, 1.25, gold);
    box(0, 0.91, 0.13, 0.88, 1.54, 0.46, cream);
  } else if (id === 'machu') {
    for (let i = 0; i < 7; i++) {
      const z = 2.3 - i * 0.72,
        y = 0.16 + i * 0.254,
        w = 6 - i * 0.39;
      stage = 0;
      box(0, y * 0.5, z, w, y, 0.78, stone);
      stage = 1;
      for (let j = 0; j < 18; j++)
        box(((j - 8.5) * w) / 18, y + 0.115, z + 0.36, w / 18 - 0.009, 0.28, 0.141, stone);
      stage = 2;
      inside = true;
      for (let j = 0; j < 2; j++) box(0, y + 0.075 + j * 0.12, z, w - 0.15, 0.105, 0.58, j ? cream : gold);
      inside = false;
      stage = 3;
      box(0, y + 0.275, z, w, 0.07, 0.72, green);
    }
    stage = 4;
    for (let j = 0; j < 3; j++)
      for (let k = -1; k <= 1; k++) {
        const x = k * 1.13,
          z = -2 + j * 0.72,
          y = 1.96 - 0.25 * j;
        box(x, y + 0.32, z, 0.88, 0.65, 0.63, stone);
        box(x, y + 0.219, z + 0.317, 0.215, 0.445, 0.018, dark);
        for (const d of [-1, 1]) box(x + d * 0.225, y + 0.79, z, 0.533, 0.072, 0.76, 0xa7793a, 0, -d * 0.584);
      }
  } else {
    box(0, 0.38, 0, 1.34, 0.76, 1.29, stone);
    box(0, 0.77, 0, 1.54, 0.115, 1.46, stone);
    stage = 1;
    const robe = 0xc6cec1;
    pillar(0, 2.11, 0, 0.686, 2.64, robe, 0.385);
    for (let i = 0; i < 32; i++) {
      const a = (i * PI) / 16;
      add(
        new T.CylinderGeometry(0.031, 0.066, 2.53, 8).rotateZ(0.115).translate(0.516, 2.1, 0),
        robe,
        0,
        0,
        0,
        a,
      );
    }
    inside = true;
    box(0, 2.23, 0, 0.39, 2.92, 0.43, gold);
    inside = false;
    stage = 2;
    for (const d of [-1, 1]) {
      stage = 2;
      add(
        new T.CylinderGeometry(0.175, 0.416, 2.27, 24).scale(1, 1, 0.74),
        robe,
        d * 1.26,
        3.247,
        0,
        0,
        -d * 1.459,
      );
      inside = true;
      box(d * 1.23, 3.289, 0, 2.45, 0.152, 0.18, gold, 0, d * 0.083);
      inside = false;
      stage = 3;
      globe(d * 2.54, 3.36, 0, 0.248, 0.091, 0.132, cream);
      globe(d * 0.123, 3.967, 0.188, 0.117, 0.177, 0.087, robe);
    }
    pillar(0, 3.609, 0, 0.21, 0.42, robe);
    globe(0, 3.978, 0, 0.283, 0.437, 0.29, cream);
    globe(0, 3.89, 0.268, 0.062, 0.098, 0.065, cream);
    stage = 4;
    for (let i = 0; i < 14; i++) box(-0.18 + i * 0.022, 2.18, 0.558, 0.014, 2.54, 0.024, cream, 0, -0.168);
  }
  const root = new T.Group();
  for (const [key, parts] of batches) {
    const g = mergeGeometries(parts);
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.84 }),
    );
    m.userData = { inside: key >= 10, step: key % 10 };
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
  }
  const bounds = new T.Box3().setFromObject(root),
    size = bounds.getSize(new T.Vector3());
  const scale = Math.min(4.07 / size.y, 5.54 / size.x);
  root.scale.setScalar(scale);
  root.position.y = -size.y * scale * 0.5;
  return root;
}
export function Monument({ id, step, xray }: { id: string; step: number; xray: boolean }) {
  const root = useMemo(() => model(id), [id]);
  useEffect(
    () => () =>
      root.children.forEach((o: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>) => {
        o.geometry.dispose();
        o.material.dispose();
      }),
    [root],
  );
  useEffect(
    () =>
      root.children.forEach((o: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>) => {
        const core = o.userData.inside,
          ghost = xray && !core;
        o.visible = o.userData.step <= step && (!core || xray || id === 'wall' || id === 'machu');
        o.material.transparent = ghost;
        o.material.opacity = ghost ? 0.095 : 1;
        o.material.depthWrite = !ghost;
        o.material.vertexColors = !ghost;
        o.material.color.set(ghost ? 0x4bdeff : 0xffffff);
        o.material.emissive.set(xray ? (core ? 0xb55211 : 0x027093) : 0);
        o.material.needsUpdate = true;
        o.castShadow = !ghost;
      }),
    [root, step, xray],
  );
  return (
    <group rotation={[id === 'colosseum' || id === 'machu' ? 0.38 : 0.145, -0.37, 0]}>
      <primitive object={root} />
    </group>
  );
}
