// Static site generator for pavlopirogov — no dependencies.
// Reads content/site.json (edited through /admin), writes dist/.
// EN lives at /, Ukrainian at /uk/. Each category gets its own page.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));
const ON_NETLIFY = !!process.env.NETLIFY;
const SITE_URL = (process.env.URL || site.site_url || '').replace(/\/$/, '');
const LANGS = { en: { prefix: '/', html: 'en', other: 'uk', label: 'EN' }, uk: { prefix: '/uk/', html: 'uk', other: 'en', label: 'UA' } };
const COLORS = ['coral', 'butter', 'mint', 'grey', 'ink', 'lavender', 'blue'];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Only site-relative paths and http(s) links survive; anything else (javascript:, data:, …) becomes '#'.
const safeUrl = (u) => (/^(\/(?!\/)|https?:\/\/)/i.test(String(u || '').trim()) ? String(u).trim() : '#');
const slugify =(s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
// Netlify Image CDN resizes and converts to WebP/AVIF on the fly, also for images uploaded later through /admin.
const img = (src, w) => {
  src = safeUrl(src);
  if (src === '#') return '';
  if (!ON_NETLIFY || /^https?:/.test(src)) return src;
  return `/.netlify/images?url=${encodeURIComponent(src)}&w=${w}&q=80`;
};
const t = (lang, key) => (site[lang] && site[lang][key]) || site.en[key] || '';
const catTitle = (c, lang) => c['title_' + lang] || c.title_en || c.title_uk || '';
const catText = (c, lang) => c['text_' + lang] || c.text_en || '';
const cats = (site.categories || []).filter((c) => c && (c.works || []).length).map((c) => ({ ...c, slug: slugify(c.slug || c.title_en) }));
const tgUrl = (h) => { const n = String(h || '').trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//i, ''); return /^[A-Za-z0-9_]{4,32}$/.test(n) ? `https://t.me/${n}` : ''; };
const catUrl = (c, lang) => `${LANGS[lang].prefix}work/${c.slug}/`;

function layout({ lang, title, desc, body, alt, ogImage, pageClass = '', jsonLd = null, noindex = false }) {
  const L = LANGS[lang];
  const other = LANGS[L.other];
  const canon = (p) => (SITE_URL ? SITE_URL + p : p);
  return `<!DOCTYPE html>
<html lang="${L.html}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
${t(lang, 'seo_keywords') ? `<meta name="keywords" content="${esc(t(lang, 'seo_keywords'))}">` : ''}
${site.google_verification ? `<meta name="google-site-verification" content="${esc(site.google_verification)}">` : ''}
${site.bing_verification ? `<meta name="msvalidate.01" content="${esc(site.bing_verification)}">` : ''}
<link rel="canonical" href="${esc(canon(alt[lang]))}">
<link rel="alternate" hreflang="${L.html}" href="${esc(canon(alt[lang]))}">
<link rel="alternate" hreflang="${other.html}" href="${esc(canon(alt[L.other]))}">
<link rel="alternate" hreflang="x-default" href="${esc(canon(alt.en))}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:locale" content="${lang === 'uk' ? 'uk_UA' : 'en_US'}">
<meta property="og:url" content="${esc(canon(alt[lang]))}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${ogImage ? `<meta property="og:image" content="${esc(canon(safeUrl(ogImage)))}">\n<meta name="twitter:card" content="summary_large_image">` : ''}
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
<meta name="theme-color" content="#2546d6">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700&family=Inter+Tight:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css">
</head>
<body class="${pageClass}">
<a class="skip" href="#main">${lang === 'uk' ? 'Перейти до змісту' : 'Skip to content'}</a>
<header class="top">
  <a class="logo" href="${L.prefix}">${esc(site.name).toLowerCase()}</a>
  <nav aria-label="${lang === 'uk' ? 'Головне меню' : 'Main'}">
    <a href="${L.prefix}#work">${esc(t(lang, 'works_title'))}</a>
    <a href="${L.prefix}#about">${esc(t(lang, 'about_title'))}</a>
    <a class="nav-rev" href="${L.prefix}#reviews">${esc(t(lang, 'reviews_title'))}</a>
    <a href="${L.prefix}#contact">${lang === 'uk' ? 'Контакти' : 'Contact'}</a>
    <span class="lang"><a href="${alt.en}" ${lang === 'en' ? 'aria-current="true"' : ''} hreflang="en">EN</a><a href="${alt.uk}" ${lang === 'uk' ? 'aria-current="true"' : ''} hreflang="uk">UA</a></span>
  </nav>
</header>
<main id="main">
${body}
</main>
${contact(lang)}
<footer class="foot"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><span>${esc(t(lang, 'role'))}</span></footer>
<script src="/js/site.js" defer></script>
</body>
</html>`;
}

function contact(lang) {
  return `<section class="contact" id="contact">
  <div>
    <h2>${esc(t(lang, 'contact_title'))}</h2>
    <p>${esc(t(lang, 'contact_text'))}</p>
  </div>
  <div class="contact-links">
    <a class="btn btn-light" href="mailto:${esc(site.email)}">${esc(t(lang, 'cta'))}</a>
    <button class="mail" type="button" data-copy="${esc(site.email)}" data-done="${lang === 'uk' ? 'Скопійовано' : 'Copied'}">${esc(site.email)}</button>
    ${tgUrl(site.telegram) ? `<a class="btn btn-ghost" href="${esc(tgUrl(site.telegram))}" target="_blank" rel="noopener noreferrer">Telegram @${esc(tgUrl(site.telegram).slice(13))}</a>` : ''}
    ${site.linkedin ? `<a class="btn btn-ghost" href="${esc(safeUrl(site.linkedin))}" target="_blank" rel="noopener noreferrer">LinkedIn</a>` : ''}
  </div>
</section>`;
}

function tile(c, lang, i) {
  const color = COLORS.includes(c.color) ? c.color : 'grey';
  const n = c.works.length;
  return `<a class="tile c-${color}" href="${catUrl(c, lang)}" style="--i:${i}">
  <img src="${esc(img(c.cover || c.works[0].image, 900))}" alt="" loading="lazy" decoding="async">
  <span class="tile-top"><b>${esc(catTitle(c, lang))}</b><small>${n} ${esc(t(lang, 'works_word'))}</small></span>
  <span class="tile-text">${esc(catText(c, lang))}</span>
</a>`;
}

function home(lang) {
  const total = cats.reduce((a, c) => a + c.works.length, 0);
  const body = `<section class="hero">
  <div class="intro">
    <p class="role">${esc(t(lang, 'role'))}</p>
    <h1>${esc(t(lang, 'hero_title'))}</h1>
    <p>${esc(t(lang, 'hero_text'))}</p>
    <div class="hero-cta"><a class="btn btn-light" href="#work">${esc(t(lang, 'works_title'))} · ${total}</a><a class="btn btn-ghost" href="#contact">${esc(t(lang, 'cta'))}</a></div>
  </div>
  <figure class="pick">${site.hero_video
    ? `<video src="${esc(safeUrl(site.hero_video))}" poster="${esc(img(site.hero_image, 1400))}" autoplay muted loop playsinline preload="auto" aria-label="${lang === 'uk' ? 'Відео: ретуш ювелірних виробів' : 'Video: jewelry retouching'}"></video>`
    : `<img src="${esc(img(site.hero_image || cats[0].cover, 1400))}" alt="" fetchpriority="high">`}</figure>
</section>
<section class="work" id="work" aria-labelledby="work-h">
  <h2 id="work-h" class="sr">${esc(t(lang, 'works_title'))}</h2>
  <div class="grid">${cats.map((c, i) => tile(c, lang, i)).join('')}</div>
</section>
<section class="about" id="about">
  <h2>${esc(t(lang, 'about_title'))}</h2>
  <p>${esc(t(lang, 'about_text'))}</p>
</section>
${reviews(lang)}`;
  const displayName = lang === 'uk' && site.name_uk ? `${site.name_uk} (${site.name})` : site.name;
  const abs = (p) => (SITE_URL ? SITE_URL + p : p);
  // Structured data: tells search engines this is a person offering retouching services.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: site.name,
    alternateName: site.name_uk || undefined,
    description: t(lang, 'hero_text'),
    url: abs(LANGS[lang].prefix),
    image: site.hero_image ? abs(safeUrl(site.hero_image)) : undefined,
    email: site.email,
    sameAs: [site.linkedin && safeUrl(site.linkedin), tgUrl(site.telegram)].filter((u) => u && u !== '#'),
    founder: { '@type': 'Person', name: site.name, jobTitle: t(lang, 'role') },
    areaServed: 'Worldwide',
    knowsLanguage: ['en', 'uk'],
    hasOfferCatalog: { '@type': 'OfferCatalog', name: t(lang, 'works_title'), itemListElement: cats.map((c) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: catTitle(c, lang), description: catText(c, lang) } })) },
  };
  return layout({ lang, title: t(lang, 'seo_title') || `${displayName} — ${t(lang, 'role')}`, desc: t(lang, 'seo_description') || t(lang, 'hero_text'), body, alt: { en: '/', uk: '/uk/' }, ogImage: site.hero_image, pageClass: 'home', jsonLd });
}

