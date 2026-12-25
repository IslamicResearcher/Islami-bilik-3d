// Süni intellekt köməkçiləri üçün portalın qısa xəritəsi (llmstxt.org formatı). Siyahı məzmundan avtomatik yığılır.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, hamisi, qisalt, url } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const abs = (p: string) => new URL(p, site).href;
  const sil = (await getCollection('silsileler')).sort((a, b) => a.data.sira - b.data.sira);
  const all = await hamisi();
  const bolme = (ad: string, rows: [string, string, string?][]) => rows.length ? `## ${ad}\n\n${rows.map(([t, l, d]) => `- [${t}](${abs(l)})${d ? `: ${qisalt(d, 200)}` : ''}`).join('\n')}\n` : '';
  const nov = (n: string) => all.filter((x) => x.nov === n).map((x): [string, string, string?] => [x.basliq, x.link, x.tesvir]);
  const out = [
    `# ${SITE.ad}\n\n> ${SITE.tesvir}\n`,
    `Dil: Azərbaycan dili. Portal fətva vermir. Sitat gətirəndə səhifənin ünvanını göstərin. Ayə, hədis və rəvayəti dəyişdirmədən, mənbəyi ilə verin; rəvayəti müəllif şərhindən ayırın.\n`,
    bolme('Silsilələr', sil.map((e) => [e.data.basliq, url(`silsileler/${e.id}/`), e.data.tesvir])),
    bolme('Məqalələr', nov('Məqalə')),
    bolme('Kitablar', nov('Kitab')),
    bolme('Düşüncə dəftəri', [...nov('Şərh'), ...nov('Sual')]),
    bolme('Bazalar', [['Lüğət', url('lugat/'), 'Terminlərin izahı'], ['Şəxsiyyətlər', url('sexsiyyetler/')], ['Yerlər', url('yerler/')], ['Xronologiya', url('xronologiya/')], ['Mənbələr', url('menbeler/')]]),
    bolme('Portal haqqında', [['Haqqında', url('haqqinda/')], ['Metodologiya', url('metodologiya/'), 'Mənbə, rəvayət və hədis dərəcələndirmə qaydaları'], ['Suallar', url('suallar/')], ['İstifadə şərtləri', url('sertler/')], ['Məxfilik siyasəti', url('mexfilik/')]]),
    bolme('Optional', [['RSS', url('rss.xml'), 'Yeni yazılar'], ['Lüğət JSON', url('api/lugat.json')], ['Yazılar JSON', url('api/yazilar.json')]]),
  ];
  return new Response(out.filter(Boolean).join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
