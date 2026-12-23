// Toxum → fidan → ağac: bir böyümə qiyməti (0…1) bütün mərhələləri idarə edir. Meyvələr nardır.
import * as THREE from 'three';
import { clamp, col, lerp, mulberry, smooth } from './kit';

interface Br { p: number; at: number; dir: THREE.Vector3; len: number; r: number; birth: number; depth: number }
export function makeTree(seedV = 4, dense = 1) {
  const root = new THREE.Group(), rnd = mulberry(seedV), br: Br[] = [];
  const UP = new THREE.Vector3(0, 1, 0);
  const add = (p: number, at: number, dir: THREE.Vector3, len: number, r: number, birth: number, depth: number) => { br.push({ p, at, dir, len, r, birth, depth }); return br.length - 1; };
  // Gövdə: bir az əyilən hissələr
  let prev = -1; const d0 = new THREE.Vector3(0.05, 1, 0.02).normalize(); const trunk: number[] = [];
  for (let i = 0; i < 5; i++) { const d = d0.clone().add(new THREE.Vector3(Math.sin(i * 1.4) * 0.11, 0, Math.cos(i * 1.9) * 0.09)).normalize(); prev = add(prev, 1, d, 0.62 - i * 0.03, 0.2 - i * 0.022, 0.02 + i * 0.075, 0); trunk.push(prev); }
  const grow = (p: number, at: number, dir: THREE.Vector3, len: number, r: number, birth: number, depth: number) => {
    const id = add(p, at, dir, len, r, birth, depth);
    if (depth >= 4) return;
    const n = depth < 2 ? 3 : 2 + (rnd() < 0.55 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const ax = new THREE.Vector3(rnd() - 0.5, rnd() * 0.25, rnd() - 0.5).normalize(), nd = dir.clone().applyAxisAngle(ax, 0.38 + rnd() * 0.42).add(UP.clone().multiplyScalar(0.1)).normalize();
      grow(id, k === 0 ? 1 : 0.55 + rnd() * 0.45, nd, len * (0.68 + rnd() * 0.16), r * 0.63, Math.min(0.86, birth + 0.09 + rnd() * 0.03), depth + 1);
    }
  };
  trunk.slice(2).forEach((t, q) => { for (let i = 0; i < 3; i++) { const a = i * 2.09 + q * 1.1 + rnd() * 0.5, tilt = 0.95 - q * 0.22; grow(t, 0.85, new THREE.Vector3(Math.cos(a) * tilt, 0.85, Math.sin(a) * tilt).normalize(), 0.92 - q * 0.1, 0.09 - q * 0.012, 0.34 + q * 0.05, 1); } });
  const bark = new THREE.InstancedMesh((() => { const g = new THREE.CylinderGeometry(0.72, 1, 1, 8); g.translate(0, 0.5, 0); return g; })(), new THREE.MeshStandardMaterial({ color: '#7a5637', roughness: 0.95 }), br.length);

  // Yarpaq: ortadan qatlanmış badam forması
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.17, 0.3, 0.05, 0, 0.36, 0, 0, 0, 0, 0, 0.36, 0, -0.17, 0.3, 0.05, 0.17, 0.3, 0.05, 0, 0.82, 0.02, 0, 0.36, 0, 0, 0.36, 0, 0, 0.82, 0.02, -0.17, 0.3, 0.05], 3)); lg.computeVertexNormals();
  interface Lf { b: number; at: number; q: THREE.Quaternion; s: number; birth: number }
  const lf: Lf[] = [];
  // Cücərtinin ilk iki yarpağı və fidanın yarpaqları
  trunk.forEach((t, i) => { for (let k = 0; k < (i ? 4 : 2); k++) { const a = k * (i ? 1.57 : Math.PI) + i * 0.7; lf.push({ b: t, at: i ? 0.3 + 0.2 * k : 1, q: new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(Math.cos(a), 0.55, Math.sin(a)).normalize()), s: i ? 0.95 : 0.8, birth: 0.045 + i * 0.075 }); } });
  const first = lf.length;
  br.forEach((b, i) => { if (b.depth < 2) return; const n = Math.round((b.depth === 4 ? 6 : 3) * dense); for (let k = 0; k < n; k++) lf.push({ b: i, at: 0.2 + rnd() * 0.85, q: new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(rnd() - 0.5, rnd() * 0.9 - 0.15, rnd() - 0.5).normalize()), s: 0.62 + rnd() * 0.5, birth: Math.min(0.93, b.birth + 0.05 + rnd() * 0.05) }); });
  const leaves = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, side: THREE.DoubleSide }), lf.length);
  const g1 = col('#2f7a46'), g2 = col('#8fbf52'), g3 = col('#1f5c3c');
  lf.forEach((_, i) => leaves.setColorAt(i, g1.clone().lerp(rnd() < 0.5 ? g2 : g3, rnd() * 0.85)));
  // Nar: kürə və kiçik tac
  const tips = br.map((b, i) => [b, i] as const).filter(([b]) => b.depth === 3 || b.depth === 4), fr = Array.from({ length: 16 }, () => tips[Math.floor(rnd() * tips.length)][1]);
  const ball = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshStandardMaterial({ color: '#c22e3f', roughness: 0.35 }), fr.length);
  const crown = new THREE.InstancedMesh((() => { const g = new THREE.CylinderGeometry(0.055, 0.028, 0.075, 6, 1, true); g.translate(0, -0.155, 0); g.rotateX(0); return g; })(), new THREE.MeshStandardMaterial({ color: '#a8242f', side: THREE.DoubleSide }), fr.length);
  // Toxum: torpağın içində badam formalı dən
  const sg = new THREE.SphereGeometry(0.17, 20, 16), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const y = sp.getY(i) / 0.17; sp.setX(i, sp.getX(i) * (1 - 0.35 * y)); sp.setZ(i, sp.getZ(i) * (1 - 0.35 * y) * 0.8); sp.setY(i, sp.getY(i) * 1.45); } sg.computeVertexNormals();
  const seed = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#a8692c', roughness: 0.42 })); seed.position.y = 0.16; seed.rotation.z = 0.5;
  root.add(bark, leaves, ball, crown, seed);
  root.traverse((o) => { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; });

  const pos = br.map(() => new THREE.Vector3()), gl = br.map(() => 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), Q2 = new THREE.Quaternion(), E = new THREE.Euler();
  let last = -1;
  return {
    root, tops: br.length,
    /** g: 0 toxum … 0.35 fidan … 1 meyvəli ağac */
    grow(g: number, wind = 0, time = 0) {
      if (Math.abs(g - last) < 1e-4 && !wind) return; last = g;
      const size = lerp(0.55, 1, smooth(g * 1.1));
      br.forEach((b, i) => {
        const k = smooth((g - b.birth) / (b.depth ? 0.17 : 0.22)); gl[i] = k;
        if (b.p < 0) pos[i].set(0, 0, 0); else { const P = br[b.p]; pos[i].copy(pos[b.p]).addScaledVector(P.dir, P.len * gl[b.p] * b.at * size); }
        const r = Math.max(1e-4, b.r * k * lerp(0.22, 1, smooth(g * 1.15)));
        bark.setMatrixAt(i, M.compose(pos[i], Q.setFromUnitVectors(UP, b.dir), S.set(r, Math.max(1e-4, b.len * k * size), r)));
      });
      lf.forEach((l, i) => {
        const b = br[l.b]; let k = smooth((g - l.birth) / 0.1) * gl[l.b]; if (i < first) k *= 1 - smooth((g - 0.55) / 0.25); else k *= 1;
        V.copy(pos[l.b]).addScaledVector(b.dir, b.len * gl[l.b] * l.at * size);
        const w = wind ? Math.sin(time * 1.3 + V.x * 1.7 + V.z * 1.1 + i) * wind : 0;
        leaves.setMatrixAt(i, M.compose(V, Q.copy(l.q).multiply(Q2.setFromEuler(E.set(w, 0, w * 0.6))), S.setScalar(Math.max(1e-4, l.s * k))));
      });
      fr.forEach((id, i) => { const b = br[id], k = smooth((g - 0.86 - (i % 5) * 0.012) / 0.08); V.copy(pos[id]).addScaledVector(b.dir, b.len * gl[id] * size); V.y -= 0.16; M.compose(V, Q.identity(), S.setScalar(Math.max(1e-4, k * 1.15))); ball.setMatrixAt(i, M); crown.setMatrixAt(i, M); });
      seed.scale.setScalar(lerp(1, 0.001, smooth((g - 0.06) / 0.16)) * lerp(0.85, 1.15, clamp(g * 12)));
      seed.visible = g < 0.21;
      [bark, leaves, ball, crown].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    },
  };
}

/** Torpaq təpəcik və daş çərçivə */
export function makeMound(stone: THREE.Material, r = 2.6) {
  const g = new THREE.Group();
  const s = new THREE.SphereGeometry(r, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), p = s.attributes.position, rnd = mulberry(8);
  for (let i = 0; i < p.count; i++) { const n = (rnd() - 0.5) * 0.05; p.setY(i, p.getY(i) * 0.2 + n); } s.computeVertexNormals();
  const m = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ color: '#6a4a30', roughness: 1 })); m.receiveShadow = true;
  const t = new THREE.Mesh(new THREE.TorusGeometry(r + 0.12, 0.2, 10, 72), stone); t.rotation.x = Math.PI / 2; t.scale.z = 1.3; t.position.y = 0.02; t.castShadow = t.receiveShadow = true;
  g.add(m, t); return g;
}
