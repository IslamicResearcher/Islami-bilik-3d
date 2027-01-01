// 3D alətlər dəsti: forma, naxış və materiallar. Hamısı kodla qurulur, kənar model və şəkil yoxdur.
// Qaydalar: canlı fiqur yoxdur; xaç və altıguşəli ulduz əmələ gətirən düzülüş yoxdur (qapı, pəncərə və
// döşəmədə çarpaz xətt işlədilmir); aypara həmişə yana, bayraqdakı kimi açılır; ayə mətni həndəsəyə çevrilmir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { octCells, seal, starPts, toPath, KHATAM, tiling, type Piece } from '../lib/girih';

export const PAL = {
  das: '#e8dcc4', dasTund: '#cdbb99', firuze: '#17a6a0', firuzeTund: '#0b6d74', lajevard: '#1b3f8f', lajevardTund: '#0d2154',
  qizil: '#dca640', nar: '#b8263d', gece: '#0a1433', isiq: '#ffd894', yarpaq: '#2f7d4f',
};
export const col = (c: string) => new THREE.Color(c);

/** WebGL2 var, qrafik kart həqiqətən işləyir (prosessorla çəkilən 3D donur) və istifadəçi 3D-ni söndürməyib */
export function can3d() {
  if (document.documentElement.dataset.scene === 'off') return false;
  try {
    const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }), i = g?.getExtension('WEBGL_debug_renderer_info');
    return !!g && !/swiftshader|llvmpipe|basic render/i.test(i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : ''); // eyni yoxlama: index.astro
  } catch { return false; }
}

/** Hissə-hissə qurma: `yield` olan yerdə brauzer nəfəs alır. tam() dərhal axıra çatdırır, hisse() hər `ms`-dən bir fasilə verir */
export type Son<F> = F extends (...a: never[]) => Generator<unknown, infer R> ? R : never;
export function tam<T>(g: Generator<unknown, T>): T { for (;;) { const n = g.next(); if (n.done) return n.value; } }
export async function hisse<T>(g: Generator<unknown, T>, ms = 10): Promise<T> {
  for (;;) { const t = performance.now(); do { const n = g.next(); if (n.done) return n.value; } while (performance.now() - t < ms); await new Promise((r) => setTimeout(r)); }
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));

/** Üzləri düz işıqlanan həndəsə (səkkizbucaqlı prizmalar üçün) */
export function flat(g: THREE.BufferGeometry) { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; }
/** Tərəfi +z-ə baxan səkkizbucaqlı prizma; a = apofem */
export function octa(aTop: number, aBot: number, h: number, open = false) {
  const k = Math.cos(Math.PI / 8);
  return flat(new THREE.CylinderGeometry(aTop / k, aBot / k, h, 8, 1, open, Math.PI / 8));
}

