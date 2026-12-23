// 3D alətlər dəsti: forma, naxış və materiallar. Hamısı kodla qurulur, kənar model və şəkil yoxdur.
// Qaydalar: canlı fiqur yoxdur; xaç və altıguşəli ulduz əmələ gətirən düzülüş yoxdur (qapı, pəncərə və
// döşəmədə çarpaz xətt işlədilmir); aypara həmişə yana, bayraqdakı kimi açılır; ayə mətni həndəsəyə çevrilmir.
import * as THREE from 'three';
import { octCells, seal, starPts, toPath, KHATAM } from '../lib/girih';

export const PAL = {
  das: '#e8dcc4', dasTund: '#cdbb99', firuze: '#17a6a0', firuzeTund: '#0b6d74', lajevard: '#1b3f8f', lajevardTund: '#0d2154',
  qizil: '#dca640', nar: '#b8263d', gece: '#0a1433', isiq: '#ffd894', yarpaq: '#2f7d4f',
};
export const col = (c: string) => new THREE.Color(c);

/** WebGL2 var və istifadəçi 3D-ni söndürməyibsə */
export function can3d() {
  if (document.documentElement.dataset.scene === 'off') return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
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
  const c = m.clone(); c.map = m.map!.clone(); c.map.repeat.set(cells / 2, rows / 2); c.map.offset.set(0, 0); c.side = side; return c;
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
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
export function tex(c: HTMLCanvasElement, srgb = true, rx = 1, ry = rx) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const poly = (x: CanvasRenderingContext2D, pts: [number, number][]) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
/** Kaşı: səkkizbucaqlı tor, içində ۞. Qonşu gözlər yalnız səkkizbucaqlı tərəfi ilə birləşir. */
export function kasi(o: { bg: string; star: string; line: string; core: string; rhomb: string }, n = 2, size = 512) {
  const [c, x] = canvas(size, size);
  const s = size / n;
  x.fillStyle = o.rhomb; x.fillRect(0, 0, size, size);
  x.lineJoin = 'round';
  for (const q of octCells(size, size, s)) {
    poly(x, q.oct); x.fillStyle = o.bg; x.fill(); x.strokeStyle = o.line; x.lineWidth = s * 0.035; x.stroke();
    poly(x, q.star); x.fillStyle = o.star; x.fill();
    x.lineWidth = s * 0.022; poly(x, q.sqA); x.stroke(); poly(x, q.sqB); x.stroke();
    poly(x, starPts(q.cx, q.cy, s * 0.17, 8, KHATAM, 22.5)); x.fillStyle = o.core; x.fill();
  }
  return c;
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
export function uz(o: { seed: string; basliq: string; alt?: string; bg: string; ink: string; acc: string }, w = 512, h = 716) {
  const [c, x] = canvas(w, h);
  x.fillStyle = o.bg; x.fillRect(0, 0, w, h);
  const g = x.createRadialGradient(w * 0.4, h * 0.3, 20, w / 2, h / 2, h * 0.75); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = o.acc; x.globalAlpha = 0.9; x.lineWidth = 5; x.strokeRect(28, 28, w - 56, h - 56); x.lineWidth = 1.6; x.strokeRect(40, 40, w - 80, h - 80);
  x.globalAlpha = 1; x.fillStyle = o.acc;
  for (const [a, b] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) { poly(x, starPts(a, b, 15, 8, KHATAM, 0)); x.fill(); }
  const s = seal(o.seed), tone = [o.ink, o.acc, o.acc];
  x.save(); x.translate(w / 2, h * 0.37); x.scale(1.62, 1.62); x.lineCap = 'round';
  for (const l of s.lines) { x.globalAlpha = l.o * 0.9; x.strokeStyle = tone[l.tone]; x.lineWidth = l.w * 1.3; x.stroke(new Path2D(l.d)); }
  x.globalAlpha = 1;
  for (const f of s.fills) { x.fillStyle = f.tone === 2 ? o.acc : f.tone === 0 ? o.acc : o.ink; x.fill(new Path2D(f.d)); }
  x.restore();
  x.fillStyle = o.ink; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  let fs = 46; const lines: string[] = [];
  const wrap = () => { lines.length = 0; let cur = ''; for (const wd of o.basliq.split(' ')) { const t = cur ? `${cur} ${wd}` : wd; if (x.measureText(t).width > w - 116 && cur) { lines.push(cur); cur = wd; } else cur = t; } lines.push(cur); };
  do { x.font = `600 ${fs}px "Reem Kufi Variable", "Readex Pro Variable", sans-serif`; wrap(); fs -= 3; } while ((lines.length > 3 || lines.some((l) => x.measureText(l).width > w - 100)) && fs > 24);
  const y0 = h * 0.785 - ((lines.length - 1) * fs * 1.15) / 2;
  lines.forEach((l, i) => x.fillText(l, w / 2, y0 + i * (fs + 3) * 1.15));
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

export function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export { seal, toPath };

/* ---------- Materiallar ---------- */
export function materials() {
  const M = THREE.MeshStandardMaterial;
  const stoneTex = tex(das(), true, 0.32);
  const bandTex = tex(kasi({ bg: '#0f7f86', star: '#1b3f8f', line: '#f3e7c9', core: '#dca640', rhomb: '#dca640' }, 2), true, 0.62);
  const deepTex = tex(kasi({ bg: '#17326f', star: '#138e8c', line: '#e9dcb9', core: '#f0c25c', rhomb: '#0f6f78' }, 2), true, 0.5);
  return {
    das: new M({ map: stoneTex, roughness: 0.94, metalness: 0 }),
    dasT: new M({ map: stoneTex, color: '#d8c6a4', roughness: 0.95 }),
    kasi: new M({ map: bandTex, roughness: 0.32, metalness: 0.05, envMapIntensity: 1.2 }),
    kasiT: new M({ map: deepTex, roughness: 0.34, metalness: 0.05, envMapIntensity: 1.2 }),
    gunbez: new M({ color: PAL.firuze, roughness: 0.26, metalness: 0.08, envMapIntensity: 1.35 }),
    qizil: new M({ color: '#e0a93f', roughness: 0.28, metalness: 0.92, envMapIntensity: 1.7 }),
    isiq: new M({ color: '#3a2a14', emissive: '#ffc163', emissiveIntensity: 1, roughness: 1 }),
  };
}
export type Mats = ReturnType<typeof materials>;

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
