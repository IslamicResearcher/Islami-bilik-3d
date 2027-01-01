// Daxili səhifələrin 3D qatı: basma möhür (medalyon) və "toxum, fidan, ağac" bağçası.
// Çəkiliş yalnız nəsə dəyişəndə işləyir; səhifə sakit olanda heç bir kadr çəkilmir.
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { belt, clamp, damp, environment, hisse, lerp, materials, octa, smooth } from './kit';
import { makeTree } from './tree';

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** CSS rəngini (color-mix, oklab daxil) piksel vasitəsilə oxu */
const px = document.createElement('canvas'); px.width = px.height = 1;
const pc = px.getContext('2d', { willReadFrequently: true })!;
function css(c: string) { pc.clearRect(0, 0, 1, 1); pc.fillStyle = '#c98a3f'; pc.fillStyle = c; pc.fillRect(0, 0, 1, 1); const [r, g, b, a] = pc.getImageData(0, 0, 1, 1).data; return { c: new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace), a: a / 255 }; }

interface Stage { r: THREE.WebGLRenderer; cam: THREE.PerspectiveCamera; scene: THREE.Scene; canvas: HTMLCanvasElement; step(fn: (dt: number, t: number) => boolean): void; wake(): void; /** Şeyderləri arxa planda yığ və ilk kadrı çək; düz şəkil yalnız bundan sonra gizlədilir */ basla(): Promise<void> }
const nefes = () => new Promise((r) => setTimeout(r));
async function stage(host: HTMLElement, cls: string, fov: number, maxDpr = 1.5): Promise<Stage> {
  const canvas = document.createElement('canvas'); canvas.className = cls; canvas.setAttribute('aria-hidden', 'true'); host.append(canvas);
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 0.5, 2000); await nefes(); scene.environment = environment(r); await nefes();
  let on = false, seen = true, hazir = false, last = 0, fn: (dt: number, t: number) => boolean = () => false;
  const loop = (now: number) => {
    if (!seen || document.hidden) { on = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const more = fn(dt, now / 1000); r.render(scene, cam);
    if (more) requestAnimationFrame(loop); else on = false;
  };
  const wake = () => { if (on || !seen || !hazir) return; on = true; last = performance.now(); requestAnimationFrame(loop); };
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio, maxDpr)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (hazir) r.render(scene, cam); /* ölçü dəyişəndə kətan boşalır */ wake(); };
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  return { r, cam, scene, canvas, step(f) { fn = f; }, wake, async basla() { await r.compileAsync(scene, cam).catch(() => {}); hazir = true; fn(0, performance.now() / 1000); r.render(scene, cam); wake(); } };
}

