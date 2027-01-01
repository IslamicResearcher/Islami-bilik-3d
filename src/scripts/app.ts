import { get, set, KEYS, type Progress, type Bookmarks, type Notes } from './store';
import { hijriText } from './hijri';

const root = document.documentElement;
type Settings = { theme?: string; fs?: string; lh?: string; serh?: boolean; hasiye?: boolean; scene?: boolean };

/* ---------- Oxu ayarları ---------- */
function applySettings(s: Settings) {
  const theme = s.theme || root.dataset.theme || 'cini';
  if (theme !== root.dataset.theme) {
    // Rəng keçidlərini bir kadrlıq söndür: rejim dərhal və donmadan dəyişsin
    root.classList.add('no-tr');
    root.dataset.theme = theme;
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('no-tr')));
  }
  s.fs && s.fs !== 'orta' ? (root.dataset.fs = s.fs) : delete root.dataset.fs;
  s.lh && s.lh !== 'orta' ? (root.dataset.lh = s.lh) : delete root.dataset.lh;
  s.serh === false ? (root.dataset.serh = 'off') : delete root.dataset.serh;
  s.hasiye === false ? (root.dataset.hasiye = 'off') : delete root.dataset.hasiye;
}
const dialog = document.getElementById('settings') as HTMLDialogElement | null;
if (dialog) {
  const form = dialog.querySelector('form')!;
  const sync = () => {
    const s = get<Settings>(KEYS.settings, {});
    // "cini" köhnə addır, ayarlarda "Gündüz" kimi görünür (əvvəl bu halda pəncərə açılmırdı)
    const t = root.dataset.theme === 'cini' || !root.dataset.theme ? 'gunduz' : root.dataset.theme;
    const pick = (sel: string) => form.querySelector<HTMLInputElement>(sel);
    const th = pick(`[name=theme][value="${t}"]`);
    if (th) th.checked = true;
    const fs = pick(`[name=fs][value="${s.fs || 'orta'}"]`);
    if (fs) fs.checked = true;
    const lh = pick(`[name=lh][value="${s.lh || 'orta'}"]`);
    if (lh) lh.checked = true;
    const serh = pick('[name=serh]');
    if (serh) serh.checked = s.serh !== false;
    const hasiye = pick('[name=hasiye]');
    if (hasiye) hasiye.checked = s.hasiye !== false;
    const scene = pick('[name=scene]');
    if (scene) scene.checked = s.scene !== false;
  };
  document.querySelectorAll('[data-open-settings]').forEach((b) => b.addEventListener('click', () => { sync(); dialog.showModal(); }));
  form.addEventListener('change', () => {
    const fd = new FormData(form);
    const s: Settings = {
      theme: String(fd.get('theme') || root.dataset.theme), fs: String(fd.get('fs') || 'orta'), lh: String(fd.get('lh') || 'orta'),
      serh: fd.get('serh') === 'on', hasiye: fd.get('hasiye') === 'on', scene: fd.get('scene') === 'on',
    };
    set(KEYS.settings, s);
    applySettings(s);
    // Səhnə səhifə açılanda qurulur, ona görə dəyişiklik pəncərə bağlananda tətbiq olunur
    dialog.dataset.reload = (s.scene === false) !== (root.dataset.scene === 'off') ? '1' : '';
  });
  dialog.addEventListener('close', () => { if (dialog.dataset.reload) location.reload(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}

/* ---------- Lüğət izahları (popover) ---------- */
let pop: HTMLDivElement | null = null;
function closePop() { pop?.remove(); pop = null; }
function openPop(a: HTMLElement) {
  closePop();
  pop = document.createElement('div');
  pop.className = 'pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', a.dataset.term || '');
  const ar = a.dataset.ar ? `<span lang="ar" dir="rtl">${a.dataset.ar}</span>` : '';
  pop.innerHTML = `${ar}<strong></strong><p></p><a href="${a.getAttribute('href')}">Lüğətdə aç</a>`;
  pop.querySelector('strong')!.textContent = a.dataset.term || '';
  pop.querySelector('p')!.textContent = a.dataset.def || '';
  document.body.appendChild(pop);
  const r = a.getBoundingClientRect();
  const w = pop.offsetWidth;
  const left = Math.min(Math.max(8, r.left + window.scrollX), window.scrollX + document.documentElement.clientWidth - w - 8);
  pop.style.left = `${left}px`;
  pop.style.top = `${r.bottom + window.scrollY + 8}px`;
}
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const term = t.closest<HTMLElement>('a.term');
  if (term) { e.preventDefault(); pop && pop.getAttribute('aria-label') === term.dataset.term ? closePop() : openPop(term); return; }
  if (pop && !pop.contains(t)) closePop();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePop(); });