// Reviews: published ones come from content/site.json (edited in /admin).
// Visitors' submissions go to Netlify Forms, never straight onto the page — the owner reads, corrects and publishes them.
function reviews(lang) {
  const list = (site.reviews || []).filter((r) => r && r.text && !r.hidden);
  const L = LANGS[lang];
  const uk = lang === 'uk';
  const cards = list.map((r, i) => `<figure class="rev c-${['lavender', 'butter', 'mint', 'grey'][i % 4]}">
    <blockquote>${esc(r.text)}</blockquote>
    <figcaption><b>${esc(r.name || '')}</b>${r.role ? `<span>${esc(r.role)}</span>` : ''}</figcaption>
  </figure>`).join('');
  return `<section class="reviews" id="reviews" aria-labelledby="rev-h">
  <div class="rev-head">
    <h2 id="rev-h">${esc(t(lang, 'reviews_title'))}</h2>
    <p>${esc(list.length ? t(lang, 'reviews_text') : t(lang, 'reviews_empty'))}</p>
    <button class="btn btn-dark" type="button" data-review-open>${esc(t(lang, 'review_button'))}</button>
  </div>
  ${list.length ? `<div class="rev-list">${cards}</div>` : ''}
</section>
<dialog class="rv" aria-labelledby="rv-h">
  <form name="review" method="POST" action="${L.prefix}thanks/" data-netlify="true" netlify-honeypot="bot-field">
    <input type="hidden" name="form-name" value="review">
    <input type="hidden" name="lang" value="${lang}">
    <p class="sr"><label>Do not fill this in: <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    <h2 id="rv-h">${esc(t(lang, 'review_button'))}</h2>
    <label>${esc(t(lang, 'form_name'))}<input name="name" required maxlength="80" autocomplete="name"></label>
    <label>${esc(t(lang, 'form_role'))}<input name="role" maxlength="120" autocomplete="organization-title"></label>
    <label>${esc(t(lang, 'form_text'))}<textarea name="text" required minlength="10" maxlength="1500" rows="5"></textarea></label>
    <label>${esc(t(lang, 'form_email'))}<input name="email" type="email" maxlength="120" autocomplete="email"></label>
    <p class="rv-note">${esc(t(lang, 'form_note'))}</p>
    <div class="rv-act"><button class="btn btn-dark" type="submit">${esc(t(lang, 'form_send'))}</button><span class="rv-msg" role="status" data-ok="${esc(t(lang, 'form_thanks'))}" data-err="${uk ? 'Не вдалося надіслати. Спробуйте ще раз або напишіть мені на пошту.' : 'Could not send. Please try again or email me.'}"></span></div>
    <button class="rv-x" type="button" aria-label="${uk ? 'Закрити' : 'Close'}">×</button>
  </form>
</dialog>`;
}

