# DESIGN.md: İslami bilik dizayn dili — "Şəbəkə"

Bu fayl portalın dizayn sistemini təsvir edir. Saytı genişləndirən insan və ya süni intellekt agenti bu qaydalara əməl etməlidir: dizayn dili bir faylda yazılıb ki, heç kim təxmin etməsin.

## Əsas obraz: şəbəkə pəncərəsi

İlham mənbəyi Şəki Xan sarayının **şəbəkə** pəncərələridir: qoz ağacından yığılmış səkkizbucaqlı tor və onun gözlərindəki rəngli şüşələr. Torun hər gözündə səkkizguşəli ulduz (Rub əl-Hizb, ۞) dayanır, ulduzla səkkizbucaq arasında səkkiz yelkən, gözlərin arasında romb var. Xaçvarı boşluq yaranmasın deyə köhnə "ulduz-xaç" toru çıxarılıb. Portalın bütün səthi bu fikirdən çıxır: **qoz çərçivə, gəc (suvaq) divar, şüşədən keçən işıq.**

- Ana səhifənin girişi canlı şəbəkə pəncərəsidir (`src/scripts/glass.ts`). İşıq mehrab tağının arxasından gəlir, kursor yaxınlaşanda şüşələr yanır və yavaş-yavaş sönür. Telefonda toxunuş işıq dalğası yaradır.
- Pəncərənin ortasında **mehrab tağı** dayanır: səhifənin adı, axtarış və iki əsas düymə onun içindədir.
- Qalan səhifələrdə eyni dil sakit formada təkrarlanır: qoz zolaq, zəif səkkizbucaq-ulduz naxışı (`--naxis`) və alt kənarda **tağlar sırası** (`--taq`).

## Rənglər

Şüşə palitrası (rejimdən asılı deyil):

| Ad | Hex | Harada |
|---|---|---|
| qoz | `#2a1a12` | çərçivə, başlıq zolaqları, altbilik |
| gəc | `#eceee8` | açıq fon |
| lal | `#b8263d` | əsas vurğu (açıq rejim), möhürün mərkəzi |
| kəhrəba | `#e29a16` | işıq, ulduz işarələri, təsbeh |
| zümrüd | `#0e8460` | ikinci vurğu |
| səfir | `#2346b5` | şüşə, Siyər cildi |
| zər | `#c9952b` | nazik qızılı xətlər, çərçivələr |

Rejimlər (`data-theme`):

| Token | Gündüz / Çini (standart) | Gecə | Kağız |
|---|---|---|---|
| `--bg` | `#eceee8` | `#140d09` | `#efe6d2` |
| `--surface` | `#f7f8f4` | `#1e140e` | `#f8f2e4` |
| `--ink` | `#26180f` | `#f2e7d7` | `#2a1b0e` |
| `--accent` | `#a3233a` | `#f0b13a` | `#8f2a1c` |
| `--accent-2` | `#0b7451` | `#55c9a5` | `#2c6a4c` |

Bütün mətn rəngləri fonda ən azı 4.5:1 kontrast verir. Köhnə adlar (`--lajevard`, `--zeferan`, `--nar`, `--firuze`) uyğunluq üçün yeni tokenlərə bağlanıb; yeni kodda istifadə etməyin.

## Kolleksiya cildləri

Hər silsilə bir **əlyazma cildidir** və rejimdən asılı olmayaraq öz rənglərini saxlayır: `--cild-<ad>-bg/-ink/-acc`. Cildin üzündə qızılı qoşa çərçivə, künclərdə kiçik ulduzlar və ortada **şəmsə** (möhür) var. Yeni silsilə üçün bu üç token əlavə olunur.

## Möhür (şəmsə)

`src/lib/girih.ts` → `seal(seed)` və `src/components/Mohur.astro`. Hər səhifənin, fəslin və silsilənin adından öz həndəsi möhürü hesablanır: guşə sayı (8, 10, 12, 16), xarici kəmər, ulduz növü, ləçək forması və mərkəz adın özündən çıxır. Eyni ad həmişə eyni möhürü verir. Rənglər `--m0`, `--m1`, `--m2` ilə verilir. Mərkəzdə ya **aypara və ulduz**, ya da səkkizguşəli ulduz dayanır. Altıguşəli və beşguşəli ulduzlar, xaça bənzəyən fiqurlar qəsdən istifadə olunmur.

Silsilənin möhürü ana səhifədəki rəfdə, silsilələr siyahısında və silsilə səhifəsinin başlığında eynidir və səhifələr arasında "uçur" (`view-transition-name: cild-<id>`).

