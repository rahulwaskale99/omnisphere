import { fiberLoad } from './XRayAnatomyShader';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from '../data.js';
import { seeded } from './CosmicToCellularCamera';
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  v = (...a) => new T.Vector3(...a);
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
// Each cross section contains the station and two radii. A Catmull-Rom spline
// connects stations so the flanks, dorsal ridge and fin rails stay continuous.
function loft(rows, axis = 'x', N = 52, M = 28, custom = null) {
  const path = new T.CatmullRomCurve3(
    rows.map(([x, y, z]) => v(x, y, z)),
    false,
    'catmullrom',
    0.38,
  );
  const centers = new T.CatmullRomCurve3(
    rows.map(([, , , a = 0, b = 0]) => v(a, b, 0)),
    false,
    'catmullrom',
    0.38,
  );
  const points = [],
    idx = [];
  for (let j = 0; j <= N; j++) {
    const u = j / N,
      p = path.getPoint(u),
      q = centers.getPoint(u);
    for (let i = 0; i < M; i++) {
      const a = (i * 2 * pi) / M;
      let b = Math.max(p.y, 0.001) * cos(a) + q.x,
        c = Math.max(p.z, 0.001) * sin(a) + q.y;
      let P = axis === 'x' ? [p.x, b, c] : axis === 'y' ? [c, p.x, b] : [c, b, p.x];
      if (custom) P = custom(P, a, u, q);
      points.push(...P);
      const l = j * M + i,
        r = j * M + ((i + 1) % M);
      if (j < N) idx.push(l, r, l + M, r, r + M, l + M);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
const pigment = `
float shash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float grit(vec3 p){
 vec3 k=floor(p),a=fract(p);a=a*a*(3.-2.*a);
 return mix(mix(mix(shash(k),shash(k+vec3(1,0,0)),a.x),mix(shash(k+vec3(0,1,0)),shash(k+vec3(1,1,0)),a.x),a.y),
 mix(mix(shash(k+vec3(0,0,1)),shash(k+vec3(1,0,1)),a.x),mix(shash(k+vec3(0,1,1)),shash(k+1.),a.x),a.y),a.z);
}
`;
function animateMaterial(mat, type, style, clock, pulse) {
  mat.customProgramCacheKey = () => type + '_' + style;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uClock = clock;
    s.uniforms.uBeat = pulse;
    s.vertexShader =
      'uniform float uClock,uBeat;varying vec3 local;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 local=position; float age=uClock;
 ${style === 'heart' ? 'transformed=(transformed-vec3(-1.68,-.15,0.))*(1.+.12*uBeat)+vec3(-1.68,-.15,0.);' : ''}
 ${
   type === 0
     ? `
 float strength=pow(clamp((position.x+2.4)/7.2,0.,1.),2.);
 transformed.y+=sin(age*1.85-position.x*.72)*strength*1.22;
 transformed.z+=sin(age*1.09-position.x*.56)*.16;
 transformed.y-=max(0.,abs(position.z)-.71)*.12*sin(age*1.6);
 `
     : type === 1
       ? `
 transformed.z+=sin(age*3.-position.x*.74)*(.16+1.1*pow(clamp((position.x+2.)/6.6,0.,1.),2.));
 `
       : type === 2 || type === 3
         ? `
 float spread=max(0.,abs(position.z)-${type === 2 ? '.54' : '1.1'});
 float rot=(${type === 2 ? '.34*sin(age*3.2-spread*.17)+.14' : '.59*sin(age*22.0)+.31'})*${type === 3 ? 'smoothstep(.1,1.,position.y)' : '1.'};
 transformed.y+=spread*sin(rot);
 transformed.z+=sign(position.z)*spread*(cos(rot)-1.);
 `
         : type === 4
           ? `
 float stride=age*3.1+(position.x+4.5)*1.06+step(0.,position.z)*3.14;
 transformed.x+=.34*sin(stride)*smoothstep(.49,2.,-position.y);
 transformed.y+=.37*max(0.,cos(stride))*smoothstep(.65,2.,-position.y);
 transformed.y+=.085*sin(age*3.-position.x);
 `
           : ''
 }
 `,
      );
    if (['whale','shark','muscle','tard','heart'].includes(style)) {
      // Local pigment relief and wrapped transmission approximate shallow scattering.
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 relief=vec3(grit(local*30.),grit(local*30.+11.),grit(local*30.-7.))-.5;
        normal=normalize(normal+relief*.058);
        float wrap=pow(clamp(dot(-normal,normalize(vec3(.2,.75,-.43)))*.51+.49,0.,1.),3.);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.15,.064,.047)*wrap;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.13*(grit(local*14.)-.5),.12,.99);
      `)
    }
    s.fragmentShader =
      'varying vec3 local;uniform float uClock;\n' +
      pigment +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec3 p=local;
 ${
   style === 'whale' || style === 'shark'
     ? `
 float smoothNoise=grit(p*6.)*.51+grit(p*15.)*.32+grit(p*39.)*.17;
 float mottle=smoothstep(.49,.8,smoothNoise);
 float edge=p.y+.12+smoothNoise*.16;
 ${
   style === 'whale'
     ? `
 vec3 dark=vec3(.055,.122,.19)+mottle*vec3(.16,.21,.23)+smoothNoise*.05;
 float throat=1.-smoothstep(-.46,-.08,p.y);
 float line=atan(p.z,-p.y-.015);
 float fold=pow(max(0.,cos(line*43.+p.x*1.06)),6.)*throat*(1.-smoothstep(-1.3,.1,p.x));
 diffuseColor.rgb=mix(dark,vec3(.52,.64,.72),throat*.79)-vec3(fold*.132);
 `
     : `
 float pale=1.-smoothstep(-.08,.02,edge+.13*grit(p*11.)-.14);
 diffuseColor.rgb=mix(vec3(.06,.102,.138)+.068*smoothNoise,vec3(.83,.88,.9),pale);
 `
 }
 diffuseColor.rgb*=.92+.15*grit(p*90.);
 `
     : ''
 }
 ${style === 'muscle' ? `${fiberLoad}diffuseColor.rgb*=.72+.28*abs(sin(108.*p.y+26.*p.x+sin(p.x*2.)*4.));` : ''}
 ${style === 'insect' ? `diffuseColor.rgb=mix(vec3(.022,.012,.006),vec3(.79,.34,.046),smoothstep(-.13,.17,sin((p.x-.16)*5.74+.06*grit(p*38.))))*(.8+.38*grit(p*75.));` : ''}
 ${style === 'tard' ? `diffuseColor.rgb*=.77+.48*grit(p*48.)+.12*grit(p*91.);` : ''}
 ${style === 'feather' ? `diffuseColor.rgb*=.82+.27*abs(sin(p.x*81.+abs(p.z)*25.));` : ''}
 ${
   type < 2 && style !== 'ghost'
     ? `
 float water=sin(2.9*p.x+p.y*4.+sin(p.z*8.+uClock)+uClock*.77)+sin(p.z*6.-p.x*3.+sin(5.*p.y-uClock*.5));
 diffuseColor.rgb+=vec3(.06,.16,.2)*pow(max(0.,1.-abs(water-.44)*.95),4.)*smoothstep(-.28,.76,p.y);
 `
     : ''
 }
 `,
      );
  };
}
function studio(type, clock, pulse) {
  let bins = new Map();
  const colors = new Map();
  function add(g, color, style = '', alpha = 1, glow = false) {
    const key = [color, style, alpha, glow].join('-');
    if (!bins.has(key)) bins.set(key, { color, style, alpha, glow, meshes: [] });
    g.deleteAttribute('uv');
    if (!g.index) throw Error('Expected indexed geometry');
    bins.get(key).meshes.push(g);
  }
  function egg(pos, r, color, rot = [0, 0, 0], style = '', alpha = 1, glow = false, lod = 14) {
    const g = new T.SphereGeometry(1, lod, Math.max(6, (lod * 0.66) | 0));
    g.scale(r[0], r[1], r[2]);
    g.rotateX(rot[0] || 0);
    g.rotateY(rot[1] || 0);
    g.rotateZ(rot[2] || 0);
    g.translate(pos[0], pos[1], pos[2]);
    add(g, color, style, alpha, glow);
  }
  function tube(points, r, color, style = '', glow = false, sides = 7) {
    const path = new T.CatmullRomCurve3(points.map((a) => v(...a)));
    const g = new T.TubeGeometry(path, Math.max(4, points.length * 3), r, sides, false);
    add(g, color, style, 1, glow);
  }
  function finish() {
    const group = new T.Group();
    for (let { color, style, alpha, glow, meshes } of bins.values()) {
      const g = meshes.length === 1 ? meshes[0] : mergeGeometries(meshes);
      if (color === 0xbfeaff || color === 0xe3f7ff) glow = false;
      const opts = {
        color,
        side: style === 'ghost' ? T.FrontSide : T.DoubleSide,
        transparent: alpha < 1,
        opacity: alpha,
        depthWrite: alpha >= 1,
      };
      const mat = glow
        ? new T.MeshBasicMaterial(opts)
        : new T.MeshPhysicalMaterial({
            clearcoat: type < 2 || style === 'eye' ? 0.34 : 0,
            ...opts,
            roughness: style === 'eye' ? 0.17 : 0.54,
            metalness: style === 'eye' ? 0.28 : 0.035,
          });
      if (color === 0xbfeaff || color === 0xe3f7ff) (mat as T.MeshPhysicalMaterial).emissive.set(0x164d6b);
      if (style === 'heart') (mat as T.MeshPhysicalMaterial).emissive.set(0xf51e32).multiplyScalar(0.69);
      if (style === 'ghost') mat.blending = T.AdditiveBlending;
      animateMaterial(mat, type, style, clock, pulse);
      mat.userData.alpha = alpha;
      const mesh = new T.Mesh(g, mat);
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    bins.clear();
    return group;
  }
  return { egg, tube, add, finish };
}
function cetacean(m, shark) {
  const { add, egg, tube } = m,
    ink = 0x091624,
    lip = 0x142732;
  const stations = shark
    ? [
        [-5, 0.01, 0.01, 0.1],
        [-4.82, 0.15, 0.18, 0.095],
        [-4.24, 0.43, 0.48, 0.055],
        [-3.48, 0.684, 0.71, 0],
        [-2.25, 0.93, 0.864],
        [-0.75, 1.02, 0.94],
        [0.63, 0.94, 0.86],
        [2.25, 0.57, 0.54],
        [3.3, 0.28, 0.31],
        [3.94, 0.215, 0.236],
        [4.37, 0.14, 0.14, 0.06],
        [4.48, 0.001, 0.001, 0.09],
      ]
    : [
        [-5, 0.018, 0.015, 0.015],
        [-4.92, 0.139, 0.31, 0.04],
        [-4.65, 0.27, 0.59, 0.033],
        [-4.05, 0.425, 0.755, 0.026],
        [-3.18, 0.59, 0.845, 0.034],
        [-2.65, 0.68, 0.88, 0.04],
        [-1.6, 0.77, 0.86, 0.018],
        [-0.26, 0.745, 0.78, 0],
        [1.1, 0.566, 0.575, 0.018],
        [2.58, 0.345, 0.299, 0.043],
        [3.85, 0.207, 0.148, 0.01],
        [4.28, 0.14, 0.139],
        [4.6, 0.055, 0.078],
        [4.74, 0.001, 0.001],
      ];
  const body = loft(stations, 'x', 127, 80);
  add(body, 0xffffff, shark ? 'shark' : 'whale');
  if (!shark) {
    tube(
      [
        [-4.91, 0.165, 0],
        [-4.55, 0.336, 0],
        [-3.68, 0.54, 0],
        [-2.76, 0.727, 0],
      ],
      0.036,
      0x4e6679,
    );
    for (const d of [-1, 1]) {
      egg([-2.64, 0.72, d * 0.075], [0.144, 0.018, 0.044], ink, [0, d * 0.23, 0]);
      tube(
        [
          [-4.993, 0.02, 0],
          [-4.93, 0.006, d * 0.3],
          [-4.62, -0.017, d * 0.615],
          [-4, -0.09, d * 0.748],
          [-3.3, -0.126, d * 0.81],
          [-2.88, -0.077, d * 0.856],
          [-2.66, -0.026, d * 0.873],
        ],
        0.022,
        ink,
      );
      tube(
        [
          [-4.94, -0.038, d * 0.26],
          [-4.62, -0.061, d * 0.6],
          [-4, -0.13, d * 0.742],
          [-3.3, -0.164, d * 0.8],
          [-2.72, -0.083, d * 0.86],
        ],
        0.034,
        0x7791a3,
      );
      const fluke = loft(
        [
          [0, 0.1, 0.19, 0, 4.31],
          [0.29, 0.114, 0.385, -0.008, 4.36],
          [0.65, 0.095, 0.37, -0.015, 4.47],
          [1.06, 0.073, 0.29, -0.039, 4.64],
          [1.37, 0.04, 0.155, -0.066, 4.84],
          [1.62, 0, 0, -0.044, 5.045],
        ],
        'z',
        40,
        20,
      );
      if (d === -1) fluke.scale(1, 1, -1);
      add(fluke, 0x415871);
    }
    add(
      loft(
        [
          [0.3, 0.12, 0.345, 0, 2.54],
          [0.48, 0.08, 0.193, 0, 2.58],
          [0.6, 0.026, 0.077, 0, 2.65],
          [0.74, 0, 0, 0, 2.84],
        ],
        'y',
      ),
      0x345367,
    );
  } else {
    for (const d of [-1, 1]) {
      tube(
        [
          [-4.74, -0.1, d * 0.17],
          [-4.56, -0.215, d * 0.23],
          [-4.18, -0.289, d * 0.405],
          [-3.82, -0.28, d * 0.552],
          [-3.38, -0.18, d * 0.712],
        ],
        0.037,
        0x260f19,
      );
      egg([-4.54, 0.035, d * 0.395], [0.085, 0.031, 0.024], ink);
      for (let j = 0; j < 5; j++) {
        const x = -2.96 + j * 0.165;
        tube(
          [
            [x, 0.35, d * (0.705 + j * 0.023)],
            [x + 0.036, 0.064, d * (0.801 + j * 0.018)],
            [x + 0.123, -0.3, d * (0.762 + j * 0.022)],
          ],
          0.025,
          lip,
        );
      }
    }
    const fin = (y, x, s) =>
      add(
        loft(
          [
            [0, 0.19, 0.84, 0, 0],
            [0.45, 0.123, 0.56, 0, 0.027],
            [0.96, 0.065, 0.31, 0, 0.117],
            [1.46, 0, 0, 0, 0.53],
          ],
          'y',
        )
          .scale(s, s, s)
          .translate(x, y, 0),
        0x3d5467,
      );
    fin(0.75, -0.39, 0.98);
    fin(0.32, 2.83, 0.233);
    fin(-0.35, 2.54, -0.24);
    for (const d of [-1, 1])
      add(
        loft(
          [
            [0, 0.14, 0.46, 0, 4.16],
            [0.47, 0.11, 0.372, 0, 4.19],
            [1.04, 0.064, 0.22, 0, 4.4],
            [1.65, 0.013, 0.065, 0, 4.91],
            [1.72, 0, 0, 0, 5.02],
          ],
          'y',
        ).scale(1, d === 1 ? 1 : -0.786, 1),
        0x40546b,
      );
  }
  for (const d of [-1, 1]) {
    const x = shark ? -3.79 : -2.55,
      y = shark ? 0.14 : 0.024,
      z = shark ? 0.653 : 0.891;
    egg([x, y, d * (z - 0.034)], [0.098, 0.093, 0.066], 0x405567);
    egg([x, y, d * z], [0.07, 0.069, 0.052], 0x050d14, [], 'eye', 1, false, 22);
    egg([x - 0.018, y + 0.024, d * (z + 0.049)], [0.011, 0.012, 0.006], 0xbde4ee, [], '', 1, true);
    const fin = loft(
      [
        [0, 0.113, 0.36, 0, 0],
        [0.37, 0.108, 0.373, -0.16, 0.27],
        [1.02, 0.069, 0.279, -0.39, 0.83],
        [1.43, 0.04, 0.19, -0.56, 1.29],
        [1.79, 0, 0, -0.66, 1.84],
      ],
      'z',
      42,
      21,
    );
    fin.scale(1, shark ? 0.78 : 1, shark ? d * 1.04 : d * 0.89);
    fin.translate(shark ? -1.96 : -1.88, shark ? -0.44 : -0.22, d * 0.67);
    add(fin, shark ? 0x425669 : 0x526f86);
    if (shark) egg([1.7, -0.52, 0.48 * d], [0.51, 0.08, 0.28], 0x728494, [0, -d * 0.42, 0.21]);
  }
  return body;
}

function falcon(m) {
  const { add, tube, egg } = m,
    slate = 0x28384d,
    wing = 0x3d5065,
    black = 0x0d1726,
    ivory = 0xeddcbd,
    gold = 0xf4b42c;
  const body = loft(
    [
      [-4.67, 0.1, 0.2, 0],
      [-4.46, 0.515, 0.65, 0.22],
      [-3.88, 0.815, 0.84, 0.22],
      [-3.37, 0.82, 0.82, 0.095],
      [-2.8, 1.02, 1, -0.078],
      [-2.1, 1.21, 1.22, -0.16],
      [-1.2, 1.21, 1.28, -0.17],
      [0, 0.946, 1.1, -0.164],
      [1.2, 0.59, 0.727, -0.08],
      [2.3, 0.17, 0.31],
      [2.57, 0, 0],
    ],
    'x',
    80,
    42,
  );
  add(body, ivory, 'feather');
  egg([-3.835, 0.42, 0], [0.967, 0.829, 0.943], black, [], 'feather', 1, false, 32);
  egg([-0.82, 0.44, 0], [2.7, 0.71, 1.229], slate, [0, 0, -0.11], 'feather', 1, false, 31);
  egg([-4.588, 0.15, 0], [0.39, 0.275, 0.435], gold, [], '', 1, false, 22);
  add(
    loft(
      [
        [0.27, 0.21, 0.25, 0, -4.716],
        [0.13, 0.212, 0.3, 0, -4.846],
        [-0.12, 0.139, 0.173, 0, -5],
        [-0.43, 0, 0, 0, -4.98],
      ],
      'y',
    ),
    0x263441,
  );
  for (let i = -6; i <= 6; i++) {
    const z = i / 6;
    egg(
      [2.94, 0.04, z * 0.64],
      [2.18 - 0.25 * z * z, 0.081, 0.29],
      i % 2 ? slate : wing,
      [0, -0.22 * z, 0],
      'feather',
    );
  }
  const rng = seeded();
  for (const d of [-1, 1]) {
    egg([-4.1, 0.361, 0.93 * d], [0.223, 0.225, 0.058], gold, [0, d * 0.34, 0]);
    egg([-4.12, 0.375, 0.969 * d], [0.177, 0.185, 0.086], black, [0, d * 0.34, 0], 'eye');
    egg([-4.181, 0.435, 1.036 * d], [0.048, 0.039, 0.017], 0xffffff, [], '', 1, true);
    egg([-3.849, -0.02, d * 0.799], [0.21, 0.585, 0.136], black, [0, 0.1, 0.26]);
    egg([-3.55, -0.066, d * 0.759], [0.21, 0.389, 0.115], ivory);
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 7; i++) {
        const x = -2.71 + i * 0.519 + j * 0.088,
          y = -0.188 - j * 0.125,
          k = Math.sqrt(Math.max(0, 1 - ((x + 1.57) / 2.96) ** 2 - ((y + 0.21) / 1.2) ** 2));
        if (k > 0.16)
          egg(
            [x, y, k * 1.26 * d],
            [0.037, 0.122, 0.061],
            slate,
            [d * (y + 0.18), 0, -0.36 - rng() * 0.14],
            'feather',
          );
      }
    const blade = loft(
      [
        [0, 0.47, 1.55, 0.337, -0.986],
        [1.8, 0.37, 1.61, 0.61, -1.143],
        [3.36, 0.256, 1.46, 0.63, -1.458],
        [4.7, 0.14, 1.08, 0.44, -1.15],
        [6.1, 0.04, 0.56, 0.18, -0.431],
        [7.2, 0, 0, 0.04, 0.75],
      ],
      'z',
      64,
      26,
    );
    blade.scale(1, 1, d);
    add(blade, wing, 'feather');
    for (let j = 0; j < 19; j++) {
      const u = j / 18,
        edge = 1.35 + u * 6.56,
        dx = 1.77 - 1.29 * sin(pi * u) + 0.75 * u;
      const span = Math.max(0.5, edge - 1.81);
      const from = [
          -1.02 - 0.4 * sin(span * 0.72) + 0.49 * Math.max(span - 4, 0),
          0.36 + 0.249 * sin(span * 0.68),
          span * d,
        ],
        to = [dx - 0.58 * u, 0.23 + 0.233 * sin(pi * u) - u * 0.14, edge * d];
      const a = v(...from),
        b = v(...to),
        dir = b.clone().sub(a),
        dist = dir.length();
      const mid = a.lerp(b, 0.5);
      const wingGeo = new T.SphereGeometry(1, 18, 9).scale(dist * 0.53, 0.099, 0.307);
      wingGeo.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(1, 0, 0), dir.normalize()));
      wingGeo.translate(...mid.toArray());
      add(wingGeo, j % 3 ? slate : wing, 'feather');
      tube([from, mid.toArray(), to], 0.016, 0x617182);
    }
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < 19; j++) {
        const s = 0.94 + 0.239 * j;
        egg(
          [-0.986 + k * 0.631 - 0.39 * sin(s), 0.89 - 0.072 * k - 0.044 * (s - 2.14) ** 2, s * d],
          [0.81, 0.104, 0.215],
          (j + k) % 2 ? 0x45596f : 0x52637a,
          [0, -d * 0.376, 0],
          'feather',
        );
      }
    tube(
      [
        [0.31, -0.56, d * 0.51],
        [1.16, -0.681, d * 0.43],
        [1.53, -0.553, d * 0.381],
      ],
      0.084,
      gold,
    );
    for (let j = 0; j < 3; j++)
      tube(
        [
          [1.41, -0.555, d * 0.404],
          [1.78, -0.534, d * (0.4 + 0.08 * j)],
          [1.92, -0.647, d * (0.39 + 0.105 * j)],
        ],
        0.038,
        gold,
      );
  }
  return body;
}
function insect(m) {
  const { add, tube, egg } = m,
    ink = 0x211c1c,
    strip = 0x563521,
    gold = 0xc87f25;
  const body = loft(
    [
      [-4.93, 0, 0, -0.33],
      [-4.66, 1, 1.18, -0.06],
      [-3.9, 1.28, 1.565, 0],
      [-3.08, 1.02, 1.13, 0],
      [-2.89, 0.72, 0.76],
      [-2.54, 1.28, 1.274],
      [-1.61, 1.605, 1.67],
      [-0.58, 1.209, 1.221],
      [0, 0.57, 0.718],
      [0.48, 1.21, 1.22, -0.047],
      [1.48, 1.47, 1.521, -0.21],
      [2.81, 1.343, 1.351, -0.318],
      [4.46, 0.61, 0.581, -0.416],
      [5, 0, 0, -0.539],
    ],
    'x',
    105,
    52,
  );
  add(body, ink);
  add(
    loft(
      [
        [0.05, 0.646, 0.718],
        [0.48, 1.26, 1.279, -0.047],
        [1.48, 1.496, 1.558, -0.21],
        [2.81, 1.371, 1.392, -0.318],
        [4.46, 0.626, 0.61, -0.416],
        [5.02, 0, 0, -0.53],
      ],
      'x',
      77,
      44,
    ),
    0xffffff,
    'insect',
  );
  egg([-1.61, 0, 0], [1.541, 1.646, 1.665], gold);
  const rng = seeded(9);
  for (let i = 0; i < 1220; i++) {
    const a = rng() * pi * 2,
      b = Math.acos(2 * rng() - 1);
    const p = [cos(a) * sin(b) * 1.525, cos(b) * 1.6, sin(a) * sin(b) * 1.654];
    tube(
      [
        [-1.61 + p[0], p[1], p[2]],
        [-1.52 + p[0] * 1.161, p[1] * 1.123, p[2] * 1.143],
      ],
      0.014,
      i % 4 ? 0xf8be5d : strip,
      '',
      false,
      3,
    );
  }
  for (const d of [-1, 1]) {
    egg(
      [-4.122, 0.126, 1.131 * d],
      [0.745, 1.21, 0.608],
      0x121523,
      [0.06, -d * 0.29, 0.21],
      'eye',
      1,
      false,
      38,
    );
    tube(
      [
        [-4.684, 0.52, d * 0.591],
        [-5.56, 1.281, d * 1.05],
        [-6.667, 1.116, d * 1.472],
      ],
      0.058,
      ink,
    );
    for (let j = 0; j < 2; j++) {
      const dx = j * 2.517,
        L = 6.89 - j * 2.2;
      const wing = loft(
        [
          [0, 0.03, 0.023, 1.03, -1.83],
          [1.866, 0.065, 0.623, 1.287, -1.031 + dx * 0.45],
          [L * 0.77, 0.079, 1.09 - j * 0.243, 1.519, 0.68 + dx],
          [L, 0.001, 0.001, 1.69, 1.805 + dx],
        ],
        'z',
        44,
        20,
      );
      wing.scale(1, 1, d);
      add(wing, 0xbce9ee, 'wing', 0.53);
      for (let k = -2; k <= 2; k++)
        tube(
          [
            [-1.83, 1.045, 0.98 * d],
            [-1.031 + dx * 0.45 + k * 0.267, 1.325, 1.866 * d],
            [0.68 + dx + k * (0.476 - j * 0.103), 1.529, L * 0.77 * d],
            [1.794 + dx, 1.69, L * d],
          ],
          0.018,
          0x6d6655,
          'wing',
        );
    }
    for (let j = 0; j < 3; j++) {
      const x = -2.608 + j * 1.18,
        z = d * (1.672 + 0.19 * j),
        dir = j - 1;
      tube(
        [
          [x, -0.627, d * 0.63],
          [x + 0.281 * dir, -1.738, z],
          [x + 0.87 * dir, -2.42, z * 1.164],
          [x + dir * 1.72, -3, z * 1.04],
        ],
        0.093,
        ink,
      );
      egg([x + 0.57 * dir, -2.108, z * 1.093], [0.18 + 0.07 * j, 0.58, 0.188], strip, [0, 0, dir * 0.51]);
      if (j === 2) egg([x + 0.51, -2.05, z * 1.14], [0.37, 0.442, 0.347], 0xffa129);
    }
  }
  return body;
}
function tardigrade(m) {
  const { add, tube, egg } = m,
    ivory = 0xb4a590,
    ridge = 0x8b7d68;
  const body = loft(
    [
      [-5, 0.219, 0.226, -0.12],
      [-4.56, 0.692, 0.91, -0.019],
      [-4.121, 1.174, 1.25],
      [-3.42, 1.42, 1.386],
      [-3.06, 1.295, 1.385],
      [-2.62, 1.72, 1.691],
      [-1.671, 1.804, 1.63],
      [-1.29, 1.534, 1.62],
      [-0.562, 1.946, 1.957],
      [0.411, 1.94, 1.974],
      [0.777, 1.678, 1.721],
      [1.51, 1.824, 1.82],
      [2.414, 1.603, 1.636],
      [2.771, 1.365, 1.421],
      [3.52, 1.516, 1.428],
      [4.206, 1.126, 1.043],
      [4.66, 0.21, 0.224],
      [4.67, 0, 0],
    ],
    'x',
    158,
    50,
  );
  add(body, ivory, 'tard');
  for (let i = 0; i < 5; i++)
    egg(
      [-4.678 - 0.093 * i, -0.126, 0],
      [0.182, 0.69 - i * 0.089, 0.68 - i * 0.09],
      i % 2 ? ivory : ridge,
      [],
      'tard',
    );
  egg([-5.231, -0.126, 0], [0.044, 0.183, 0.183], 0x463638);
  for (const d of [-1, 1]) {
    egg([-4.081, 0.4, 1.25 * d], [0.084, 0.089, 0.075], 0x251c1d);
    for (let j = 0; j < 4; j++) {
      const x = -2.67 + j * 2.157;
      const limb = loft(
        [
          [0, 0.648, 0.681, 0.941 * d, x],
          [-0.821, 0.673, 0.715, 1.3 * d, x],
          [-1.376, 0.541, 0.629, 1.731 * d, x],
          [-1.51, 0.491, 0.577, 1.812 * d, x + 0.039],
          [-1.947, 0.49, 0.52, 1.83 * d, x + 0.123],
          [-2.118, 0.38, 0.448, 1.801 * d, x + 0.128],
          [-2.25, 0, 0, 1.8 * d, x + 0.122],
        ],
        'y',
        37,
        24,
      );
      add(limb, ivory, 'tard');
      for (let k = -2; k <= 2; k++) {
        const l = x + 0.122 + k * 0.133;
        tube(
          [
            [l, -2.039, 1.79 * d],
            [l - 0.05, -2.36, 1.97 * d],
            [l - 0.22, -2.54, 1.86 * d],
            [l - 0.28, -2.48, 1.79 * d],
          ],
          0.043,
          ridge,
        );
      }
    }
  }
  return body;
}

function systems(m, s, body) {
  const { egg, tube, add, finish } = m;
  const bone = 0xbfeaff,
    core = 0xe3f7ff,
    fire = 0xff435d,
    vein = 0x4c8dff,
    nerve = 0x4efade,
    fish = s < 2,
    bird = s === 2,
    bug = s === 3,
    scale = fish ? 1 : 1.5;
  const ghostColor = 0x328cbe;
  const muscleY = (x) => Math.pow(clamp(1 - (x / 4.9) ** 2), 0.61) * (fish ? 0.595 : 1.02);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      const x = -4.213 + i * 0.275,
        h = muscleY(x);
      const a = d * (0.216 + h * 0.29);
      for (const k of [-1, 1]) {
        const b = x + 0.297 - (i % 3) * 0.031;
        tube(
          [
            [x, k * 0.046, a],
            [b, k * h * 0.54, a * 0.92],
            [x + 0.192, k * h, a * 0.77],
          ],
          0.084,
          i % 3 ? 0xcc414b : 0xf47e72,
          'muscle',
        );
      }
    }
    egg([bird ? -1.72 : -2.11, 0, 0.25 * d], [1.916, 0.57 * scale, 0.283 * scale], 0x9b2337, [], 'muscle');
    if (bird || bug) egg([-1.36, 0.327, 1.53 * d], [0.61, 0.29, 1.97], 0xe44553, [], 'muscle');
  }
  const muscle = finish();
  if (s < 3) {
    const end = bird ? 2.04 : 4.41,
      start = bird ? -3.23 : -3.46,
      parts = bird ? 27 : 53;
    for (let i = 0; i < parts; i++) {
      const a = i / parts,
        x = start + (end - start) * a,
        y = 0.236 + 0.15 * cos(x * 0.69);
      const size = 0.147 - a * 0.072;
      egg([x, y, 0], [0.104, size, size], bone, [], '', 1, true);
      tube(
        [
          [x, y, 0],
          [x + 0.028, y + 0.173 * (1 - a), 0],
        ],
        0.035,
        core,
        '',
        true,
      );
      if (i > 4 && i < (bird ? 16 : 32) && i % 2 === 0) {
        for (const d of [-1, 1]) {
          const h = muscleY(x) * 1.23;
          tube(
            [
              [x, y, 0],
              [x + 0.135, y - 0.05, h * 0.729 * d],
              [x + 0.226, -0.072, h * 0.926 * d],
              [x + 0.177, -h * 0.672, h * 0.51 * d],
              [x + 0.048, -h * 0.78, 0.18 * d],
            ],
            0.038,
            bone,
            '',
            true,
          );
        }
      }
    }
    egg([-3.56, 0.166, 0], [0.712, 0.48, 0.56], bone, [], '', 0.63);
    for (const d of [-1, 1]) {
      tube(
        [
          [-3.49, 0.234, 0.36 * d],
          [-4.08, 0.274, 0.38 * d],
          [-4.93, 0.048, 0],
          [-4.12, -0.181, d * 0.417],
          [-3.325, -0.134, 0.47 * d],
        ],
        0.094,
        core,
        '',
        true,
      );
      if (fish) {
        tube(
          [
            [-2, 0.214, 0],
            [-1.922, -0.215, 0.671 * d],
            [-1.58, -0.453, 1.096 * d],
          ],
          0.086,
          core,
          '',
          true,
        );
        for (let j = 0; j < 5; j++)
          tube(
            [
              [-1.616, -0.456, 1.085 * d],
              [-1.348 + j * 0.08, -0.644, 1.56 * d],
              [-0.656 + j * 0.081, -0.813, (1.763 + 0.059 * j) * d],
            ],
            0.026,
            bone,
            '',
            true,
          );
        if (s === 1)
          tube(
            [
              [4.148, 0, 0],
              [4.232, 0.659 * d, 0],
              [4.932, 1.49 * d, 0],
            ],
            0.098,
            bone,
            '',
            true,
          );
      } else {
        tube(
          [
            [-1.66, 0.28, 0],
            [-0.57, 0.656, 2.291 * d],
            [-1.64, 0.601, 4.522 * d],
            [-0.15, 0.27, 6.22 * d],
          ],
          0.096,
          core,
          '',
          true,
        );
        tube(
          [
            [-0.578, 0.67, 2.233 * d],
            [-0.822, 0.59, 3.366 * d],
            [-1.278, 0.577, 4.597 * d],
          ],
          0.075,
          core,
          '',
          true,
        );
      }
    }
  } else {
    add(body.clone(), bone, 'ghost', 0.44);
    for (let i = 0; i < 30; i++) {
      const x = -4.78 + i * 0.316,
        r = muscleY(x) * 1.45;
      if (i % 3 === 0)
        tube(
          Array.from({ length: 32 }, (_, j) => [x, r * cos((j * 2 * pi) / 31), r * sin((j * 2 * pi) / 31)]),
          0.028,
          bone,
          '',
          true,
        );
    }
  }
  const skeleton = finish();
  egg([-3.42, 0.195, 0], [0.422, 0.313, 0.37], 0xffbc80);
  egg([0.482, -0.126, 0.094], [1.151, 0.336 * scale, 0.468], 0xf1aa6d, [0, 0, 0.184]);
  egg([-0.381, -0.213, 0.32], [0.683, 0.234, 0.326], 0x922b48);
  for (const d of [-1, 1]) {
    if (s === 0 || bird) egg([-1.13, 0.184, 0.365 * d], [1.07, 0.3 * scale, 0.245], 0xd083a4);
    if (s === 1)
      for (let j = 0; j < 5; j++) egg([-2.67 + j * 0.175, 0.045, 0.57 * d], [0.063, 0.529, 0.107], 0xb8364b);
    if (s === 3)
      tube(
        [
          [2.776, 0.53, 0.378 * d],
          [1.252, 0.799, 0.563 * d],
          [-1.846, 0.694, 0.486 * d],
          [-3.45, 0.239, 0],
        ],
        0.121,
        fire,
      );
    if (s < 3) {
      for (let k = 0; k < 2; k++) {
        const y = k ? 0.1 * scale : 0.32 * scale;
        tube(
          [
            [-1.746, -0.225, 0],
            [-1.918, 0.18, d * 0.077],
            [-1.06, y, d * 0.156],
            [0.748, y, d * 0.132],
            [3.024, 0.108, 0.0],
          ],
          0.052,
          k ? vein : fire,
          '',
          true,
        );
        for (let i = 0; i < 8; i++) {
          const x = -1.028 + i * 0.337;
          tube(
            [
              [x, y, d * 0.132],
              [x + 0.13, -0.04, d * 0.448],
              [x + 0.187, -0.352, d * 0.381],
            ],
            0.017,
            k ? vein : fire,
            '',
            true,
          );
        }
      }
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = 0.817 + i * 0.194,
      r = 0.27 - (fish ? 0.013 : 0) * i;
    tube(
      [
        [x, 0.13, 0],
        [x, -0.247, r],
        [x + 0.1, -0.416, 0],
        [x + 0.147, -0.187, -r],
        [x + 0.194, 0.133, 0],
      ],
      0.095,
      0xe38967,
    );
  }
  if (s !== 4) {
    if (!bug) {
      egg([-1.645, -0.18, 0.336], [0.272, 0.339, 0.24], 0xfa2347, [0, 0, 0.367], 'heart', 1, false, 28);
      egg([-1.776, -0.097, 0.315], [0.245, 0.235, 0.227], 0xef315c, [], 'heart');
      egg([-1.67, -0.153, 0.316], [0.454, 0.49, 0.43], 0xff313a, [], 'ghost', 0.17);
    } else
      for (let i = 0; i < 7; i++) egg([0.648 + i * 0.473, 0.66, 0], [0.291, 0.15, 0.138], fire, [], 'heart');
  }
  const organs = finish();
  const ny = s > 2 ? -0.422 : 0.3;
  egg([-3.61, 0.298, 0], [0.419, 0.363, 0.41], 0xffcc70, [], '', 1, true);
  tube(
    [
      [-4, 0.28, 0],
      [-3.01, 0.217, 0],
      [-2.671, ny, 0],
      [0.3, ny, 0],
      [3.65, ny * 0.54, 0],
    ],
    0.065,
    nerve,
    '',
    true,
  );
  for (let i = 0; i < 22; i++) {
    const x = -3.58 + i * 0.336,
      h = muscleY(x);
    if (s > 2 && i % 5 === 1) egg([x, ny, 0], [0.22, 0.148, 0.167], 0xffce72, [], '', 1, true);
    for (const d of [-1, 1]) {
      tube(
        [
          [x, ny, 0],
          [x + 0.222, 0.043, h * 0.567 * d],
          [x + 0.429, -h * 0.647, h * 0.649 * d],
        ],
        0.019,
        nerve,
        '',
        true,
      );
      for (let j = 0; j < 3; j++)
        tube(
          [
            [x + 0.25, 0.031, h * 0.566 * d],
            [x + 0.455 + j * 0.074, 0.054 + j * 0.09, h * 0.875 * d],
            [x + 0.629, 0.154 + j * 0.119, h * 0.862 * d],
          ],
          0.008,
          nerve,
          '',
          true,
        );
    }
  }
  const nerves = finish();
  return [muscle, skeleton, organs, nerves];
}
// Object lengths are expressed in metres for the scale arena.
export const references = [
  ['Diver', 1.8],
  ['School bus', 11],
  ['T. rex', 12],
  ['Sequoia', 85],
];
export function reference(i) {
  const m = studio(5, { value: 0 }, { value: 0 }),
    { egg, tube, add } = m,
    dark = 0x132738,
    accent = 0xffbc43;
  const box = (x, y, z, a, b, c, col) => add(new T.BoxGeometry(a, b, c).translate(x, y, z), col);
  if (i === 0) {
    egg([-3.67, 0, 0], [0.59, 0.604, 0.518], dark);
    egg([-3.91, 0.019, 0.334], [0.392, 0.268, 0.236], 0x6cddeb);
    egg([-1.46, -0.062, 0], [1.877, 0.685, 0.645], dark);
    egg([-1.55, 0.739, 0], [1.414, 0.425, 0.472], accent);
    for (const d of [-1, 1]) {
      tube(
        [
          [-2.664, 0.048, 0.57 * d],
          [-1.684, -0.795, 0.712 * d],
          [-2.99, -0.81, 0.412 * d],
        ],
        0.204,
        0x23374a,
      );
      const y = d * 0.502;
      tube(
        [
          [0, 0, 0.261 * d],
          [1.93, y, 0.285 * d],
          [3.43, y + 0.16, 0.321 * d],
        ],
        0.306,
        dark,
      );
      egg([4.141, y + 0.3, d * 0.31], [0.86, 0.09, 0.4], accent, [0, 0, 0.24]);
    }
  } else if (i === 1) {
    box(0, 0, 0, 10, 1.45, 2.31, accent);
    box(0.514, 1, 0, 8.972, 1.411, 2.293, accent);
    for (let d of [-1, 1]) {
      for (let j = 0; j < 10; j++) box(-3.503 + j * 0.885, 1.01, d * 1.162, 0.783, 0.886, 0.04, 0x23516a);
      for (let j = 0; j < 2; j++) box(0, j * 0.496 - 0.316, d * 1.16, 10, 0.083, 0.05, dark);
      for (let k of [-3.46, 3.56]) {
        egg([k, -0.663, d * 1.084], [0.575, 0.575, 0.201], dark);
        egg([k, -0.663, d * 1.264], [0.267, 0.267, 0.073], 0xbccccb);
      }
    }
    box(-3.985, 1, 0, 0.076, 1, 2.18, dark);
  } else {
    const brown = 0x967455;
    add(
      loft([
        [-4.982, 0.013, 0.01, 1.14],
        [-4.79, 0.427, 0.284, 1.18],
        [-3.989, 0.546, 0.507, 1.25],
        [-3.161, 0.368, 0.324, 1.089],
        [-2.18, 0.644, 0.607, 0.484],
        [-0.658, 0.829, 0.766, 0.144],
        [0.661, 0.65, 0.655, 0.112],
        [2.21, 0.426, 0.422, -0.038],
        [4.98, 0.001, 0.001, -0.153],
      ]),
      brown,
    );
    for (const d of [-1, 1]) {
      egg([-4.01, 1.386, d * 0.495], [0.064, 0.061, 0.042], dark);
      egg([-0.461, -0.468, d * 0.6], [0.58, 0.96, 0.474], brown, [0, 0, -0.461]);
      tube(
        [
          [-0.846, -0.931, d * 0.615],
          [-0.316, -1.79, d * 0.612],
          [-0.62, -2.32, d * 0.62],
        ],
        0.213,
        brown,
      );
      egg([-0.96, -2.34, d * 0.612], [0.576, 0.134, 0.235], brown);
      tube(
        [
          [-2.26, 0.246, d * 0.44],
          [-2.16, -0.33, d * 0.643],
          [-2.572, -0.274, d * 0.712],
        ],
        0.108,
        brown,
      );
    }
    tube(
      [
        [-4.968, 1.049, 0.122],
        [-4.675, 1.022, 0.391],
        [-4.063, 1.018, 0.476],
      ],
      0.021,
      dark,
    );
  }
  const group = m.finish();
  const bounds = new T.Box3().setFromObject(group, true);
  group.children.forEach((c: T.Mesh) => {
    c.geometry.translate(-(bounds.max.x + bounds.min.x) / 2, 0, 0);
    c.geometry.scale(10 / (bounds.max.x - bounds.min.x), 1, 1);
  });
  return group;
}
export function animal(i) {
  const clock = { value: 0 },
    pulse = { value: 0 },
    m = studio(i, clock, pulse);
  const g = new T.Group(),
    body = i < 2 ? cetacean(m, i === 1) : i === 2 ? falcon(m) : i === 3 ? insect(m) : tardigrade(m);
  const skin = m.finish();
  // A translucent copy of the full silhouette keeps the internal systems in context.
  for (const mesh of skin.children as T.Mesh[]) m.add(mesh.geometry.clone(), 0x4c9eca, 'ghost', 0.134);
  const shell = m.finish();
  const layers = [skin, ...systems(m, i, body)];
  g.add(...layers, shell);
  const bounds = new T.Box3().setFromObject(skin, true);
  const length = bounds.max.x - bounds.min.x;
  const offset = (-(bounds.max.x + bounds.min.x) * 5) / length;
  const root = new T.Group();
  g.position.x = offset;
  root.add(g);
  g.scale.setScalar(10 / length);
  const heart = new T.PointLight(0xff183c, 0, 2.68, 1.81);
  heart.position.set(i === 3 ? 2 : -1.77, i === 3 ? 0.68 : -0.19, 0.61);
  g.add(heart);
  let last = -1;
  function update(st, beat) {
    clock.value = st.motion;
    pulse.value = beat;
    heart.intensity = i === 4 ? 0 : Math.max(0, 1 - Math.abs(st.layer - 3)) * (1.4 + beat * 7);
    g.position.y = sin(st.motion * (i === 3 ? 2 : 0.69)) * 0.151 * (st.compare === null ? 1 : 0);
    g.rotation.z = st.compare === null ? sin(st.motion * 0.8) * 0.034 - 0.024 : 0;
    if (last === st.layer) return;
    last = st.layer;
    shell.visible = last > 0.14;
    layers.forEach((group, j) => {
      const a = clamp(1 - Math.abs(st.layer - j));
      group.visible = a > 0.005;
      if (group.visible)
        for (const child of group.children) {
          const mat = child.material;
          mat.opacity = mat.userData.alpha * a;
          const trans = mat.opacity < 0.993;
          if (mat.transparent !== trans) {
            mat.transparent = trans;
            mat.depthWrite = !trans;
            mat.needsUpdate = true;
          }
        }
    });
  }
  function project(pos, camera) {
    const p = v(...pos);
    if (i === 0) p.y += Math.sin(clock.value * 1.85 - p.x * 0.72) * 1.22 * clamp((p.x + 2.4) / 7.2) ** 2;
    if (i === 1) p.z += Math.sin(clock.value * 3 - p.x * 0.74) * (0.16 + 1.1 * clamp((p.x + 2) / 6.6) ** 2);
    return p.applyMatrix4(g.matrixWorld).project(camera);
  }
  return { root, update, project };
}
export function discard(o) {
  if (!o) return;
  o.removeFromParent();
  o.traverse((obj) => {
    obj.geometry?.dispose();
    obj.material?.dispose();
  });
}
