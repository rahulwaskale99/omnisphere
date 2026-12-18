import * as T from 'three';
export function createScaleGrid(length: number) {
  const steps = Math.min(100, Math.max(10, Math.round(length)));
  const grid = new T.GridHelper(10, steps, 0x52eed1, 0x4babbc);
  grid.material.transparent = true;
  grid.material.opacity = 0.34;
  grid.position.y = -2.87;
  grid.rotation.x = 0.22;
  return grid;
}
export function scaleTree() {
  const group = new T.Group();
  const bark = new T.MeshStandardMaterial({ color: 0x8f5537 });
  const trunk = new T.Mesh(new T.CylinderGeometry(0.06, 0.35, 9.9, 40), bark);
  group.add(trunk);
  for (let i = 0; i < 155; i++) {
    const t = i / 155,
      r = (1 - t) * 0.99 + 0.1;
    const b = new T.Mesh(
      new T.SphereGeometry(1, 12, 8),
      new T.MeshStandardMaterial({ color: new T.Color().setHSL(0.32, 0.57, 0.15 + t * 0.08) }),
    );
    b.scale.set(0.43 * r, 0.31, 0.41 * r);
    b.position.set(Math.sin(i * 2.4) * r, -0.75 + t * 5.53, Math.cos(i * 2.4) * r);
    group.add(b);
  }
  group.rotation.z = Math.PI / 2;
  const outer = new T.Group();
  outer.add(group);
  return outer;
}
