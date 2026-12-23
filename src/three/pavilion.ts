// Səkkiz qapılı bina: su üzərində səkkizbucaqlı kitabxana. Hər üzdə bir mövzunun qapısı var.
import * as THREE from 'three';
import { PAL, archInto, band, belt, archShape, col, damp, dome, extrude, finial, halfArch, halo, icheri, khatamShape, mulberry, octa, rect, type Mats } from './kit';

export const AP = 9;                       // apofem: mərkəzdən üzə məsafə
const W = 2 * AP * Math.tan(Math.PI / 8);  // bir üzün eni
const H = 8.4, DW = 3.3, SP = 3.5, TOP = 5.7, Y0 = 1.2;

export interface Gate { colour: string }

export function makePavilion(mats: Mats, gates: Gate[], mobile: boolean) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const leaves: { l: THREE.Object3D; r: THREE.Object3D; i: number }[] = [];
  const doorMats = gates.map((g) => new THREE.MeshStandardMaterial({ color: col(g.colour).lerp(col('#10204a'), 0.12), roughness: 0.42, metalness: 0.12, envMapIntensity: 1.1 }));
  const inT = new THREE.CanvasTexture(icheri(DW, SP, TOP)); inT.colorSpace = THREE.SRGBColorSpace;
  const glowMats = gates.map(() => new THREE.MeshBasicMaterial({ map: inT, toneMapped: false }));

  /* Üz həndəsələri bir dəfə qurulur, səkkiz dəfə işlədilir */
  const wall = (() => { return extrude(band(rect(new THREE.Shape(), -W / 2, 0, W, H), archInto(new THREE.Path(), DW, SP, TOP)), 1.1); })();
  const pishtaq = (() => { return extrude(band(rect(new THREE.Shape(), -2.75, 0, 5.5, 7.55), archInto(new THREE.Path(), DW + 0.7, SP + 0.1, TOP + 0.55)), 0.42, 0.03); })();
  const rim = (() => { return extrude(band(archInto(new THREE.Shape(), DW + 0.74, SP + 0.1, TOP + 0.58), archInto(new THREE.Path(), DW + 0.46, SP + 0.06, TOP + 0.34)), 0.16, 0.02); })();
  const frame = (() => { return extrude(band(rect(new THREE.Shape(), -3, 0, 6, 7.85), rect(new THREE.Path(), -2.72, 0, 5.44, 7.54)), 0.52, 0.02); })();
  const leafG = [halfArch(DW, SP, TOP, 1), halfArch(DW, SP, TOP, -1)].map((s) => extrude(s, 0.16, 0.02, 12));
  const trimG = ([1, -1] as const).map((sd) => { const s = halfArch(DW, SP, TOP, sd, 0.2); s.holes.push(halfArch(DW, SP, TOP, sd, 0.29)); return extrude(s, 0.06, 0, 12); });
  const glowG = new THREE.ShapeGeometry(archShape(DW, SP, TOP), 14); { const q = glowG.attributes.position, u = glowG.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / DW + 0.5, q.getY(i) / (DW * 1.75)); }
  const starG = extrude(khatamShape(0.42), 0.07, 0.015), starS = extrude(khatamShape(0.2), 0.06, 0.01);
  const knobG = new THREE.TorusGeometry(0.13, 0.03, 8, 22);
  const stepG = new THREE.BoxGeometry(DW + 1.6, 0.18, 0.5);

  gates.forEach((_, i) => {
    const f = new THREE.Group();
    f.rotation.y = (i * Math.PI) / 4;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D = f) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    add(wall, mats.das, 0, 0, AP - 1.1);
    add(pishtaq, i % 2 ? mats.kasiT : mats.kasi, 0, 0, AP);
    add(rim, mats.qizil, 0, 0, AP + 0.36);
    add(frame, mats.dasT, 0, 0, AP);
    const gl = add(glowG, glowMats[i], 0, 0, AP - 1.05); gl.castShadow = false;
    // Qapı tayları: menteşə kənarda, içəri açılır
    const mk = (k: 0 | 1) => {
      const h = new THREE.Group(), sd = k ? 1 : -1; h.position.set((sd * DW) / 2, 0, AP - 0.42);
      add(leafG[k], doorMats[i], 0, 0, 0, h); add(trimG[k], mats.qizil, 0, 0, 0.16, h);
      add(starG, mats.qizil, (-sd * DW) / 4, 2.95, 0.17, h); add(starS, mats.qizil, (-sd * DW) / 4, 1.15, 0.17, h);
      const kn = add(knobG, mats.qizil, -sd * (DW / 2 - 0.36), 2.05, 0.22, h); kn.castShadow = false;
      f.add(h); return h;
    };
    leaves.push({ l: mk(0), r: mk(1), i });
    // Tağın üstündə ulduz və qapı ağzında pillə
    add(starG, mats.qizil, -1.95, 6.35, AP + 0.42); add(starG, mats.qizil, 1.95, 6.35, AP + 0.42);
    add(stepG, mats.das, 0, 0.0, AP + 0.75);
    body.add(f);
  });

  const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; body.add(o); return o; };
  // Künc sütunları
  const colG = new THREE.CylinderGeometry(0.34, 0.38, H, 18), capG = new THREE.SphereGeometry(0.46, 18, 12), RC = AP / Math.cos(Math.PI / 8);
  const cols = new THREE.InstancedMesh(colG, mats.das, 8), caps = new THREE.InstancedMesh(capG, mats.gunbez, 8), M4 = new THREE.Matrix4();
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; M4.makeTranslation(Math.sin(a) * RC, H / 2, Math.cos(a) * RC); cols.setMatrixAt(i, M4); M4.makeTranslation(Math.sin(a) * RC, H + 1.36, Math.cos(a) * RC); caps.setMatrixAt(i, M4); }
  cols.castShadow = caps.castShadow = true; body.add(cols, caps);
  // Karniz: pilləli üç qat və mukarnas dişləri
  add(octa(AP + 0.3, AP + 0.12, 0.34), mats.das, H + 0.17);
  add(octa(AP + 0.42, AP + 0.42, 0.62), belt(mats.kasiT, 104), H + 0.62);
  add(octa(AP + 0.62, AP + 0.5, 0.24), mats.das, H + 1.05);
  const tooth = new THREE.ConeGeometry(0.2, 0.5, 4); tooth.rotateX(Math.PI);
  const nT = 8 * 14, teeth = new THREE.InstancedMesh(tooth, mats.das, nT), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 14; j++) { const a = (i * Math.PI) / 4, u = ((j + 0.5) / 14 - 0.5) * W; Q.setFromAxisAngle(UP, a); V.set(u, H - 0.18, AP + 0.12).applyQuaternion(Q); teeth.setMatrixAt(i * 14 + j, M4.compose(V, Q, S)); }
  body.add(teeth);
  // Boyunluq: işıqlı kiçik tağ pəncərələr (şəbəkəsiz, çarpaz xətt olmasın)
  add(octa(6.9, 7.2, 0.6), mats.das, H + 1.4);
  add(new THREE.CylinderGeometry(6.35, 6.45, 2.5, 96, 1, true), belt(mats.kasi, 32, 2), H + 2.9);
  add(new THREE.CylinderGeometry(6.62, 6.4, 0.3, 96), mats.das, H + 4.25);
  const winG = extrude(archShape(0.95, 1.05, 1.62), 0.12, 0, 10), wins = new THREE.InstancedMesh(winG, mats.isiq, 16);
  const wfS = archInto(new THREE.Shape(), 1.3, 1.08, 1.84, 0, -0.16); wfS.holes.push(archInto(new THREE.Path(), 0.95, 1.05, 1.62));
  const wf = new THREE.InstancedMesh(extrude(wfS, 0.2, 0.01, 10), mats.das, 16);
  for (let i = 0; i < 16; i++) { Q.setFromAxisAngle(UP, (i * Math.PI) / 8 + Math.PI / 16); V.set(0, H + 2.02, 6.36).applyQuaternion(Q); wins.setMatrixAt(i, M4.compose(V, Q, S)); wf.setMatrixAt(i, M4); }
  body.add(wins, wf);
  add(dome(6.5, 8.2, 32, mobile ? 5 : 6), mats.gunbez, H + 4.4);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(6.32, 0.1, 10, 96), mats.qizil); hoop.rotation.x = Math.PI / 2; hoop.position.y = H + 4.46; body.add(hoop);
  const fin = finial(mats.qizil, 1.25); fin.name = 'elem'; fin.position.y = H + 12.45; body.add(fin);

  // Səkkizbucaqlı kürsü
  const plinth = new THREE.Group();
  const pl = (a: number, b: number, h: number, y: number, m: THREE.Material) => { const o = new THREE.Mesh(octa(a, b, h), m); o.position.y = y; o.receiveShadow = true; plinth.add(o); };
  pl(12.6, 12.75, 0.9, 0.45 - 0.2, mats.das); pl(11.7, 11.8, 0.28, 0.82, mats.dasT); pl(11, 11.1, 0.26, 1.07, mats.das);
  // Birinci qapıya aparan körpü
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.5, 26), mats.das); bridge.position.set(0, 0.3, 25.2); bridge.receiveShadow = true; plinth.add(bridge);
  const lampG = new THREE.SphereGeometry(0.2, 14, 10), postG = new THREE.CylinderGeometry(0.09, 0.14, 0.7, 8);
  const lamps = new THREE.InstancedMesh(lampG, mats.isiq, 14), posts = new THREE.InstancedMesh(postG, mats.dasT, 14);
  for (let i = 0; i < 14; i++) { const x = i % 2 ? 1.6 : -1.6, z = 15 + Math.floor(i / 2) * 3.4; lamps.setMatrixAt(i, M4.makeTranslation(x, 1.4, z)); posts.setMatrixAt(i, M4.makeTranslation(x, 0.9, z)); }
  plinth.add(lamps, posts);
  body.position.y = Y0;

  const real = new THREE.Group(); real.add(body, plinth); root.add(real);
  // Suda əks: binanın güzgü nüsxəsi (material və həndəsə ortaqdır)
  const mir = real.clone(true); mir.scale.y = -1; mir.traverse((o) => { o.castShadow = o.receiveShadow = false; }); root.add(mir);
  const mirLeaves: THREE.Object3D[][] = [];
  mir.children[0].children.slice(0, 8).forEach((f) => mirLeaves.push(f.children.filter((c) => c.type === 'Group')));
  const fins = [fin, mir.children[0].getObjectByName('elem')!];

  // Sahil: qum-ot halqası, sərvlər və çiçəkli ağaclar
  const shore = new THREE.Mesh(new THREE.RingGeometry(38.2, 200, 96, 3), new THREE.MeshStandardMaterial({ color: '#7f9a62', roughness: 1 })); shore.rotation.x = -Math.PI / 2; shore.position.y = 0.35; shore.receiveShadow = true; root.add(shore);
  const edge = new THREE.Mesh(flatRing(37.6, 39, 0.75), mats.das); edge.position.y = 0; root.add(edge);
  const rnd = mulberry(11), nC = mobile ? 90 : 170;
  const cyG = new THREE.LatheGeometry([[0.02, 0], [0.75, 0.5], [1.05, 1.8], [0.9, 4], [0.5, 6.2], [0.01, 8]].map(([a, b]) => new THREE.Vector2(a, b)), 9);
  const cyp = new THREE.InstancedMesh(cyG, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), nC), blG = (() => { const g = new THREE.IcosahedronGeometry(1.5, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.1 * Math.sin(x * 4.1 + y * 2.3) * Math.sin(y * 4.7 + z * 3.1) + 0.05 * Math.sin(x * 11 + z * 9) * Math.sin(y * 10); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; })();
  const nB = mobile ? 90 : 190, bl = new THREE.InstancedMesh(blG, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), nB);
  const c1 = col('#1f5540'), c2 = col('#3f7a4c'), c3 = [col('#f3b9b4'), col('#f8d9cf'), col('#7da35d'), col('#5c9159')];
  // Kameranın gəldiyi yol (ön tərəf) açıq saxlanılır
  const spot = () => { for (;;) { const a = rnd() * Math.PI * 2, r = 41 + Math.pow(rnd(), 1.5) * 95; if (Math.abs(Math.atan2(Math.sin(a + 0.32), Math.cos(a + 0.32))) > 0.78 || r > 88) return [a, r]; } };
  for (let i = 0; i < nC; i++) { const [a, r] = spot(), k = 0.75 + rnd() * 0.75; V.set(Math.sin(a) * r, 0.3, Math.cos(a) * r); Q.setFromAxisAngle(UP, rnd() * 6); cyp.setMatrixAt(i, M4.compose(V, Q, S.set(k, k * (0.95 + rnd() * 0.4), k))); cyp.setColorAt(i, c1.clone().lerp(c2, rnd())); }
  for (let i = 0; i < nB; i++) { const [a, r] = spot(), k = 0.5 + rnd() * 0.9; V.set(Math.sin(a) * r, 0.7 + k, Math.cos(a) * r); Q.setFromAxisAngle(UP, rnd() * 6); bl.setMatrixAt(i, M4.compose(V, Q, S.set(k * 1.1, k, k * 1.1))); bl.setColorAt(i, c3[Math.floor(rnd() * 4)]); }
  root.add(cyp, bl);

  // Pəncərə və qapılardan süzülən işıq
  const hTex = new THREE.CanvasTexture(halo('rgba(255,205,125,1)'));
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: hTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glowS.scale.set(9, 11, 1); root.add(glowS);

  const open = gates.map(() => 0), target = gates.map(() => 0);
  const warm = col('#ffffff'), day = col('#8a7a66');
  return {
    root, open, target, Y0,
    /** Klik üçün: şüanın kəsdiyi qapının nömrəsi */
    pick(ray: THREE.Raycaster) { let best = -1, d = 1e9; leaves.forEach((x) => { const hit = ray.intersectObject(x.l.parent!, true)[0]; if (hit && hit.distance < d) { d = hit.distance; best = x.i; } }); return best; },
    update(dt: number, night: number, camAngle: number, active: number) {
      let moved = false;
      leaves.forEach((x) => {
        const n = damp(open[x.i], target[x.i], 3.6, dt); if (Math.abs(n - open[x.i]) > 1e-4) moved = true; open[x.i] = n;
        const a = n * 1.42; x.l.rotation.y = a; x.r.rotation.y = -a;
        const m = mirLeaves[x.i]; if (m) { m[0].rotation.y = a; m[1].rotation.y = -a; }
        glowMats[x.i].color.copy(day).lerp(warm, Math.min(1, 0.35 + night * 0.65 + n * 0.5)).multiplyScalar(0.8 + n * 0.25);
      });
      fins.forEach((f) => { f.rotation.y = camAngle; });
      const a = (active * Math.PI) / 4, o = active >= 0 ? open[active] : 0;
      glowS.position.set(Math.sin(a) * (AP + 0.9), Y0 + 2.9, Math.cos(a) * (AP + 0.9)); (glowS.material as THREE.SpriteMaterial).opacity = o * (0.12 + night * 0.35);
      return moved;
    },
  };
}
function flatRing(a: number, b: number, h: number) { const s = new THREE.Shape(); s.absarc(0, 0, b, 0, Math.PI * 2, false); const p = new THREE.Path(); p.absarc(0, 0, a, 0, Math.PI * 2, true); s.holes.push(p); const g = extrude(s, h, 0, 64); g.rotateX(-Math.PI / 2); return g; }
export { PAL };
