// Small enhancements: copy e-mail, gallery lightbox with keys and swipe.
(() => {
  for (const b of document.querySelectorAll('[data-copy]')) {
    b.addEventListener('click', async () => {
      const text = b.dataset.copy;
      try { await navigator.clipboard.writeText(text); b.textContent = b.dataset.done; setTimeout(() => { b.textContent = text; }, 1600); }
      catch { location.href = 'mailto:' + text; }
    });
  }

  const lb = document.querySelector('.lb');
  const shots = [...document.querySelectorAll('.shot')];
  if (!lb || !shots.length || typeof lb.showModal !== 'function') return;
  const im = lb.querySelector('img');
  const cap = lb.querySelector('.lb-cap');
  let cur = 0;

  const show = (i) => {
    cur = (i + shots.length) % shots.length;
    const s = shots[cur];
    im.src = s.getAttribute('href');
    im.alt = s.querySelector('img').alt;
    cap.textContent = `${s.dataset.title ? s.dataset.title + ' · ' : ''}${cur + 1} / ${shots.length}`;
    im.style.animation = 'none'; void im.offsetWidth; im.style.animation = '';
    // warm the next image
    new Image().src = shots[(cur + 1) % shots.length].getAttribute('href');
  };

  shots.forEach((s, i) => s.addEventListener('click', (e) => { e.preventDefault(); show(i); lb.showModal(); }));
  lb.querySelector('.lb-x').addEventListener('click', () => lb.close());
  lb.querySelector('.lb-p').addEventListener('click', () => show(cur - 1));
  lb.querySelector('.lb-n').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });
  let x0 = null;
  lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();