## Tipoqrafiya

- **Reem Kufi** (400–700): başlıqlar, illər, cild adları. Kufi xəttinin həndəsəsini daşıyan latın şrifti.
- **Readex Pro** (300–700): interfeys, menyu, düymələr, etiketlər.
- **Alegreya** (400–700, kursiv): oxu mətni, sitatlar, təsvirlər.
- **Amiri**: Quran və ərəb mətni (`lang="ar" dir="rtl"`).
- Bütün şriftlər Azərbaycan hərflərini (ə, ğ, ı, ö, ü, ç, ş) tam dəstəkləyir; yeni şrift seçəndə bunu yoxlayın.
- Sətir uzunluğu ən çox ~70 simvol.
- **Qadağalar:** böyük hərflə yazılmış etiketlər, Azərbaycanca mətndə monospace şrift, başlıqda tək sözü rəngləmək.

## Simvollar

| Simvol | Harada | Məna |
|---|---|---|
| Aypara və ulduz (`--hilal`, `--aypara`) | loqo, ikon, bölmə etiketləri, menyuda seçilmiş bölmə, mehrabın və qapıların təpəsindəki aləm | portalın əsas işarəsi |
| Səkkizguşəli ulduz (Rub əl-Hizb, ۞) | şəbəkə, siyahı nöqtələri, `hr`, səhifə keçidi | Quran hizblərinin işarəsi |
| Mehrab tağı | ana səhifə girişi, loqo, ikon | istiqamət, nur taxçası |
| Tağlar sırası | zolaqların alt kənarı, altbilik, mobil menyu | suvaq arkada |
| Zəncir | rəvayət və hədis bloklarının kənarı, xronologiya | isnad, nəql zənciri |
| Mişkat çırağı | Nur ayəsi | Nur 24:35 |
| Təsbeh (33 dənə) | oxu səhifəsinin yuxarısı | oxu irəliləyişi |
| Səkkiz qapı | ana səhifədə mövzular | kitabxana səkkiz qapılı bina kimi: hər qapı bir mövzuya açılır |
| Toxum → fidan → ağac | Düşüncə dəftəri | qeydin yetkinlik mərhələsi |

**Aypara qaydası:** aypara bayraqdakı kimi yana (sağa) açılır, ulduz onun ağzının qarşısında durur. Ayparanı buynuzları yuxarı və ya aşağı baxan halda qoymayın. Kod: `hilal()` (`src/lib/girih.ts`), `rot = 0` sağa açılan aypara deməkdir.

## Quruluş

- Oxu səhifəsi: sərlövhə zolağı (cildin rəngi, sağda möhür), mətn sütunu ortada, geniş ekranda (≥1180px) sağda haşiyə sütunu. Telefonda haşiyələr mətnin içinə düşür.
- Siyahılar xətlərlə ayrılmış sətirlərdir. Kart yalnız müstəqil obyektlər üçündür (cild, günün virdi, məzmun kartı).
- Ardıcıllıq olan yerdə nömrə (fəsillər, yollar, son əlavələr), olmayan yerdə yox.
- Künclər: düymələr kəsik künclüdür (`corner-shape: bevel`, dəstəkləməyən brauzerdə yumru), qalan səthlər 6px.
- Mobil: aşağıda tağlı qoz paneldə 5 bölməli naviqasiya, toxunma sahələri ən azı 44px.

## Bloklar

| Blok | Görünüş | Məna |
|---|---|---|
| Ayə | qoz lövhə, qızılı qoşa çərçivə, ulduzlu ayırıcı | Quran ayəsi və məalı |
| Rəvayət / hədis | kənarda zəncir | nəql, mənbə mütləqdir |
| Şərh | qırıq çərçivə | müəllifin izahı |
| Fəlsəfi fikir | sol yaşıl xətt | şəxsi düşüncə |
| Haşiyə | kənar sütun | əlavə qeyd |
| İddia → Etiraz → Cavab | pilləli girinti | kəlam üslubunda münazirə |

## Hərəkət

Hərəkət şəxsiyyəti: **sakit və təntənəli**. Girişlər yavaşlayaraq dayanır (`--e-enter`), çıxışlar sürətlənərək gedir (`--e-exit`), ekranda qalan hərəkət yumşaqdır (`--e-calm`).

