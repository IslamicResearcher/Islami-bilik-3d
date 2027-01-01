// Yayımdan əvvəl yoxlama: `npm run yoxla` (əvvəlcə `npm run build`).
// Xəta tapılsa, GitHub Actions dayanır və saytın əvvəlki sağlam versiyası yerində qalır.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { daxiliSkriptler, hash } from '../plugins/csp.mjs';
import { fold } from '../src/lib/text.mjs';

const D = 'dist', BASE = '/Islami-bilik-3d/', SAYT = 'https://islamicresearcher.github.io';
const xeta = [], yoxla = (ok, metn) => { if (!ok) xeta.push(metn); };
const oxu = (f) => readFileSync(f, 'utf8');
const ac = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const atr = (tag, ad) => { const m = tag.match(new RegExp(`\\s${ad}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? ac(m[1] ?? m[2] ?? m[3]) : null; };

yoxla(existsSync(D), 'dist qovluğu yoxdur: əvvəlcə npm run build');
const fayllar = readdirSync(D, { recursive: true }).map((f) => join(D, f)).filter((f) => statSync(f).isFile());
const sehifeler = new Map();
for (const f of fayllar) {
  if (!f.endsWith('.html')) continue;
  const html = oxu(f), teqler = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, (m) => m.slice(0, m.indexOf('>') + 1)).match(/<[a-z][^>]*>/gi) ?? [];
  sehifeler.set(BASE + relative(D, f).replace(/index\.html$/, ''), { html, teqler, idler: new Set(teqler.map((t) => atr(t, 'id')).filter(Boolean)) });
}
yoxla(sehifeler.size >= 190, `səhifə sayı azalıb: ${sehifeler.size}`);

const basliqlar = new Map();
for (const [u, s] of sehifeler) {
  const meta = (ad) => { const t = s.teqler.find((x) => /^<meta/i.test(x) && (atr(x, 'name') === ad || atr(x, 'property') === ad)); return t ? atr(t, 'content') : null; };
  const basliq = ac(s.html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
  yoxla(basliq, `${u}: başlıq yoxdur`);
  yoxla(!basliqlar.has(basliq), `${u}: başlıq təkrarlanır (${basliqlar.get(basliq)})`); basliqlar.set(basliq, u);
  yoxla(meta('description'), `${u}: təsvir yoxdur`);
  yoxla(meta('og:image'), `${u}: paylaşım şəkli yoxdur`);
  yoxla(meta('robots') === 'noindex' || s.teqler.some((t) => /^<link/i.test(t) && atr(t, 'rel') === 'canonical'), `${u}: canonical yoxdur`);
  yoxla(s.teqler.filter((t) => /^<h1/i.test(t)).length === 1, `${u}: h1 bir dənə olmalıdır`);
  for (const t of s.teqler) if (/^<img/i.test(t)) yoxla(atr(t, 'alt') !== null || /\salt[\s>]/.test(t), `${u}: şəkildə alt yoxdur ${t.slice(0, 80)}`);
  for (const m of s.html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { xeta.push(`${u}: schema.org məlumatı pozuqdur`); }
  // CSP: hər daxili skriptin cəmi qaydada olmalıdır, yoxsa brauzer onu dayandırar
  const csp = s.teqler.find((t) => /Content-Security-Policy/.test(t)) ?? '';
  yoxla(csp, `${u}: CSP yoxdur`);
  for (const k of daxiliSkriptler(s.html)) yoxla(csp.includes(hash(k)), `${u}: daxili skript CSP-də yoxdur`);
  yoxla(!s.teqler.some((t) => /\son[a-z]+=["']/.test(t)), `${u}: HTML-də on…= hadisəsi var, CSP onu dayandırar`);
  // Daxili linklər, fayllar və lövbərlər
  for (const t of s.teqler) {
    const l = /^<(a|link|form)\b/i.test(t) ? atr(t, 'href') ?? atr(t, 'action') : /^<(img|script|iframe|source)\b/i.test(t) ? atr(t, 'src') : null;
    if (!l) continue;
    const a = new URL(l, SAYT + u);
    if (a.origin !== SAYT || (/^<link/i.test(t) && atr(t, 'rel') === 'canonical')) continue;
    const yol = decodeURIComponent(a.pathname);
    if (!yol.startsWith(BASE)) { yoxla(/^\/Islami-bilik\//.test(yol), `${u}: link saytdan kənara çıxır → ${yol}`); continue; }
    const f = join(D, yol.slice(BASE.length));
    yoxla(existsSync(f) && (statSync(f).isFile() || existsSync(join(f, 'index.html'))), `${u}: qırıq link → ${yol}`);
    const hedef = sehifeler.get(yol), lov = decodeURIComponent(a.hash.slice(1));
    if (lov && hedef) yoxla(hedef.idler.has(lov), `${u}: lövbər yoxdur → ${yol}#${lov}`);
  }
}

// Sirr və şəxsi məlumat səhvən yayımlanmasın
const SIRR = /\b(?:AIza[\w-]{30,}|gh[pousr]_\w{30,}|github_pat_\w{30,}|sk-[\w-]{20,}|AKIA[A-Z\d]{16})\b|-----BEGIN [A-Z ]*PRIVATE KEY|[\w.+-]+@(?:gmail|mail|yahoo|outlook|hotmail)\.\w+/;
for (const f of fayllar) if (/\.(html|js|json|xml|txt|css|webmanifest)$/.test(f) && !f.startsWith(join(D, 'pagefind'))) { const m = oxu(f).match(SIRR); yoxla(!m, `${f}: açar və ya e-poçt ünvanı var (${m?.[0].slice(0, 6)}…)`); }

for (const f of ['404.html', 'robots.txt', 'sitemap-index.xml', 'rss.xml', 'llms.txt', 'og.jpg', 'sw.js', 'manifest.webmanifest', 'pagefind/pagefind.js', 'oflayn/index.html']) yoxla(existsSync(join(D, f)), `${f} yoxdur`);
for (const f of ['manifest.webmanifest', ...readdirSync(join(D, 'api')).map((x) => `api/${x}`)]) try { JSON.parse(oxu(join(D, f))); } catch { xeta.push(`${f}: JSON pozuqdur`); }

// Axtarış: Azərbaycan hərfləri və sadə yazılış eyni sözə çevrilir
for (const [a, b] of [['Məhəmməd', 'Mehemmed'], ['Şəriət', 'Seriet'], ['İman', 'iman'], ['Qüdsi', 'Qudsi']]) yoxla(fold(a) === fold(b), `axtarış: ${a} və ${b} uyğun gəlmir`);

// Ölçü həddi: sayt yavaş-yavaş ağırlaşmasın (KB, sıxılmamış)
const kb = (f) => statSync(f).size / 1024;
for (const f of fayllar) { if (/_astro.*\.js$/.test(f)) yoxla(kb(f) < 900, `${f}: skript çox böyüyüb (${Math.round(kb(f))} KB)`); if (/\.(jpg|png|webp)$/.test(f)) yoxla(kb(f) < 400, `${f}: şəkil çox böyükdür (${Math.round(kb(f))} KB)`); }

if (xeta.length) { console.error(`✗ ${xeta.length} problem:\n` + xeta.slice(0, 40).map((x) => `  - ${x}`).join('\n')); process.exit(1); }
console.log(`✓ ${sehifeler.size} səhifə, ${fayllar.length} fayl: linklər, başlıqlar, təhlükəsizlik və axtarış qaydasındadır`);
