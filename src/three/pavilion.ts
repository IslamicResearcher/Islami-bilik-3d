// Səkkiz qapılı bina: su üzərində səkkizbucaqlı kitabxana. Hər üzdə bir mövzunun qapısı var.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAL, SETH, archInto, band, belt, archShape, col, crescentShape, damp, dome, extrude, finial, halfArch, halo, khatamShape, lovhe, mulberry, octa, rect, seth, tac, tex, yarpaqMat, type Mats } from './kit';

export const AP = 9;                       // apofem: mərkəzdən üzə məsafə
const W = 2 * AP * Math.tan(Math.PI / 8);  // bir üzün eni
const H = 8.4, DW = 3.3, SP = 3.5, TOP = 5.7, Y0 = 1.2;

export interface Gate { colour: string; ad: string }

export function* makePavilion(mats: Mats, gates: Gate[], mobile: boolean) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const leaves: { l: THREE.Object3D; r: THREE.Object3D; i: number }[] = [];
  const oyma = tex(mats.oyma, false, 0.95);
  const doorMats = gates.map((g) => seth(new THREE.MeshStandardMaterial({ color: col(g.colour).lerp(col('#10204a'), 0.1), normalMap: oyma, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.4, metalness: 0.1, envMapIntensity: 1.1 })));
  /* Üz həndəsələri bir dəfə qurulur, səkkiz dəfə işlədilir */
  const wall = (() => { return extrude(band(rect(new THREE.Shape(), -W / 2, 0, W, H), archInto(new THREE.Path(), DW, SP, TOP)), 1.1); })();
  const pishtaq = (() => { return extrude(band(rect(new THREE.Shape(), -2.75, 0, 5.5, 7.55), archInto(new THREE.Path(), DW + 0.7, SP + 0.1, TOP + 0.55)), 0.42, 0.03); })();
  const rim = (() => { return extrude(band(archInto(new THREE.Shape(), DW + 0.74, SP + 0.1, TOP + 0.58), archInto(new THREE.Path(), DW + 0.46, SP + 0.06, TOP + 0.34)), 0.16, 0.02); })();
  const frame = (() => { return extrude(band(rect(new THREE.Shape(), -3, 0, 6, 7.85), rect(new THREE.Path(), -2.72, 0, 5.44, 7.54)), 0.52, 0.02); })();
  const leafG = [halfArch(DW, SP, TOP, 1), halfArch(DW, SP, TOP, -1)].map((s) => extrude(s, 0.16, 0.02, 12));
  const trimG = ([1, -1] as const).map((sd) => { const s = halfArch(DW, SP, TOP, sd, 0.2); s.holes.push(halfArch(DW, SP, TOP, sd, 0.29)); return extrude(s, 0.06, 0, 12); });
  yield;
  const starG = extrude(khatamShape(0.42), 0.07, 0.015), starS = extrude(khatamShape(0.2), 0.06, 0.01);
  const knobG = new THREE.TorusGeometry(0.13, 0.03, 8, 22).toNonIndexed();
  const stepG = new THREE.BoxGeometry(DW + 1.6, 0.18, 0.5);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);

  /* Səkkiz üz: eyni həndəsə bir çağırışla çəkilir */
  const faces = (g: THREE.BufferGeometry, m: THREE.Material, off: [number, number, number][], only = (_: number) => true, p: THREE.Object3D = body) => {
    const ks = gates.map((_, i) => i).filter(only), o = new THREE.InstancedMesh(g, m, ks.length * off.length); let n = 0;
    for (const i of ks) { Q.setFromAxisAngle(UP, (i * Math.PI) / 4); for (const t of off) o.setMatrixAt(n++, M4.compose(V.set(...t).applyQuaternion(Q), Q, S)); }
    o.castShadow = o.receiveShadow = true; p.add(o); return o;
  };
  faces(wall, mats.das, [[0, 0, AP - 1.1]]); faces(pishtaq, mats.kasi, [[0, 0, AP]], (i) => i % 2 === 0); faces(pishtaq, mats.kasiT, [[0, 0, AP]], (i) => i % 2 === 1);
  faces(rim, mats.qizil, [[0, 0, AP + 0.36]]); faces(frame, mats.dasT, [[0, 0, AP]]); faces(starG, mats.qizil, [[-1.95, 6.35, AP + 0.42], [1.95, 6.35, AP + 0.42]]); faces(stepG, mats.das, [[0, 0, AP + 0.75]]);

  // Hər qapının təpəsində aləm: yana açılan aypara, ağzının qarşısında səkkizguşəli ulduz
  { const r = 0.4, al = [new THREE.CylinderGeometry(0.035, 0.05, 0.62, 10).translate(0, 0.3, 0).toNonIndexed(), new THREE.SphereGeometry(0.13, 16, 12).translate(0, 0.12, 0).toNonIndexed(), new THREE.SphereGeometry(0.085, 14, 10).translate(0, 0.42, 0).toNonIndexed(), extrude(crescentShape(r), 0.08, 0.02, 24).translate(0, 0.58 + r, -0.04)];
    al.forEach((g) => { g.clearGroups(); }); faces(mergeGeometries(al)!, mats.qizil, [[0, 7.85, AP + 0.78]]);
    const st = extrude(khatamShape(0.13), 0.07, 0.012); faces(st, new THREE.MeshStandardMaterial({ color: '#c2243f', roughness: 0.3, metalness: 0.2, emissive: '#7a1020', emissiveIntensity: 0.5 }), [[r * 0.72, 7.85 + 0.58 + r, AP + 0.75]]); }

  yield;
  /* Qapının içi: pillə-pillə daralan tağlı dəhliz, çıraq və işıqlı son. Yalnız qapı açılanda çəkilir */
  const inside = new THREE.Group(); inside.name = 'ic'; body.add(inside);
  const inM = ([[mats.kasiT, 1.5], [mats.kasi, 1.5]] as const).map(([m, k]) => { const c = m.clone(); c.emissive = col('#ffb866'); c.emissiveMap = c.map; c.emissiveIntensity = k; c.envMapIntensity = 0.3; return c; });
  const inG = new THREE.MeshStandardMaterial({ color: '#e0a93f', emissive: '#c8862a', emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.4 }), inK: [THREE.MeshStandardMaterial, number][] = [[inM[0], 0.5], [inM[1], 0.62], [inG, 0.45]];
  yield;
  [0, 1, 2, 3].forEach((q) => {
    const k = 1 - q * 0.13, k2 = 1 - (q + 1) * 0.13, z = AP - 1.1 - (q + 1) * 1.15;
    faces(extrude(band(archInto(new THREE.Shape(), DW * k + 0.02, SP * k, TOP * k + 0.02), archInto(new THREE.Path(), DW * k2, SP * k2, TOP * k2)), 1.15 * 0.5), inM[q % 2], [[0, 0, z]], undefined, inside);
    faces(extrude(band(archInto(new THREE.Shape(), DW * k2 + 0.12, SP * k2, TOP * k2 + 0.08), archInto(new THREE.Path(), DW * k2, SP * k2, TOP * k2)), 0.06), inG, [[0, 0, z + 0.575]], undefined, inside);
  });
  const floorM = mats.das.clone(); floorM.onBeforeCompile = mats.das.onBeforeCompile; floorM.customProgramCacheKey = mats.das.customProgramCacheKey; floorM.emissive = col('#c98b46'); floorM.emissiveIntensity = 0.55; inK.push([floorM, 0.32]);
  { const f = new THREE.PlaneGeometry(DW, 5.4); f.rotateX(-Math.PI / 2); faces(f, floorM, [[0, 0.02, AP - 3.3]], undefined, inside); }
  const endT = new THREE.CanvasTexture(sonIsiq()); endT.colorSpace = THREE.SRGBColorSpace; const endM = new THREE.MeshBasicMaterial({ map: endT });
  { const g = new THREE.PlaneGeometry(2, 4); g.translate(0, 2, 0); faces(g, endM, [[0, 0, AP - 5.6]], undefined, inside); }
  const lm = new THREE.LatheGeometry([[0.05, -0.34], [0.12, -0.32], [0.26, -0.12], [0.24, 0.04], [0.12, 0.16], [0.22, 0.4]].map(([a, b]) => new THREE.Vector2(a, b)), 16), wire = new THREE.CylinderGeometry(0.012, 0.012, 1.6, 5); wire.translate(0, 1.1, 0);
  const lmM = new THREE.MeshStandardMaterial({ color: '#6b4a1c', emissive: '#ffc268', emissiveIntensity: 1.8, side: THREE.DoubleSide }); faces(lm, lmM, [[0, 3.25, AP - 1.9]], undefined, inside); faces(wire, mats.qizil, [[0, 3.25, AP - 1.9]], undefined, inside);
  inside.traverse((o) => { o.castShadow = o.receiveShadow = false; }); inside.visible = false;

  yield;
  /* Qapı tayları: menteşə kənarda, içəri açılır. Bəzəklər tək həndəsəyə yığılıb */
  const bez = ([0, 1] as const).map((k) => { const sd = k ? 1 : -1, mv = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.clone().translate(x, y, z); return mergeGeometries([mv(trimG[k], 0, 0, 0.16), mv(starG, (-sd * DW) / 4, 2.95, 0.17), mv(starS, (-sd * DW) / 4, 1.15, 0.17), mv(knobG, -sd * (DW / 2 - 0.36), 2.05, 0.22)].map((g) => { g.clearGroups(); return g; })); });
  yield;
  const adG = new THREE.PlaneGeometry(2.5, 0.776);
  const pickG = new THREE.PlaneGeometry(6, 7.8), picks: THREE.Mesh[] = [];
  gates.forEach((_, i) => {
    const f = new THREE.Group(); f.name = 'tay'; f.rotation.y = (i * Math.PI) / 4;
    const mk = (k: 0 | 1) => { const h = new THREE.Group(); h.position.set(((k ? 1 : -1) * DW) / 2, 0, AP - 0.42); for (const [g, m] of [[leafG[k], doorMats[i]], [bez[k], mats.qizil]] as const) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; h.add(o); } f.add(h); return h; };
    leaves.push({ l: mk(0), r: mk(1), i });
    // Mövzunun adı qapının alnındadır (mətn səhifənin öz siyahısından oxunur)
    { const t = new THREE.CanvasTexture(lovhe(gates[i].ad)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = new THREE.Mesh(adG, new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.3 })); o.position.set(0, 6.98, AP + 0.47); f.add(o); }
    const pk = new THREE.Mesh(pickG); pk.visible = false; pk.position.set(0, 3.9, AP + 0.5); pk.userData.i = i; f.add(pk); picks.push(pk);
    body.add(f);
  });

  const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; body.add(o); return o; };
  yield;
  // Künc sütunları
  const colG = new THREE.CylinderGeometry(0.34, 0.38, H, 18), capG = new THREE.SphereGeometry(0.46, 18, 12), RC = AP / Math.cos(Math.PI / 8);
  const cols = new THREE.InstancedMesh(colG, mats.sutun, 8), caps = new THREE.InstancedMesh(capG, mats.firuze, 8);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; M4.makeTranslation(Math.sin(a) * RC, H / 2, Math.cos(a) * RC); cols.setMatrixAt(i, M4); M4.makeTranslation(Math.sin(a) * RC, H + 1.36, Math.cos(a) * RC); caps.setMatrixAt(i, M4); }
  cols.castShadow = caps.castShadow = true; body.add(cols, caps);
  // Karniz: pilləli üç qat və mukarnas dişləri
  add(octa(AP + 0.3, AP + 0.12, 0.34), mats.das, H + 0.17);
  add(octa(AP + 0.42, AP + 0.42, 0.62), belt(mats.kasiT, 104), H + 0.62);
  add(octa(AP + 0.62, AP + 0.5, 0.24), mats.das, H + 1.05);
  const tooth = new THREE.ConeGeometry(0.2, 0.5, 4); tooth.rotateX(Math.PI);
  const nT = 8 * 14, teeth = new THREE.InstancedMesh(tooth, mats.sutun, nT);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 14; j++) { const a = (i * Math.PI) / 4, u = ((j + 0.5) / 14 - 0.5) * W; Q.setFromAxisAngle(UP, a); V.set(u, H - 0.18, AP + 0.12).applyQuaternion(Q); teeth.setMatrixAt(i * 14 + j, M4.compose(V, Q, S)); }
  body.add(teeth);
  yield;
  // Boyunluq: işıqlı kiçik tağ pəncərələr (şəbəkəsiz, çarpaz xətt olmasın)
  add(octa(6.9, 7.2, 0.6), mats.das, H + 1.4);
  add(new THREE.CylinderGeometry(6.35, 6.45, 2.5, 96, 1, true), belt(mats.kasi, 32, 2), H + 2.9);
  add(new THREE.CylinderGeometry(6.62, 6.4, 0.3, 96), mats.das, H + 4.25);
  const winG = extrude(archShape(0.95, 1.05, 1.62), 0.12, 0, 10), wins = new THREE.InstancedMesh(winG, mats.vitraj, 16);
  const wfS = archInto(new THREE.Shape(), 1.3, 1.08, 1.84, 0, -0.16); wfS.holes.push(archInto(new THREE.Path(), 0.95, 1.05, 1.62));
  const wf = new THREE.InstancedMesh(extrude(wfS, 0.2, 0.01, 10), mats.sutun, 16);
  for (let i = 0; i < 16; i++) { Q.setFromAxisAngle(UP, (i * Math.PI) / 8 + Math.PI / 16); V.set(0, H + 2.02, 6.36).applyQuaternion(Q); wins.setMatrixAt(i, M4.compose(V, Q, S)); wf.setMatrixAt(i, M4); }
  body.add(wins, wf);
  add(dome(6.5, 8.2, 32, mobile ? 5 : 6), mats.gunbez, H + 4.4);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(6.32, 0.1, 10, 96), mats.qizil); hoop.rotation.x = Math.PI / 2; hoop.position.y = H + 4.46; body.add(hoop);
  const fin = finial(mats.qizil, 1.25); fin.name = 'elem'; fin.position.y = H + 12.45; body.add(fin);

  yield;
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
  yield;
  // Suda əks: binanın güzgü nüsxəsi (material və həndəsə ortaqdır)
  const mir = real.clone(true); mir.scale.y = -1; mir.traverse((o) => { o.castShadow = o.receiveShadow = false; }); root.add(mir);
  const mirLeaves: THREE.Object3D[][] = [];
  mir.children[0].children.filter((c) => c.name === 'tay').forEach((f) => mirLeaves.push(f.children.filter((c) => c.type === 'Group')));
  const insides = [inside, mir.children[0].getObjectByName('ic')!];
  const fins = [fin, mir.children[0].getObjectByName('elem')!];

  // Sahil: qum-ot halqası, sərvlər və çiçəkli ağaclar
  const shore = new THREE.Mesh(new THREE.RingGeometry(38.2, 200, 96, 3), seth(new THREE.MeshStandardMaterial({ color: '#7a975c', roughness: 1 }))); shore.rotation.x = -Math.PI / 2; shore.position.y = 0.35; shore.receiveShadow = true; root.add(shore);
  const edge = new THREE.Mesh(flatRing(37.6, 39, 0.75), mats.das); edge.position.y = 0; root.add(edge);
  const rnd = mulberry(11), nC = mobile ? 90 : 170, D3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // Sərv: tünd özək və yuxarı baxan iynəyarpaq lövhələri
  const cyR = (h: number) => (h < 0.12 ? 0.35 + h * 5.4 : Math.pow(1 - (h - 0.12) / 0.88, 0.72)) * 0.98;
  const cyG = tac(mobile ? 80 : 150, (i, r) => { const h = 0.05 + (i / (mobile ? 80 : 150)) * 0.95, a = i * 2.4 + r() * 0.6, q = cyR(h) * (0.8 + r() * 0.18), d = D3(Math.cos(a), 0.55 + h * 0.6, Math.sin(a)).normalize(); return { p: D3(Math.cos(a) * q, h * 7.8, Math.sin(a) * q), d: D3(d.x * 0.35, 1.2, d.z * 0.35).normalize().lerp(d, 0.5).normalize(), s: 1.5 - h * 0.6, l: 0.62 + h * 0.3 + r() * 0.25 }; },
    new THREE.LatheGeometry([0, 0.06, 0.14, 0.35, 0.6, 0.82, 1].map((h) => new THREE.Vector2(Math.max(0.01, cyR(h) * 0.72), h * 7.7)), 8), () => 0.42, 3);
  const cyp = new THREE.InstancedMesh(cyG, yarpaqMat('serv'), nC);
  yield;
  // Çiçəkli ağac: üç topadan ibarət tac, nazik gövdə
  const top = [[0, 0.1, 0, 1], [0.72, -0.18, 0.3, 0.72], [-0.6, -0.1, -0.42, 0.78], [-0.1, 0.62, 0.2, 0.62]], blob = (k: number) => { const g = mergeGeometries(top.map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r * k, 1).translate(x, y, z)))!; return g; };
  const blG = tac(mobile ? 90 : 170, (_, r) => { const t = top[Math.floor(r() * 4)], d = D3(r() - 0.5, r() * 0.95 - 0.3, r() - 0.5).normalize(), p = D3(t[0], t[1], t[2]).addScaledVector(d, t[3] * 0.94); return { p, d: p.clone().add(D3(0, 0.35, 0)).normalize(), s: 0.66 + r() * 0.24, l: 0.62 + Math.max(0, p.y + 0.5) * 0.36 + r() * 0.16 }; }, blob(0.8), (y) => 0.42 + Math.max(0, y + 0.6) * 0.2, 7);
  yield;
  const nB = mobile ? 80 : 170, blM = yarpaqMat('cicek'), bl = new THREE.InstancedMesh(blG, blM, nB), tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.17, 1.9, 7), new THREE.MeshStandardMaterial({ color: '#6b4c36', roughness: 1 }), nB);
  const c1 = col('#2c6b4c'), c2 = col('#5d9555'), c3 = [col('#ffb9b6'), col('#ffe3da'), col('#7fae58'), col('#5a9a5a')];
  // Kameranın gəldiyi yol (ön tərəf) açıqdır; telefonda kamera 42 radiusda dolanır, ağaclar ondan kənarda qalır
  const spot = () => { for (;;) { const a = rnd() * Math.PI * 2, r = (mobile ? 48 : 41) + Math.pow(rnd(), 1.5) * 95; if (Math.abs(Math.atan2(Math.sin(a + 0.32), Math.cos(a + 0.32))) > 0.78 || r > 88) return [a, r]; } };
  for (let i = 0; i < nC; i++) { const [a, r] = spot(), k = 0.75 + rnd() * 0.75; V.set(Math.sin(a) * r, 0.3, Math.cos(a) * r); Q.setFromAxisAngle(UP, rnd() * 6); cyp.setMatrixAt(i, M4.compose(V, Q, S.set(k, k * (0.95 + rnd() * 0.4), k))); cyp.setColorAt(i, c1.clone().lerp(c2, rnd())); }
  for (let i = 0; i < nB; i++) { const [a, r] = spot(), k = 1.15 + rnd() * 1.1; Q.setFromAxisAngle(UP, rnd() * 6); V.set(Math.sin(a) * r, 0.3 + k * 0.8, Math.cos(a) * r); tk.setMatrixAt(i, M4.compose(V, Q, S.set(k, k, k))); V.y = 0.3 + k * 2.15; bl.setMatrixAt(i, M4.compose(V, Q, S.set(k * 1.05, k, k * 1.05))); bl.setColorAt(i, c3[Math.floor(rnd() * 4)]); }
  root.add(cyp, bl, tk); S.set(1, 1, 1);
  yield;
  // Küləyin apardığı ləçəklər: suyun və körpünün üstündən keçir
  const nP = mobile ? 70 : 160, pp = new Float32Array(nP * 3), ps = new Float32Array(nP); for (let i = 0; i < nP; i++) { pp.set([(rnd() - 0.5) * 70, rnd() * 14, (rnd() - 0.5) * 70], i * 3); ps[i] = rnd(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('s', new THREE.BufferAttribute(ps, 1));
  const pU = { t: { value: 0 }, px: { value: 900 }, k: { value: 1 } };
  const petals = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pU, vertexShader: 'attribute float s; uniform float t,px; varying float a,f; void main(){ vec3 p=position; float q=t*(.35+s*.3); p.x=mod(p.x+q*2.2+35.+sin(t*.7+s*40.)*1.4,70.)-35.; p.y=.3+mod(p.y-q*.9,14.); p.z+=sin(t*.5+s*60.)*1.8; a=t*(1.2+s*2.)+s*30.; f=smoothstep(.3,1.4,p.y)*smoothstep(14.,11.,p.y)*smoothstep(35.,29.,abs(p.x)); vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(px*(.13+s*.09)/-m.z,1.,26.); f*=smoothstep(3.,9.,-m.z); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying float a,f; uniform float k; void main(){ vec2 u=gl_PointCoord-.5; float c=cos(a),s=sin(a); u=mat2(c,-s,s,c)*u; u.x*=1.7+.9*sin(a*1.7); float d=length(u+vec2(0.,.12*u.y)); if(d>.46) discard; vec3 col=mix(vec3(1.,.86,.83),vec3(.93,.5,.52),d*1.5); gl_FragColor=vec4(col*k,f*.92);\n#include <colorspace_fragment>\n }' }));
  petals.frustumCulled = false; petals.renderOrder = 3; root.add(petals);

  // Pəncərə və qapılardan süzülən işıq
  const hTex = new THREE.CanvasTexture(halo('rgba(255,205,125,1)'));
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: hTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glowS.scale.set(9, 11, 1); root.add(glowS);

  // Binanın gövdəsinə toxunmaq da içəri aparır
  const govde = new THREE.Mesh(new THREE.CylinderGeometry(9.8, 9.8, 21, 16)); govde.position.y = 11.5; govde.visible = false; root.add(govde);
  const open = gates.map(() => 0), target = gates.map(() => 0);
  return {
    root, open, target, Y0,
    /** Klik üçün: şüanın kəsdiyi qapının nömrəsi */
    pick(ray: THREE.Raycaster) { return ray.intersectObjects(picks, false)[0]?.object.userData.i ?? -1; },
    pickBody(ray: THREE.Raycaster) { return ray.intersectObject(govde, false).length > 0; },
    tick(time: number, px: number, night: number) { pU.t.value = time; pU.px.value = px; pU.k.value = 1 - night * 0.45; },
    update(dt: number, night: number, camAngle: number, active: number) {
      let moved = false;
      leaves.forEach((x) => {
        const n = damp(open[x.i], target[x.i], 3.6, dt); if (Math.abs(n - open[x.i]) > 1e-4) moved = true; open[x.i] = n;
        const a = n * 1.42; x.l.rotation.y = a; x.r.rotation.y = -a;
        const m = mirLeaves[x.i]; if (m) { m[0].rotation.y = a; m[1].rotation.y = -a; }
      });
      const mo = Math.max(...open); insides.forEach((g) => { g.visible = mo > 0.015; }); const gk = Math.min(1, mo * 1.6) * (0.85 + night * 0.25); inK.forEach(([m, k]) => { m.emissiveIntensity = k * gk; }); endM.color.setScalar(gk * 0.92); lmM.emissiveIntensity = 1.9 * gk;
      fins.forEach((f) => { f.rotation.y = camAngle; });
      const a = (active * Math.PI) / 4, o = active >= 0 ? open[active] : 0;
      glowS.position.set(Math.sin(a) * (AP + 0.9), Y0 + 2.9, Math.cos(a) * (AP + 0.9)); (glowS.material as THREE.SpriteMaterial).opacity = o * (0.03 + night * 0.3);
      return moved;
    },
  };
}
function flatRing(a: number, b: number, h: number) { const s = new THREE.Shape(); s.absarc(0, 0, b, 0, Math.PI * 2, false); const p = new THREE.Path(); p.absarc(0, 0, a, 0, Math.PI * 2, true); s.holes.push(p); const g = extrude(s, h, 0, 64); g.rotateX(-Math.PI / 2); return g; }
/** Dəhlizin sonu: işıqlı tağ */
function sonIsiq() { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 150, 4, 64, 150, 150); g.addColorStop(0, '#fff6dc'); g.addColorStop(0.25, '#ffdf9d'); g.addColorStop(0.7, '#e39a44'); g.addColorStop(1, '#a85f25'); x.fillStyle = g; x.fillRect(0, 0, 128, 256); return c; }
export { PAL, SETH };
