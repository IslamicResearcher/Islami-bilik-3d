import { execSync } from 'node:child_process';
import { getCollection, type CollectionEntry } from 'astro:content';
import { extractRefs } from './refs.mjs';

export const SITE = {
  ad: 'İslami bilik',
  tesvir: 'Azərbaycan dilində İslami bilik portalı: məqalələr, kitablar, interaktiv silsilələr və fəlsəfi qeydlər.',
  repo: 'https://github.com/IslamicResearcher/Islami-bilik-3d',
  ogAlt: 'Gecə səması altında firuzəyi günbəzli səkkiz qapılı bina, yanında “İslami bilik” yazısı',
  ucOlculu: true,
  /** Eyni yazıların o biri nəşri */
  digerNesr: 'https://islamicresearcher.github.io/Islami-bilik/',
  /** Yazılar iki ünvanda eynidir. Axtarış sistemləri üçün əsas ünvan budur; 3D nəşri əsas etmək üçün boş sətir yazın */
  esasUnvan: 'https://islamicresearcher.github.io/Islami-bilik/',
  // Şərhlər üçün: giscus.app saytında repo seçiləndən sonra bu iki dəyəri doldurun
  giscus: { repo: 'IslamicResearcher/Islami-bilik-3d', repoId: '', category: 'Şərhlər', categoryId: '' },
};

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Daxili link: url('lugat/') → /Islami-bilik-3d/lugat/ */
export function url(p = '') {
  const clean = String(p).replace(/^\/+/, '');
  return `${BASE}/${clean}`;
}

export const KATEQORIYALAR = ['Əqidə', 'Fiqh', 'Təfsir', 'Hədis', 'Siyər', 'Tarix', 'Fəlsəfə', 'Əxlaq', 'Portal'];
/** Mövzu bölmələrinin ünvanı (movzular/<slug>/) və qısa təsviri */
export const MOVZU_SLUG: Record<string, string> = { 'Əqidə': 'eqide', Fiqh: 'fiqh', 'Təfsir': 'tefsir', 'Hədis': 'hedis', 'Siyər': 'siyer', Tarix: 'tarix', 'Fəlsəfə': 'felsefe', 'Əxlaq': 'exlaq' };
export const MOVZU_DESC: Record<string, string> = {
  'Əqidə': 'İman əsasları', Fiqh: 'İbadət və hökmlər', 'Təfsir': 'Quranın izahı', 'Hədis': 'Sünnə və rəvayət',
  'Siyər': 'Peyğəmbərin həyatı', Tarix: 'Cahiliyyədən bu günə', 'Fəlsəfə': 'Bilik, anlam, hikmət', 'Əxlaq': 'Nəfs və davranış',
};
export const MUELLIF_NOV = {
  muellif: { ad: 'Müəllif', cem: 'Müəllifin yazıları' },
  mutefekkir: { ad: 'Mütəfəkkir', cem: 'İslam mütəfəkkirləri' },
  tedqiqatci: { ad: 'Tədqiqatçı', cem: 'Tədqiqatçılar' },
} as const;
export const YETKINLIK = {
  toxum: { ad: 'Toxum', isare: '🌱', izah: 'İlk fikir' },
  fidan: { ad: 'Fidan', isare: '🌿', izah: 'İşlənir' },
  agac: { ad: 'Ağac', isare: '🌳', izah: 'Tamamlanıb' },
} as const;
export const HICRI_AYLAR = ['Məhərrəm', 'Səfər', 'Rəbiüləvvəl', 'Rəbiülaxır', 'Cəmadiyələvvəl', 'Cəmadiyəlaxır', 'Rəcəb', 'Şaban', 'Ramazan', 'Şəvval', 'Zilqədə', 'Zilhiccə'];
const AYLAR = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];

