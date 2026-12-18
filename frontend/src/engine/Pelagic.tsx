import * as T from 'three';
import { useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useOmniStore } from '../store/useOmniStore';
import { seeded } from './CosmicToCellularCamera';
const { sin, cos, PI } = Math,
  tau = 2 * PI;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
function build(id: string) {
  const root = new T.Group(),
    t = { value: 0 },
    rng = seeded(374);
  function attach(geo: T.BufferGeometry, mat: T.Material, parent = root) {
    const m = new T.Mesh(geo, mat);
    parent.add(m);
    return m;
  }
  function ball(c: T.Vector3, r: number[], mat: T.Material, parent = root) {
    const m = attach(new T.SphereGeometry(1, 48, 32), mat, parent);
    m.scale.set(r[0], r[1], r[2]);
    m.position.copy(c);
    return m;
  }
  function surface(nx: number, ny: number, fn: (a: number, u: number) => T.Vector3, mat: T.Material) {
    const geo = new T.PlaneGeometry(1, 1, nx, ny);
    for (let i = 0; i <= ny; i++)
      for (let j = 0; j <= nx; j++)
        geo.attributes.position.setXYZ(i * (nx + 1) + j, ...fn((j / nx) * tau, i / ny).toArray());
    geo.computeVertexNormals();
    return attach(geo, mat);
  }
  function thread(fn: (u: number) => T.Vector3, r: number, mat: T.Material, n = 48, parent = root, end = 1) {
    const path = new T.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => fn(i / n)));
    const geo = new T.TubeGeometry(path, n, r, 8);
    if (end !== 1) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = Math.floor(i / 9) / n,
          a = path.getPointAt(u);
        p.setXYZ(
          i,
          ...new T.Vector3()
            .fromBufferAttribute(p, i)
            .lerp(a, u * (1 - end))
            .toArray(),
        );
      }
    }
    return attach(geo, mat, parent);
  }
  function tissue(color: number, move = '', opacity = 1, emissive = 0) {
    const mat = new T.MeshStandardMaterial({
      color,
      emissive,
      roughness: 0.44,
      side: T.DoubleSide,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    });
    mat.customProgramCacheKey = () => move;
    mat.onBeforeCompile = (s) => {
      s.uniforms.tick = t;
      s.vertexShader =
        'uniform float tick; varying vec3 skinP;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nskinP=position;' + move);
      s.fragmentShader =
        'varying vec3 skinP;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat spot=fract(sin(dot(floor(skinP*83.),vec3(7.12,45.65,17.52)))*3771.);diffuseColor.rgb*=.64+.62*spot;',
        );
    };
    return mat;
  }
  const pupil = new T.MeshPhysicalMaterial({ color: 0x020307, clearcoat: 1, roughness: 0.13 }),
    glow = new T.MeshBasicMaterial({ color: new T.Color(0.51, 4, 7) });
  let action = (time: number) => {};
  if (id === 'angler') {
    const skin = tissue(0x262630),
      lip = tissue(0x55323a),
      teeth = tissue(0xe7e4c2, '', 0.91, 0x342618);
    const mouth = (a: number) =>
      v(
        1.08 * cos(a),
        -0.17 + 0.89 * sin(a) - 0.18 * Math.abs(cos(a)),
        1.27 - 0.21 * sin(a) - 0.3 * cos(a) ** 2,
      );
    surface(
      140,
      92,
      (a, u) => {
        const p = mouth(a),
          s =
            (1 - u ** 1.46) *
            (1 + 0.46 * sin(tau * u)) *
            (1 + 0.014 * sin(29 * a + sin(u * 42)) + 0.012 * cos(u * 52 + 13 * a));
        return v(p.x * s, p.y * s + u * 0.23 + 0.24 * sin(u * PI), p.z * (1 - u) - 2.55 * u);
      },
      skin,
    );
    surface(
      96,
      32,
      (a, u) =>
        mouth(a)
          .multiplyScalar(1 - u)
          .add(v(0, -0.24 * u, -0.16 * u)),
      tissue(0x18060e),
    );
    thread((u) => mouth(tau * u), 0.094, lip, 128);
    for (let i = 0; i < 74; i++) {
      const a = ((i + rng() * 0.6) * tau) / 74,
        b = mouth(a),
        l = (0.15 + rng() * 0.48) * (0.43 + 0.57 * Math.abs(sin(a)));
      thread(
        (u) => b.clone().add(v(-cos(a) * u * l * 0.53, -sin(a) * l * u, 0.112 * sin(u * PI) - 0.22 * u * u)),
        0.019 + rng() * 0.02,
        teeth,
        10,
        root,
        0.012,
      );
    }
    const fin = tissue(
      0x543d42,
      'transformed.x+=.25*sin(position.z*4.+tick*3.)*smoothstep(1.4,3.3,-position.z);',
      0.72,
    );
    for (const d of [-1, 1]) {
      ball(v(0.909 * d, 0.581, 0.736), [0.229, 0.221, 0.205], skin);
      ball(v(0.98 * d, 0.6, 0.832), [0.142, 0.144, 0.153], tissue(0x94692c));
      ball(v(1.01 * d, 0.61, 0.864), [0.126, 0.123, 0.144], pupil);
      ball(v(1.046 * d, 0.659, 0.994), [0.018, 0.018, 0.018], glow);
      surface(
        40,
        24,
        (a, u) =>
          v(
            d * (1.09 + u * 0.81),
            -0.42 + u * 0.56 * cos(a) + 0.018 * sin(36 * a),
            0.23 - u * (1.1 + 0.29 * sin(a)),
          ),
        fin,
      );
    }
    surface(
      48,
      32,
      (a, u) => v(0.038 * sin(a * 17) * u, 0.19 + u * 0.82 * cos(a), -1.93 - u * (1.28 + 0.28 * sin(a))),
      fin,
    );
    const lure = new T.Group();
    root.add(lure);
    lure.position.set(0, 1, 0.54);
    thread((u) => v(0.11 * sin(u * PI), 1.17 * sin(2.55 * u), 1.63 * u), 0.036, skin, 44, lure, 0.44);
    ball(v(0, 0.65, 1.63), [0.134, 0.164, 0.134], glow, lure);
    const light = new T.PointLight(0x57edff, 6, 4);
    light.position.set(0, 0.62, 1.63);
    lure.add(light);
    root.rotation.y = -0.82;
    root.position.y = -0.4;
    action = (time) => {
      lure.rotation.z = 0.26 * sin(time * 1.63);
      light.intensity = 5 + 2 * sin(3 * time);
      root.rotation.y = -0.82 + 0.18 * sin(time);
    };
  } else if (id === 'squid') {
    const move =
      'float f=smoothstep(.1,2.1,-position.y);transformed.xz*=1.+.22*f*sin(tick*2.4+position.y*3.);transformed.x+=f*.21*cos(tick*2.+position.y*2.);';
    const web = tissue(0xac0e17, move, 0.84, 0x440100),
      arms = tissue(0xfb4921, move, 1, 0x560201),
      mantle = tissue(0x7e0b17, '', 1, 0x270000);
    const point = (a: number, u: number) => {
      const fold = (1 - cos(a * 8)) * 0.5,
        r = 0.61 + u * 0.93 - 0.33 * fold * u + 0.049 * sin(a * 32) * u;
      return v(cos(a) * r, -u * 1.93 + fold * u * u * 0.67, sin(a) * r);
    };
    surface(192, 54, point, web);
    ball(v(0, 0.71, 0), [0.81, 1.18, 0.79], mantle);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      thread((u) => point(a, u), 0.069, arms, 48, root, 0.27);
      for (let j = 1; j <= 12; j++) {
        const b = point(a, j / 13);
        thread(
          (u) => b.clone().add(v(-0.19 * u * cos(a), -0.12 * u * u, -0.19 * u * sin(a))),
          0.032,
          arms,
          5,
          root,
          0.03,
        );
      }
    }
    for (const d of [-1, 1]) {
      ball(v(0.625 * d, 0.406, 0.331), [0.387, 0.398, 0.314], mantle);
      ball(v(0.683 * d, 0.421, 0.414), [0.343, 0.335, 0.298], tissue(0x3072a3, '', 1, 0x057db3));
      ball(v(0.719 * d, 0.433, 0.481), [0.293, 0.294, 0.271], pupil);
      ball(v(0.739 * d, 0.543, 0.725), [0.03, 0.028, 0.014], glow);
      surface(
        42,
        26,
        (a, u) => v(d * (0.45 + u * 0.96), 1.24 + 0.39 * u * cos(a), u * 0.53 * sin(a)),
        tissue(
          0xcc2634,
          'transformed.y+=.33*sin(3.*tick+abs(position.x)*3.)*smoothstep(.51,1.45,abs(position.x));',
          0.85,
          0x510606,
        ),
      );
      thread(
        (u) => v(d * (0.53 + 1.27 * u + 0.27 * sin(7 * u)), 0.16 - 2.89 * u, 0.32 + 0.51 * sin(8 * u)),
        0.012,
        tissue(0xff8171, move, 0.83, 0x912221),
      );
    }
    root.rotation.z = -0.48;
    root.rotation.x = -0.31;
    root.position.y = 0.31;
    action = (time) => (root.rotation.y = 0.49 + 0.42 * sin(time * 0.62));
  } else {
    const membrane = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { tick: t },
      vertexShader:
        'varying vec3 N,P,E;void main(){N=normalMatrix*normal;P=position;vec4 e=modelViewMatrix*vec4(position,1.);E=-e.xyz;gl_Position=projectionMatrix*e;}',
      fragmentShader: `varying vec3 N,P,E;uniform float tick;
 void main(){float rim=pow(1.-abs(dot(normalize(N),normalize(E))),1.6);
 float a=atan(P.x,P.z);float b=abs(sin(a*4.));float row=1.-smoothstep(.12,.33,b);
 float y=asin(clamp(P.y/1.95,-1.,1.));float wave=y*18.+tick*3.+a*2.;
 vec3 spectrum=pow(.5+.5*cos(wave+vec3(.0,2.09,4.19)),vec3(3.));
 float teeth=row*smoothstep(-.15,.62,cos(173.*y+1.6*b+sin(wave)))*smoothstep(.06,.33,length(P.xz));
 float flecks=fract(sin(dot(floor(P*127.),vec3(8.,4.,2.3)))*3271.);
 vec3 jelly=vec3(.66,.011,.046)+rim*vec3(.46,.26,.62)+flecks*.16;
 gl_FragColor=vec4(jelly+teeth*spectrum*2.6+row*spectrum*.54,.21+.38*rim+.64*teeth+.11*row);}`,
    });
    const contour = (a: number, u: number) => {
      const r = 1.38 * sin(PI * u) * (1 + 0.19 * cos(PI * u) + 0.065 * cos(8 * a));
      return v(r * sin(a), 1.95 * cos(PI * u), r * cos(a));
    };
    surface(168, 96, contour, membrane);
    const channel = tissue(0xfa4912, '', 0.75, 0x98230a);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      thread((u) => contour(a, u).multiply(v(0.81, 0.96, 0.81)), 0.018, channel);
      thread((u) => v(0.32 * sin(a + u * 2), 1.56 - 3 * u, 0.32 * cos(a + u * 2)), 0.044, channel);
    }
    ball(v(0, 0.22, 0), [0.59, 1.02, 0.53], tissue(0xa20205, '', 0.87, 0x4c0202));
    root.rotation.z = -0.65;
    root.rotation.x = 0.21;
    action = (time) => (root.rotation.y = 0.24 * time);
  }
  return {
    root,
    step(dt: number) {
      t.value += Math.min(0.094, dt) * (useOmniStore.getState().director ? 0.54 : 1);
      root.position.y = (id === 'angler' ? -0.39 : id === 'squid' ? 0.32 : 0) + 0.13 * sin(t.value * 1.18);
      action(t.value);
    },
  };
}
export function Pelagic({ id }: { id: string }) {
  const { root, step } = useMemo(() => build(id), [id]);
  useFrame((_, dt) => step(dt));
  useEffect(
    () => () =>
      root.traverse((m: any) => {
        m.geometry?.dispose();
        m.material?.dispose();
      }),
    [root],
  );
  return <primitive object={root} />;
}