- **Səhifə keçidi — "ulduz açılışı":** yeni səhifə kliklənən nöqtədən böyüyən və yavaşca dönən tək səkkizguşəli ulduzun içindən açılır (View Transitions + `clip-path: path()`, `Base.astro`). Bir neçə ulduzdan ibarət tor istifadə olunmur, çünki aralarında xaçvarı boşluqlar yaranır. Dəstəkləməyən brauzerdə sadə solma.
- **Rejim dəyişməsi:** yeni rəng düymədən dairə kimi yayılır. Dəyişmə anında `html.no-tr` sinfi iki kadr müddətinə bütün CSS keçidlərini söndürür ki, yüzlərlə element eyni anda animasiya etməsin. Şəbəkə pəncərəsi yalnız açıq/qaranlıq dəyişəndə, brauzer boş olanda yenidən çəkilir. Ayarlar pəncərəsinin arxa fonunda bulanıqlıq (blur) yoxdur, çünki zəif cihazlarda donma yaradır.
- **Orkestrləşdirilmiş an:** ana səhifə açılanda tağ çəkilir, ulduz yerinə oturur, mehrabın təpəsindən şüşələrə işıq dalğası keçir.
- **Sürüşməyə bağlı:** Nur ayəsində çıraq yanır və işıq mətnin üstündən sağdan sola keçir; xronologiya zənciri dolur; oxu səhifəsində təsbeh dənələri bir-bir yanır.
- **Səkkiz qapı:** qapılar ekrana girəndə azca aralanır, üzərinə gələndə (telefonda ekrana girəndə) tam açılır və içəridən mövzunun rəngində işıq görünür.
- **Böyümə zolağı:** Düşüncə dəftərində toxum, fidan və ağac bir-birinin ardınca çəkilir. Mərhələ düyməsi siyahını həmin mərhələnin qeydləri ilə süzür.
- Qalan hərəkətlər istifadəçinin əməlinə cavabdır (cildin açılması, kartın çevrilməsi).
- `prefers-reduced-motion` bütün bunları söndürür: şəbəkə bir dəfə sabit çəkilir, qapılar açıq, ağac böyümüş göstərilir, keçidlər ani olur.

## "Arxa tərəf" (statik)

Sayt GitHub Pages-də statik işləyir, ayrıca server yoxdur:

- `rss.xml`: yeni yazılar üçün RSS lenti.
- `api/yazilar.json`, `api/lugat.json`: açıq məzmun API-si (qurulma zamanı yaranır).
- `sw.js`: oflayn oxu. Səhifələr əvvəl şəbəkədən, olmasa yaddaşdan, o da olmasa `oflayn/` səhifəsindən açılır.
- Şəxsi məlumat (əlfəcin, qeyd, irəliləyiş) yalnız brauzerin `localStorage`-ındadır.

## 3D nəşr

### Qaydalar
- Canlı təsviri (insan, heyvan) yoxdur. Musiqi yoxdur.
- Xaç və xaça bənzəyən birləşmə yoxdur: qapı, pəncərə və döşəmədə çarpaz tirlər çəkilmir. Altıguşəli ulduz yoxdur. Əsas ulduz səkkizguşəlidir (Rub əl-Hizb).
- Aypara həmişə yana açılır (bayraqdakı kimi). Ona görə möhürlər öz oxu ətrafında dönmür, yalnız yüngül əyilir.
- Ayə mətni həndəsəyə çevrilmir, yerə və döşəməyə qoyulmur. Yalançı ərəb xətti çəkilmir.

### Səhnə
| Bölmə | Səhnə | Vaxt |
|---|---|---|
| Giriş, Bu gün | Su üzərində kitabxana | Sübh, səhər |
| Səkkiz qapı | Kamera binanı dolanır, növbəti qapı açılır | Günorta |
| Rəf | Zal, mizin üstündə cildlər | İkindi |
| Nur | Günbəzin altı, qəndillər bir-bir yanır | Gecə |
| Xronologiya | Hər il üçün bir tağ | Gecədən sübhə |
| Yeni, Bazalar | Toxum, fidan, nar ağacı | Günəş çıxanda |

### Rejimlər (`<html>` sinifləri)
- `has-3d`: hərəkətli səhnə. `still-3d`: hərəkəti azalt seçilib, bir kadr çəkilir. Heç biri: adi görünüş.
- `data-scene="off"`: istifadəçi ayarlardan 3D-ni söndürüb.