/* ---------- Möhür: SVG naxışından basma medalyon ---------- */
export async function mountSeal(host: HTMLElement) {
  const svg = host.querySelector<SVGSVGElement>('svg.mohur'); if (!svg) return;
  const st = await stage(host, 'seal3d', 24), { scene, cam } = st;
  cam.position.z = 560;
  const g = new THREE.Group(); scene.add(g);
  const paths = [...svg.querySelectorAll<SVGPathElement>('path')];
  const src = `<svg xmlns="http://www.w3.org/2000/svg">${paths.map((p) => `<path d="${p.getAttribute('d')}"/>`).join('')}</svg>`;
  const data = new SVGLoader().parse(src).paths;
  const M = THREE.MeshStandardMaterial, mats = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (c: string, metal: boolean) => { const k = c + metal; if (!mats.has(k)) mats.set(k, new M({ color: css(c).c, metalness: metal ? 0.7 : 0.1, roughness: metal ? 0.3 : 0.42, envMapIntensity: metal ? 1.5 : 1 })); return mats.get(k)!; };
  // Lövhə: laciverd daş və qızıl kənar
  const face = getComputedStyle(host).getPropertyValue('--sealbg').trim() || '#14306e';
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(102, 98, 10, 96), new M({ color: css(face).c, roughness: 0.36, metalness: 0.15, envMapIntensity: 0.9 })); disc.rotation.x = Math.PI / 2; disc.position.z = -5.5; g.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(101, 3.2, 14, 128), new M({ color: '#dca640', metalness: 0.88, roughness: 0.28, envMapIntensity: 1.6 })); g.add(rim);
  await nefes();
  // Kəmərlər: üçbucaq kəsikli çubuqlar, ulduzların üzərində hər biri öz hündürlüyündə
  const bar = new THREE.CylinderGeometry(1, 1, 1, 4, 1); bar.rotateY(Math.PI / 4); bar.rotateZ(-Math.PI / 2); // x boyunca
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const parts: { o: THREE.Object3D; d: number }[] = [];
  let saat = performance.now();
  for (const [i, p] of data.entries()) {
    if (performance.now() - saat > 8) { await nefes(); saat = performance.now(); }
    const el = paths[i], cs = getComputedStyle(el), line = !!el.closest('.m-lines');
    if (line) {
      const w = parseFloat(cs.getPropertyValue('--w')) || 1, segs: [THREE.Vector2, THREE.Vector2][] = [];
      p.subPaths.forEach((sp) => { const pt = sp.getPoints(28); if (sp.autoClose) pt.push(pt[0]); for (let k = 1; k < pt.length; k++) if (pt[k].distanceTo(pt[k - 1]) > 0.01) segs.push([pt[k - 1], pt[k]]); });
      const me = new THREE.InstancedMesh(bar, mat(cs.stroke, el.classList.contains('t1')), segs.length), th = 0.75 + w * 0.7;
      segs.forEach(([a, b], k) => { const dx = b.x - a.x, dy = -(b.y - a.y), L = Math.hypot(dx, dy); me.setMatrixAt(k, m4.compose(v.set((a.x + b.x) / 2, -(a.y + b.y) / 2, 0.6 + i * 0.35), q.setFromAxisAngle(Z, Math.atan2(dy, dx)), s.set(L + th * 0.5, th, th * 1.5))); });
      me.frustumCulled = false; g.add(me); parts.push({ o: me, d: i * 0.1 });
    } else {
      const geo = new THREE.ExtrudeGeometry(p.toShapes(), { depth: 3.2, bevelEnabled: true, bevelThickness: 1.1, bevelSize: 0.5, bevelSegments: 2, curveSegments: 20 });
      geo.scale(1, -1, 1); { const ix = geo.index; if (!ix) for (const a of Object.values(geo.attributes) as THREE.BufferAttribute[]) for (let t = 0; t < a.count; t += 3) for (let c = 0; c < a.itemSize; c++) { const x = a.getComponent(t + 1, c); a.setComponent(t + 1, c, a.getComponent(t + 2, c)); a.setComponent(t + 2, c, x); } }
      geo.computeVertexNormals();
      const center = el.classList.contains('t2'), me = new THREE.Mesh(geo, mat(cs.fill, true)); if (center) me.scale.z = 1.7; g.add(me); parts.push({ o: me, d: 0.45 + (i % 24) * 0.018 });
    }
  }
  await nefes();
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#4a3a28', 0.9));
  const sun = new THREE.DirectionalLight('#ffe2b0', 3.1); sun.position.set(-160, 190, 260); scene.add(sun);
  const base = parts.map((p) => p.o.position.z), still = reduce();
  let tx = 0, ty = 0, rx = still ? -0.12 : -0.9, ry = still ? 0.2 : 0.8, t0 = 0, sc = 0;
  const target = () => { sc = clamp(scrollY / 500, 0, 1); };
  st.step((dt, t) => {
    if (!t0) t0 = t; const el = t - t0;
    const gx = ty * 0.24 - 0.12 + sc * 0.45, gy = tx * 0.34 + 0.2;
    rx = still ? -0.12 : damp(rx, gx, 3.2, dt); ry = still ? 0.2 : damp(ry, gy, 3.2, dt); g.rotation.set(rx, ry, 0); // öz oxu ətrafında dönmür: aypara həmişə yana açılır
    let busy = false; parts.forEach((p, i) => { const k = still ? 1 : smooth((el - p.d) / 0.8); if (k < 1) busy = true; p.o.position.z = base[i] + (1 - k) * 70; p.o.scale.x = p.o.scale.y = Math.max(0.001, lerp(0.7, 1, k)); p.o.visible = k > 0.002; });
    return !still && (busy || Math.abs(gx - rx) + Math.abs(gy - ry) > 0.0015);
  });
  if (!still) {
    addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; st.wake(); }, { passive: true });
    addEventListener('scroll', () => { target(); st.wake(); }, { passive: true });
  }
  await st.basla();
  // Keçid animasiyasının adı görünən kətana köçür
  const vt = svg.style.viewTransitionName; if (vt) { svg.style.viewTransitionName = 'none'; st.canvas.style.viewTransitionName = vt; }
  host.classList.add('is-3d');
}

