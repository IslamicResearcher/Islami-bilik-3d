// Səma: sübhdən gecəyə və yenidən günəşin doğmasına qədər. Aypara, ulduzlar, su və uzaq təpələr.
import * as THREE from 'three';
import { KUY, clamp, col, crescentShape, extrude, halo, lerp, mulberry } from './kit';

interface Key { top: string; mid: string; hor: string; sun: string; si: number; hi: number; dir: [number, number, number]; st: number; env: number; moon: number; deep: string }
// 0 sübh, 1 səhər, 2 günorta, 3 axşamüstü, 4 gecə, 5 günəş doğur
const KEYS: Key[] = [
  { top: '#13286b', mid: '#6f6bab', hor: '#ffc39a', sun: '#ffc08a', si: 1.9, hi: 1.15, dir: [0.75, 0.3, 0.62], st: 0.75, env: 0.55, moon: 1, deep: '#12305e' },
  { top: '#2a62b4', mid: '#8dbbe0', hor: '#ffe6c4', sun: '#ffe2b8', si: 3.1, hi: 1.3, dir: [0.6, 0.55, 0.65], st: 0, env: 0.8, moon: 0.12, deep: '#0f5f74' },
  { top: '#1f62b8', mid: '#7fbbe6', hor: '#e9f0ea', sun: '#fff2d9', si: 3.5, hi: 1.4, dir: [0.35, 0.85, 0.5], st: 0, env: 0.9, moon: 0, deep: '#0d6b7a' },
  { top: '#33408f', mid: '#d98b7c', hor: '#ffcf86', sun: '#ffb066', si: 3.2, hi: 1.0, dir: [-0.7, 0.34, 0.6], st: 0.05, env: 0.7, moon: 0.1, deep: '#23406e' },
  { top: '#050b24', mid: '#0f2154', hor: '#34508f', sun: '#a9c2ff', si: 0.95, hi: 0.75, dir: [0.45, 0.6, 0.55], st: 1, env: 0.3, moon: 1, deep: '#071a3d' },
  { top: '#35599f', mid: '#d99fae', hor: '#ffd2a0', sun: '#ffd18c', si: 3.0, hi: 1.25, dir: [0.7, 0.4, 0.5], st: 0, env: 0.8, moon: 0.1, deep: '#1b5276' },
];

