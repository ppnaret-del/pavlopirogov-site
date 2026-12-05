// Small enhancements: copy e-mail, videos that play only when visible, gallery lightbox with keys and swipe.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  for (const b of document.querySelectorAll('[data-copy]')) {
    b.addEventListener('click', async () => {
      const text = b.dataset.copy;
      try { await navigator.clipboard.writeText(text); b.textContent = b.dataset.done; setTimeout(() => { b.textContent = text; }, 1600); }
      catch { location.href = 'mailto:' + text; }
    });
  }

  // Muted looping videos (hero + gallery previews) play only while on screen; never under reduced motion.
  const loops = [...document.querySelectorAll('.pick video, .shot video')];
  if (reduce) loops.forEach((v) => { v.removeAttribute('autoplay'); v.pause(); });
  else if ('IntersectionObserver' in window) {
    const vio = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause();
    }, { threshold: 0.25 });
    loops.forEach((v) => vio.observe(v));
  }

  const lb = document.querySelector('.lb');
  const shots = [...document.querySelectorAll('.shot')];
  if (!lb || !shots.length || typeof lb.showModal !== 'function') return;
  const im = lb.querySelector('img');
  const vid = lb.querySelector('video');
  const cap = lb.querySelector('.lb-cap');
  let cur = 0;

  const show = (i) => {
    cur = (i + shots.length) % shots.length;
    const s = shots[cur];
    const isVideo = !!s.dataset.video;
    vid.pause();
    im.hidden = isVideo;
    vid.hidden = !isVideo;
    if (isVideo) {
      vid.src = s.getAttribute('href');
      vid.poster = s.querySelector('video').poster;
      vid.play().catch(() => {});
    } else {
      vid.removeAttribute('src');
      im.src = s.getAttribute('href');
      im.alt = s.querySelector('img').alt;
      im.style.animation = 'none'; void im.offsetWidth; im.style.animation = '';
    }
    cap.textContent = `${s.dataset.title ? s.dataset.title + ' · ' : ''}${cur + 1} / ${shots.length}`;
    const nx = shots[(cur + 1) % shots.length];
    if (!nx.dataset.video) new Image().src = nx.getAttribute('href');
  };

  shots.forEach((s, i) => s.addEventListener('click', (e) => { e.preventDefault(); show(i); lb.showModal(); }));
  lb.addEventListener('close', () => { vid.pause(); });
  lb.querySelector('.lb-x').addEventListener('click', () => lb.close());
  lb.querySelector('.lb-p').addEventListener('click', () => show(cur - 1));
  lb.querySelector('.lb-n').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', (e) => {
    if (e.target === vid && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return; // let the player seek
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });
  let x0 = null;
  lb.addEventListener('touchstart', (e) => { x0 = e.target === vid ? null : e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();

// Review form: opens in a dialog and sends to Netlify Forms without leaving the page.
(() => {
  const dlg = document.querySelector('.rv');
  const open = document.querySelector('[data-review-open]');
  if (!dlg || !open) return;
  const form = dlg.querySelector('form');
  const msg = dlg.querySelector('.rv-msg');
  const send = form.querySelector('[type=submit]');
  if (typeof dlg.showModal !== 'function') { open.hidden = true; return; }
  open.addEventListener('click', () => { msg.textContent = ''; dlg.showModal(); });
  dlg.querySelector('.rv-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    send.disabled = true;
    try {
      const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      msg.textContent = msg.dataset.ok;
      setTimeout(() => dlg.open && dlg.close(), 2600);
    } catch { msg.textContent = msg.dataset.err; }
    send.disabled = false;
  });
})();