/* ---------- Formalar ---------- */
/** Çatma tağ: en w, dabanı sp hündürlüyündə, təpəsi top */
export function archInto<T extends THREE.Path>(s: T, w: number, sp: number, top: number, x = 0, y = 0): T {
  const r = w / 2, k = top - sp;
  s.moveTo(x - r, y);
  s.lineTo(x - r, y + sp);
  s.bezierCurveTo(x - r, y + sp + k * 0.58, x - r * 0.42, y + sp + k * 0.84, x, y + top);
  s.bezierCurveTo(x + r * 0.42, y + sp + k * 0.84, x + r, y + sp + k * 0.58, x + r, y + sp);
  s.lineTo(x + r, y);
  s.lineTo(x - r, y);
  return s;
}
export function archShape(w: number, sp: number, top: number) { return archInto(new THREE.Shape(), w, sp, top); }
/** Tağın sol və ya sağ yarısı (qapı tayı); menteşə x=0-dadır */
export function halfArch(w: number, sp: number, top: number, side: 1 | -1, inset = 0) {
  const r = w / 2 - inset, k = top - sp, s = new THREE.Shape();
  const X = (v: number) => side * (v + w / 2); // v: -w/2 (menteşə) … 0 (orta)
  s.moveTo(X(-r), inset);
  s.lineTo(X(-r), sp);
  s.bezierCurveTo(X(-r), sp + k * 0.58 - inset * 0.4, X(-r * 0.42), sp + k * 0.84 - inset, X(-inset), top - inset * 1.6);
  s.lineTo(X(-inset), inset);
  s.closePath();
  return s;
}
export function rect(s: THREE.Shape | THREE.Path, x: number, y: number, w: number, h: number) {
  s.moveTo(x, y); s.lineTo(x, y + h); s.lineTo(x + w, y + h); s.lineTo(x + w, y); s.lineTo(x, y); return s;
}
/** Aşağısı açıq haşiyə: xarici konturdan daxili kontur çıxılır (qapı və tağ çərçivələri) */
export function band(outer: THREE.Shape | THREE.Path, inner: THREE.Shape | THREE.Path, seg = 14) {
  const cut = (q: THREE.Path) => { const a = q.getPoints(seg); if (a[0].distanceTo(a[a.length - 1]) < 1e-6) a.pop(); return a; };
  return new THREE.Shape([...cut(outer), ...cut(inner).reverse()]);
}
/** Halqa səthlər üçün kaşı: bir sıra göz bütün çevrəni dolanır */
export function belt(m: THREE.MeshStandardMaterial, cells: number, rows = 1, side: THREE.Side = THREE.FrontSide) {
  const c = m.clone(); c.map = m.map!.clone(); c.map.repeat.set(cells / 2, rows / 2); c.map.offset.set(0, 0); c.side = side;
  for (const k of ['normalMap', 'roughnessMap'] as const) if (m[k]) { c[k] = m[k]!.clone(); c[k]!.repeat.copy(c.map.repeat); }
  c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c;
}
export function extrude(s: THREE.Shape | THREE.Shape[], depth: number, bevel = 0, seg = 10) {
  return new THREE.ExtrudeGeometry(s, { depth, curveSegments: seg, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
}
/** Aypara: sağa (+x) açılır, heç vaxt aşağı və ya yuxarı çevrilmir */
export function crescentShape(r: number, d = r * 0.36, r2 = r * 0.84) {
  const x = (d * d + r * r - r2 * r2) / (2 * d), y = Math.sqrt(r * r - x * x), s = new THREE.Shape();
  const a = Math.atan2(y, x), b = Math.atan2(y, x - d);
  s.absarc(0, 0, r, a, Math.PI * 2 - a, false);
  s.absarc(d, 0, r2, Math.PI * 2 - b, b, true);
  return s;
}
export function khatamShape(r: number, cx = 0, cy = 0) {
  const s = new THREE.Shape();
  starPts(cx, cy, r, 8, KHATAM, 0).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
/** Günbəz üstünün ələmi: mil, iki kürə və yana açılan aypara */
export function finial(mat: THREE.Material, k = 1) {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, y: number) => { const m = new THREE.Mesh(geo, mat); m.position.y = y * k; m.castShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.05 * k, 0.09 * k, 1.5 * k, 10), 0.7);
  add(new THREE.SphereGeometry(0.26 * k, 20, 14), 0.35);
  add(new THREE.SphereGeometry(0.17 * k, 18, 12), 0.95);
  const c = add(extrude(crescentShape(0.62 * k), 0.1 * k, 0.03 * k, 28), 2.02);
  c.position.z = -0.05 * k;
  return g;
}
/** Dilimli günbəz: profil çatma, səth nov-nov */
export function dome(R: number, H: number, ribs = 32, seg = 6) {
  const curve = new THREE.CubicBezierCurve(new THREE.Vector2(R * 0.95, 0), new THREE.Vector2(R * 1.13, H * 0.4), new THREE.Vector2(R * 0.56, H * 0.8), new THREE.Vector2(0.02, H));
  const g = new THREE.LatheGeometry(curve.getPoints(44), ribs * seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), y = p.getY(i) / H;
    const f = 1 - 0.05 * (1 - Math.abs(Math.sin((a * ribs) / 2))) ** 2 * (1 - y * y);
    p.setX(i, x * f); p.setZ(i, z * f);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------- Naxış toxumaları (kətanda çəkilir) ---------- */
/** Maili baxanda toxumanın aydınlığı: telefonda yarısı kifayətdir */
const ANI = matchMedia('(max-width: 820px)').matches ? 4 : 8;
/**
 * Hazır küy. Əvvəl hər pikseldə sinuslarla hesablanırdı və kadrın ən bahalı hissəsi idi; indi bir toxuma oxunuşudur.
 * R: sadə küy (buludlar), G: iki qatlı küy (daşın çaları). Dövr 32 xana, kənarları birləşir.
 */
export const KUY = (() => {
  let t: THREE.DataTexture | null = null;
  return () => {
    if (t) return t; const n = 256, d = new Uint16Array(n * n * 2), rnd = mulberry(77);
    const qat = (xana: number) => { const g = Float32Array.from({ length: xana * xana }, rnd); return (i: number, j: number) => { const u = (i / n) * xana, v = (j / n) * xana, a = Math.floor(u), b = Math.floor(v), q = (x: number, y: number) => g[(y % xana) * xana + (x % xana)], fu = smooth(u - a), fv = smooth(v - b); return lerp(lerp(q(a, b), q(a + 1, b), fu), lerp(q(a, b + 1), q(a + 1, b + 1), fu), fv); }; };
    const A = qat(32), B = qat(32), C = qat(96), h = THREE.DataUtils.toHalfFloat;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 2; d[k] = h(A(i, j)); d[k + 1] = h(B(i, j) * 0.6 + C(i, j) * 0.4); }
    t = new THREE.DataTexture(d, n, n, THREE.RGFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  };
})();
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
export function tex(c: HTMLCanvasElement, srgb = true, rx = 1, ry = rx) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = srgb ? ANI : ANI / 2;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const poly = (x: CanvasRenderingContext2D, pts: [number, number][]) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
/** Kaşı: səkkizbucaqlı tor, içində ۞. Qonşu gözlər yalnız səkkizbucaqlı tərəfi ilə birləşir. */
export interface KasiReng { bg: string; star: string; line: string; core: string; rhomb: string }
const petal = (x: CanvasRenderingContext2D, cx: number, cy: number, a: number, r0: number, r1: number, w: number) => {
  const c = Math.cos(a), s = Math.sin(a), P = (r: number, t: number): [number, number] => [cx + c * r - s * t, cy + s * r + c * t], m = (r0 + r1) / 2;
  x.beginPath(); x.moveTo(...P(r0, 0)); x.quadraticCurveTo(...P(m, w), ...P(r1, 0)); x.quadraticCurveTo(...P(m, -w), ...P(r0, 0)); x.closePath();
};
export function kasi(o: KasiReng, n = 2, size = 512) {
  const [c, x] = canvas(size, size);
  const s = size / n;
  x.fillStyle = o.rhomb; x.fillRect(0, 0, size, size);
  x.lineJoin = 'round';
  // Əl işi şirə: hər lövhənin çaları bir az fərqlidir, ortası açıq, kənarı tünd
  const glaze = (cx: number, cy: number, r: number, k: number) => { const g = x.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.05, cx, cy, r); g.addColorStop(0, `rgba(255,255,255,${0.16 + k * 0.1})`); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(0,8,30,${0.2 + k * 0.12})`); x.fillStyle = g; x.fill(); };
  for (const q of octCells(size, size, s)) {
    const md = (v: number) => ((v % n) + n) % n, k = mulberry(md(q.i) * 7 + md(q.j) * 3 + 1)();
    poly(x, q.oct); x.fillStyle = o.bg; x.fill(); glaze(q.cx, q.cy, s * 0.56, k); x.strokeStyle = o.line; x.lineWidth = s * 0.035; x.stroke();
    poly(x, q.star); x.fillStyle = o.star; x.fill(); glaze(q.cx, q.cy, s * 0.42, 1 - k);
    x.lineWidth = s * 0.022; poly(x, q.sqA); x.stroke(); poly(x, q.sqB); x.stroke();
    for (let i = 0; i < 8; i++) { petal(x, q.cx, q.cy, (i * Math.PI) / 4, s * 0.12, s * 0.31, s * 0.055); x.fillStyle = o.line; x.fill(); } // səkkizi də eyni rəngdə: dördlük (xaçvarı) ayrılmasın
    poly(x, starPts(q.cx, q.cy, s * 0.15, 8, KHATAM, 22.5)); x.fillStyle = o.core; x.fill();
  }
  return c;
}
/** Kaşının hündürlük xəritəsi: arakəsmə çökək, lövhələr qabarıq */
function kasiH(n = 2, size = 512) {
  const [c, x] = canvas(size, size), s = size / n;
  x.fillStyle = '#8c8c8c'; x.fillRect(0, 0, size, size); x.lineJoin = 'round';
  for (const q of octCells(size, size, s)) {
    poly(x, q.oct); x.fillStyle = '#9a9a9a'; x.fill(); x.strokeStyle = '#2a2a2a'; x.lineWidth = s * 0.035; x.stroke();
    poly(x, q.star); x.fillStyle = '#c4c4c4'; x.fill(); x.lineWidth = s * 0.02; x.strokeStyle = '#4a4a4a'; poly(x, q.sqA); x.stroke(); poly(x, q.sqB); x.stroke();
    poly(x, starPts(q.cx, q.cy, s * 0.15, 8, KHATAM, 22.5)); x.fillStyle = '#f4f4f4'; x.fill();
  }
  return c;
}
/** Hündürlük şəklindən normal xəritə (dikişsiz) */
export function normalFrom(h: HTMLCanvasElement, k = 2, soft = true) {
  // Yumşaq variant yarı ölçüdə hesablanır: nəticə eynidir, iş dörd dəfə az
  const q = soft ? 2 : 1, w = h.width / q, H = h.height / q, [c, x] = canvas(w, H); k /= q; x.drawImage(h, 0, 0, w, H);
  const a = x.getImageData(0, 0, w, H).data, o = x.createImageData(w, H), g = (i: number, j: number) => a[(((j + H) % H) * w + ((i + w) % w)) * 4] / 255;
  for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) {
    const dx = (g(i - 1, j) - g(i + 1, j)) * k, dy = (g(i, j + 1) - g(i, j - 1)) * k, l = 1 / Math.hypot(dx, dy, 1), t = (j * w + i) * 4;
    o.data[t] = (dx * l * 0.5 + 0.5) * 255; o.data[t + 1] = (dy * l * 0.5 + 0.5) * 255; o.data[t + 2] = (l * 0.5 + 0.5) * 255; o.data[t + 3] = 255;
  }
  x.putImageData(o, 0, 0); return c;
}
/** Şirənin hamarlığı: lövhə parlaq, arakəsmə tutqun (yaşıl kanal) */
function kasiR(h: HTMLCanvasElement) {
  const [c, x] = canvas(256, 256); x.drawImage(h, 0, 0, 256, 256); const d = x.getImageData(0, 0, 256, 256), rnd = mulberry(3);
  for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i]; d.data[i + 1] = (v < 100 ? 210 : 62) + (rnd() - 0.5) * 16; d.data[i + 2] = 0; }
  x.putImageData(d, 0, 0); return c;
}
/** Hörgü daşı: sıralar yarım daş sürüşür, ona görə dərzlər yalnız T şəklində birləşir. Rəng + hündürlük (alfa) */
export function horgu(size = 512, rows = 5) {
  const [c, x] = canvas(size, size), g = das([226, 212, 184], 15, size, 7), rnd = mulberry(21), H = size / rows, W = size / 2;
  x.drawImage(g, 0, 0);
  const [hc, y] = canvas(size, size); y.fillStyle = '#b4b4b4'; y.fillRect(0, 0, size, size);
  for (let r = 0; r < rows; r++) {
    const off = [0.1, 0.62, 0.3, 0.85, 0.48][r % 5] * W;
    for (let k = -1; k < 3; k++) { const v = mulberry(r * 7 + ((k + 2) % 2) * 3 + 1)(), X = off + k * W; x.fillStyle = v > 0.5 ? `rgba(255,248,228,${(v - 0.5) * 0.42})` : `rgba(120,92,58,${(0.5 - v) * 0.4})`; x.fillRect(X, r * H, W, H); y.fillStyle = `rgba(${v > 0.5 ? '255,255,255' : '90,90,90'},.18)`; y.fillRect(X, r * H, W, H); }
    x.fillStyle = 'rgba(112,86,56,.5)'; y.fillStyle = '#303030';
    x.fillRect(0, r * H - 1.2, size, 2.4); y.fillRect(0, r * H - 1.6, size, 3.2);
    if (r === 0) { x.fillRect(0, size - 1.2, size, 1.2); y.fillRect(0, size - 1.6, size, 1.6); }
    for (let k = -1; k < 3; k++) { x.fillRect(off + k * W - 1.1, r * H, 2.2, H); y.fillRect(off + k * W - 1.5, r * H, 3, H); }
  }
  // Köhnəlik: xırda çuxurlar
  for (let i = 0; i < 420; i++) { const a = rnd() * size, b = rnd() * size, q = 0.6 + rnd() * 1.8; y.beginPath(); y.arc(a, b, q, 0, 7); y.fillStyle = 'rgba(60,60,60,.5)'; y.fill(); }
  return [c, hc] as const;
}
/** Günbəzin bir dilimi: kaşı sıraları və yuxarı getdikcə kiçilən romblar (Teymuri üslubu) */
function dilim() {
  const w = 128, h = 1024, [c, x] = canvas(w, h), [hc, y] = canvas(w, h), rnd = mulberry(9);
  x.fillStyle = '#15a09b'; x.fillRect(0, 0, w, h); y.fillStyle = '#b0b0b0'; y.fillRect(0, 0, w, h);
  for (let j = 0; j < h; j += 13) { const v = rnd(); x.fillStyle = v > 0.5 ? `rgba(120,240,220,${(v - 0.5) * 0.3})` : `rgba(0,40,70,${(0.5 - v) * 0.4})`; x.fillRect(0, j, w, 13); x.fillStyle = 'rgba(4,60,72,.4)'; x.fillRect(0, j, w, 1.6); y.fillStyle = '#505050'; y.fillRect(0, j, w, 2); }
  let v = h - 46; for (let r = 46; r > 7; r *= 0.93) {
    const R = (k: number): [number, number][] => [[w / 2, v - r * 1.55 * k], [w / 2 + r * 0.86 * k, v], [w / 2, v + r * 1.55 * k], [w / 2 - r * 0.86 * k, v]];
    poly(x, R(1)); x.fillStyle = '#f0e3c0'; x.fill(); poly(x, R(0.86)); x.fillStyle = '#1b3f8f'; x.fill(); poly(x, R(0.5)); x.fillStyle = '#15a09b'; x.fill(); poly(x, starPts(w / 2, v, r * 0.24, 8, KHATAM, 0)); x.fillStyle = '#efc15a'; x.fill();
    poly(y, R(1)); y.fillStyle = '#404040'; y.fill(); poly(y, R(0.88)); y.fillStyle = '#e4e4e4'; y.fill();
    v -= r * 1.55 * 1.98;
  }
  return [c, hc] as const;
}
/** Budaqcıq: bir neçə yarpaqlı şəffaf şəkil. Sol alt küncdə dolu ləkə var (tacın özəyi üçün) */
export function budaq(kind: 'yarpaq' | 'serv' | 'cicek' = 'yarpaq', size = 256) {
  const [c, x] = canvas(size, size), rnd = mulberry(kind.length * 5 + 2), S = size / 256;
  const lf = (cx: number, cy: number, a: number, l: number, w: number, v: number) => { petal(x, cx, cy, a, 0, l, w); const g = x.createLinearGradient(cx, cy, cx + Math.cos(a) * l, cy + Math.sin(a) * l), t = Math.round(150 + v * 90); g.addColorStop(0, `rgb(${t * 0.72},${t * 0.78},${t * 0.68})`); g.addColorStop(1, `rgb(${t},${t},${t * 0.92})`); x.fillStyle = g; x.fill(); };
  if (kind === 'serv') for (let i = 0; i < 150; i++) { const y = 236 - rnd() * 190, k = (236 - y) / 190, sp = (1 - k) * 62 + 8; lf((128 + (rnd() - 0.5) * sp) * S, y * S, -Math.PI / 2 + (rnd() - 0.5) * 1.5, (24 + rnd() * 26) * S, (3 + rnd() * 3.5) * S, rnd()); }
  else if (kind === 'cicek') for (let i = 0; i < 60; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 92; const cx = (132 + Math.cos(a) * r) * S, cy = (124 + Math.sin(a) * r) * S, v = rnd(), q = (9 + rnd() * 8) * S; for (let k = 0; k < 5; k++) lf(cx, cy, (k / 5) * 6.283 + v * 3, q * 1.5, q * 0.9, 0.55 + v * 0.45); }
  else { x.strokeStyle = 'rgb(120,110,84)'; x.lineWidth = 4 * S; x.beginPath(); x.moveTo(128 * S, 252 * S); x.quadraticCurveTo(122 * S, 130 * S, 130 * S, 48 * S); x.stroke(); for (let i = 0; i < 17; i++) { const t = i / 16, y = 236 - t * 176, sd = i % 2 ? 1 : -1; lf(127 * S, y * S, i === 16 ? -Math.PI / 2 : -Math.PI / 2 + sd * (0.95 - t * 0.35), (60 - t * 14 + rnd() * 12) * S, (23 - t * 5) * S, rnd()); } }
  if (kind !== 'yarpaq') { x.fillStyle = 'rgb(150,155,140)'; x.fillRect(0, size * 0.92, size * 0.08, size * 0.08); }
  return c;
}
/** Yarpaq materialı: tacın yumşaq işıqlanması üçün üz istiqaməti çevrilmir */
export function yarpaqMat(kind: 'yarpaq' | 'serv' | 'cicek', extra?: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  const t = tex(budaq(kind)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, envMapIntensity: 0.5, vertexColors: kind !== 'yarpaq' });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); extra?.(s); };
  m.customProgramCacheKey = () => 'yarpaq' + (extra ? 1 : 0);
  return m;
}
/** Tac: dolu özək və ətrafında budaqcıq lövhələri. at(i) → mövqe, istiqamət, ölçü, işıq payı */
export function tac(n: number, at: (i: number, r: () => number) => { p: THREE.Vector3; d: THREE.Vector3; s: number; l: number }, core: THREE.BufferGeometry, coreL: (y: number) => number, seedV = 5) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], cl: number[] = [], rnd = mulberry(seedV), X = new THREE.Vector3(), Y = new THREE.Vector3(), R = new THREE.Vector3();
  const cg = core.index ? core.toNonIndexed() : core, cp = cg.attributes.position, cn = cg.attributes.normal;
  for (let i = 0; i < cp.count; i++) { pos.push(cp.getX(i), cp.getY(i), cp.getZ(i)); nor.push(cn.getX(i), cn.getY(i), cn.getZ(i)); uv.push(0.04, 0.04); const l = coreL(cp.getY(i)); cl.push(l, l, l); }
  for (let i = 0; i < n; i++) {
    const { p, d, s, l } = at(i, rnd); R.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); Y.copy(d).addScaledVector(R, 0.7).normalize(); X.crossVectors(Y, R).normalize();
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { pos.push(p.x + X.x * a * s * 0.5 + Y.x * (b - 0.35) * s, p.y + X.y * a * s * 0.5 + Y.y * (b - 0.35) * s, p.z + X.z * a * s * 0.5 + Y.z * (b - 0.35) * s); nor.push(d.x, d.y, d.z); uv.push(a * 0.455 + 0.545, b); cl.push(l, l, l); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  return g;
}
/** Daş: xırda dənəli əhəngdaşı (dikişsiz) */
export function das(base = [232, 220, 196], amp = 14, size = 256, seedV = 7) {
  const [c, x] = canvas(size, size);
  const im = x.createImageData(size, size), rnd = mulberry(seedV), G = 32;
  const grid = Array.from({ length: G * G }, () => rnd() - 0.5);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = (i / size) * G, v = (j / size) * G, a = Math.floor(u), b = Math.floor(v), fu = smooth(u - a), fv = smooth(v - b);
    const g = (p: number, q: number) => grid[((q + G) % G) * G + ((p + G) % G)];
    const n = lerp(lerp(g(a, b), g(a + 1, b), fu), lerp(g(a, b + 1), g(a + 1, b + 1), fu), fv) * amp * 1.6 + (rnd() - 0.5) * amp;
    const k = (j * size + i) * 4;
    im.data[k] = base[0] + n; im.data[k + 1] = base[1] + n; im.data[k + 2] = base[2] + n * 0.9; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}
/** Döşəmə medalyonu: iç-içə səkkizbucaqlılar və ortada ۞ */
export function doseme(size = 1024, light = '#e9dfca', dark = '#17326f', mid = '#138e8c', gold = '#cf9a3a') {
  const [c, x] = canvas(size, size);
  const m = size / 2, oct = (r: number) => Array.from({ length: 8 }, (_, i): [number, number] => { const a = ((22.5 + 45 * i) * Math.PI) / 180; return [m + r * Math.cos(a), m + r * Math.sin(a)]; });
  x.fillStyle = light; x.fillRect(0, 0, size, size);
  const ring = (r: number, color: string, w: number) => { poly(x, oct(r * m)); x.strokeStyle = color; x.lineWidth = w * m; x.stroke(); };
  ring(0.98, dark, 0.05); ring(0.9, gold, 0.012); ring(0.8, mid, 0.05); ring(0.72, gold, 0.008); ring(0.55, dark, 0.02);
  const pt = x.createPattern(kasi({ bg: mid, star: dark, line: '#efe3c6', core: gold, rhomb: gold }, 2, Math.round(size / 9)), 'repeat')!;
  { const [a, b] = [0.945, 0.835]; x.save(); x.beginPath(); for (const r of [a, b]) { oct(r * m).forEach(([p, q], i) => (i ? x.lineTo(p, q) : x.moveTo(p, q))); x.closePath(); } x.clip('evenodd'); x.fillStyle = pt; x.fillRect(0, 0, size, size); x.restore(); }
  // Aralıq kəmər: kiçik ulduzlar
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + Math.PI / 16; poly(x, starPts(m + 0.63 * m * Math.cos(a), m + 0.63 * m * Math.sin(a), 0.035 * m, 8, KHATAM, (a * 180) / Math.PI)); x.fillStyle = i % 2 ? mid : dark; x.fill(); }
  poly(x, oct(0.5 * m)); x.fillStyle = dark; x.fill();
  poly(x, starPts(m, m, 0.45 * m, 8, KHATAM, 0)); x.fillStyle = mid; x.fill(); x.strokeStyle = gold; x.lineWidth = 0.01 * m; x.stroke();
  poly(x, starPts(m, m, 0.3 * m, 8, KHATAM, 22.5)); x.fillStyle = light; x.fill(); x.stroke();
  x.beginPath(); x.arc(m, m, 0.13 * m, 0, 7); x.fillStyle = dark; x.fill();
  return c;
}
/** Günbəzin içi: mərkəzdən yayılan şəmsə, hər halqada 32 ulduz və tağvari ləçək */
export function semse(size = 2048) {
  const [c, x] = canvas(size, size), m = size / 2, n = 32, q = 1.2;
  const g = x.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, '#1d4a9a'); g.addColorStop(0.45, '#163a86'); g.addColorStop(1, '#0c2160'); x.fillStyle = g; x.fillRect(0, 0, size, size);
  let r = 0.97, i = 0;
  for (; r > 0.1; r /= q, i++) {
    const step = (Math.PI * 2) / n, off = i % 2 ? step / 2 : 0, w = r * step * m;
    for (let k = 0; k < n; k++) {
      const a = k * step + off, P = (rr: number, aa: number): [number, number] => [m + rr * m * Math.cos(aa), m + rr * m * Math.sin(aa)];
      const A = P(r, a - step / 2), B = P(r, a + step / 2), T = P(r / q / 1.06, a), C1 = P(r / 1.1, a - step * 0.52), C2 = P(r / 1.1, a + step * 0.52);
      x.beginPath(); x.moveTo(...A); x.quadraticCurveTo(...C1, ...T); x.quadraticCurveTo(...C2, ...B); x.closePath(); x.fillStyle = i % 2 ? '#0f7f86' : '#1b4596'; x.fill(); x.strokeStyle = '#e3b04a'; x.lineWidth = Math.max(1, w * 0.045); x.stroke();
      const [sx, sy] = P(r / 1.075, a); poly(x, starPts(sx, sy, w * 0.23, 8, KHATAM, (a * 180) / Math.PI)); x.fillStyle = i % 2 ? '#f6e3b4' : '#e3b04a'; x.fill();
    }
  }
  x.beginPath(); x.arc(m, m, r * q * m, 0, 7); x.fillStyle = '#123277'; x.fill(); x.strokeStyle = '#e3b04a'; x.lineWidth = 6; x.stroke();
  poly(x, starPts(m, m, r * q * m * 0.86, 16, 0.8, 0)); x.stroke();
  return c;
}
/** Yumşaq işıq ləkəsi (parıltı spraytı) */
export function halo(inner = 'rgba(255,226,160,1)', size = 128) {
  const [c, x] = canvas(size, size), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner); g.addColorStop(0.2, inner.replace(/,1\)$/, ',0.6)')); g.addColorStop(0.5, inner.replace(/,1\)$/, ',0.2)')); g.addColorStop(1, inner.replace(/,1\)$/, ',0)'));
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}
/** Qapının arxası: iç-içə tağlar və işıq, dərinlik hissi verir */
export function icheri(w: number, sp: number, top: number) {
  const [c, x] = canvas(256, 448), k = 256 / w;
  x.fillStyle = '#b9762f'; x.fillRect(0, 0, 256, 448);
  ['#a9682a', '#c98a3f', '#dba254', '#ecbd6f', '#f8d792', '#fff0c4'].forEach((col, i) => {
    const q = 1 - i * 0.15, r = (w / 2) * q * k, b = 448 - i * 16, sy = b - sp * k * q, ty = b - top * k * q, d = sy - ty;
    x.beginPath(); x.moveTo(128 - r, b); x.lineTo(128 - r, sy); x.bezierCurveTo(128 - r, sy - d * 0.58, 128 - r * 0.42, sy - d * 0.84, 128, ty); x.bezierCurveTo(128 + r * 0.42, sy - d * 0.84, 128 + r, sy - d * 0.58, 128 + r, sy); x.lineTo(128 + r, b); x.closePath();
    x.fillStyle = col; x.fill(); x.strokeStyle = 'rgba(110,60,20,.35)'; x.lineWidth = 2; x.stroke();
  });
  const g = x.createRadialGradient(128, 250, 5, 128, 250, 150); g.addColorStop(0, 'rgba(255,250,225,.95)'); g.addColorStop(1, 'rgba(255,220,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 448);
  return c;
}
/** Kitab üzü: çərçivə, künclər, adın öz möhürü və sərlövhə */
export function uz(o: { seed: string; basliq: string; alt?: string; bg: string; ink: string; acc: string }, W = 512, H = 716, relief = false) {
  const [c, x] = canvas(W, H), w = 512, h = (512 * H) / W; x.scale(W / 512, W / 512);
  if (relief) o = { ...o, bg: 'rgb(150,140,0)', ink: 'rgb(70,96,120)', acc: 'rgb(40,66,215)' }; // R: basma dərinliyi, G: hamarlıq, B: qızıl
  x.fillStyle = o.bg; x.fillRect(0, 0, w, h);
  const g = x.createRadialGradient(w * 0.4, h * 0.3, 20, w / 2, h / 2, h * 0.75); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); if (relief) x.fillStyle = x.createPattern(deri(), 'repeat')!; else x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = o.acc; x.globalAlpha = 0.9; x.lineWidth = 5; x.strokeRect(28, 28, w - 56, h - 56); x.lineWidth = 1.6; x.strokeRect(40, 40, w - 80, h - 80);
  x.globalAlpha = 1; x.fillStyle = o.acc;
  for (const [a, b] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) { poly(x, starPts(a, b, 15, 8, KHATAM, 0)); x.fill(); }
  const s = seal(o.seed), tone = [o.ink, o.acc, o.acc];
  x.save(); x.translate(w / 2, h * 0.37); x.scale(1.62, 1.62); x.lineCap = 'round';
  for (const l of s.lines) { x.globalAlpha = l.o * 0.9; x.strokeStyle = tone[l.tone]; x.lineWidth = l.w * 1.3; x.stroke(new Path2D(l.d)); }
  x.globalAlpha = 1;
  for (const f of s.fills) { x.fillStyle = f.tone === 2 ? o.acc : f.tone === 0 ? o.acc : o.ink; x.fill(new Path2D(f.d)); }
  x.restore();
  // Medalyonun üstündə və altında kiçik asma (Məmlük cildlərindəki kimi)
  x.fillStyle = x.strokeStyle = o.acc; x.lineWidth = 2; for (const [y, d] of [[h * 0.37 - 184, -1], [h * 0.37 + 184, 1]]) { poly(x, starPts(w / 2, y, 11, 8, KHATAM, 0)); x.fill(); x.beginPath(); x.moveTo(w / 2, y - d * 15); x.lineTo(w / 2, y - d * 26); x.stroke(); }
  x.fillStyle = o.ink; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  let fs = 46; const lines: string[] = [];
  const wrap = () => { lines.length = 0; let cur = ''; for (const wd of o.basliq.split(' ')) { const t = cur ? `${cur} ${wd}` : wd; if (x.measureText(t).width > w - 116 && cur) { lines.push(cur); cur = wd; } else cur = t; } lines.push(cur); };
  do { x.font = `600 ${fs}px "Reem Kufi Variable", "Readex Pro Variable", sans-serif`; wrap(); fs -= 3; } while ((lines.length > 3 || lines.some((l) => x.measureText(l).width > w - 100)) && fs > 24);
  const y0 = h * 0.785 - ((lines.length - 1) * fs * 1.15) / 2;
  lines.forEach((l, i) => x.fillText(l, w / 2, y0 + i * (fs + 3) * 1.15));
  return c;
}
let deriC: HTMLCanvasElement | null = null;
/** Dəri toxuması: yalnız dərinlik kanalını tərpədir */
function deri() { if (deriC) return deriC; const [c, x] = canvas(128, 128), rnd = mulberry(44); for (let i = 0; i < 1500; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(210,150,0,.35)' : 'rgba(95,150,0,.35)'; x.beginPath(); x.arc(rnd() * 128, rnd() * 128, 0.8 + rnd() * 1.6, 0, 7); x.fill(); } return (deriC = c); }
/** Məscid çırağının minası: gövdədə çiçəkli medalyonlar, boğazda ulduzlar. Yazı imitasiyası yoxdur */
export function mina() {
  const [c, x] = canvas(1024, 512); x.fillStyle = '#fbf3df'; x.fillRect(0, 0, 1024, 512);
  const band = (y: number, h: number, col: string) => { x.fillStyle = col; x.fillRect(0, y, 1024, h); };
  // Şəkildə yuxarı = boğazın ağzı
  band(0, 26, '#1b3f8f'); band(26, 6, '#d9a63e'); band(176, 8, '#d9a63e'); band(184, 34, '#1b3f8f'); band(218, 8, '#d9a63e'); band(430, 8, '#d9a63e'); band(478, 34, '#d9a63e');
  for (let i = 0; i < 8; i++) {
    const cx = i * 128 + 64; poly(x, starPts(cx, 104, 40, 8, KHATAM, 0)); x.fillStyle = '#1b3f8f'; x.fill(); poly(x, starPts(cx, 104, 22, 8, KHATAM, 22.5)); x.fillStyle = '#e8b54c'; x.fill();
    for (const d of [-1, 1]) { petal(x, cx + 64, 104, (Math.PI / 2) * d, 6, 58, 13); x.fillStyle = '#128f8b'; x.fill(); } x.beginPath(); x.arc(cx + 64, 104, 9, 0, 7); x.fillStyle = '#b8263d'; x.fill();
    poly(x, starPts(cx, 201, 11, 8, KHATAM, 0)); x.fillStyle = '#f3cf7a'; x.fill();
  }
  for (let i = 0; i < 4; i++) {
    const cx = i * 256 + 128, cy = 328; x.beginPath(); x.arc(cx, cy, 84, 0, 7); x.fillStyle = '#1b3f8f'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#d9a63e'; x.stroke();
    for (let k = 0; k < 8; k++) { petal(x, cx, cy, (k * Math.PI) / 4, 20, 74, 17); x.fillStyle = '#f6ead0'; x.fill(); } poly(x, starPts(cx, cy, 24, 8, KHATAM, 22.5)); x.fillStyle = '#e8b54c'; x.fill();
    for (let k = -2; k <= 2; k++) { petal(x, (cx + 128) % 1024, 328 + k * 34, k % 2 ? 0.5 : 2.64, 0, 34, 10); x.fillStyle = k % 2 ? '#128f8b' : '#b8263d'; x.fill(); }
  }
  return c;
}
/** Tağın alnındakı il lövhəsi */
export function lovhe(text: string) {
  const [c, x] = canvas(512, 160);
  x.fillStyle = '#0d2154'; x.fillRect(0, 0, 512, 160);
  x.strokeStyle = '#dca640'; x.lineWidth = 6; x.strokeRect(10, 10, 492, 140);
  x.fillStyle = '#fff1d2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 92px "Reem Kufi Variable", "Readex Pro Variable", sans-serif';
  x.fillText(text, 256, 86, 440);
  return c;
}

/* ---------- Şəbəkə: köhnə saytın giriş pəncərəsi, burada əsl taxta tor və şüşə kimi ---------- */
const SUSE = ['#f0a21c', '#c2243f', '#0f9168', '#2450c8', '#1fa9a2', '#f3e6c4'];
const suseReng = ({ kind, i, j, k }: Piece) => kind === 'ulduz' ? ((i * 3 + j * 5) % 7 === 0 ? 5 : [0, 1, 3, 0, 1, 2][(((i + 2 * j) % 6) + 6) % 6]) : kind === 'romb' ? ((i + 2 * j) % 3 === 0 ? 4 : 5) : (i * 2 + j * 3) % 5 === 0 ? 4 : (k + i + j) % 2 === 0 ? 2 : 3;
/** Rəngli şüşələr; hər parça bir az fərqli tondadır, kənarı taxtanın kölgəsindədir */
export function suse(w: number, h: number, s: number, px = 96) {
  const [c, x] = canvas(Math.round(w * px), Math.round(h * px)), r = mulberry(9), t = new THREE.Color(), W1 = new THREE.Color('#fff3d6'); x.scale(px, px); x.lineJoin = 'round';
  x.fillStyle = '#1a0f08'; x.fillRect(0, 0, w, h);
  for (const p of tiling(w, h, s)) { t.set(SUSE[suseReng(p)]).multiplyScalar(0.78 + r() * 0.34); poly(x, p.pts); const q = p.kind === 'ulduz' ? 0.42 : p.kind === 'romb' ? 0.28 : 0.2, g = x.createRadialGradient(p.cx - s * q * 0.25, p.cy - s * q * 0.3, 0, p.cx, p.cy, s * q);
    g.addColorStop(0, `#${t.clone().lerp(W1, 0.34).getHexString()}`); g.addColorStop(0.55, `#${t.getHexString()}`); g.addColorStop(1, `#${t.clone().multiplyScalar(0.62).getHexString()}`); x.fillStyle = g; x.fill(); }
  return c;
}
/** Torun çubuqları: qoz ağacından səkkizbucaqlılar və zərli ulduzlar. Mismar və yapışqan yoxdur, hissələr bir-birinə keçir */
export function sebekeTor(w: number, h: number, s: number) {
  const oc: THREE.BufferGeometry[] = [], ul: THREE.BufferGeometry[] = [], seen = new Set<string>();
  const bar = (to: THREE.BufferGeometry[], [x1, y1]: [number, number], [x2, y2]: [number, number], b: number, d: number) => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; if (mx < -0.05 || mx > w + 0.05 || my < -0.05 || my > h + 0.05) return;
    const key = `${b}:${mx.toFixed(3)}:${my.toFixed(3)}`; if (seen.has(key)) return; seen.add(key);
    const g = new THREE.BoxGeometry(Math.hypot(x2 - x1, y2 - y1) + b * 0.5, b, d); g.rotateZ(Math.atan2(y2 - y1, x2 - x1)); g.translate(mx - w / 2, my, 0); to.push(g);
  };
  for (const c of octCells(w, h, s)) { c.oct.forEach((p, i) => bar(oc, p, c.oct[(i + 1) % 8], s * 0.07, 0.15)); c.star.forEach((p, i) => bar(ul, p, c.star[(i + 1) % 16], s * 0.035, 0.1)); }
  return [mergeGeometries(oc)!, mergeGeometries(ul)!] as const;
}

export function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export { seal, toPath };

/* ---------- Materiallar ---------- */
/** Səthlərə ortaq əlavə: iri çalar ləkələri, bina üçün künc kölgəsi (AO), istəyə görə dünya koordinatlı hörgü */
export const SETH = { uAO: { value: 0 } };
const AO = /* glsl */ `
  float kolge(vec3 p){ if(uAO<.5||dot(p.xz,p.xz)>170.) return 1.; float a=atan(p.x,p.z),k=floor(a/.7853982+.5)*.7853982; vec2 dr=vec2(sin(k),cos(k)); float d=dot(p.xz,dr),u=abs(dot(p.xz,vec2(dr.y,-dr.x))),y=abs(p.y)-1.2,o=1.;
    if(y<8.45&&d<9.7){ o*=1.-.62*smoothstep(6.9,8.35,y); o*=mix(.68,1.,smoothstep(-.1,1.5,y)); if(u<1.8&&y<5.8) o*=mix(.38,1.,smoothstep(7.9,9.1,d)); if(d<9.38) o*=mix(1.,.72,smoothstep(3.35,3.,u)*step(1.7,u)*smoothstep(7.8,7.2,y)); }
    if(y<.12&&d>9.) o*=mix(.5,1.,smoothstep(9.3,10.9,d));
    if(y>9.2&&d<7.) { o*=mix(.62,1.,smoothstep(10.05,11.,y)); o*=1.-.5*smoothstep(11.7,12.55,y)*step(y,12.7); }
    if(y>12.7) o*=mix(.72,1.,smoothstep(12.8,14.4,y));
    return o; }`;
export function seth<T extends THREE.MeshStandardMaterial>(m: T, stone?: { map: THREE.Texture; n: THREE.Texture; k: number }): T {
  m.onBeforeCompile = (s) => {
    s.uniforms.uAO = SETH.uAO; s.uniforms.tK = { value: KUY() }; if (stone) { s.uniforms.tS = { value: stone.map }; s.uniforms.tN = { value: stone.n }; }
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        w=instanceMatrix*w;
      #endif
      vW=(modelMatrix*w).xyz; }`);
    s.fragmentShader = `varying vec3 vW; uniform float uAO; uniform sampler2D tK; ${stone ? 'uniform sampler2D tS,tN; vec2 sUv; vec3 sT,sB;' : ''}
      ${AO}\n` + s.fragmentShader.replace('#include <map_fragment>', `${stone ? `vec3 wn=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)); vec2 tg=normalize(vec2(wn.z,-wn.x)+1e-5);
        if(abs(wn.y)>.75){ sUv=vW.xz; sT=vec3(1,0,0); sB=vec3(0,0,1); } else { sUv=vec2(dot(vW.xz,tg),vW.y); sT=vec3(tg.x,0,tg.y); sB=vec3(0,1,0); } sUv*=${stone.k.toFixed(3)}; diffuseColor*=texture2D(tS,sUv);` : '#include <map_fragment>'}
        { float n=texture2D(tK,(vW.xz+vW.y*vec2(.92,.38))*.0172).g; diffuseColor.rgb*=mix(vec3(.86,.85,.88),vec3(1.09,1.07,1.02),n); diffuseColor.rgb*=mix(vec3(.4,.35,.46),vec3(1.),kolge(vW)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${stone ? `{ vec3 nm=texture2D(tN,sUv).xyz*2.-1.; normal=normalize((viewMatrix*vec4(sT*nm.x+sB*nm.y,0.)).xyz+normal*nm.z); }` : ''}`);
  };
  m.customProgramCacheKey = () => 'seth' + (stone ? stone.k : 0);
  return m;
}
export function* materials() {
  const M = THREE.MeshStandardMaterial, big = matchMedia('(min-width: 821px)').matches, kS = big ? 1024 : 512;
  const stoneTex = tex(das(), true, 0.32), [hc, hh] = horgu(big ? 1024 : 512), hT = { map: tex(hc), n: tex(normalFrom(hh, 2), false), k: 0.32 }; yield;
  const kh = kasiH(2, 512), nT = normalFrom(kh, 2.4), rT = kasiR(kh); yield;
  const kas = (o: KasiReng, r: number) => seth(new M({ map: tex(kasi(o, 2, kS), true, r), normalMap: tex(nT, false, r), roughnessMap: tex(rT, false, r), roughness: 1, metalness: 0.03, envMapIntensity: 1.25 }));
  const [gc, gh] = dilim(), gb = (c: HTMLCanvasElement, srgb: boolean) => { const t = tex(c, srgb); t.repeat.set(32, 1); t.wrapT = THREE.ClampToEdgeWrapping; return t; }; yield;
  return {
    das: seth(new M({ roughness: 0.9, metalness: 0 }), hT),
    dasT: seth(new M({ map: stoneTex, color: '#d8c6a4', roughness: 0.92 })),
    /** Dəyirmi hissələr üçün hörgüsüz yonma daş */
    sutun: seth(new M({ map: stoneTex, color: '#f4ead2', roughness: 0.72 })),
    kasi: kas({ bg: '#0f7f86', star: '#1b3f8f', line: '#f3e7c9', core: '#e2ac45', rhomb: '#dca640' }, 0.62),
    kasiT: kas({ bg: '#17326f', star: '#128f8b', line: '#e9dcb9', core: '#f0c25c', rhomb: '#0f6f78' }, 0.5),
    oyma: nT,
    gunbez: seth(new M({ map: gb(gc, true), normalMap: gb(normalFrom(gh, 1.6), false), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.24, metalness: 0.05, envMapIntensity: 1.35 })),
    firuze: new M({ color: PAL.firuze, roughness: 0.24, metalness: 0.08, envMapIntensity: 1.35 }),
    qizil: new M({ color: '#e0a93f', roughness: 0.28, metalness: 0.92, envMapIntensity: 1.7 }),
    /** Günbəz boyunluğunun pəncərələri: içəridən işıqlanan rəngli şüşə */
    vitraj: (() => { const t = tex(suse(2, 2, 0.4, 128), true, 0.5); return new M({ color: '#20140c', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1, roughness: 0.4 }); })(),
    isiq: new M({ color: '#3a2a14', emissive: '#ffb95a', emissiveIntensity: 1, roughness: 1 }),
  };
}
export type Mats = Son<typeof materials>;

/** Parıltı üçün mühit xəritəsi: yumşaq səma və bir neçə işıq lövhəsi */
export function environment(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(20, 32, 16), p = g.attributes.position, cols: number[] = [];
  const a = col('#2c5aa8'), b = col('#ffe2bd'), d = col('#6d6250'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; t.copy(y > 0 ? b : d); if (y > 0) t.lerp(a, Math.pow(y, 0.6)); else t.lerp(b, Math.max(0, 1 + y * 5) * 0.6); cols.push(t.r, t.g, t.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const L = (x: number, y: number, z: number, w: number, h: number, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.92, k * 0.78), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  L(8, 9, 10, 5, 5, 14); L(-12, 6, 4, 3, 7, 6); L(2, 12, -10, 7, 3, 5);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03);
  pm.dispose(); g.dispose();
  return rt.texture;
}