export function makeSky(scene: THREE.Scene, mobile: boolean) {
  const U = { uTop: { value: col('#000') }, uMid: { value: col('#000') }, uHor: { value: col('#000') }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSun: { value: col('#fff') }, uSunK: { value: 1 }, uT: { value: 0 }, uCl: { value: 0.6 }, tK: { value: KUY() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, defines: { OKT: mobile ? 4 : 5 },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 uTop,uMid,uHor,uSun,uSunDir; uniform float uSunK,uT,uCl; uniform sampler2D tK;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float nz(vec2 p){ return texture2D(tK,p*.03125).r; }
      float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<OKT;i++){ s+=a*nz(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
      void main(){ vec3 n=normalize(d); float y=max(n.y,0.);
        vec3 c=mix(uHor,uMid,smoothstep(0.,.24,y)); c=mix(c,uTop,smoothstep(.12,.72,y));
        float s=max(dot(n,normalize(uSunDir)),0.); c+=uSun*(pow(s,6.)*.12+pow(s,90.)*.35)*uSunK;
        // Lələk buludlar: üfüqə yaxın sıx, təpədə seyrək; günəş tərəfi işıqlı
        if(n.y>.015&&uCl>.01){ vec2 q=n.xz/(n.y+.16); vec2 w=vec2(q.x*.75+q.y*.35,q.y*1.5-q.x*.2)*1.15+vec2(uT*.006,uT*.002); w+=.55*vec2(nz(w*1.7),nz(w*1.7+7.3)); float f=fbm(w);
          float dn=smoothstep(.44,.8,f)*smoothstep(.015,.13,n.y)*(1.-.55*smoothstep(.45,.95,n.y)); vec3 lc=mix(mix(uMid,uHor,.72),uHor*1.04+uSun*.16,smoothstep(.45,.85,f)*(.45+.55*pow(s,2.))); c=mix(c,lc,dn*uCl); }
        c+=(h(gl_FragCoord.xy)-.5)/255.;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = 10; /* binadan sonra: örtülən piksellərdə buludlar hesablanmır */ dome.frustumCulled = false;

  // Ulduzlar: xırda yumşaq nöqtələr
  const N = mobile ? 700 : 1500, rnd = mulberry(29), pos = new Float32Array(N * 3), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = rnd() * Math.PI * 2, y = 0.04 + rnd() * 0.96, r = Math.sqrt(1 - y * y); pos.set([r * Math.cos(a) * 640, y * 640, r * Math.sin(a) * 640], i * 3); sz[i] = 0.7 + Math.pow(rnd(), 5) * 2.6; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('s', new THREE.BufferAttribute(sz, 1));
  const SU = { t: { value: 0 }, k: { value: 0 }, dpr: { value: 1 } };
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: SU,
    vertexShader: 'attribute float s; uniform float t,dpr; varying float v; void main(){ v=.65+.35*sin(t*(.4+fract(s*7.))+s*40.); gl_PointSize=s*1.9*dpr; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float k; varying float v; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.95,.85,smoothstep(.5,.05,d)*v*k); }',
  }));
  stars.frustumCulled = false; stars.renderOrder = -9;

  // Hilal: yana açılan aypara, həmişə kameraya baxır
  const moon = new THREE.Group();
  const mm = new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, fog: false, toneMapped: false, depthWrite: false });
  moon.add(new THREE.Mesh(extrude(crescentShape(20, 7, 17.4), 0.4, 0, 48), mm));
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(halo('rgba(255,226,170,1)')), transparent: true, opacity: 0.55, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  gl.scale.setScalar(120); moon.add(gl); moon.renderOrder = -8; moon.children.forEach((c) => (c.renderOrder = -8));

  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#b79f78', 1);
  scene.add(dome, stars, moon, sun, sun.target, hemi);
  scene.fog = new THREE.Fog('#fff', 60, 420);

  const A = new THREE.Color(), B = new THREE.Color();
  const mix = (out: THREE.Color, a: string, b: string, t: number) => out.copy(A.set(a)).lerp(B.set(b), t);
  const state = { deep: new THREE.Color(), hor: U.uHor.value, mid: U.uMid.value, night: 0 };
  return {
    sun, hemi, stars, moon, state, uniforms: U,
    /** tod: 0…5 */
    set(tod: number, moonDir: THREE.Vector3, cam: THREE.Camera) {
      const i = Math.min(4, Math.floor(clamp(tod, 0, 5))), t = clamp(tod, 0, 5) - i, a = KEYS[i], b = KEYS[i + 1];
      mix(U.uTop.value, a.top, b.top, t); mix(U.uMid.value, a.mid, b.mid, t); mix(U.uHor.value, a.hor, b.hor, t); mix(U.uSun.value, a.sun, b.sun, t); mix(state.deep, a.deep, b.deep, t);
      U.uSunDir.value.set(lerp(a.dir[0], b.dir[0], t), lerp(a.dir[1], b.dir[1], t), lerp(a.dir[2], b.dir[2], t)).normalize();
      SU.k.value = lerp(a.st, b.st, t); stars.visible = SU.k.value > 0.02;
      U.uSunK.value = 1 - SU.k.value * 0.8; U.uCl.value = 0.82 - SU.k.value * 0.42;
      sun.color.copy(U.uSun.value); sun.intensity = lerp(a.si, b.si, t); sun.position.copy(U.uSunDir.value).multiplyScalar(60);
      hemi.color.copy(U.uMid.value).lerp(B.set('#ffffff'), 0.45); hemi.intensity = lerp(a.hi, b.hi, t);
      scene.environmentIntensity = lerp(a.env, b.env, t);
      (scene.fog as THREE.Fog).color.copy(U.uHor.value);
      state.night = SU.k.value;
      const mk = lerp(a.moon, b.moon, t); moon.visible = mk > 0.02; mm.opacity = mk; (gl.material as THREE.SpriteMaterial).opacity = 0.3 * mk;
      dome.position.copy(cam.position); stars.position.copy(cam.position);
      moon.position.copy(moonDir).normalize().multiplyScalar(420).add(cam.position); moon.lookAt(cam.position);
    },
    tick(time: number, dpr: number) { SU.t.value = time; U.uT.value = time; SU.dpr.value = dpr; },
    visible(v: boolean) { dome.visible = v; if (!v) { stars.visible = moon.visible = false; } sun.visible = v; },
  };
}
export type Sky = ReturnType<typeof makeSky>;