/* ---------- Kənar qeydlər (sidenotes) ---------- */
const article = document.querySelector<HTMLElement>('[data-article]');
if (article) {
  const fnSection = article.querySelector<HTMLElement>('section.footnotes, section[data-footnotes]');
  article.querySelectorAll<HTMLAnchorElement>('sup a[data-footnote-ref], a[data-footnote-ref]').forEach((ref, i) => {
    const id = decodeURIComponent(ref.hash.slice(1));
    const li = document.getElementById(id);
    if (!li) return;
    const note = document.createElement('aside');
    note.className = 'sidenote';
    note.id = `sn-${i + 1}`;
    const clone = li.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[data-footnote-backref]').forEach((b) => b.remove());
    note.innerHTML = `<span class="sn-no">${ref.textContent}</span> ${clone.innerHTML}`;
    const block = ref.closest('p, li, blockquote') || ref.parentElement!;
    block.insertAdjacentElement('afterend', note);
    ref.setAttribute('aria-controls', note.id);
    ref.setAttribute('aria-expanded', 'false');
    ref.addEventListener('click', (e) => {
      if (window.matchMedia('(min-width: 1180px)').matches) return;
      e.preventDefault();
      const open = note.classList.toggle('is-open');
      ref.setAttribute('aria-expanded', String(open));
    });
  });
  if (fnSection) fnSection.classList.add('has-sidenotes');

  /* "Bu fəsildə": geniş ekranda sol boşluqda bölmələrin siyahısı, oxunan bölmə işarələnir */
  const heads = [...article.querySelectorAll<HTMLHeadingElement>(':scope > h2[id]')];
  if (heads.length >= 3) {
    const rail = document.createElement('div');
    rail.className = 'toc-rail';
    const nav = document.createElement('nav');
    nav.className = 'toc';
    nav.setAttribute('aria-labelledby', 'toc-h');
    nav.innerHTML = '<p class="toc-h" id="toc-h">Bu fəsildə</p><span class="toc-ind" aria-hidden="true"></span><ol></ol>';
    const ol = nav.querySelector('ol')!;
    const links = heads.map((h) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${encodeURIComponent(h.id)}`;
      a.textContent = h.textContent?.trim() || '';
      li.append(a);
      ol.append(li);
      return a;
    });
    rail.append(nav);
    // Mətndən əvvəl: klaviatura ilə gələn oxucu bölmələrə mətndən öncə çatır
    article.prepend(rail);
    const ind = nav.querySelector<HTMLElement>('.toc-ind')!;
    let cur = -1;
    const mark = (i: number) => {
      if (i === cur) return;
      cur = i;
      links.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
      const a = links[i];
      if (!a) { ind.style.opacity = '0'; return; }
      ind.style.opacity = '1';
      ind.style.transform = `translateY(${a.offsetTop}px)`;
      ind.style.height = `${a.offsetHeight}px`;
      // Siyahı uzundursa, aktiv bənd görünən yerdə qalsın
      const top = a.offsetTop - nav.scrollTop;
      if (top < 0 || top > nav.clientHeight - a.offsetHeight) nav.scrollTo({ top: a.offsetTop - nav.clientHeight / 3 });
    };
    let raf = 0;
    const spy = () => {
      raf = 0;
      if (!rail.offsetParent || getComputedStyle(rail).display === 'none') return;
      const line = window.innerHeight * 0.3;
      let i = -1;
      heads.forEach((h, j) => { if (h.getBoundingClientRect().top <= line) i = j; });
      mark(i);
    };
    const onSpy = () => { if (!raf) raf = requestAnimationFrame(spy); };
    window.addEventListener('scroll', onSpy, { passive: true });
    window.addEventListener('resize', () => { cur = -1; onSpy(); });
    spy();
  }
}

/* ---------- Oxu irəliləyişi və qaldığın yer ---------- */
const page = document.querySelector<HTMLElement>('[data-page]');
if (page) {
  const key = location.pathname;
  const basliq = page.dataset.basliq || document.title;
  const nov = page.dataset.nov || 'Səhifə';
  const bar = document.querySelector<HTMLElement>('[data-tesbeh]');
  let last = 0;
  const onScroll = () => {
    const rect = page.getBoundingClientRect();
    const total = rect.height - window.innerHeight * 0.6;
    const faiz = Math.max(0, Math.min(100, Math.round(((-rect.top) / Math.max(total, 1)) * 100)));
    if (bar) bar.style.setProperty('--read', String(faiz / 100));
    if (Math.abs(faiz - last) >= 5 || faiz === 100) {
      last = faiz;
      const p = get<Progress>(KEYS.progress, {});
      p[key] = { basliq, nov, faiz: Math.max(faiz, p[key]?.faiz || 0), t: Date.now() };
      set(KEYS.progress, p);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Şəxsi qeyd */
  const ta = document.querySelector<HTMLTextAreaElement>('#my-note');
  const status = document.querySelector<HTMLElement>('#my-note-status');
  if (ta) {
    const notes = get<Notes>(KEYS.notes, {});
    ta.value = notes[key]?.metn || '';
    let timer: number | undefined;
    ta.addEventListener('input', () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const n = get<Notes>(KEYS.notes, {});
        if (ta.value.trim()) n[key] = { basliq, metn: ta.value, t: Date.now() }; else delete n[key];
        const ok = set(KEYS.notes, n);
        if (status) status.textContent = ok ? 'Yadda saxlanıldı' : 'Bu brauzerdə yaddaş bağlıdır, qeyd saxlanılmadı';
      }, 500);
    });
  }
}

/* ---------- Əlfəcinlər ---------- */
function paintBookmarks() {
  const b = get<Bookmarks>(KEYS.bookmarks, {});
  document.querySelectorAll<HTMLButtonElement>('[data-bookmark]').forEach((btn) => {
    const on = Boolean(b[btn.dataset.bookmark!]);
    btn.setAttribute('aria-pressed', String(on));
    const label = btn.querySelector('.bm-label');
    if (label) label.textContent = on ? 'Əlfəcin qoyulub' : 'Əlfəcin qoy';
  });
}
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-bookmark]');
  if (!btn) return;
  const b = get<Bookmarks>(KEYS.bookmarks, {});
  const k = btn.dataset.bookmark!;
  if (b[k]) delete b[k]; else b[k] = { basliq: btn.dataset.basliq || '', nov: btn.dataset.nov || '', t: Date.now() };
  set(KEYS.bookmarks, b);
  paintBookmarks();
});
paintBookmarks();

/* ---------- Fəsil sonu sualları ---------- */
document.querySelectorAll<HTMLFormElement>('form[data-quiz]').forEach((form) => {
  // Cavab dəyişəndə həmin sualın köhnə nəticəsi silinir: göstərilən nəticə həmişə seçilmiş cavaba aiddir
  form.addEventListener('change', (e) => {
    const fs = (e.target as HTMLElement).closest<HTMLFieldSetElement>('fieldset[data-netice]');
    if (!fs) return;
    delete fs.dataset.netice;
    fs.querySelectorAll('label.is-picked').forEach((l) => l.classList.remove('is-picked'));
    const fb = fs.querySelector('.quiz-fb');
    if (fb) fb.textContent = '';
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = 0, total = 0;
    form.querySelectorAll<HTMLFieldSetElement>('fieldset[data-dogru]').forEach((fs) => {
      total++;
      const picked = fs.querySelector<HTMLInputElement>('input:checked');
      const right = picked && picked.value === fs.dataset.dogru;
      if (right) ok++;
      fs.dataset.netice = picked ? (right ? 'dogru' : 'sehv') : 'bos';
      fs.querySelectorAll('label').forEach((l) => l.classList.toggle('is-picked', l.contains(picked)));
      const fb = fs.querySelector('.quiz-fb');
      if (fb) fb.textContent = picked ? (right ? 'Düzgündür' : 'Yenidən baxın') : 'Cavab seçilməyib';
    });
    const out = form.querySelector('output');
    if (out) out.textContent = `${total} sualdan ${ok} düzgün cavab.`;
    const q = get<Record<string, number>>(KEYS.quiz, {});
    q[location.pathname] = Math.max(ok, q[location.pathname] || 0);
    set(KEYS.quiz, q);
  });
});

/* ---------- Tamamlanmış fəsillər (silsilə səhifəsi) ---------- */
document.querySelectorAll<HTMLElement>('[data-done-path]').forEach((el) => {
  const p = get<Progress>(KEYS.progress, {});
  if ((p[el.dataset.donePath!]?.faiz || 0) >= 90) el.classList.add('is-done');
});
document.querySelectorAll<HTMLElement>('[data-done-count]').forEach((el) => {
  const p = get<Progress>(KEYS.progress, {});
  const paths = (el.dataset.doneCount || '').split('|').filter(Boolean);
  const done = paths.filter((x) => (p[x]?.faiz || 0) >= 90).length;
  const total = Number(el.dataset.total || paths.length);
  el.textContent = `${done} / ${total}`;
  const bar = el.parentElement?.querySelector<HTMLElement>('.meter span');
  if (bar) bar.style.width = `${(done / Math.max(total, 1)) * 100}%`;
});

/* ---------- Bugünkü hicri tarix ---------- */
document.querySelectorAll<HTMLElement>('[data-hijri-today]').forEach((el) => { el.textContent = hijriText(new Date()); });

/* ---------- Ana səhifə: davam et və günün virdi ---------- */
const cont = document.querySelector<HTMLElement>('[data-continue]');
if (cont) {
  const p = get<Progress>(KEYS.progress, {});
  const items = Object.entries(p).filter(([, v]) => v.faiz < 90).sort((a, b) => b[1].t - a[1].t);
  if (items.length) {
    const [path, v] = items[0];
    cont.hidden = false;
    cont.querySelector('a')!.setAttribute('href', path);
    cont.querySelector('[data-c-title]')!.textContent = v.basliq;
    cont.querySelector('[data-c-meta]')!.textContent = `${v.nov}, ${v.faiz}% oxunub`;
    const cta = document.querySelector<HTMLAnchorElement>('[data-primary-cta]');
    if (cta) { cta.href = path; cta.textContent = 'Qaldığın yerdən davam et'; }
  }
}
const vird = document.querySelector<HTMLElement>('[data-vird]');
if (vird) {
  try {
    const list = JSON.parse(vird.dataset.vird || '[]') as { basliq: string; link: string; nov: string; tesvir?: string }[];
    if (list.length) {
      const day = Math.floor(Date.now() / 86400000);
      const v = list[day % list.length];
      vird.querySelector('a')!.setAttribute('href', v.link);
      vird.querySelector('[data-v-title]')!.textContent = v.basliq;
      vird.querySelector('[data-v-meta]')!.textContent = v.tesvir || v.nov;
    }
  } catch { /* statik variant qalır */ }
}

/* ---------- Oflayn oxu (service worker) ---------- */
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  const base = (document.querySelector('link[rel=manifest]') as HTMLLinkElement | null)?.getAttribute('href')?.replace('manifest.webmanifest', '') || '/';
  navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => {});
}

/* ---------- Hərəkət qatı ---------- */
import './motion';

/* ---------- Daxili səhifələrin 3D qatı: boş vaxtda yüklənir, alınmasa SVG qalır ---------- */
{
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const seal = [...document.querySelectorAll<HTMLElement>('.ph-seal, .eb-seal, .s-art, .rb-medal')].find((e) => e.offsetWidth && !(e.matches('.rb-medal') && innerWidth <= 700));
  const grow = document.querySelector<HTMLElement>('[data-grow]');
  if ((seal || grow) && root.dataset.scene !== 'off' && !nav.connection?.saveData) {
    const idle = window.requestIdleCallback || ((f: () => void) => setTimeout(f, 300));
    idle(async () => {
      try {
        const [{ can3d }, m] = await Promise.all([import('../three/kit'), import('../three/page')]);
        if (!can3d()) return;
        if (seal) await m.mountSeal(seal);
        if (grow) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); m.mountGrow(grow).catch((x) => console.warn('3D qat açılmadı', x)); } }, { rootMargin: '200px' }).observe(grow);
      } catch (e) { console.warn('3D qat açılmadı', e); }
    });
  }
}
