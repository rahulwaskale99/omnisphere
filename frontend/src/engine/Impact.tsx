import * as T from 'three';
import { Stars, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { seeded } from './CosmicToCellularCamera';

// One replay clock drives the streak, shock front, ejecta and atmospheric haze.
const noise = `
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n(vec3 p){vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),u.x),u.y),u.z);}
float fb(vec3 p){return .54*n(p)+.27*n(p*2.17)+.14*n(p*4.35)+.07*n(p*9.1);}
`;
const vertex = `varying vec3 P,N,E;varying vec2 U;
void main(){P=position;N=normalMatrix*normal;U=uv;vec4 p=modelViewMatrix*vec4(position,1.);E=-p.xyz;gl_Position=projectionMatrix*p;}`;
const globe = `uniform sampler2D land,cloud,night;uniform float t;
varying vec3 P,N,E;varying vec2 U;
${noise}
void main(){
 vec3 p=normalize(P);float view=max(.0,dot(normalize(N),normalize(E)));
 float sun=smoothstep(-.44,.55,dot(p,normalize(vec3(-.9,.7,.26))));
 vec2 uv=U+vec2(.11,0.);
 vec3 base=pow(texture2D(land,uv).rgb,vec3(2.2));
 float clouds=texture2D(cloud,uv+vec2(.001*t,0.)).r;
 vec3 c=mix(base,vec3(1.),clouds*.86)*(.025+sun*1.36)+texture2D(night,uv).rgb*(1.-sun)*.53;
 c+=vec3(.085,.41,1.)*pow(1.-view,3.4)*(.22+sun);
 if(t>0.){
 float a=acos(clamp(p.z,-1.,1.));
 float d=a+.039*(n(p*32.)-.5);
 float wave=.79*sqrt(t);
 float soot=smoothstep(.0,.6,t)*(1.-smoothstep(.62*wave,wave,d));
 float grit=fb(p*14.+t*.17);
 c=mix(c,vec3(.057,.043,.04)*grit,.89*soot*smoothstep(.26,.63,grit));
 c+=vec3(.92,.68,.48)*exp(-abs(a-wave)*42.)*exp(-.34*t);
 c+=vec3(1.,.28,.029)*(exp(-d*8.)*8.*exp(-t*.66)+10.*exp(-t*5.-a*2.));
 c+=vec3(1.,.105,.002)*smoothstep(.58,.77,grit)*exp(-a*5.)*3.;
 }
 gl_FragColor=vec4(c,1.);
}`;
const plume = `uniform float t;varying vec2 U;
${noise}
void main(){
 vec2 xy=U*2.-1.;float r=length(xy);
 if(r>1.||t<=0.)discard;
 float life=exp(-.37*t);
 vec4 acc=vec4(0.);
 float z=sqrt(1.-r*r);
 for(int i=0;i<18;i++){
 vec3 q=vec3(xy,z*(1.-float(i)/9.));
 float f=fb(q*3.7+vec3(.31*t,-.48*t,t*.2));
 float dens=clamp(.42-length(q)+.88*f,0.,1.)*.51;
 float hot=clamp((1.21-length(q)+f*.89)*life,0.,1.4);
 vec3 flame=vec3(5.2*hot*hot,1.8*pow(hot,4.),.61*pow(hot,7.));
 vec3 ash=vec3(.22,.143,.11)*f*(.85+q.y);
 acc+=vec4(ash+flame,1.)*dens*(1.-acc.a);
 }
 gl_FragColor=vec4(acc.rgb/max(acc.a,.001),acc.a*(1.-smoothstep(6.,10.,t)));
}`;
export function Impact({ seconds }: { seconds: number }) {
  const [land, cloud, night] = useTexture(['./assets/day.jpg', './assets/clouds.jpg', './assets/night.jpg']);
  const u = useMemo(
    () => ({ land: { value: land }, cloud: { value: cloud }, night: { value: night }, t: { value: -5 } }),
    [land, cloud, night],
  );
  const system = useRef<T.Group>(null);
  const fire = useRef<T.Mesh>(null);
  const t = seconds - 5;
  const direction = new T.Vector3(-0.74, 0.25, 0.45).normalize();
  const hit = new T.Vector3(0, 0, 2.69);
  const rock = hit.clone().addScaledVector(direction, Math.max(0, -t) * 0.79);
  useFrame(({ camera }) => {
    u.t.value = t;
    system.current?.traverse((m: any) => {
      const clock = m.material?.uniforms?.t;
      if (clock) clock.value = t;
    });
    if (fire.current) fire.current.lookAt(camera.position);
  });
  const debris = useMemo(() => {
    const rng = seeded(594),
      positions = [],
      speeds = [];
    for (let i = 0; i < 2400; i++) {
      const a = rng() * Math.PI * 2,
        v = 0.14 + rng() ** 2 * 1.24;
      positions.push(0, 0, 0);
      speeds.push(v * Math.cos(a), v * Math.sin(a), rng() * 0.94 + 0.08);
    }
    return { pos: new Float32Array(positions), vel: new Float32Array(speeds) };
  }, []);
  const geo = useMemo(() => {
    const g = new T.IcosahedronGeometry(0.178, 12),
      a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(a, i);
      v.multiplyScalar(1 + 0.24 * Math.sin(34 * v.x) * Math.cos(v.y * 27) + 0.06 * Math.cos(143 * v.z));
      a.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const radius = 0.21 + 1.73 * Math.sqrt(Math.max(t, 0));
  return (
    <>
      <color attach="background" args={['#01040b']} />
      <Stars radius={60} depth={30} count={4300} factor={1.62} fade />
      <directionalLight position={[-4, 6, 3]} intensity={2.1} />
      <group ref={system} position={[0.47, 0.23, 0]} rotation={[-0.45, -0.62, 0.13]}>
        <mesh>
          <sphereGeometry args={[2.69, 144, 96]} />
          <shaderMaterial uniforms={u} vertexShader={vertex} fragmentShader={globe} />
        </mesh>
        <mesh>
          <sphereGeometry args={[2.806, 96, 64]} />
          <shaderMaterial
            side={T.BackSide}
            depthWrite={false}
            transparent
            blending={T.AdditiveBlending}
            vertexShader={vertex}
            fragmentShader={
              'varying vec3 N,E;void main(){float a=abs(dot(normalize(N),normalize(E)));gl_FragColor=vec4(.11,.44,1.,.68*smoothstep(.01,.29,a));}'
            }
          />
        </mesh>
        {t < 0 && (
          <group position={rock}>
            <mesh geometry={geo} rotation={[t, t * 1.7, 0.3]}>
              <meshStandardMaterial
                color="#75604b"
                flatShading
                emissive="#ee4207"
                emissiveIntensity={0.23 + Math.exp(t * 1.5)}
              />
            </mesh>
            <group quaternion={new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction)}>
              <points frustumCulled={false}>
                <bufferGeometry>
                  <bufferAttribute attach="attributes-position" args={[debris.vel, 3]} />
                </bufferGeometry>
                <shaderMaterial
                  uniforms={u}
                  transparent
                  depthWrite={false}
                  blending={T.AdditiveBlending}
                  vertexShader={
                    'uniform float t; varying float intensity;void main(){float f=fract(position.z+t*.82);float w=.135+.164*f;vec2 spiral=position.xy*w+vec2(sin(15.*f-4.*t),cos(12.*f+3.*t))*f*.052;vec3 q=vec3(spiral.x,2.16*f,spiral.y);vec4 eye=modelViewMatrix*vec4(q,1.);intensity=pow(1.-f,2.)*(.14+.86*smoothstep(.0,.14,f));gl_PointSize=(5.+fract(position.x*45.)*17.)*(8./-eye.z);gl_Position=projectionMatrix*eye;}'
                  }
                  fragmentShader={
                    'varying float intensity;void main(){float d=length(gl_PointCoord-.5);float glow=exp(-d*d*25.);gl_FragColor=vec4(1.6,.24+.41*intensity,.064,.132*glow*intensity);}'
                  }
                />
              </points>
            </group>
          </group>
        )}
        <mesh ref={fire} visible={t > 0} position={[0, 0, 2.82 + 0.13 * Math.max(t, 0)]} scale={radius}>
          <planeGeometry />
          <shaderMaterial
            uniforms={u}
            vertexShader={vertex}
            fragmentShader={plume}
            transparent
            depthWrite={false}
          />
        </mesh>
        <points position={hit} frustumCulled={false} visible={t > 0}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[debris.pos, 3]} />
            <bufferAttribute attach="attributes-velocity" args={[debris.vel, 3]} />
          </bufferGeometry>
          <shaderMaterial
            uniforms={u}
            transparent
            depthWrite={false}
            blending={T.AdditiveBlending}
            vertexShader={`attribute vec3 velocity;uniform float t;varying float heat;void main(){
 vec3 p=velocity*t;p.z-=.205*t*t;heat=exp(-t*.58)*velocity.z;
 vec4 e=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(24.*heat/-e.z,1.,6.);gl_Position=projectionMatrix*e;}`}
            fragmentShader={
              'varying float heat;void main(){gl_FragColor=vec4(3.,.74,.1,heat*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}'
            }
          />
        </points>
      </group>
    </>
  );
}
