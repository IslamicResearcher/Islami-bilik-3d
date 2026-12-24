// Zaman yolu: su üzərində ardıcıl tağlar. Hər tağın alnında bir hadisənin ili yazılıb.
import * as THREE from 'three';
import { archInto, band, extrude, finial, khatamShape, lovhe, rect, type Mats } from './kit';

export const GAP = 7.5;
export function makeColonnade(mats: Mats, years: string[], mobile = false) {
  const root = new THREE.Group(), real = new THREE.Group(), M4 = new THREE.Matrix4(), n = years.length + 1;
  const W = 10.6, H = 7.2;
  const s = band(rect(new THREE.Shape(), -W / 2, 0, W, H), archInto(new THREE.Path(), 5.6, 3.2, 5.7));
  const body = new THREE.InstancedMesh(extrude(s, 1.1, 0.02, 14), mats.das, n);
  const t = band(rect(new THREE.Shape(), -W / 2 + 0.35, 0.02, W - 0.7, H - 0.3), archInto(new THREE.Path(), 6.5, 3.25, 6.15));
  const tile = new THREE.InstancedMesh(extrude(t, 0.14, 0.01, 14), mats.kasiT, n);
  const r = band(archInto(new THREE.Shape(), 6.5, 3.25, 6.15), archInto(new THREE.Path(), 6.2, 3.2, 5.95));
  const rim = new THREE.InstancedMesh(extrude(r, 0.24, 0.02, 14), mats.qizil, n);
  const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(W + 0.5, 0.35, 1.6), mats.das, n);
  const star = new THREE.InstancedMesh(extrude(khatamShape(0.36), 0.08, 0.015), mats.qizil, n * 2);
  for (let i = 0; i < n; i++) {
    const z = -i * GAP;
    body.setMatrixAt(i, M4.makeTranslation(0, 0.5, z - 1.1)); tile.setMatrixAt(i, M4.makeTranslation(0, 0.5, z)); rim.setMatrixAt(i, M4.makeTranslation(0, 0.5, z)); cap.setMatrixAt(i, M4.makeTranslation(0, H + 0.68, z - 0.5));
    star.setMatrixAt(i * 2, M4.makeTranslation(-4.1, 6.4, z + 0.16)); star.setMatrixAt(i * 2 + 1, M4.makeTranslation(4.1, 6.4, z + 0.16));
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.6, n * GAP + 40), mats.das); floor.position.set(0, 0.2, (-n * GAP) / 2 + 4);
  const run = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, n * GAP + 40), (() => { const m = mats.kasi.clone(); m.map = mats.kasi.map!.clone(); m.map.repeat.set(1, (n * GAP + 40) / 2.6 / 1); for (const k of ['normalMap', 'roughnessMap'] as const) { m[k] = mats.kasi[k]!.clone(); m[k]!.repeat.copy(m.map.repeat); } m.onBeforeCompile = mats.kasi.onBeforeCompile; m.customProgramCacheKey = mats.kasi.customProgramCacheKey; return m; })()); run.position.set(0, 0.52, floor.position.z);
  // Yerə qoyulan fənərlər
  const nl = n * 2, lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 14, 10), mats.isiq, nl), post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.17, 0.5, 12), mats.sutun, nl);
  for (let i = 0; i < nl; i++) { const x = i % 2 ? 2.5 : -2.5, z = -Math.floor(i / 2) * GAP - GAP / 2 - 0.5; post.setMatrixAt(i, M4.makeTranslation(x, 0.75, z)); lamp.setMatrixAt(i, M4.makeTranslation(x, 1.15, z)); }
  real.add(body, tile, rim, cap, star, floor, run, lamp, post);
  const pg = new THREE.PlaneGeometry(2.9, 0.9);
  years.forEach((y, i) => { const c = new THREE.CanvasTexture(lovhe(y)); c.colorSpace = THREE.SRGBColorSpace; c.anisotropy = 8; const m = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: c, roughness: 0.5, emissive: '#ffffff', emissiveMap: c, emissiveIntensity: 0.35 })); m.position.set(0, 7.02, -i * GAP + 0.17); real.add(m); });
  // Yolun sonu işığa açılır: son tağın içi səhər işığı ilə doludur
  const son = new THREE.ShapeGeometry(archInto(new THREE.Shape(), 5.58, 3.2, 5.68), 24), sonM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 q; void main(){ float d=length((q-vec2(0.,2.1))*vec2(1.,.8)); vec3 c=mix(vec3(1.25,1.12,.86),vec3(1.,.72,.36),smoothstep(0.,2.6,d)); c=mix(c,vec3(.72,.4,.2),smoothstep(2.,4.2,d)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n }' });
  const isiqli = new THREE.Mesh(son, sonM); isiqli.position.set(0, 0.5, -(n - 1) * GAP - 0.75); real.add(isiqli);
  const last = finial(mats.qizil, 1.3); last.position.set(0, H + 0.8, -(n - 1) * GAP - 0.5); real.add(last);
  root.add(real);
  const mir = real.clone(true); mir.scale.y = -1; root.add(mir);
  /* Zəncir (isnad): tağdan tağa keçir, halqalar sürüşdükcə bir-bir işıqlanır */
  const uZ = { value: 20 }, lk = new THREE.TorusGeometry(0.078, 0.019, 5, 10); lk.scale(1.45, 1, 1); lk.rotateY(Math.PI / 2);
  const per = mobile ? 30 : 42, zc = new THREE.MeshStandardMaterial({ color: '#c08a2c', metalness: 0.85, roughness: 0.32, envMapIntensity: 1.3 });
  zc.onBeforeCompile = (s) => { s.uniforms.uZ = uZ; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=(instanceMatrix*vec4(position,1.)).z;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uZ; varying float vZ;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float d=vZ-uZ; totalEmissiveRadiance+=vec3(1.,.62,.2)*(smoothstep(-.25,.25,d)*.42+exp(-d*d*1.4)*1.3); }'); };
  const halqa = new THREE.InstancedMesh(lk, zc, (n - 1) * per * 2), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1); let hi = 0;
  for (let i = 0; i < n - 1; i++) for (const x of [-2.72, 2.72]) for (let j = 0; j < per; j++) { const u = (j + 0.5) / per, z = -i * GAP - u * GAP, y = 4.75 - 4 * 0.95 * u * (1 - u), sl = (-4 * 0.95 * (1 - 2 * u)) / GAP; Q.setFromEuler(E.set(Math.atan(sl), 0, 0)); Q.multiply(new THREE.Quaternion().setFromAxisAngle(V.set(0, 0, 1), j % 2 ? Math.PI / 2 : 0)); halqa.setMatrixAt(hi++, M4.compose(V.set(x, y, z), Q, S)); }
  root.add(halqa);
  root.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).computeBoundingSphere(); });
  return { root, length: (n - 1) * GAP, /** Zəncir k-cı hadisənin tağına qədər işıqlanır */ zencir(k: number) { uZ.value = -k * GAP - 2.4; } };
}