function thanks(lang) {
  const L = LANGS[lang];
  const body = `<section class="about thanks"><h1>${esc(t(lang, 'form_thanks'))}</h1><p><a class="btn btn-dark" href="${L.prefix}">← ${esc(t(lang, 'back'))}</a></p></section>`;
  return layout({ lang, title: `${t(lang, 'form_thanks')} — ${site.name}`, desc: '', body, alt: { en: '/thanks/', uk: '/uk/thanks/' }, pageClass: 'thanks', noindex: true });
}

function category(c, lang, idx) {
  const next = cats[(idx + 1) % cats.length];
  const color = COLORS.includes(c.color) ? c.color : 'grey';
  const items = c.works.map((w, i) => {
    const title = w['title_' + lang] || w.title_en || '';
    const alt = title || `${catTitle(c, lang)} ${i + 1}`;
    if (w.video) {
      return `<a class="shot is-video" href="${esc(safeUrl(w.video))}" data-video="1" data-i="${i}" data-title="${esc(title)}">
  <video src="${esc(safeUrl(w.video))}" poster="${esc(img(w.image, 900))}" muted loop playsinline preload="metadata" aria-label="${esc(alt)}"></video><i class="play" aria-hidden="true"></i>${title ? `<span>${esc(title)}</span>` : ''}
</a>`;
    }
    return `<a class="shot" href="${esc(img(w.image, 2000))}" data-i="${i}" data-title="${esc(title)}">
  <img src="${esc(img(w.image, 900))}" alt="${esc(alt)}" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async">${title ? `<span>${esc(title)}</span>` : ''}
</a>`;
  }).join('');
  const body = `<section class="cat-head c-${color}">
  <a class="back" href="${LANGS[lang].prefix}#work">← ${esc(t(lang, 'back'))}</a>
  <h1>${esc(catTitle(c, lang))}</h1>
  <p>${esc(catText(c, lang))}</p>
</section>
<section class="gallery" aria-label="${esc(catTitle(c, lang))}">${items}</section>
<a class="next c-${COLORS.includes(next.color) ? next.color : 'grey'}" href="${catUrl(next, lang)}"><small>${lang === 'uk' ? 'Далі' : 'Next'}</small><b>${esc(catTitle(next, lang))}</b></a>
<dialog class="lb" aria-label="${lang === 'uk' ? 'Перегляд роботи' : 'Image viewer'}">
  <img alt="">
  <video controls playsinline loop hidden></video>
  <p class="lb-cap"></p>
  <button class="lb-x" type="button" aria-label="${lang === 'uk' ? 'Закрити' : 'Close'}">×</button>
  <button class="lb-p" type="button" aria-label="${lang === 'uk' ? 'Попередня' : 'Previous'}">‹</button>
  <button class="lb-n" type="button" aria-label="${lang === 'uk' ? 'Наступна' : 'Next'}">›</button>
</dialog>`;
  return layout({ lang, title: `${catTitle(c, lang)} — ${t(lang, 'role')} ${lang === 'uk' && site.name_uk ? site.name_uk : site.name}`, desc: `${catText(c, lang)} ${t(lang, 'cat_desc_suffix')}`.trim(), body, alt: { en: catUrl(c, 'en'), uk: catUrl(c, 'uk') }, ogImage: c.cover, pageClass: 'cat' });
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}
function write(p, html) {
  const f = path.join(OUT, p, 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}

// Empty dist/ but keep the folder itself (Windows refuses to delete a folder a local server is serving).
fs.mkdirSync(OUT, { recursive: true });
for (const e of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, e), { recursive: true, force: true });
copyDir(path.join(ROOT, 'static'), OUT);
for (const lang of ['en', 'uk']) {
  write(LANGS[lang].prefix, home(lang));
  cats.forEach((c, i) => write(catUrl(c, lang), category(c, lang, i)));
  write(LANGS[lang].prefix + 'thanks/', thanks(lang));
}
const urls = ['en', 'uk'].flatMap((l) => [LANGS[l].prefix, ...cats.map((c) => catUrl(c, l))]);
// Sitemap with EN/UA alternates and the images of each page; robots.txt points crawlers at it and away from /admin.
const pairs = [{ en: '/', uk: '/uk/', imgs: [site.hero_image] }, ...cats.map((c) => ({ en: catUrl(c, 'en'), uk: catUrl(c, 'uk'), imgs: c.works.map((w) => w.image) }))];
const today = new Date().toISOString().slice(0, 10);
const xmlEsc = (s) => esc(s);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pairs.flatMap((p) => ['en', 'uk'].map((l) => `<url><loc>${xmlEsc(SITE_URL + p[l])}</loc><lastmod>${today}</lastmod>
<xhtml:link rel="alternate" hreflang="en" href="${xmlEsc(SITE_URL + p.en)}"/><xhtml:link rel="alternate" hreflang="uk" href="${xmlEsc(SITE_URL + p.uk)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${xmlEsc(SITE_URL + p.en)}"/>
${p.imgs.filter((i) => safeUrl(i) !== '#').map((i) => `<image:image><image:loc>${xmlEsc(SITE_URL + i)}</image:loc></image:image>`).join('')}</url>`)).join('\n')}
</urlset>`;
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log(`Built ${urls.length} pages, ${cats.length} categories, ${cats.reduce((a, c) => a + c.works.length, 0)} works → dist/`);
