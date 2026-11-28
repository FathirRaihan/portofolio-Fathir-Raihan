/**
 * Portofolio Fathir Raihan - script.js
 * Isi: saklar tema, layar pembuka, navigasi antar layar
 *      (masuk dari bawah, keluar ke atas), panah gulir, saklar pil Materi,
 *      bar skor, efek mengetik, dan salin ke clipboard.
 */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement, body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const safe = (fn) => { try { return fn(); } catch { return null; } };

  // 2. Toast & salin ke clipboard
  const toastEl = $('#toast-notification'), toastMsg = $('#toast-message');
  let toastTimer;
  function toast(msg) {
    toastMsg.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { }
    ta.remove();
    toast(ok ? `Berhasil disalin: ${text}` : 'Gagal menyalin, silakan salin secara manual.');
  }
  $$('[data-copy]').forEach(btn => btn.addEventListener('click', (e) => {
    e.preventDefault();
    const text = btn.dataset.copy; if (!text) return;
    if (navigator.clipboard && isSecureContext) {
      navigator.clipboard.writeText(text).then(() => toast(`Berhasil disalin: ${text}`)).catch(() => fallbackCopy(text));
    } else fallbackCopy(text);
  }));

  // 3. Tema terang / gelap (tersimpan di localStorage)
  const themeBtn = $('#theme-toggle');
  function setTheme(theme, announce) {
    root.dataset.theme = theme;
    themeBtn.setAttribute('aria-checked', String(theme === 'dark'));
    safe(() => localStorage.setItem('portfolio_theme', theme));
    if (announce) toast(`Tema ${theme === 'dark' ? 'gelap' : 'terang'} aktif`);
  }
  setTheme(safe(() => localStorage.getItem('portfolio_theme')) === 'light' ? 'light' : 'dark');
  themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));

  // 4. Bar XP dari persentase penguasaan & efek mengetik pada perkenalan
  $$('.card-level').forEach(el => {
    const m = el.textContent.match(/(\d+)%/); if (!m) return;
    const bar = document.createElement('div'); bar.className = 'xp'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<i></i>'; el.after(bar);
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { bar.firstChild.style.width = m[1] + '%'; o.disconnect(); } }, { threshold: .4 }).observe(bar);
  });

  // Perkenalan: 2 paragraf diketik berurutan. Teks "hantu" tak terlihat menjaga tinggi kartu tetap stabil.
  const bioParas = $$('.hero-bio p'), bioTexts = bioParas.map(p => p.textContent.trim().replace(/\s+/g, ' '));
  bioParas.forEach((p, i) => {
    if (reduce) { p.textContent = bioTexts[i]; return; }
    p.innerHTML = '<span class="tw-ghost" aria-hidden="true"></span><span class="tw-live"></span>';
    p.firstChild.textContent = bioTexts[i];
  });
  function typeBio() {
    if (reduce) return;
    let p = 0, i = 0;
    (function next() {
      const el = bioParas[p]; if (!el) return;
      const live = el.querySelector('.tw-live'), full = bioTexts[p];
      live.classList.add('typing'); live.textContent = full.slice(0, ++i);
      if (i < full.length) { setTimeout(next, 14); return; }
      el.textContent = full; p++; i = 0; setTimeout(next, 150);
    })();
  }

  // 5. Navigasi: topik masuk dari bawah & keluar ke atas; tombol menu masuk/keluar dari kiri
  const menu = $('#menu-screen'), header = $('#header');
  const screens = $$('#main-content > section');
  screens.forEach(s => { s.classList.add('screen'); s.inert = true; s.dataset.pos = 'below'; });
  menu.dataset.pos = 'out';
  let cur = null, lastBtn = null;

  function place(el, pos, snap) {
    if (snap) el.classList.add('snap');
    el.dataset.pos = pos; el.inert = pos !== 'center';
    if (snap) { void el.offsetWidth; el.classList.remove('snap'); }
  }
  function go(id, btn) {
    const s = id ? document.getElementById(id) : null;
    if (s === cur) return;
    const out = cur || menu;
    if (s) s.scrollTop = 0;
    if (!s) { place(menu, 'center'); place(out, 'above'); }                 // kembali ke menu: topik keluar ke atas
    else {
      place(s, 'below', true); place(s, 'center');                          // topik baru naik dari bawah
      place(out, out === menu ? 'out' : 'above');                           // menu: tombol keluar ke kiri; topik lama: ke atas
    }
    body.classList.toggle('in-screen', !!s);
    header.inert = !s; // navbar hanya bisa difokus saat terlihat
    $$('.topic-nav .nav-link').forEach(t => {
      const on = t.dataset.go === id;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    if (btn && !btn.closest('#header')) lastBtn = btn;
    cur = s;
    if (s) $(`.nav-link[data-go="${id}"]`).focus({ preventScroll: true });
    else if (lastBtn) lastBtn.focus({ preventScroll: true });
    updateScroll();
  }
  $$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go || null, b)));
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (lb.classList.contains('open')) closeLightbox(); else if (cur) go(null);
  });
  document.addEventListener('click', e => { // tautan #bagian diarahkan ke layar yang sesuai
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (screens.some(s => s.id === id)) { e.preventDefault(); go(id); }
  });

  // 6. Panah gulir: muncul hanya bila layar aktif bisa digulir
  const sUp = $('#scroll-up'), sDown = $('#scroll-down');
  function updateScroll() {
    const el = cur || menu, max = el.scrollHeight - el.clientHeight;
    const down = max > 8 && el.scrollTop < max - 8, up = el.scrollTop > 80;
    sDown.classList.toggle('show', down); sDown.disabled = !down;
    sUp.classList.toggle('show', up); sUp.disabled = !up;
  }
  [menu, ...screens].forEach(el => {
    el.addEventListener('scroll', updateScroll, { passive: true });
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(updateScroll); [...el.children].forEach(c => ro.observe(c)); }
  });
  addEventListener('resize', updateScroll);
  const behavior = reduce ? 'auto' : 'smooth';
  sDown.addEventListener('click', () => { const el = cur || menu; el.scrollBy({ top: el.clientHeight * .8, behavior }); });
  sUp.addEventListener('click', () => (cur || menu).scrollTo({ top: 0, behavior }));

  // 7. Materi: saklar pil. Panel baru masuk dari bawah, panel lama keluar ke atas
  const mSwitch = $('#materi-switch'), mTabs = $$('#materi-switch [role=tab]'), mPanels = $$('.materi-panel');
  let mi = 0;
  const mStage = $('.materi-stage');
  function fitStage() { // tinggi area mengikuti panel aktif, bukan panel tertinggi
    const cs = getComputedStyle(mStage);
    mStage.style.height = (mPanels[mi].offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) + 'px';
  }
  function setMateri(i, focus) {
    if (i === mi) return;
    const out = mPanels[mi], inn = mPanels[i];
    inn.classList.add('snap'); inn.dataset.state = 'below'; void inn.offsetWidth; inn.classList.remove('snap');
    inn.dataset.state = 'active'; inn.inert = false;
    out.dataset.state = 'above'; out.inert = true;
    mTabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    mSwitch.dataset.active = i; if (focus) mTabs[i].focus();
    mi = i; fitStage();
  }
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(fitStage); mPanels.forEach(p => ro.observe(p)); }
  fitStage(); addEventListener('resize', fitStage);
  mTabs.forEach((t, k) => t.addEventListener('click', () => setMateri(k)));
  mSwitch.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); setMateri(1, true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setMateri(0, true); }
  });

  // 8. Pratinjau gambar: foto karya & prestasi bisa diperbesar, latar di belakangnya blur
  const lb = $('#lightbox'), lbImg = $('#lightbox-img'), lbCap = $('#lightbox-caption'), lbClose = $('#lightbox-close');
  let lbFrom = null;
  lb.inert = true;
  function openLightbox(img) {
    lbFrom = img; lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
    lbCap.textContent = img.dataset.caption || img.alt || '';
    lb.inert = false; lb.setAttribute('aria-hidden', 'false'); lb.classList.add('open');
    lbClose.focus({ preventScroll: true });
  }
  function closeLightbox() {
    lb.classList.remove('open'); lb.inert = true; lb.setAttribute('aria-hidden', 'true');
    if (lbFrom) lbFrom.focus({ preventScroll: true });
  }
  $$('.project-img, .prestasi-foto img').forEach(img => {
    img.tabIndex = 0; img.setAttribute('role', 'button'); img.setAttribute('aria-label', 'Perbesar gambar: ' + (img.alt || ''));
    img.parentElement.classList.add('has-zoom');
    img.addEventListener('click', () => openLightbox(img));
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(img); } });
  });
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('#lightbox-close')) closeLightbox(); });
  lb.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); lbClose.focus(); } });

  // 9. Pemutar lagu: daftar lagu diambil dari <ol id="mp-list"> di index.html
  const mp = $('#music-player');
  const songs = $$('#mp-list li').map(li => ({ title: li.textContent.trim(), src: li.dataset.src }));
  if (!songs.length) mp.hidden = true;
  else {
    const audio = $('#mp-audio'), titleBox = $('#mp-title'), titleEl = titleBox.firstElementChild, stateEl = $('#mp-state');
    const playBtn = $('#mp-play'), prevBtn = $('#mp-prev'), nextBtn = $('#mp-next');
    let si = 0;
    prevBtn.hidden = nextBtn.hidden = songs.length < 2;
    audio.loop = songs.length === 1;

    function fitTitle() { // judul panjang berjalan bolak-balik agar terbaca penuh
      titleBox.classList.remove('marquee');
      requestAnimationFrame(() => {
        const over = titleEl.scrollWidth - titleBox.clientWidth;
        if (over > 2) { titleEl.style.setProperty('--mq', `-${over + 6}px`); titleEl.style.setProperty('--mqd', `${Math.max(6, over / 22)}s`); titleBox.classList.add('marquee'); }
      });
    }
    function setState(playing) {
      mp.classList.toggle('playing', playing);
      stateEl.textContent = mp.classList.contains('error') ? 'Lagu bermasalah' : playing ? 'Sedang diputar' : 'Putar lagu';
      playBtn.setAttribute('aria-label', playing ? 'Jeda lagu' : 'Putar lagu');
    }
    function loadSong(i) {
      si = (i + songs.length) % songs.length;
      mp.classList.remove('error');
      audio.src = songs[si].src; titleEl.textContent = songs[si].title; fitTitle();
      safe(() => { if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: songs[si].title, artist: 'Fathir Raihan' }); });
    }
    function toggle() {
      if (!audio.paused) { audio.pause(); return; }
      if (mp.classList.contains('error')) loadSong(si);
      audio.play().catch(() => { });
    }
    function skip(step) { const was = !audio.paused; loadSong(si + step); if (was) audio.play().catch(() => { }); }

    audio.addEventListener('play', () => setState(true));
    audio.addEventListener('pause', () => setState(false));
    audio.addEventListener('ended', () => skip(1));
    audio.addEventListener('error', () => {
      mp.classList.add('error');
      titleEl.textContent = `File "${(songs[si].src || '').split('/').pop()}" belum ada di folder assets`; fitTitle();
      setState(false);
    });
    playBtn.addEventListener('click', toggle);
    prevBtn.addEventListener('click', () => skip(-1));
    nextBtn.addEventListener('click', () => skip(1));
    addEventListener('resize', fitTitle);
    loadSong(0);
  }

  // 10. Layar pembuka: gelap + judul beberapa detik, lalu terang ke menu utama
  const intro = $('#title-screen');
  let revealed = false, introTimer;
  body.classList.add('locked'); menu.inert = true; themeBtn.inert = true;
  function reveal() {
    if (revealed) return; revealed = true; clearTimeout(introTimer);
    place(menu, 'center'); themeBtn.inert = false;
    body.classList.remove('locked');
    intro.classList.add('hide');
    typeBio(); updateScroll();
    setTimeout(() => intro.remove(), 1800);
  }
  introTimer = setTimeout(reveal, reduce ? 800 : 3200);
  intro.addEventListener('click', reveal);               // klik atau tekan tombol apa saja untuk melewati
  addEventListener('keydown', reveal, { once: true });
})();