### Material, işıq, bitkilər
- Bütün naxışlar kodla çəkilir, xarici şəkil və model yoxdur. Kaşı, günbəz, daş və kitab üzünün relyefi eyni naxışın hündürlük xəritəsindən alınır (`kit.ts`: `kasiH`, `normalFrom`, `horgu`, `uz(..., relief)`).
- Kaşı ulduzunun səkkiz ləçəyi eyni rəngdədir. Dördü fərqli rəngdə olsa, xaça bənzəyər. Daş hörgüsündə sıralar sürüşür, dərzlər çarpaz birləşmir.
- Qapının içində pillə-pillə daralan tağlı dəhliz var; yalnız qapı açıq olanda çəkilir.
- Qəndilin formasında muzeylərdəki məscid çıraqları əsas götürülüb. Üzərində yalnız naxış var, yazı yoxdur.
- Telefonda ağaclar 48 radiusdan kənarda əkilir, çünki kamera 42 radiusda dolanır.
- Sürət: səhnə 1.3 çözünürlüklə açılır. Kadrlar vaxtında çatırsa, 1.7-yə qədər qalxır, çatmırsa, 0.75-ə qədər düşür, sonra sabit 30 kadr. Növbəti aləm `isit()` ilə əvvəlcədən hazırlanır. Parıltı (bloom) yoxdur: bütün şeyderləri ikinci dəfə yığdırırdı. Ağır qurma funksiyaları (`materials`, `makePavilion`, `makeHall`) generatordur: uzun işin ortasına `yield` qoy ki, brauzer nəfəs alsın (`hisse()`, `qurYavas()`).
- 3D-siz görünüş: qrafik kart yoxdursa (`can3d()` və `index.astro`-dakı eyni yoxlama) və ya 3D söndürülübsə, ana səhifədə səhnənin sabit şəkli görünür: `src/assets/bina.webp`, telefonda `bina-m.webp`. Binanın görünüşü dəyişəndə şəkilləri yenidən çək.
- Şeyderdə sinuslu küy yazma: `KUY()` hazır toxumadır (R: sadə, G: iki qatlı), bir oxunuş kifayətdir.

## Köhnə saytın elementləri 3D-də

| Köhnə saytda | Burada | Kod |
|---|---|---|
| Girişdəki şəbəkə pəncərəsi | salonun yeddi üzündə əsl tor: qoz ağacı çubuqlar, zərli ulduzlar, arxasında rəngli şüşə. İşığı döşəməyə düşür, kursor yaxın şüşələri işıqlandırır, salona girəndə tağın təpəsindən dalğa keçir. Günbəz boyunluğunun pəncərələri də eyni şüşədəndir | `suse`, `sebekeTor` (`kit.ts`), `hall.ts` |
| Qapıların aləmi və lövhəsi | hər qapının üstündə yana açılan aypara və səkkizguşəli ulduz; alnında mövzunun adı (HTML siyahısından oxunur) | `pavilion.ts` |
| Mişkat çırağı | salonun divarında taxça və çıraq. Rəfdən ayəyə keçəndə kamera onun qarşısında dayanır: əvvəl bu çıraq, sonra günbəzin qəndilləri yanır | `miskat()` (`home.ts`), `hall.ts` |
| İşığın ayənin üstündən keçməsi | `--q` dəyişəni; oxunmamış hissə də aydın rəngdədir | `index.astro`, `home.ts` |
| İsnad zənciri | tağdan tağa asılan qızılı halqalar, hazırkı hadisəyə qədər işıqlanır | `colonnade.ts` |
| Nömrəli ulduzlar, artan rəqəmlər, başlığın ulduzlu nöqtəsi, ilk ayənin açılışı | eyni | `index.astro` |

**Əl ilə çevirmə:** boş yerdən tutub yana sürüşdürəndə bina və ağac dönür, içəridə baxış istiqaməti dəyişir; buraxanda kamera yerinə qayıdır. Hədlər `HEDD`-dədir. Mətnin və düymələrin üstündə işləmir; telefonda şaquli sürüşmə səhifəyə qalır (`touch-action: pan-y`).

**Binaya giriş:** "İçəri keç" düyməsi və ya binanın gövdəsi salona, qapı isə öz mövzusunun səhifəsinə aparır. Hər ikisində kamera əvvəlcə qapıdan içəri uçur (`uc`, `iceri`); binanı yerində fırlatmaq toxunuşa cavab deyil. Uçuş vaxtı yazılar çəkilir (`html.ucur`), sürüşdürmə uçuşu dayandırır. Səkkiz qapı bölməsində əl ilə çevirmə söndürülüb, sürüşdürmə yolu qısadır və axırıncı qapıdan düz içəri keçir.