/** Su: güzgü əksinin üstündəki yarışəffaf səth, xırda ləpələr və işıq parıltısı */
export function makeWater(sky: Sky, geo: THREE.BufferGeometry) {
  const u = { t: { value: 0 }, deep: { value: sky.state.deep }, hor: { value: sky.state.hor }, mid: { value: sky.state.mid }, sunDir: sky.uniforms.uSunDir, sun: sky.uniforms.uSun, fogN: { value: 60 }, fogF: { value: 420 } };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, uniforms: u,
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t,fogN,fogF; uniform vec3 deep,hor,mid,sunDir,sun;
      // Ləpənin mailliyi birbaşa törəmədən: dalğanı üç dəfə hesablamağa ehtiyac yoxdur
      vec2 mail(vec2 p){ vec2 a=vec2(p.y*.37+t*.21,p.x*.31-t*.17),c=cos(a)*vec2(.333,.279); p+=.9*sin(a);
        float k3=cos((p.x+p.y)*.9+t*.5)*.9,k4=cos((p.x*.6-p.y)*2.3+t*1.1)*1.38,k5=cos((p.x*.9+p.y*.5)*5.1-t*1.7)*1.122,k6=cos((p.y*.8-p.x*.7)*7.3+t*2.1)*1.022;
        vec2 g=vec2(cos(p.x*1.3+t*.8)*1.3+k3+k4*.6+k5*.9-k6*.7,cos(p.y*1.7-t*.6)*1.7+k3-k4+k5*.5+k6*.8); return g+g.yx*c.yx; }
      void main(){ vec3 v=normalize(cameraPosition-w); float dist=length(cameraPosition-w);
        vec2 g=mail(w.xz); float fade=1./(1.+dist*.035);
        vec3 n=normalize(vec3(-g.x*.045*fade,1.,-g.y*.045*fade));
        float f=pow(1.-max(dot(n,v),0.),3.);
        vec3 c=mix(deep,mix(mid,hor,.4),clamp(f*.92,0.,1.));
        float s=pow(max(dot(reflect(-v,n),normalize(sunDir)),0.),160.); c+=sun*s*.9;
        float al=clamp(mix(.88,.5,f)+s,0.,1.); al=mix(al,1.,smoothstep(fogN,fogF*.5,dist)); c=mix(c,hor,smoothstep(fogN,fogF,dist));
        gl_FragColor=vec4(c,al);
        #include <colorspace_fragment>
      }`,
  }));
  m.rotation.x = -Math.PI / 2;
  return { mesh: m, tick: (t: number) => { u.t.value = t; } };
}

/** Uzaq təpələr: üç qat siluet */
export function hills(seedV = 3) {
  const g = new THREE.Group(), rnd = mulberry(seedV);
  [[190, 13, '#7f8f86'], [270, 26, '#74819a'], [360, 44, '#6b78a0']].forEach(([r, h, c]) => {
    const n = 160, ph = [rnd() * 9, rnd() * 9, rnd() * 9], v: number[] = [], ix: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, y = (0.45 + 0.28 * Math.sin(a * 5 + ph[0]) + 0.17 * Math.sin(a * 11 + ph[1]) + 0.1 * Math.sin(a * 23 + ph[2])) * (h as number);
      v.push(Math.sin(a) * (r as number), -6, Math.cos(a) * (r as number), Math.sin(a) * (r as number), Math.max(1, y), Math.cos(a) * (r as number));
      if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(ix); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c as string, side: THREE.DoubleSide })));
  });
  return g;
}