/* ---------- Toxum, fidan, ağac: üç dibçək, hər biri öz mərhələsinə qədər böyüyür ---------- */
export async function mountGrow(sec: HTMLElement) {
  const old = sec.querySelector('svg.grow-art'); if (!old) return;
  const host = document.createElement('div'); host.className = 'grow3d'; old.before(host);
  const st = await stage(host, 'grow3d-c', 20, 1.4), { scene, cam, r } = st; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const mats = await hisse(materials()), tile = belt(mats.kasiT, 24, 1);
  const defs = [{ k: 'toxum', g: 0.165, s: 2.2, seed: 4 }, { k: 'fidan', g: 0.36, s: 1.45, seed: 9 }, { k: 'agac', g: 1, s: 0.86, seed: 4 }];
  const soil = new THREE.MeshStandardMaterial({ color: '#5d3f28', roughness: 1 });
  const pots = defs.map((d, i) => {
    const grp = new THREE.Group(); 
    const b = new THREE.Mesh(octa(1.78, 1.5, 0.85, true), tile); b.position.y = -0.47;
    const lip = new THREE.Mesh(octa(1.92, 1.92, 0.16), mats.das); lip.position.y = 0;
    const foot = new THREE.Mesh(octa(1.62, 1.72, 0.14), mats.das); foot.position.y = -0.95;
    const s = new THREE.SphereGeometry(1.62, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2); s.scale(1, 0.17, 1); { const p = s.attributes.position; for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) + Math.sin(p.getX(j) * 7) * Math.sin(p.getZ(j) * 6) * 0.018); s.computeVertexNormals(); }
    const m = new THREE.Mesh(s, soil); m.position.y = 0.07;
    const tree = makeTree(d.seed, 0.8); tree.root.scale.setScalar(d.s); tree.root.position.y = 0.3;
    grp.add(b, lip, foot, m, tree.root); grp.traverse((o) => { o.castShadow = o.receiveShadow = true; }); scene.add(grp);
    return { ...d, grp, tree, now: 0, lift: 0 };
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.22 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.02; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight('#dfeaff', '#7a6248', 1.25));
  const sun = new THREE.DirectionalLight('#ffe6bd', 3.2); sun.position.set(-6, 11, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 8, bottom: -4, far: 40 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun);
  const still = reduce(); let t0 = 0, ry = 0, tr = 0, sel = '';
  const read = () => { sel = sec.querySelector<HTMLElement>('[data-st][aria-pressed="true"]')?.dataset.st || ''; st.wake(); };
  sec.addEventListener('click', () => requestAnimationFrame(read));
  st.step((dt, t) => {
    if (!t0) t0 = t; const e = t - t0, T = 2 * Math.tan((cam.fov * Math.PI) / 360), D = Math.max(12.6 / (T * cam.aspect), 6.7 / T), gap = ((D + 1.2) * T * cam.aspect) / 3;
    cam.position.set(0, 2.1 + D * 0.16, D + 1.2); cam.lookAt(0, 1.75, 0);
    ry = still ? 0 : damp(ry, tr, 4, dt); let busy = Math.abs(tr - ry) > 0.002;
    pots.forEach((p, i) => {
      const goal = p.g * (still ? 1 : smooth((e - 0.15 - i * 0.35) / (0.9 + i * 0.7))); if (p.now !== p.g || goal !== p.g) { p.now = goal; if (goal !== p.g) busy = true; }
      p.tree.grow(p.now, still ? 0 : 0.0001 + (sel === p.k ? 0.07 : 0.035), t);
      const L = sel === p.k ? 1 : sel ? -1 : 0; p.lift = still ? L : damp(p.lift, L, 6, dt); if (Math.abs(L - p.lift) > 0.004) busy = true;
      p.grp.position.x = (i - 1) * gap; p.grp.scale.setScalar(1 + (p.lift > 0 ? p.lift * 0.07 : p.lift * 0.2)); p.grp.rotation.y = 0.39 + ry * 0.5;
    });
    return !still && (busy || e < 4 || hover);
  });
  let hover = false;
  host.addEventListener('pointerenter', () => { hover = true; st.wake(); }); host.addEventListener('pointerleave', () => { hover = false; tr = 0; st.wake(); });
  const col = (e: PointerEvent | MouseEvent) => { const b = host.getBoundingClientRect(); return clamp(Math.floor(((e.clientX - b.left) / b.width) * 3), 0, 2); };
  host.addEventListener('pointermove', (e) => { const b = host.getBoundingClientRect(); tr = ((e.clientX - b.left) / b.width) * 2 - 1; });
  host.addEventListener('click', (e) => sec.querySelector<HTMLButtonElement>(`[data-st="${defs[col(e)].k}"]`)?.click());
  await nefes(); await st.basla(); sec.classList.add('has-grow3d'); read();
}
