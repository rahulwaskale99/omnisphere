import * as T from 'three';
import { seeded } from '../engine/CosmicToCellularCamera';
export function surroundings(stage, i) {
  const rng = seeded(140),
    group = new T.Group();
  stage.add(group);
  if (i < 2) {
    const mat = new T.MeshBasicMaterial({ color: 0x042333, opacity: 0.61, transparent: true });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [-0.33, 0, 0, 0, 0.077, 0, 0.278, 0, 0, 0, -0.064, 0, 0.335, 0.105, 0, 0.335, -0.084, 0, 0.211, 0, 0],
        3,
      ),
    );
    geometry.setIndex([0, 2, 1, 0, 3, 2, 6, 5, 4]);
    mat.side = T.DoubleSide;
    const school = new T.InstancedMesh(geometry, mat, 109);
    const obj = new T.Object3D();
    for (let j = 0; j < 109; j++) {
      const x = rng() * 22 - 11;
      obj.position.set(x, Math.sin(x * 0.47) * 0.52 - 3.4 + rng() + rng(), -3 - rng() * 5);
      obj.scale.setScalar(0.2 + rng() * 0.66);
      obj.rotation.set(0, rng() * 0.4, (rng() - 0.5) * 0.35);
      obj.updateMatrix();
      school.setMatrixAt(j, obj.matrix);
    }
    group.add(school);
  }
  const signals = new T.Group();
  group.add(signals);
  const mat = (color, opacity = 0.8) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
    });
  if (i === 0 || i === 4) {
    for (let j = 0; j < 6; j++) {
      const r = new T.Mesh(new T.TorusGeometry(1, 0.008, 6, 100), mat(0x53fbec));
      r.rotation.y = i === 4 ? 0 : 1.08;
      signals.add(r);
    }
  } else if (i === 1) {
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2;
      const path = new T.CatmullRomCurve3(
        Array.from({ length: 18 }, (_, k) => {
          const u = k / 17,
            x = -4.26 + 0.966 * Math.sin(u * Math.PI * 2) - 1.96 * u,
            d = (0.5 + Math.sin(Math.PI * u) * 1.55) * Math.sin(Math.PI * u);
          return new T.Vector3(x, d * Math.sin(a) - u * 0.62, d * Math.cos(a) + 0.47);
        }),
      );
      signals.add(new T.Mesh(new T.TubeGeometry(path, 48, 0.012, 5), mat(0x47ffee, 0.68)));
    }
  } else if (i === 3) {
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      const petal = new T.Mesh(new T.SphereGeometry(1, 24, 12), mat(0x7235fd, 0.48));
      petal.position.set(Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0);
      petal.scale.set(1.22, 0.493, 0.26);
      petal.rotation.z = a;
      signals.add(petal);
      const tip = new T.Mesh(new T.SphereGeometry(0.77, 12, 12), mat(0x47e6fb, 0.45));
      tip.position.set(Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0.211);
      tip.scale.set(1.087, 0.262, 0.315);
      tip.rotation.z = a;
      signals.add(tip);
    }
    signals.position.set(-4.3, -3.26, 0);
    signals.rotation.x = -1.12;
  }
  group.userData.update = (st) => {
    if (i < 2) {
      const school = group.children[0];
      school.position.x = Math.cos(st.motion * 0.09) * 4;
      school.position.y = Math.sin(st.motion * 0.42) * 0.34;
      school.rotation.y = 0.088 * Math.sin(st.motion * 1.6);
      school.visible = st.compare === null;
    }
    signals.visible = st.sense;
    if (!st.sense) return;
    if (i === 0 || i === 4)
      signals.children.forEach((m, j) => {
        const f = (st.motion * 0.36 + j / 6) % 1;
        m.position.set(i === 0 ? -3.5 - f * 2 : ((j % 4) - 1.5) * 2.17, i === 0 ? 0 : -2.02, i === 0 ? 0 : 1);
        m.scale.setScalar(0.14 + f * (i === 0 ? 4 : 0.82));
        (m as T.Mesh<T.BufferGeometry, T.Material>).material.opacity = (1 - f) * 0.8;
      });
    if (i === 1) signals.rotation.x = st.motion * 0.24;
  };
  return group;
}

export function fieldOverlay(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: { value: 0 }, mode: { value: 0 }, aspect: { value: 1 } },
    vertexShader: 'varying vec2 q;void main(){q=uv-.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 q;uniform float clock,mode,aspect;
 void main(){
 vec2 p=q*vec2(aspect,1.);
 float r=length(p);
 float echo=fract(clock*.54-r*2.);
 float ring=exp(-echo*37.)+.24*exp(-echo*5.);
 float grid=.09*pow(abs(cos(atan(p.y,p.x)*32.)),48.);
 vec3 c=vec3(.09,.74,.97)*(ring*.67+grid);
 if(mode>1.5){
 vec2 uv=mode>2.5?p-vec2(-.34,.09):p;
 float strength=exp(-dot(uv,uv)*35.);
 c=vec3(1.,.17,.04)*strength*(.45+.26*sin(clock*4.))+vec3(.75,.92,.08)*pow(strength,5.)*.5;
 c+=vec3(.08,.47,.71)*step(.985,cos(length(uv)*63.-clock*3.));
 }
 gl_FragColor=vec4(c,1.);}`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.renderOrder = 900;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return (mode: number, time: number) => {
    mesh.visible = mode !== 0;
    material.uniforms.mode.value = mode;
    material.uniforms.clock.value = time;
    material.uniforms.aspect.value = innerWidth / innerHeight;
  };
}
