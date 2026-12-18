import * as T from 'three';
import { species, clamp } from '../data.js';
const pi = Math.PI,
  rad = pi / 180,
  lerp = T.MathUtils.lerp;
export function seeded(seed = 307) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function starTexture() {
  const c = document.createElement('canvas'),
    w = (c.width = 2048),
    h = (c.height = 1152),
    g = c.getContext('2d'),
    rng = seeded();
  g.fillStyle = '#020711';
  g.fillRect(0, 0, w, h);
  function spot(x, y, r, color) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'transparent');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalCompositeOperation = 'lighter';
  spot(0.77 * w, 0.33 * h, 900, '#002444');
  spot(0.09 * w, 0.86 * h, 600, '#001521');
  for (let i = 0; i < 380; i++) {
    const x = w * rng(),
      y = 0.87 * h - x * 0.34 + (rng() + rng() - 1) * 350;
    spot(x, y, 30 + rng() * 230, rng() > 0.46 ? '#10366712' : '#3d528611');
  }
  for (let i = 0; i < 7900; i++) {
    const x = rng() * w,
      y = i < 5300 ? rng() * h : 0.87 * h - x * 0.34 + (rng() + rng() - 1) * 300;
    const sz = 0.32 + rng() ** 5 * 1.1,
      alpha = rng();
    if (i % 117 === 0) spot(x, y, 10, '#509def7d');
    g.fillStyle = 'rgba(180,219,255,' + alpha * 0.82 + ')';
    g.beginPath();
    g.arc(x, y, sz, 0, pi * 2);
    g.fill();
  }
  const tex = new T.CanvasTexture(c);
  return tex;
}
const noise = `
float hash(vec2 p) {vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){return .54*noise(p)+.28*noise(p*2.27)+.13*noise(p*4.8)+.05*noise(p*10.4);}
`;
function atmosphere(scene, uniforms) {
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `
 uniform sampler2D stars,clouds; uniform float transition;
 uniform vec2 pivot,sz;
 uniform float radius,time,habitat,depth,vision;
 varying vec2 v;
 ${noise}
 void main(){
 vec2 p=(v-pivot)*sz/radius;
 float t=time*.32;
 vec3 col;
 if(habitat<-.5){
 float r=length(p);
 float rim=abs(r-1.);
 float edge=max(0.,dot(p,vec2(-.55,.8)));
 col=texture2D(stars,vec2((v.x-.5)*min(.97,sz.x/sz.y*.5625)+.5+.012*sin(time*.019),v.y)).rgb;
 col+=vec3(.01,.135,.32)*exp(-rim*3.)+vec3(.1,.52,.95)*exp(-rim*24.)*(edge+.18);
 col+=vec3(.53,.87,1.)*exp(-rim*72.)*(edge+.2);
 vec2 light=p-vec2(-.66,.755);
 float sun=length(light);
 col+=vec3(.53,.8,1.)*(.034/(sun+.009)+exp(-abs(light.y)*145.-abs(light.x)*3.3)*.56);
 }else{
 vec2 uv=v; float y=uv.y;
 float a=(uv.x-.54)*1.8;
 float ray=a/(1.3-y);
 if(habitat<1.5){
 float u=fbm(vec2(ray*14.+t,1.5-t*.22));
 float v2=fbm(vec2(ray*47.-t*.6,t*.5));
 float rays=(.5*u*u+v2*v2*.24)*smoothstep(.05,1.,y);
 vec2 surface=vec2(a/(1.06-y),2./(1.08-y));
 float ripples=fbm(surface*3.+vec2(t*.5,t*.41))+fbm(surface*10.-vec2(t*.76,t*.29))*.33;
 float foam=smoothstep(.66,.91,ripples)*pow(y,13.);
 float beam=pow(y,2.)*exp(-a*a*1.75);
 col=mix(vec3(.004,.027,.074),vec3(.02,.28,.44),pow(y,1.5));
 col+=(rays*.87+beam*.47)*vec3(.04,.63,.67)+vec3(.75,1.,1.)*(foam*.74+beam*beam*.48);
 col*=1.-depth*.72;
 col+=vec3(.008,.038,.065)*sin(uv.x*4.);
 if(vision>.5)col*=vec3(.48,.54,.9);
 }else if(habitat<2.5){
 float n=fbm(vec2(uv.x*4.-time*.03,y*7.));
 col=mix(vec3(.88,.64,.47),vec3(.12,.36,.61),smoothstep(.12,1.,y));
 col+=vec3(1.,.9,.75)*smoothstep(.51,.78,n)*.47;
 for(int i=0;i<4;i++){
 float k=float(i);float h=.24-.077*k+(.36-.033*k)*fbm(vec2(uv.x*5.+time*(.008+.006*k),k*53.));
 col=mix(col,mix(vec3(.37,.52,.65),vec3(.012,.062,.129),k*.32),1.-smoothstep(h-.003,h,y));
 }
 }else{
 float bg=fbm(vec2(uv.x*4.,y*3.)+t*.045);
 vec3 c1=habitat>3.5?vec3(.22,.6,.5):vec3(.57,.67,.23);
 col=mix(vec3(.007,.06,.095),c1,(bg*bg+.18)*(.6+y*.7));
 col+=vec3(.85,.83,.45)*pow(y,4.)*bg;
 for(int i=0;i<15;i++){
 float z=float(i);
 vec2 q=uv-vec2(hash(vec2(z,33.)),hash(vec2(z,5.)))+.02*sin(t+z);
 q.x*=sz.x/sz.y;
 col+=vec3(.33,.37,.2)*.23*(1.-smoothstep(.02,.04+hash(vec2(z,44.))*.1,length(q)));
 }
 if(vision>.5)col=vec3(col.b*.61,col.r*.37,col.g*.83);
 }
 col*=1.-.56*smoothstep(.28,.76,length(uv-.5));
 }
 if(transition>0.){
 vec2 dir=(gl_FragCoord.xy/sz-.5)*vec2(sz.x/sz.y,1.);
 float distance=length(dir);
 vec3 sky=vec3(.52,.82,.95);
 float veil=0.;
 for(int i=0;i<4;i++){
 float n=float(i);
 float d=fract(float(i)*.25+time*.9);
 vec2 uv=dir*(1.-d)*.41+vec2(.27+n*.11,.38+n*.045);
 float cloud=texture2D(clouds,uv).r;
 veil+=smoothstep(.19,.75,cloud)*d*(1.-d)*1.84;
 }
 col=mix(col,sky+vec3(.35*veil),clamp(transition*(.44+veil+distance),0.,1.));
 }
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  bg.renderOrder = -100;
  bg.frustumCulled = false;
  scene.add(bg);
}
function planet(uniforms) {
  const load = new T.TextureLoader();
  for (const k of ['day', 'night', 'clouds']) {
    const t = load.load('./assets/' + k + '.jpg');
    t.wrapS = T.RepeatWrapping;
    t.anisotropy = 4;
    uniforms[k] = { value: t };
  }
  const globe = new T.Mesh(
    new T.SphereGeometry(1, 160, 104),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 v;varying vec3 n,view;
 void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);view=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform sampler2D day,night,clouds;uniform float transition;uniform vec2 sz;uniform vec3 sun;uniform float time;
 varying vec2 v; varying vec3 n,view;
 void main(){
 vec3 N=normalize(n),V=normalize(view);
 float light=dot(N,sun);
 float exposure=smoothstep(-.18,.24,light);
 vec3 map=texture2D(day,v).rgb;
 float sea=smoothstep(.035,.19,map.b-map.r);
 vec3 ocean=vec3(.009,.118,.239)+map*vec3(.18,.48,.87);
 vec3 terrain=mix(map*vec3(.8,.96,.92),ocean,sea);
 vec2 p=v+vec2(time*.00041,0.);
 float c=texture2D(clouds,p).r;
 float shadow=texture2D(clouds,p+vec2(-.0013,.001)).r;
 float shine=pow(max(dot(N,normalize(sun+V)),0.),54.);
 terrain+=vec3(.49,.78,.96)*shine*sea*.69;
 terrain*=1.-.46*shadow;
 terrain=mix(terrain,vec3(.98,1.,1.),smoothstep(.03,1.,c)*.93);
 vec3 lit=terrain*(.36+.81*sqrt(max(0.,light)))+vec3(.008,.034,.06);
 vec3 dark=vec3(.002,.013,.04)+terrain*.089+texture2D(night,v).rgb*vec3(1.55,1.08,.58)*(1.-c*.6);
 vec3 col=mix(dark,lit,exposure);
 float rim=1.-max(0.,dot(N,V));
 col+=vec3(.02,.26,.61)*pow(rim,2.25)*(.38+exposure)+vec3(.3,.74,1.)*pow(rim,7.)*(.26+exposure);
 if(transition>0.){
 vec2 dir=(gl_FragCoord.xy/sz-.5)*vec2(sz.x/sz.y,1.);
 float distance=length(dir);
 vec3 sky=vec3(.52,.82,.95);
 float veil=0.;
 for(int i=0;i<4;i++){
 float n=float(i);
 float d=fract(float(i)*.25+time*.9);
 vec2 uv=dir*(1.-d)*.41+vec2(.27+n*.11,.38+n*.045);
 float cloud=texture2D(clouds,uv).r;
 veil+=smoothstep(.19,.75,cloud)*d*(1.-d)*1.84;
 }
 col=mix(col,sky+vec3(.35*veil),clamp(transition*(.44+veil+distance),0.,1.));
 }
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  return globe;
}
function point(lat, lon) {
  const x = lon * rad,
    y = lat * rad;
  return new T.Vector3(Math.cos(y) * Math.cos(x), Math.sin(y), -Math.cos(y) * Math.sin(x));
}
function dust(scene) {
  const rng = seeded(22),
    positions = [];
  for (let i = 0; i < 1050; i++) positions.push((rng() - 0.5) * 22, (rng() - 0.5) * 14, (rng() - 0.5) * 15);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  const obj = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { clock: { value: 0 } },
      vertexShader: `uniform float clock; varying float alpha;void main(){
 vec3 p=position;p.y=mod(p.y+clock*(.06+fract(p.x)*.23)+7.,14.)-7.;
 p.x+=sin(p.y+clock*.43)*.28;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;gl_PointSize=clamp((18.+18.*fract(p.z))/-mv.z,1.,13.);
 alpha=.15+.28*fract(p.x);}`,
      fragmentShader: `varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.75,1.,1.,(1.-smoothstep(.08,.49,d))*alpha);}`,
    }),
  );
  scene.add(obj);
  return obj;
}
export function makeWorld(canvas, pins) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.015, 200);
  const uniforms = {
    transition: { value: 0 },
    pivot: { value: new T.Vector2() },
    sz: { value: new T.Vector2() },
    radius: { value: 1 },
    stars: { value: starTexture() },
    time: { value: 0 },
    habitat: { value: -1 },
    sun: { value: new T.Vector3() },
    depth: { value: 0 },
    vision: { value: 0 },
  };
  atmosphere(scene, uniforms);
  const earth = planet(uniforms);
  scene.add(earth);
  const particles = dust(scene);
  const stage = new T.Group();
  scene.add(stage);
  const sky = new T.HemisphereLight(0xb2e9ff, 0x305c91, 1.65);
  scene.add(sky);
  const key = new T.DirectionalLight(0xe1f9ff, 2.75);
  key.position.set(-4, 8, 4);
  scene.add(key);
  const rim = new T.DirectionalLight(0x75ddff, 4);
  rim.position.set(1, 3, -4);
  scene.add(rim);
  const fill = new T.DirectionalLight(0xe8fcff, 0.65);
  fill.position.set(3, -3, 4);
  scene.add(fill);
  const markers = species.map((s) => point(s.coords[0], s.coords[1]));
  let w = 1,
    h = 1,
    dpr = 1,
    lon = -12,
    lat = 20,
    goalX = lon,
    goalY = lat,
    free = false,
    time = 0;
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio, 1.8, Math.sqrt(2350000 / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  };
  resize();
  new ResizeObserver(resize).observe(canvas);
  const fit = (x, y, z) => {
    camera.setViewOffset(w, h, w * 0.5 - x, h * 0.5 - y, w, h);
    camera.position.z = z;
    camera.updateMatrixWorld();
  };
  function draw(st, dt) {
    const mobile = w <= 740,
      focus = species[st.i],
      dive = st.dive;
    const isLab = st.lab;
    earth.visible = !isLab;
    stage.visible = isLab;
    particles.visible = isLab;
    time += st.freeze ? 0 : dt;
    uniforms.transition.value = st.cloud || 0;
    uniforms.time.value = time;
    uniforms.habitat.value = isLab ? st.i : -1;
    uniforms.depth.value = clamp(st.e.depth / 600);
    uniforms.vision.value = st.sense ? 1 : 0;
    uniforms.sz.value.set(w * dpr, h * dpr);
    const f = (h * 0.5) / Math.tan(camera.fov * rad * 0.5);
    if (!isLab) {
      if (!free) {
        goalX = focus.coords[1] + (mobile ? 4 : 20) + 3 * Math.sin(time * 0.135);
        goalY = focus.coords[0] * 0.62;
      }
      const rate = 1 - Math.exp(-dt * (dive ? 11 : 4.8));
      lon += (((((goalX - lon) % 360) + 540) % 360) - 180) * rate;
      lat += (goalY - lat) * rate;
      earth.rotation.set(
        lerp(lat, focus.coords[0], dive) * rad,
        -pi / 2 - lerp(lon, focus.coords[1] + 360 * Math.round((lon - focus.coords[1]) / 360), dive) * rad,
        0,
        'XYZ',
      );
      const clock = new Date(),
        annual = (+clock - Date.UTC(clock.getUTCFullYear(), 0, 1)) / 86400000;
      const sun = uniforms.sun.value;
      if (st.solar) {
        sun
          .copy(point(23.44 * Math.sin(((annual - 80) * pi) / 182.625), 180 - (annual % 1) * 360))
          .applyQuaternion(earth.quaternion);
      } else sun.set(-0.77, 0.6, 0.33 + 0.07 * Math.sin(time * 0.11)).normalize();
      let cx = lerp(w * (mobile ? 0.5 : 0.661), w * 0.5, dive),
        cy = lerp(mobile ? h * 0.305 : h * 0.435, h * 0.5, dive);
      let R = mobile ? Math.min(0.436 * w, h * 0.203) : Math.min(w * 0.286, h * 0.345);
      R *= 1 + dive * dive * 10;
      uniforms.pivot.value.set(cx / w, 1 - cy / h);
      uniforms.radius.value = R * dpr;
      const z = Math.max(1.018, Math.sqrt(1 + (f / R) ** 2));
      fit(cx, cy, z);
      const shown = [];
      for (const i of [st.i, ...species.map((_, j) => j).filter((j) => j !== st.i)]) {
        const n = markers[i].clone().applyQuaternion(earth.quaternion),
          el = pins[i];
        const v = n.clone().project(camera),
          x = (v.x + 1) * w * 0.5,
          y = (1 - v.y) * h * 0.5;
        const hide =
          n.z < 1 / z ||
          shown.some((a) => Math.hypot(x - a.x, y - a.y) < (mobile ? 26 : 35)) ||
          dive > 0.03 ||
          st.hidden?.has(i);
        if (!hide) shown.push({ x, y });
        el.hidden = hide;
        if (!hide) {
          el.style.left = x + 'px';
          el.style.top = y + 'px';
          el.classList.toggle('flip', x > w * 0.79);
        }
      }
    } else {
      const progress = 1 - dive;
      const zoom = st.zoom * (st.sense && st.i === 2 ? 1.75 : 1);
      const framed = st.compare !== null;
      const size =
        Math.min(
          w * (mobile ? 0.87 : w <= 1050 ? 0.69 : Math.min(0.656, 1 - 498 / w)),
          h * (st.i === 2 ? 0.56 : st.i === 3 ? 0.88 : 1.48),
        ) * (framed ? 0.91 : 1);
      const depth = (10 * f) / (size * zoom) + 0.55;
      fit(w * 0.5, h * (mobile ? 0.435 : 0.486), Math.max(2.6, depth * (1 - 0.54 * progress)));
      particles.material.uniforms.clock.value = time;
      stage.rotation.set(st.pitch, st.yaw, 0, 'YXZ');
      key.color.set(st.i < 2 ? 0xbceaff : 0xfff2d9);
      rim.color.set(st.i < 2 ? 0x78deff : 0xffedb0);
      sky.intensity = st.layer > 0.4 ? 1.25 : 1.58;
    }
    renderer.render(scene, camera);
  }
  return {
    stage,
    scene,
    renderer,
    draw,
    pan(dx, dy) {
      if (!free) {
        free = true;
        goalX = lon;
        goalY = lat;
      }
      goalX -= (dx * 130) / w;
      goalY = clamp(goalY + (dy * 105) / h, -78, 78);
    },
    focus() {
      free = false;
    },
    camera,
  };
}
