// Ana səhifənin 3D səyahəti. Sürüşmə kameranı bina ətrafında, içəridə, tağların arasında və bağda gəzdirir.
// Mətnlər həmişə adi HTML-dir: 3D işləməsə də (köhnə cihaz, "az hərəkət", ayardan söndürmə) səhifə tam oxunur.
import * as THREE from 'three';
import { SETH, clamp, damp, environment, hisse, lerp, materials, smooth, tam, type Son } from './kit';
import { hills, makeSky, makeWater } from './sky';
import { AP, makePavilion } from './pavilion';
import { makeHall, type Volume } from './hall';
import { GAP, makeColonnade } from './colonnade';
import { makeMound, makeTree } from './tree';

type Stage = 'giris' | 'bugun' | 'qapilar' | 'ref' | 'nur' | 'zaman' | 'bag';
type World = 'cole' | 'salon' | 'yol' | 'bag';
const WORLD: Record<Stage, World> = { giris: 'cole', bugun: 'cole', qapilar: 'cole', ref: 'salon', nur: 'salon', zaman: 'yol', bag: 'bag' };
const VEIL: Record<World, string> = { cole: '#ffe9c4', salon: '#ffe3b4', yol: '#0a1640', bag: '#ffe7c0' };

export async function mountHome(canvas: HTMLCanvasElement, still: boolean) {
  const mobile = matchMedia('(max-width: 820px)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  await Promise.allSettled([document.fonts.load('600 46px "Reem Kufi Variable"', 'Əğışçöü'), document.fonts.load('600 46px "Reem Kufi Variable"', 'abc')]);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.debug.checkShaderErrors = !!import.meta.env.DEV; // yoxlama brauzeri şeyderi gözləməyə məcbur edir
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.1, 900);
  const nefes = () => new Promise((r) => setTimeout(r)); await nefes();
  scene.environment = environment(renderer); await nefes();
  const sky = makeSky(scene, mobile), mats = await hisse(materials());
  Object.assign(sky.sun.shadow.camera, { left: -26, right: 26, top: 30, bottom: -20, near: 5, far: 130 });
  sky.sun.castShadow = true; sky.sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); sky.sun.shadow.bias = -0.0006; sky.sun.shadow.normalBias = 0.05;

  /* Məlumat səhifənin öz HTML-indən oxunur: bir mənbə, iki görünüş */
  const css = getComputedStyle(document.documentElement);
  const gateEls = [...document.querySelectorAll<HTMLElement>('[data-gate]')], volEls = [...document.querySelectorAll<HTMLElement>('[data-vol]')], yearEls = [...document.querySelectorAll<HTMLElement>('[data-ev]')];
  const v3 = (n: string) => { let x = css.getPropertyValue(n).trim(); const m = x.match(/^var\((--[\w-]+)\)$/); if (m) x = css.getPropertyValue(m[1]).trim(); return x || '#1b3f8f'; };
  const vols: Volume[] = volEls.map((e) => ({ seed: e.dataset.seed!, basliq: e.dataset.basliq!, bg: v3(`--cild-${e.dataset.tema}-bg`), ink: v3(`--cild-${e.dataset.tema}-ink`), acc: v3(`--cild-${e.dataset.tema}-acc`) }));

  const cole = new THREE.Group(), pav = await hisse(makePavilion(mats, gateEls.map((e) => ({ colour: v3(`--k-${e.dataset.gate}`), ad: e.querySelector('.g-ad')!.textContent! })), mobile));
  const hl = hills(), water = makeWater(sky, new THREE.RingGeometry(11, 38.6, 96, 1)); water.mesh.position.y = 0.02; cole.add(pav.root, water.mesh);
  scene.add(cole, hl);
  // Qalan aləmlər ilk kadrdan sonra qurulur ki, səhifə tez açılsın
  let hall!: Son<typeof makeHall>, way!: ReturnType<typeof makeColonnade>, tree!: ReturnType<typeof makeTree>;
  const salon = new THREE.Group(), yol = new THREE.Group(), bag = new THREE.Group(); scene.add(salon, yol, bag); salon.visible = yol.visible = bag.visible = false;
  const wide = makeWater(sky, new THREE.CircleGeometry(215, 64)); wide.mesh.position.y = 0.02;
  const steps: Generator<unknown, void>[] = [
    (function* () { hall = yield* makeHall(mats, vols, mobile); salon.add(hall.root); })(),
    (function* () { way = makeColonnade(mats, yearEls.map((e) => e.dataset.ev!), mobile); yield; yol.add(way.root); })(),
    (function* () {
      tree = makeTree(4, mobile ? 0.8 : 1.25); yield; const isle = new THREE.Group(), md = makeMound(mats.das, 2.6); md.position.y = 0.42; tree.root.position.y = 0.88; tree.root.scale.setScalar(1.35);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.7, 64), mats.das); base.position.y = 0.02; base.receiveShadow = true; isle.add(base, md, tree.root); bag.add(isle);
      const mir = new THREE.Group(); mir.scale.y = -1; mir.add(base.clone(), md.clone()); const tm = tree.root.clone(false) as THREE.Group; tree.root.children.forEach((c) => { const k = c.clone(); if ((c as THREE.InstancedMesh).isInstancedMesh) { (k as THREE.InstancedMesh).instanceMatrix = (c as THREE.InstancedMesh).instanceMatrix; } k.castShadow = false; tm.add(k); }); mir.add(tm); mir.traverse((o) => { o.castShadow = o.receiveShadow = false; }); bag.add(mir);
    })(),
  ];
  const ready = () => !steps.length, qur = () => { const g = steps[0]; if (g) { tam(g); steps.shift(); } };
  /** Aləmi görünməzdən əvvəl hazırla: şeyderlər arxa planda yığılır, toxumalar və həndəsə hissə-hissə yüklənir. Yoxsa ilk girişdə kadr donur */
  const kadr = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r)));
  /** Qrupdakı bütün toxumalar; `ms` verilsə, çəkilən obyektləri də ora yığır */
  const toxumalar = (g: THREE.Object3D, ms?: THREE.Object3D[]) => { const tx = new Set<THREE.Texture>(); g.traverse((o) => { const m = (o as THREE.Mesh).material; if (!m) return; if (ms && o.visible) ms.push(o); [m].flat().forEach((x) => Object.values(x).forEach((v) => { if ((v as THREE.Texture)?.isTexture) tx.add(v as THREE.Texture); })); }); return tx; };
  /** Kiçik işlər növbəsi: hər kadrda biri, adi çəkilişdən bir an əvvəl */
  const isler: (() => void)[] = [];
  const isit = async (g: THREE.Group, w: World) => {
    const su = w === 'salon' ? null : wide.mesh, sun = sky.sun;
    /** İşıqları həmin aləmdəki kimi qur, işi gör, dərhal geri qaytar */
    const kimi = <T,>(fn: () => T): T => { const o = [sun.visible, sky.hemi.visible, sun.castShadow] as const; sun.visible = sky.hemi.visible = w !== 'salon'; sun.castShadow = w !== 'yol'; try { return fn(); } finally { [sun.visible, sky.hemi.visible, sun.castShadow] = o; } };
    if (world === w) return;
    if (su && world !== 'yol' && world !== 'bag') g.add(su);
    const p = kimi(() => { scene.remove(g); g.visible = true; try { return renderer.compileAsync(g, cam, scene); } finally { g.visible = false; scene.add(g); } });
    await Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
    const ms: THREE.Object3D[] = [], tx = toxumalar(g, ms);
    for (const t of tx) isler.push(() => { if (world !== w) renderer.initTexture(t); });
    for (let i = 0; i < ms.length; i += 10) isler.push(() => {
      if (world === w) return;
      const part = new Set(ms.slice(i, i + 10)), fc = [...part].map((o) => o.frustumCulled), cv = [cole.visible, hl.visible];
      kimi(() => { // bir piksellik çəkiliş: ekranda görünmür, arxasınca adi kadr çəkilir
        ms.forEach((o) => (o.visible = part.has(o))); part.forEach((o) => (o.frustumCulled = false)); cole.visible = hl.visible = false; g.visible = true;
        renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);
        try { renderer.render(scene, cam); } finally { renderer.setScissorTest(false); ms.forEach((o) => (o.visible = true)); [...part].forEach((o, n) => (o.frustumCulled = fc[n])); g.visible = false; [cole.visible, hl.visible] = cv; }
      });
    });
    await new Promise<void>((r) => isler.push(r));
  };
  /** Növbəti aləmi kadrların arasında qur. İstifadəçi ora tez çatsa, qur() qalanını dərhal bitirir */
  const qurYavas = async () => { const g = steps[0]; if (!g) return; for (;;) { const t = performance.now(); let d = false; do d = !!g.next().done; while (!d && performance.now() - t < 4); if (steps[0] !== g) return; if (d) { steps.shift(); return; } await kadr(); } };
  let isinir = false;
  const hazirla = async () => { isinir = true; try { for (const [g, w] of [[salon, 'salon'], [yol, 'yol'], [bag, 'bag']] as const) { await kadr(); if (!g.children.length) await qurYavas(); await kadr(); await isit(g, w); } } catch (e) { console.warn('Hazırlıq alınmadı', e); } finally { isinir = false; } };

  /* ---------- Bölmələr və gediş ---------- */
  const secs = [...document.querySelectorAll<HTMLElement>('[data-stage]')], names = secs.map((s) => s.dataset.stage as Stage);
  let marks: { s: number; e: number }[] = [], vw = 1, vh = 1, dprMax = Math.min(devicePixelRatio || 1, mobile ? 1.7 : 1.75), dpr = Math.min(dprMax, 1.3);
  const measure = () => { const y = scrollY; marks = secs.map((s) => { const r = s.getBoundingClientRect(), a = r.top + y; return { s: a, e: Math.max(a, a + r.height - vh) }; }); };
  const resize = () => { vw = canvas.clientWidth; vh = canvas.clientHeight; cam.aspect = vw / vh; renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); measure(); shadow = true; dirty = true; };
  /** Mövqe: cüt ədədlər bölmənin içi, tək ədədlər iki bölmənin arası */
  const journey = () => {
    const y = scrollY; let j = 0;
    marks.forEach((m, i) => { const nx = marks[i + 1]; if (y >= m.s) { j = 2 * i + (m.e > m.s ? clamp((y - m.s) / (m.e - m.s)) : 0); if (nx && y > m.e) j = 2 * i + 1 + clamp((y - m.e) / Math.max(1, nx.s - m.e)); if (nx && y === m.e && m.e === m.s) j = 2 * i + 1; } });
    return j;
  };
  interface Pose { p: THREE.Vector3; t: THREE.Vector3; fx: number; fy: number; fov: number; tod: number }
  const N = gateEls.length, hold = (x: number, n: number) => { const k = clamp(x) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i; return i + (i < n - 1 ? smooth((f - 0.62) / 0.38) : 0); };
  const gateAt = (p: number) => hold(p, N), volAt = (p: number) => hold(p, vols.length || 1);
  const orbit = (a: number, r: number, y: number, ty: number, tr = 0) => [new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), new THREE.Vector3(Math.sin(a) * tr, ty, Math.cos(a) * tr)] as const;
  const P = vwide();
  function vwide() { return () => vw / vh > 0.95; }
  const night0 = () => document.documentElement.dataset.theme === 'gece';
  const pose = (st: Stage, p: number): Pose => {
    const w = P(), n = night0();
    switch (st) {
      case 'giris': { const [a, b] = orbit(-0.2, w ? 50 : 80, 5.4, w ? 9.6 : 9.5); return { p: a, t: b, fx: w ? 0.225 : 0, fy: w ? 0.02 : -0.02, fov: 42, tod: n ? 4 : 0 }; }
      case 'bugun': { const [a, b] = orbit(-0.62, w ? 62 : 86, 12.5, w ? 10.4 : 9.4); return { p: a, t: b, fx: 0, fy: w ? 0.1 : 0.2, fov: 42, tod: n ? 4 : 1 }; }
      case 'qapilar': { const g = gateAt(p), [a, b] = orbit((g * Math.PI) / 4, w ? 27 : 42, 4.8, w ? 6.4 : 7.4, 3); return { p: a, t: b, fx: w ? 0.17 : 0, fy: w ? 0 : 0.25, fov: 42, tod: n ? 4 : 1.2 + clamp(p) * 1.8 }; }
      case 'ref': { const a = hall ? hall.angle(volAt(p)) : 0; return { p: new THREE.Vector3(-Math.sin(a) * (w ? 1.1 : 2.4), 2.75, Math.cos(a) * (w ? 1.1 : 2.4)), t: new THREE.Vector3(Math.sin(a) * 6, 2.45, -Math.cos(a) * 6), fx: w ? 0.225 : 0, fy: w ? 0 : 0.2, fov: w ? 43 : 60, tod: 2 }; }
      case 'nur': { const a = smooth(p) * 0.22; return { p: new THREE.Vector3(Math.sin(a - 0.11) * -3.4, 1.7, 3.4), t: new THREE.Vector3(0, w ? 11.5 : 11, -5), fx: 0, fy: 0, fov: w ? 60 : 72, tod: 4 }; }
      case 'zaman': { const z = 9.5 - hold(p, yearEls.length || 1) * GAP; return { p: new THREE.Vector3(Math.sin(p * 9) * 0.35, 3, z), t: new THREE.Vector3(0, w ? 5.3 : 5, z - 14), fx: 0, fy: w ? 0.05 : 0.1, fov: w ? 50 : 62, tod: 4 + clamp((p - 0.35) / 0.65) * 0.72 }; }
      default: { const a = 0.35 + p * 0.7; return { p: new THREE.Vector3(Math.sin(a) * (w ? 15 : 25), 4.2, Math.cos(a) * (w ? 15 : 25)), t: new THREE.Vector3(0, 4, 0), fx: w ? 0.24 : 0, fy: w ? 0 : 0.27, fov: 40, tod: n ? 4 : 5 }; }
    }
  };
  /** Mişkat: salonun divarındakı taxça və içindəki çıraq. Rəfdən ayəyə keçəndə kamera bir an onun qarşısında dayanır */
  const miskat = (): Pose => ({ p: new THREE.Vector3(0, 3.7, P() ? -6.4 : -5.2), t: new THREE.Vector3(0, P() ? 3.95 : 3.6, -15), fx: 0, fy: 0, fov: P() ? 46 : 62, tod: 4 });
  /** İstifadəçi səhnəni əli ilə çevirir (sürüşdürmə); buraxanda kamera öz yerinə qayıdır */
  const HEDD: Record<Stage, [number, number]> = { giris: [-0.55, 0.45], bugun: [-0.3, 0.6], qapilar: [-1.1, 1.1], ref: [-0.6, 0.6], nur: [-0.5, 0.5], zaman: [-0.3, 0.3], bag: [-1.4, 1.4] };
  const cevir = (v: THREE.Vector3, c: THREE.Vector3, a: number) => { const x = v.x - c.x, z = v.z - c.z, s = Math.sin(a), k = Math.cos(a); v.x = c.x + x * k + z * s; v.z = c.z - x * s + z * k; };
  const mix = (a: Pose, b: Pose, t: number): Pose => ({ p: a.p.clone().lerp(b.p, t), t: a.t.clone().lerp(b.t, t), fx: lerp(a.fx, b.fx, t), fy: lerp(a.fy, b.fy, t), fov: lerp(a.fov, b.fov, t), tod: lerp(a.tod, b.tod, t) });

  const veil = document.querySelector<HTMLElement>('[data-veil]')!;
  const yazilan = new Map<string, string>(), yaz = (e: HTMLElement | null, k: string, v: string) => { if (!e || yazilan.get(k) === v) return; yazilan.set(k, v); e.style.setProperty(k, v); };
  let kolgeT = -9;
  let j = 0, dirty = true, shadow = true, world: World | '' = '', px = 0, py = 0, tx = 0, ty = 0, treeG = 0, hoverGate = -1, tShadow = -1;
  const dots = [...document.querySelectorAll<HTMLElement>('[data-dots] button')];
  const setOn = (els: HTMLElement[], k: number) => els.forEach((e, i) => e.classList.toggle('is-on', i === k));
  /* Uçuş: qapıya və ya "İçəri keç"ə basanda kamera binanı qısa yolla dolanıb həmin qapıdan içəri girir */
  interface Ucus { g: number; t0: number; ms: number; a: number; r: number; y: number; ty: number; fx: number; fy: number; fov: number; son: () => void }
  let ucus: Ucus | null = null, perde = 0;
  const ucusPoz = (u: Ucus, tod: number): Pose => {
    const t = clamp((performance.now() - u.t0) / u.ms), k1 = smooth(t / 0.58), k2 = Math.pow(clamp((t - 0.3) / 0.7), 1.7), a = lerp(u.a, (u.g * Math.PI) / 4, k1), r = lerp(lerp(u.r, AP + 11, k1), AP - 3.6, k2), y = lerp(u.y, 2.9, k1);
    const tr = lerp(3, -4, k2), s = 1 - k1; perde = smooth((t - 0.74) / 0.24);
    return { p: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), t: new THREE.Vector3(Math.sin(a) * tr, lerp(u.ty, 3.1, k1), Math.cos(a) * tr), fx: u.fx * s, fy: u.fy * s, fov: lerp(u.fov, 50, k1), tod };
  };
  const uc = (g: number, son: () => void) => {
    if (ucus) return; const st = names[Math.floor(j / 2)], ps = pose(st, Math.floor(j) % 2 ? 1 : j - Math.floor(j)); let a = Math.atan2(cam.position.x, cam.position.z); const h = (g * Math.PI) / 4; a = h + Math.atan2(Math.sin(a - h), Math.cos(a - h));
    ucus = { g, t0: performance.now(), ms: 1700 + Math.abs(a - h) * 420, a, r: Math.hypot(cam.position.x, cam.position.z), y: cam.position.y, ty: ps.t.y, fx: ps.fx, fy: ps.fy, fov: ps.fov, son }; document.documentElement.classList.add('ucur'); intro = 0; drag = dragT = 0;
  };
  /** Ən yaxın qapıdan salona */
  const iceri = () => { const st = names[Math.floor(j / 2)], a = Math.atan2(cam.position.x, cam.position.z); uc(st === 'qapilar' ? Math.max(0, onG) : (Math.round(a / (Math.PI / 4)) + N) % N, () => { scrollTo({ top: marks[names.indexOf('ref')].s + 2, behavior: 'instant' }); j = journey(); const h = document.getElementById('hs-h'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }); };
  let drag = 0, dragT = 0, held = false, dragAt = 0, intro = still || scrollY > 40 ? 0 : 1, introT = 0;
  const refEl = document.querySelector<HTMLElement>('[data-stage=ref]'), nurEl = document.querySelector<HTMLElement>('[data-nur-text]'), O = new THREE.Vector3(), mRay = new THREE.Raycaster(), mV = new THREE.Vector2();
  let zk = 0, onG = -2, onV = -2, onE = -2;

  function frame(dt: number, time: number) {
    const i = Math.min(names.length - 1, Math.floor(j / 2)), odd = Math.floor(j) % 2 === 1, f = j - Math.floor(j), cur = names[i], next = names[i + 1];
    let ps: Pose, st: Stage = cur, sp = odd ? 1 : f, veilK = 0;
    if (!odd || !next) ps = pose(cur, odd ? 1 : f);
    else if (cur === 'ref' && next === 'nur') {
      // Rəf → mişkat → günbəz
      const m = miskat(); ps = f < 0.56 ? mix(pose('ref', 1), m, smooth(f / 0.4)) : mix(m, pose('nur', 0), smooth((f - 0.56) / 0.44)); ps.p.y += 1.5 * Math.sin(Math.PI * clamp(f / 0.4)); /* cildlərin üstündən keçir */ if (f > 0.8) { st = next; sp = 0; }
    }
    else if (WORLD[cur] === WORLD[next]) { ps = mix(pose(cur, 1), pose(next, 0), smooth(f)); if (f > 0.5) { st = next; sp = 0; } }
    else {
      // Aləm dəyişir: kamera irəli gedir, işıq pərdəsi keçidi örtür
      veilK = smooth(1 - Math.abs(f - 0.5) / 0.32); yaz(veil, 'background', VEIL[WORLD[next]]);
      if (f < 0.5) {
        ps = pose(cur, 1); const k = smooth(f / 0.5);
        if (cur === 'qapilar') { const a = (N - 1) * (Math.PI / 4), r = lerp(P() ? 27 : 42, AP - 1.5, k), [q, t] = orbit(a, r, lerp(4.8, 3.6, k), lerp(P() ? 6.4 : 7.4, 3.6, k), 3); ps = { ...ps, p: q, t, fx: ps.fx * (1 - k), fy: ps.fy * (1 - k) }; }
        else if (cur === 'zaman') { ps.p.z -= k * 9; ps.t.z -= k * 9; }
        else ps.p.lerp(ps.t, k * 0.25);
      } else { st = next; sp = 0; ps = pose(next, 0); const k = 1 - smooth((f - 0.5) / 0.5); if (next === 'bag') { ps.p.multiplyScalar(1 + k * 0.5); } else if (next === 'zaman') { ps.p.z += k * 7; ps.t.z += k * 7; } else { ps.p.y += k * 1.2; ps.fov += k * 10; } }
    }
    if (!ready() && WORLD[st] !== 'cole') { while (steps.length) qur(); }
    const w = WORLD[st];
    if (w !== world) {
      world = w; if (w === 'salon') hall.wave(); SETH.uAO.value = w === 'cole' ? 1 : 0; cole.visible = w === 'cole'; salon.visible = w === 'salon'; yol.visible = w === 'yol'; bag.visible = w === 'bag'; hl.visible = w !== 'salon';
      sky.visible(w !== 'salon'); sky.hemi.visible = w !== 'salon'; scene.fog!.name = ''; (yol.visible ? yol : bag).add(wide.mesh); shadow = true; kolgeT = -9;
      const b = w === 'bag'; Object.assign(sky.sun.shadow.camera, b ? { left: -9, right: 9, top: 10, bottom: -6 } : { left: -26, right: 26, top: 30, bottom: -20 }); sky.sun.shadow.camera.updateProjectionMatrix(); sky.sun.castShadow = w !== 'yol';
    }
    yaz(refEl, '--cix', (cur === 'ref' && odd ? 1 - smooth((f - 0.08) / 0.26) : 1).toFixed(3));

    if (ucus) { ps = ucusPoz(ucus, ps.tod); dirty = true; } else if (perde > 0) { perde = perde < 0.004 ? 0 : damp(perde, 0, 3.4, dt); dirty = true; }
    yaz(veil, 'opacity', Math.max(veilK, perde).toFixed(3)); if (perde > veilK) yaz(veil, 'background', VEIL.salon);
    // Açılış: kamera uzaqdan yaxınlaşır, günbəzin pəncərələri yanır
    if (intro > 0) { introT ||= performance.now(); intro = Math.max(0, 1 - (performance.now() - introT) / 2800); if (cur !== 'giris') intro = 0; const k = 1 - Math.pow(1 - intro, 3); ps.p.multiplyScalar(1 + 0.3 * k); ps.p.y += 7 * k; dirty = true; }
    // Əl ilə çevirmə: çöldə və bağda mərkəz ətrafında, içəridə baxış istiqaməti
    if (!held && performance.now() - dragAt > 900) dragT = damp(dragT, 0, 1.5, dt);
    const [d0, d1] = HEDD[st]; dragT = clamp(dragT, d0, d1); drag = damp(drag, dragT, 9, dt);
    if (Math.abs(drag) > 1e-4) { if (world === 'cole' || world === 'bag') { cevir(ps.p, O, -drag); cevir(ps.t, O, -drag); } else cevir(ps.t, ps.p, drag); }
    // Kamera, göstəricinin yüngül təsiri ilə
    px = damp(px, tx, 3, dt); py = damp(py, ty, 3, dt);
    const dist = ps.p.distanceTo(ps.t), rt = new THREE.Vector3().subVectors(ps.t, ps.p).cross(cam.up).normalize();
    cam.position.copy(ps.p).addScaledVector(rt, px * dist * 0.035); cam.position.y += -py * dist * 0.02; if (world !== 'salon') cam.position.y = Math.max(1.1, cam.position.y);
    cam.lookAt(ps.t); cam.fov = ps.fov; cam.setViewOffset(vw, vh, -ps.fx * vw, ps.fy * vh, vw, vh); cam.updateProjectionMatrix();
    if (world !== 'salon') {
      const md = new THREE.Vector3().subVectors(ps.t, ps.p).setY(0).normalize(), sd = new THREE.Vector3().crossVectors(md, cam.up);
      md.addScaledVector(sd, world === 'cole' ? (P() ? -0.17 : 0.13) : world === 'yol' ? 0.3 : -0.12); md.y = P() ? 0.36 : world === 'cole' ? 0.4 : 0.5; sky.moon.scale.setScalar(P() ? 1 : 0.62);
      sky.set(ps.tod, md, cam);
      if (Math.abs(ps.tod - tShadow) > 0.03) { tShadow = ps.tod; shadow = true; }
      mats.isiq.emissiveIntensity = lerp(0.35, 1.5, sky.state.night); mats.vitraj.emissiveIntensity = lerp(0.55, 2.1, sky.state.night) * (1 - 0.75 * smooth(intro * 1.4));
    } else scene.environmentIntensity = lerp(0.62, 0.22, st === 'nur' ? 1 : cur === 'ref' && odd ? smooth(f * 1.7) : 0);

    // Qapılar
    const gi = cur === 'qapilar' || (st === 'qapilar') ? (odd ? (cur === 'qapilar' ? N - 1 : 0) : Math.round(gateAt(f))) : -1;
    if (world === 'cole') {
      pav.target.forEach((_, k) => { pav.target[k] = st === 'qapilar' ? (k === gi ? 1 : hoverGate === k ? 0.5 : 0) : hoverGate === k ? 0.7 : 0; });
      if (ucus) pav.target.forEach((_, k) => { pav.target[k] = k === ucus!.g ? 1 : 0; });
      if (pav.update(dt, sky.state.night, Math.atan2(cam.position.x, cam.position.z), ucus ? ucus.g : gi)) shadow = true;
    }
    const gx = names.indexOf('qapilar'), gOn = cur === 'qapilar' && !odd ? Math.round(gateAt(f)) : i < gx || (i === gx - 1) ? 0 : N - 1; if (gOn !== onG) { onG = gOn; setOn(gateEls, gOn); }
    const vx = names.indexOf('ref'), vc = cur === 'ref' ? volAt(odd ? 1 : f) : i < vx ? 0 : vols.length - 1, vOn = Math.round(vc); if (vOn !== onV) { onV = vOn; setOn(volEls, vOn); setOn(dots, vOn); }
    const ex = names.indexOf('zaman'), eOn = cur === 'zaman' ? Math.round(hold(odd ? 1 : f, yearEls.length)) : i < ex ? 0 : yearEls.length - 1; if (eOn !== onE) { onE = eOn; setOn(yearEls, eOn); document.querySelector<HTMLElement>('[data-chain-fill]')?.style.setProperty('--chain', String((eOn + 1) / yearEls.length)); }
    if (world === 'salon') {
      const nur = st === 'nur' ? (cur === 'nur' ? sp : 0) : 0, into = cur === 'ref' && odd ? f : cur === 'nur' ? 1 : 0;
      hall.update(dt, time, vc, into > 0.6 ? clamp(0.08 + nur * 1.35) * smooth((into - 0.62) / 0.3) : 0, 1 - smooth(into * 2.3), (vh * dpr) / (2 * Math.tan((ps.fov * Math.PI) / 360)), still, smooth((into - 0.26) / 0.2));
      if (coarse && !held) hall.glow(null); else { cam.updateMatrixWorld(); mRay.setFromCamera(mV.set(tx, -ty), cam); hall.glow(tx || ty ? mRay.ray : null); }
      yaz(nurEl, '--q', (0.02 + clamp(nur * 1.5) * 1.2 + smooth((into - 0.75) / 0.25) * 0.12).toFixed(3));
      hall.aim(hall.angle(vc));
    }
    if (world === 'yol') { zk = damp(zk, eOn, 2.6, dt); way.zencir(zk); if (Math.abs(zk - eOn) > 0.004) dirty = true; }
    if (world === 'bag') { const g = cur === 'bag' ? clamp(0.12 + (Math.max(0, scrollY - marks[i].s) / Math.max(1, marks[i].e - marks[i].s)) * 1.02) : 0.02 + smooth((f - 0.5) / 0.5) * 0.1; treeG = still ? 1 : damp(treeG, g, 2.2, dt); if (Math.abs(treeG - g) > 0.002) shadow = true; tree.grow(treeG, still ? 0 : 0.07, time); }

    water.tick(time); wide.tick(time); sky.tick(time, dpr); if (world === 'cole') pav.tick(time, (vh * dpr) / (2 * Math.tan((ps.fov * Math.PI) / 360)), sky.state.night);
    // Kölgə xəritəsi binanı yenidən çəkir: hərəkət zamanı saniyədə ən çox 14 dəfə
    if (shadow && (still || time - kolgeT > 0.07)) { renderer.shadowMap.needsUpdate = true; shadow = false; kolgeT = time; }
    renderer.render(scene, cam);
  }

  /* ---------- Kadr dövrü ---------- */
  resize();
  if (still) {
    // Az hərəkət: yalnız açılış mənzərəsi, sabit şəkil kimi
    j = 0; frame(1, 2); const again = () => { resize(); frame(1, 2); }; addEventListener('resize', again); new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return;
  }
  j = journey();
  // Çöl səhnəsinin şeyderləri yığılana qədər səhifə sərbəst qalır, səhnə sonra açılır
  await hisse((function* () { for (const t of toxumalar(cole)) { renderer.initTexture(t); yield; } })());
  await Promise.race([renderer.compileAsync(scene, cam).catch(() => {}), new Promise((r) => setTimeout(r, 6000))]);
  let prev = performance.now(), run = true, raf = 0, ara = 10, evvel = 0, bos2 = 0, agir = false, canliT = 0; const olcu: number[] = [];
  /**
   * Keyfiyyət cihaza görə seçilir. Kadrlar vaxtında çatırsa, çözünürlük bir pillə qalxır (dəyişmə yalnız səhnə sakit olanda baş verir ki, gözə dəyməsin).
   * Çatmırsa, dərhal bir pillə düşür və bir daha o həddə qayıtmır. Düşmək kömək etmirsə, titrək 45 əvəzinə sabit 30 kadr.
   */
  let yaxsi = 0, qalxacaq = false;
  const pille = (d: number) => { dpr = d; renderer.setPixelRatio(d); renderer.setSize(vw, vh, false); olcu.length = 0; };
  const uygunlas = (raw: number) => {
    if (isinir || raw > 1.5 || ara > 10) { olcu.length = 0; return; }
    if (olcu.push(raw) < (raw > 0.1 ? 8 : 24)) return; const q = olcu.sort((a, b) => a - b), m = q[q.length >> 1], p90 = q[Math.floor(q.length * 0.9)]; olcu.length = 0;
    if (m < 0.021) { evvel = 0; yaxsi = p90 < 0.022 ? yaxsi + 1 : 0; if (yaxsi > 2 && dpr < dprMax - 0.01) { qalxacaq = true; yaxsi = 0; } return; }
    yaxsi = 0; qalxacaq = false; dprMax = Math.max(0.75, Math.min(dprMax, dpr * 0.9));
    bos2 = evvel && m > evvel * 0.92 ? bos2 + 1 : 0; evvel = m;
    if (bos2 > 1 || dpr <= 0.75) { ara = 30; agir = m > 0.09; return; } // çox ağırdırsa, səhnə yalnız sürüşəndə çəkilir
    pille(Math.max(0.75, dpr * 0.82));
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const jt = journey(), rest = Math.abs(jt - j) < 0.0006 && Math.abs(tx - px) + Math.abs(ty - py) < 0.01 && Math.abs(drag) + Math.abs(dragT) < 0.002;
    const sakit = rest && !dirty; if (!sakit) canliT = now; if (sakit && agir && !isler.length && now - canliT > 1500) { prev = now; return; } if (now - prev < (sakit ? 30 : ara)) return; dirty = false; // sakit halda 30 kadr: batareyaya qənaət; 120 Hz ekranda 60
    const raw = (now - prev) / 1000, dt = Math.min(0.05, raw); prev = now; if (!sakit) uygunlas(raw); else { olcu.length = 0; if (qalxacaq) { qalxacaq = false; pille(Math.min(dprMax, dpr * 1.16)); } }
    // Uzaq sıçrayış (bölmə keçidi, geri düyməsi): bütün yolu uçmaq əvəzinə yaxına keç
    if (Math.abs(jt - j) > 2.2) j = jt - Math.sign(jt - j) * 0.35;
    j = rest ? jt : damp(j, jt, 7, dt);
    try { isler.shift()?.(); } catch (e) { console.warn('Hazırlıq addımı alınmadı', e); }
    frame(dt, now / 1000);
    if (ucus && performance.now() - ucus.t0 >= ucus.ms) { const u = ucus; ucus = null; perde = 1; u.son(); }
    if (!ucus && perde < 0.9) document.documentElement.classList.remove('ucur');
  };
  const play = () => { const on = !document.hidden; if (on === run && raf) return; run = on; if (on) { prev = performance.now(); raf = requestAnimationFrame(loop); } else { cancelAnimationFrame(raf); raf = 0; } };
  run = false; play(); setTimeout(hazirla, intro > 0 ? 3000 : 300); document.addEventListener('visibilitychange', play);
  let lw = innerWidth; addEventListener('resize', () => { if (coarse && innerWidth === lw && Math.abs(canvas.clientHeight - vh) < 2) { measure(); return; } lw = innerWidth; resize(); });
  new ResizeObserver(() => measure()).observe(document.body);
  new MutationObserver(() => { dirty = true; shadow = true; tShadow = -1; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); document.documentElement.classList.remove('has-3d'); });

  /* ---------- Toxunma və göstərici: qapıya və cildə birbaşa basmaq olar ---------- */
  const ray = new THREE.Raycaster(), hitAt = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((x / vw) * 2 - 1, -(y / vh) * 2 + 1), cam);
    if (world === 'cole') { const g = pav.pick(ray); return g >= 0 ? { g, href: gateEls[g].querySelector('a')!.href } : pav.pickBody(ray) ? { g: -1, ic: true, href: '' } : null; }
    if (world === 'salon') { const v = hall.pick(ray); return v >= 0 && names[Math.floor(j / 2)] === 'ref' ? { g: -1, v, href: volEls[v].querySelector('a')!.href } : null; }
    return null;
  };
  const free = (t: EventTarget | null) => !(t as HTMLElement)?.closest?.('a,button,input,dialog,.panel,header,footer,nav');
  let lastHit = 0;
  // Sürüşdürüb çevirmək: mətnin və düymələrin üstündə işləmir, telefonda şaquli sürüşmə səhifənindir (touch-action: pan-y)
  let sx = 0, sy = 0, d0x = 0, moved = false, pid = -1; const bos = (t: EventTarget | null) => free(t) && !(t as HTMLElement).closest?.('p,h1,h2,ol,ul,blockquote,figure,article');
  addEventListener('pointerdown', (e) => { moved = false; if (!e.isPrimary || e.button || ucus || !bos(e.target) || names[Math.floor(j / 2)] === 'qapilar') return; pid = e.pointerId; held = true; sx = e.clientX; sy = e.clientY; d0x = dragT; if (coarse) { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; } });
  addEventListener('pointermove', (e) => { if (!held || e.pointerId !== pid) return; const d = (e.clientX - sx) / vw; if (!moved) { if (Math.abs(e.clientX - sx) < 16 || Math.abs(e.clientX - sx) < Math.abs(e.clientY - sy) * 1.5) return; moved = true; sx = e.clientX; document.body.style.cursor = 'grabbing'; return; } dragT = d0x + d * (coarse ? 1.5 : 2.2); dragAt = performance.now(); }, { passive: true });
  const burax = () => { if (!held) return; held = false; dragAt = performance.now(); document.body.style.cursor = ''; if (coarse) tx = ty = 0; }; addEventListener('pointerup', burax); addEventListener('pointercancel', burax);
  document.addEventListener('selectstart', (e) => { if (held) e.preventDefault(); });
  addEventListener('pointermove', (e) => { if (coarse || held) return; tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; if (performance.now() - lastHit < 70) return; lastHit = performance.now(); const h = free(e.target) ? hitAt(e.clientX, e.clientY) : null; hoverGate = h?.g ?? -1; document.body.style.cursor = h ? 'pointer' : ''; }, { passive: true });
  addEventListener('click', (e) => { if (moved || !free(e.target) || getSelection()?.toString()) return; const h = hitAt(e.clientX, e.clientY); if (!h) return;
    if ('ic' in h) return iceri(); if (!('v' in h)) return uc(h.g, () => { location.href = h.href; });
    if (h.v === onV) location.href = h.href; else go('ref', h.v!); });
  document.querySelectorAll('[data-enter]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); iceri(); }));
  // Uçuş dayandırıla bilər: səhifəni sürüşdürəndə kamera yerinə qayıdır. Geri düyməsi ilə qayıdanda pərdə açıq qalmasın
  for (const n of ['wheel', 'touchmove']) addEventListener(n, () => { if (ucus && performance.now() - ucus.t0 < ucus.ms * 0.7) ucus = null; }, { passive: true });
  addEventListener('pageshow', () => { ucus = null; perde = 0; dirty = true; });
  /** Siyahıdakı elementə uyğun sürüşmə yeri */
  function go(st: Stage, k: number) { const q = names.indexOf(st), m = marks[q], n = st === 'ref' ? vols.length : st === 'qapilar' ? N : yearEls.length; scrollTo({ top: m.s + ((k + 0.3) / n) * (m.e - m.s), behavior: 'smooth' }); }
  gateEls.forEach((e, k) => { e.addEventListener('pointerenter', () => { if (!coarse) hoverGate = k; }); e.addEventListener('pointerleave', () => (hoverGate = -1)); e.querySelector('a')!.addEventListener('focus', (ev) => { if ((ev.target as HTMLElement).matches(':focus-visible') && onG !== k) go('qapilar', k); }); });
  volEls.forEach((e, k) => e.querySelector('a')!.addEventListener('focus', (ev) => { if ((ev.target as HTMLElement).matches(':focus-visible') && onV !== k) go('ref', k); }));
  document.querySelectorAll<HTMLElement>('[data-goto]').forEach((b) => b.addEventListener('click', () => { const [st, k] = b.dataset.goto!.split(':'); go(st as Stage, Number(k)); }));
  if (location.hostname === 'localhost') (window as unknown as { __w: unknown }).__w = { get j() { return j; }, renderer, frame, get dpr() { return dpr; }, get isinir() { return isinir; }, get ara() { return ara; }, get steps() { return steps.length; }, get marks() { return marks; } };
}
