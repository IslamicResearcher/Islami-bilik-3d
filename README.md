# İslami bilik 3D

Azərbaycan dilində İslami bilik portalı: məqalələr, kitablar, interaktiv silsilələr (Siyər-i Nəbi, Cahiliyyə), fəlsəfi qeydlər və ortaq bilik bazaları (lüğət, şəxsiyyətlər, yerlər, xronologiya).

**Sayt:** https://islamicresearcher.github.io/Islami-bilik-3d/

Bu, [Islami-bilik](https://github.com/IslamicResearcher/Islami-bilik) saytının 3D nəşridir. Yazılar eynidir, dizayn başqadır. İki sayt bir-birindən asılı deyil: biri dəyişəndə o biri dəyişmir.

## 3D səhnə

Səhifəni sürüşdürdükcə kamera hərəkət edir: su üzərində səkkiz qapılı kitabxana, içəridə cildlər, Nur ayəsində yanan qəndillər, illərin tağları və toxumdan nar ağacına böyüyən fidan.

- Kod `src/three/` qovluğundadır ([three.js](https://threejs.org), MIT). Hazır model və şəkil yoxdur, hər şey kodla çəkilir.
- Yazılar həmişə adi mətndir: seçilir, axtarılır və ekran oxuyucu ilə oxunur.
- 3D dəstəkləməyən cihazda, qənaət rejimində və ya ayarlardan söndürüləndə sayt adi görünüşdə açılır. "Hərəkəti azalt" seçilibsə, səhnə tərpənmir.

## Necə işləyir

- [Astro](https://astro.build) ilə qurulmuş statik saytdır, GitHub Pages-də pulsuz yayımlanır.
- `main` şaxəsinə hər dəyişiklik GitHub Actions ilə avtomatik yayımlanır (2–3 dəqiqə).
- Server, verilənlər bazası və istifadəçi girişi yoxdur. Əlfəcin, tərəqqi və qeydlər oxucunun brauzerində saxlanılır.

## Məzmun əlavə etmək

| Nə | Harada |
|---|---|
| Məqalə | `src/content/meqaleler/*.md` |
| Kitab və fəsilləri | `src/content/kitablar/*.md`, `src/content/fesiller/<kitab>/*.md` |
| Silsilə və fəsilləri | `src/content/silsileler/*.md`, `src/content/fesiller/<silsilə>/*.md` |
| Fəlsəfi qeyd | `src/content/qeydler/*.md` |
| Öyrənmə yolu | `src/content/yollar/*.md` |
| Lüğət, şəxslər, yerlər, hadisələr, mənbələr, hədislər | `src/data/*.json` |

Hazır şablonlar: `docs/sablonlar/`. Ətraflı təlimat: `docs/yazi-telimati.md` və `docs/yazi-beledcisi.md`.

## Kompüterdə işə salmaq

```bash
npm install
npm run dev      # http://localhost:4321/Islami-bilik-3d/
npm run build    # dist/ qovluğu + axtarış indeksi
npm run tipler   # kodda tip xətaları
npm run yoxla    # hazır saytın yoxlanması (build-dən sonra)
```

## Yayımdan əvvəl avtomatik yoxlama

Hər push-da GitHub Actions `tipler`, `build` və `yoxla` addımlarını işlədir. Biri keçməsə, yayım dayanır və saytın əvvəlki sağlam versiyası yerində qalır.

`scripts/yoxla.mjs` bütün səhifələrdə bunlara baxır: qırıq link və lövbər, başlıq, təsvir, canonical, şəkil mətni, tək `h1`, schema.org, səhvən düşmüş açar və ya e-poçt ünvanı, fayl ölçüləri.

## Təhlükəsizlik və oflayn rejim

- `plugins/csp.mjs` hər səhifəyə Content-Security-Policy yazır: brauzer yalnız saytın öz skriptlərini işlədir. Kənar xidmət qoşulanda ünvanı `qayda()` funksiyasına əlavə olunmalıdır.
- `public/sw.js` açılmış səhifələri oflayn saxlayır. Keşin məntiqi dəyişəndə `VERSION` artırılır.

## Axtarış, paylaşım və qaydalar

- Başlıq, təsvir, paylaşım kartı və schema.org məlumatı: `src/layouts/Base.astro`, `src/layouts/Read.astro`. Fəslin təsviri ilk adi abzasdan avtomatik götürülür (`ozet`).
- `sitemap-index.xml`, `robots.txt`, `rss.xml`, `llms.txt` saytla birlikdə qurulur.
- `/mexfilik/`, `/sertler/`, `/suallar/`: məxfilik, istifadə şərtləri, suallar. Statistika və ya şərh xidməti (Giscus) qoşulsa, əvvəlcə `mexfilik.astro` yenilənməlidir.
- Yazılar iki nəşrdə eynidir, ona görə 3D nəşrdə yazıların canonical ünvanı əsas nəşrə (`Islami-bilik`) baxır. Bunu dəyişmək üçün: `src/lib/site.ts` → `esasUnvan` və `astro.config.mjs`-dəki sitemap süzgəci.

## Lisenziyalar

- Qurani-Kərim mətni: The Noble Qur'an Encyclopedia (QuranEnc), [quran-json](https://github.com/risan/quran-json) paketi vasitəsilə, CC-BY-4.0.
- Şriftlər: Reem Kufi, Readex Pro, Alegreya, Amiri (SIL Open Font License).
- three.js: MIT.
- Dizayn dili: `DESIGN.md`.