export function tarixYaz(d?: Date) {
  if (!d) return '';
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Faylın git tarixçəsindən son dəyişiklik tarixi */
const gitCache = new Map<string, Date | undefined>();
export function sonYenilenme(filePath?: string, fallback?: Date) {
  if (!filePath) return fallback;
  if (!gitCache.has(filePath)) {
    let d: Date | undefined;
    try {
      const out = execSync(`git log -1 --format=%cI -- "${filePath}"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (out) d = new Date(out);
    } catch { /* git yoxdursa frontmatter tarixi */ }
    gitCache.set(filePath, d);
  }
  return gitCache.get(filePath) ?? fallback;
}

export function oxuVaxti(body = '') {
  const words = body.replace(/```[\s\S]*?```/g, '').replace(/[#>*_`\[\]|:-]/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Mətni söz sərhədində kəsir */
export function qisalt(s: string, n = 158) {
  const t = s.replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const k = t.slice(0, n - 1).replace(/\s+\S*$/, '').replace(/[\s,;:–(“-]+$/, '');
  return /[.?!]$/.test(k) ? k : `${k}…`;
}
/** Axtarış nəticəsi üçün təsvir: yazının ilk adi abzası (ayə, rəvayət və başlıq götürülmür) */
export function ozet(body = '') {
  const p = body.replace(/^:::\w+[\s\S]*?^:::\s*$/gm, '').split(/\n\s*\n/).map((x) => x.trim())
    .find((x) => x.length > 40 && !/^(#|>|[-*|] |\d+\.|\||:::|<|!\[|\[\[(ayə|hədis):[^\]]*\]\]$)/.test(x));
  if (!p) return undefined;
  return qisalt(p.replace(/\[\[([^\]]+)\]\]/g, (_, x) => { const d = x.split('|').pop()!; return /^(ayə|hədis):/.test(d) ? '' : d.replace(/^[@#]/, ''); })
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\(\s*\)/g, '').replace(/\s+([.,;])/g, '$1'));
}

export function tarixceLink(filePath?: string) {
  return filePath ? `${SITE.repo}/commits/main/${filePath}` : `${SITE.repo}/commits/main`;
}
export function duzelisLink(basliq: string, path: string) {
  const title = encodeURIComponent(`Düzəliş təklifi: ${basliq}`);
  const body = encodeURIComponent(`Səhifə: https://islamicresearcher.github.io${path}\n\nNə düzəldilməlidir?\n\n\nMənbə (varsa):\n`);
  return `${SITE.repo}/issues/new?title=${title}&body=${body}`;
}

export type Oxunan = { nov: string; basliq: string; tesvir?: string; link: string; tarix?: Date; kateqoriya?: string; body?: string; id: string };

/** Oxuna bilən bütün məzmun bir siyahıda */
export async function hamisi(): Promise<Oxunan[]> {
  const [m, k, f, q, s] = await Promise.all([
    getCollection('meqaleler'), getCollection('kitablar'), getCollection('fesiller'), getCollection('qeydler'), getCollection('silsileler'),
  ]);
  // Silsilənin kateqoriyası: açıq `kateqoriya` varsa o, yoxdursa `vurgu`-dan hesablanır
  const silsileKat = new Map(s.map((e) => [e.id, e.data.kateqoriya ?? (e.data.vurgu === 'siyer' ? 'Siyər' : 'Tarix')]));
  return [
    ...m.map((e) => ({ id: e.id, nov: 'Məqalə', basliq: e.data.basliq, tesvir: e.data.tesvir, link: url(`meqaleler/${e.id}/`), tarix: e.data.tarix, kateqoriya: e.data.kateqoriya, body: e.body })),
    ...k.map((e) => ({ id: e.id, nov: 'Kitab', basliq: e.data.basliq, tesvir: e.data.tesvir, link: url(`kitablar/${e.id}/`), tarix: e.data.tarix, kateqoriya: e.data.kateqoriya, body: e.body })),
    ...f.map((e) => ({ id: e.id, nov: 'Fəsil', basliq: e.data.basliq, tesvir: e.data.sitat, link: url(`fesiller/${e.id}/`), kateqoriya: e.data.silsile ? (silsileKat.get(e.data.silsile) ?? 'Siyər') : 'Portal', body: e.body })),
    ...q.map((e) => ({ id: e.id, nov: e.data.nov === 'sual' ? 'Sual' : 'Şərh', basliq: e.data.basliq, tesvir: e.data.tesvir, link: url(`qeydler/${e.id}/`), tarix: e.data.tarix, kateqoriya: 'Fəlsəfə', body: e.body })),
    ...s.map((e) => ({ id: e.id, nov: 'Silsilə', basliq: e.data.basliq, tesvir: e.data.tesvir, link: url(`silsileler/${e.id}/`), kateqoriya: silsileKat.get(e.id), body: e.body })),
  ];
}

/** Geri bağlantılar: hansı yazı hansı termini, şəxsi və ya yeri xatırladır */
export async function geriBaglantilar(kind: 'lugat' | 'sexs' | 'yer', id: string) {
  const all = await hamisi();
  return all.filter((e) => extractRefs(e.body).some((r: { kind: string; id: string }) => r.kind === kind && r.id === id));
}

export async function fesilleri(filter: (e: CollectionEntry<'fesiller'>) => boolean) {
  return (await getCollection('fesiller', filter)).sort((a, b) => a.data.sira - b.data.sira);
}
