// Static site generator for oluwakemi-site.
// Reads content/site.json (edited through the CMS at /admin) and writes dist/.
// Usage: node build.js
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));

// ---------- helpers ----------
const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Anything still wrapped in [square brackets] is an unfilled placeholder and is left off the live page.
const isPlaceholder = (s) => typeof s !== 'string' || !s.trim() || /^\[.*\]$/.test(s.trim());
const real = (s) => (isPlaceholder(s) ? '' : s.trim());
const siteUrl = c.site.url.replace(/\/+$/, '');
const abs = (p) => `${siteUrl}/${p.replace(/^\/+/, '')}`;

// Every Book button opens the on-site intake form. The calendar link (Calendly, Cal.com, etc.)
// is used on the thank-you page, after the form is sent.
const calendarLink = real(c.contact.bookingLink);
const cta = (label, cls = 'btn btn-gold', service = '') =>
  `<a class="${cls}" href="book/${service ? `?service=${encodeURIComponent(service)}` : ''}">${esc(label)}</a>`;
// The Clarity Session buttons go straight to Selar (new tab) when a link is set; everything else uses the on-site form.
const clarityLink = real(c.contact.clarityLink);
const clarityCta = (label, cls = 'btn btn-gold') =>
  clarityLink
    ? `<a class="${cls}" href="${esc(clarityLink)}" target="_blank" rel="noopener">${esc(label)}</a>`
    : cta(label, cls, c.work.tiers[0] && c.work.tiers[0].name);

const testimonials = (c.results.testimonials || []).filter((t) => !isPlaceholder(t.quote));
const hasResults = testimonials.length > 0;

const email = real(c.contact.email);
const whatsapp = real(c.contact.whatsapp);
const waDigits = whatsapp.replace(/[^\d]/g, '');
const facebookUrl = real(c.social.facebook);
const instagramUrl = real(c.social.instagram);
const linkedinUrl = real(c.social.linkedin);
const instaHandle = instagramUrl.replace(/\/+$/, '').split('/').pop();

const icons = {
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6zm0 7.9a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2zM17.1 6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zM12 3.5c-2.3 0-2.6 0-3.5.1-2.6.1-3.8 1.4-3.9 3.9C4.5 8.4 4.5 8.7 4.5 12s0 3.6.1 4.5c.1 2.5 1.3 3.8 3.9 3.9.9.1 1.2.1 3.5.1s2.6 0 3.5-.1c2.6-.1 3.8-1.4 3.9-3.9.1-.9.1-1.2.1-4.5s0-3.6-.1-4.5c-.1-2.5-1.3-3.8-3.9-3.9-.9-.1-1.2-.1-3.5-.1zm0-1.5c2.4 0 2.7 0 3.6.1 3.4.2 5.1 1.9 5.3 5.3.1.9.1 1.2.1 3.6s0 2.7-.1 3.6c-.2 3.4-1.9 5.1-5.3 5.3-.9.1-1.2.1-3.6.1s-2.7 0-3.6-.1c-3.4-.2-5.1-1.9-5.3-5.3C3 14.7 3 14.4 3 12s0-2.7.1-3.6C3.3 5 5 3.3 8.4 3.1 9.3 3 9.6 3 12 3z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.4 8.9a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8zM3.8 10.2h3.1V20H3.8v-9.8zm5 0h3v1.3c.5-.9 1.6-1.6 3.1-1.6 3.1 0 3.7 2 3.7 4.700V20h-3.100v-4.800c0-1.200 0-2.600-1.600-2.600s-1.900 1.200-1.900 2.500V20H8.800v-9.800z"/></svg>',
};
const socials = [
  facebookUrl && { key: 'facebook', label: 'Facebook', url: facebookUrl },
  instagramUrl && { key: 'instagram', label: 'Instagram', url: instagramUrl },
  linkedinUrl && { key: 'linkedin', label: 'LinkedIn', url: linkedinUrl },
].filter(Boolean);
const socialNav = socials.length
  ? `<ul class="social" aria-label="Social media">${socials
      .map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener me" aria-label="${s.label}" title="${s.label}">${icons[s.key]}</a></li>`)
      .join('')}</ul>`
  : '';
const portfolio = (c.portfolio || []).filter((p) => p.image);
const proofImg = (p, extra = '') =>
  `<button type="button" class="shot" data-lightbox="${esc(p.image)}" data-alt="${esc(p.alt)}" ${extra}><img src="${esc(p.image)}" width="${p.width}" height="${p.height}" alt="${esc(p.alt)}" loading="lazy" decoding="async"></button>`;

const navLinks = c.nav.links.filter((l) => hasResults || l.href !== '#results');

// ---------- structured data ----------
const sameAs = [facebookUrl, instagramUrl, linkedinUrl].filter(Boolean);
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: `${siteUrl}/`,
      name: c.site.name,
      inLanguage: 'en',
      publisher: { '@id': `${siteUrl}/#person` },
    },
    {
      '@type': 'Person',
      '@id': `${siteUrl}/#person`,
      name: c.site.name,
      jobTitle: c.site.role,
      alternateName: c.site.stageName,
      image: abs('images/kemi.jpg'),
      url: `${siteUrl}/`,
      description: c.site.description,
      knowsAbout: ['Personal branding', 'Social media strategy', 'Brand strategy', 'Content strategy', 'Creator education', 'Profile optimization'],
      ...(sameAs.length ? { sameAs } : {}),
    },
    {
      '@type': 'ProfessionalService',
      '@id': `${siteUrl}/#service`,
      name: `${c.site.name}, ${c.site.role}`,
      url: `${siteUrl}/`,
      image: abs(c.site.ogImage),
      description: c.site.description,
      founder: { '@id': `${siteUrl}/#person` },
      areaServed: [{ '@type': 'Country', name: c.site.country }, 'Worldwide (online)'],
      ...(email ? { email } : {}),
      ...(sameAs.length ? { sameAs } : {}),
      ...(hasResults
        ? {
            review: testimonials.map((t) => ({
              '@type': 'Review',
              author: { '@type': 'Person', name: real(t.name) },
              reviewBody: t.quote,
              itemReviewed: { '@id': `${siteUrl}/#service` },
            })),
          }
        : {}),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Personal branding and social media services',
        itemListElement: c.work.tiers.map((t) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: t.name,
            serviceType: t.serviceType,
            description: t.text,
            provider: { '@id': `${siteUrl}/#person` },
          },
        })),
      },
    },
    {
      '@type': 'FAQPage',
      mainEntity: c.faq.items.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ],
};

// ---------- sections ----------
const logoSvg = `<svg class="badge-svg" viewBox="0 0 200 200" aria-hidden="true">
  <defs><path id="circ" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs>
  <text class="badge-text"><textPath href="#circ" startOffset="0">Become the name people think of first in your niche · Become the name people think of first in your niche ·</textPath></text>
</svg>`;

const header = `
<header class="site-header" id="top">
  <div class="wrap nav">
    <div class="brand-wrap">
      <a class="brand" href="#top" aria-label="${esc(c.site.name)}, home">${esc(c.site.name)}</a>
      ${socialNav}
    </div>
    <nav id="primary-nav" class="nav-links" aria-label="Main">
      ${navLinks.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('\n      ')}
      ${clarityCta(c.nav.button, 'btn btn-green nav-cta')}
    </nav>
    <button class="nav-toggle" aria-expanded="false" aria-controls="primary-nav" aria-label="Open menu"><span></span><span></span></button>
  </div>
</header>`;

const RH = 240;
const rvClass = ['sc-cream', 'sc-green', 'sc-white'];
const scReview = (t, i) =>
  `<figure class="sc sc-rv ${rvClass[i % rvClass.length]}"><blockquote><p>${esc(t.short || t.quote)}</p></blockquote><figcaption><strong>${esc(real(t.name))}</strong>${esc(
    [real(t.role), real(t.country)].filter(Boolean).join(', ')
  )}</figcaption></figure>`;
const scShot = (p) => `<div class="sc sc-shot">${proofImg(p).replace('loading="lazy"', 'loading="eager"')}</div>`;
const rowItems = (spec) =>
  spec
    .map(([kind, i]) => (kind === 'r' ? testimonials.length && scReview(testimonials[i % testimonials.length], i) : portfolio[i] && scShot(portfolio[i])))
    .filter(Boolean);
const rowWidth = (spec) =>
  spec.reduce((w, [kind, i]) => w + (kind === 'r' ? 380 : portfolio[i] ? (RH * portfolio[i].width) / portfolio[i].height : 0) + 22, 0);
const showRow = (spec, dir) => {
  const items = rowItems(spec);
  const dur = Math.max(40, Math.round(rowWidth(spec) / 48));
  const dup = items.map((h) =>
    h.replace(/^<(div|figure) /, '<$1 aria-hidden="true" ').replace('<button ', '<button tabindex="-1" ').replace(/class="sc /, 'class="is-dup sc ')
  );
  return `<div class="srow srow-${dir}" style="--dur:${dur}s"><div class="srow-track">${items.join('')}${dup.join('')}</div></div>`;
};
const rowsSpec = [
  [['r', 0], ['s', 2], ['s', 5], ['r', 2], ['s', 4], ['s', 9], ['s', 6]],
  [['s', 3], ['r', 1], ['s', 10], ['s', 7], ['r', 3], ['s', 13], ['s', 8]],
  [['s', 1], ['s', 11], ['r', 2], ['s', 0], ['s', 12], ['r', 0], ['s', 5]],
];
const hasFeed = hasResults || portfolio.length;

const hero = `
<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-top">
    <p class="tag">${esc(c.hero.eyebrow)}</p>
    <h1 id="hero-title" class="rotator">
      <span class="slide is-active">${esc(c.hero.headline)}</span>
      ${c.hero.altHeadline ? `<span class="slide" aria-hidden="true">${esc(c.hero.altHeadline)}</span>` : ''}
    </h1>
    <p class="lede">${esc(c.hero.subheadline)}</p>
    <div class="btn-row">
      ${clarityCta(c.hero.primaryButton, 'btn btn-green btn-lg')}
      <a class="btn btn-outline btn-lg" href="#work">${esc(c.hero.secondaryButton)}</a>
    </div>
    <p class="trust"><span class="dot" aria-hidden="true"></span>${esc(c.hero.trustLine)}</p>
  </div>
  ${hasFeed ? `<div class="showcase" role="region" aria-label="${esc(c.feed.label)}">
    <div class="plane">
      ${rowsSpec.map((spec, n) => showRow(spec, n % 2 ? 'r' : 'l')).join('\n      ')}
    </div>
    <button type="button" class="feed-toggle" aria-pressed="false" data-play="${esc(c.feed.play)}" data-pause="${esc(c.feed.pause)}">${esc(c.feed.pause)}</button>
  </div>` : ''}
</section>`;

const proof = `
<section class="proof" aria-label="At a glance">
  <div class="wrap proof-inner">
    <p class="stage"><span class="sr-only">Also known online as </span>${esc(c.site.stageName)}</p>
    <ul class="proof-list">
      ${c.proof.map((p) => `<li>${esc(p)}</li>`).join('\n      ')}
    </ul>
  </div>
</section>`;

const problem = `
<section class="section problem" id="problem" aria-labelledby="problem-title">
  <div class="wrap split">
    <div class="split-head">
      <p class="eyebrow eyebrow-green">${esc(c.problem.eyebrow)}</p>
      <h2 id="problem-title">${esc(c.problem.headline)}</h2>
    </div>
    <div class="split-body">
      <ul class="pain-list">
        ${c.problem.points.map((p) => `<li>${esc(p)}</li>`).join('\n        ')}
      </ul>
      <p class="closing">${esc(c.problem.closing)}</p>
    </div>
  </div>
</section>`;

const reframe = `
<section class="section reframe" aria-labelledby="reframe-title">
  <div class="wrap reframe-inner">
    <h2 id="reframe-title" class="display">${esc(c.reframe.headline)}</h2>
    <div class="reframe-text">
      ${c.reframe.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('\n      ')}
      ${clarityCta(c.reframe.button, 'btn btn-gold btn-lg')}
    </div>
  </div>
</section>`;

const tierBlock = (t, i) => {
  const featured = Array.isArray(t.weeks) && t.weeks.length;
  const head = `<div class="tier-head"><span class="tier-n">${i + 1}</span><div><h3>${esc(t.name)}</h3>${t.kind ? `<p class="tier-kind">${esc(t.kind)}</p>` : ''}</div></div>`;
  const links = `<div class="tier-actions">${i === 0 ? clarityCta(t.button, featured ? 'btn btn-gold btn-lg' : 'btn btn-green btn-lg') : cta(t.button, featured ? 'btn btn-gold btn-lg' : 'btn btn-green btn-lg', t.name)}${
    t.linkHref ? `<a class="tier-link" href="${esc(t.linkHref)}">${esc(t.linkText)}</a>` : ''
  }</div>`;
  const weeks = featured
    ? `<ol class="weeks">${t.weeks
        .map(
          (w, n) => `<li class="week"><h4><span>Week ${n + 1}</span>${esc(w.title)}</h4>${w.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}<p class="leave">${esc(w.leave)}</p></li>`
        )
        .join('')}</ol>`
    : '';
  return `<article class="tier${featured ? ' tier-featured' : ''}">${head}<p class="tier-text">${esc(t.text)}</p>${weeks}${links}</article>`;
};
const work = `
<section class="section work" id="work" aria-labelledby="work-title">
  <div class="wrap">
    <div class="section-head">
      <h2 id="work-title">${esc(c.work.headline)}</h2>
      <p class="sub">${esc(c.work.text)}</p>
    </div>
    <div class="tiers">
      ${c.work.tiers.map(tierBlock).join('\n      ')}
    </div>
    <p class="also">${esc(c.work.also)}</p>
  </div>
</section>`;

const offer = `
<section class="section offer" id="session" aria-labelledby="offer-title">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow eyebrow-green">${esc(c.offer.eyebrow)}</p>
      <h2 id="offer-title">${esc(c.offer.headline)}</h2>
    </div>
    <div class="offer-grid">
      <ol class="steps">
        ${c.offer.steps
          .map(
            (s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`
          )
          .join('\n        ')}
      </ol>
      <div class="price-card">
        <h3 class="price-name">${esc(c.offer.name)}</h3>
        <p class="duration">${esc(c.offer.duration)} one-on-one call</p>
        <p class="leave-title">${esc(c.offer.leaveWithTitle)}</p>
        <ul class="ticks">
          ${c.offer.leaveWith.map((l) => `<li>${esc(l)}</li>`).join('\n          ')}
        </ul>
        ${clarityCta(c.offer.button, 'btn btn-green btn-block btn-lg')}
        <p class="note">${esc(c.offer.honestNote)}</p>
      </div>
    </div>
  </div>
</section>`;

const about = `
<section class="section about" id="about" aria-labelledby="about-title">
  <div class="wrap about-grid">
    <div class="about-photo">
      <picture>
        <source type="image/webp" srcset="images/kemi-480.webp 480w, images/kemi-800.webp 800w" sizes="(min-width: 900px) 440px, 86vw">
        <img src="images/kemi.jpg" width="1024" height="1024" alt="${esc(c.about.photoAlt)}" loading="lazy" decoding="async">
      </picture>
    </div>
    <div class="about-copy">
      <h2 id="about-title">${esc(c.about.headline)}</h2>
      ${c.about.paragraphs.filter((p) => !isPlaceholder(p)).map((p) => `<p>${esc(p)}</p>`).join('\n      ')}
    </div>
  </div>
</section>`;

const results = hasResults
  ? `
<section class="section results" id="results" aria-labelledby="results-title">
  <div class="wrap">
    <h2 id="results-title">${esc(c.results.headline)}</h2>
    <div class="quotes">
      ${testimonials
        .map(
          (t) => `<figure class="quote"><blockquote><p>${esc(t.quote)}</p></blockquote><figcaption><strong>${esc(real(t.name))}</strong>${
            [real(t.role), real(t.country)].filter(Boolean).length
              ? `<span>${esc([real(t.role), real(t.country)].filter(Boolean).join(' · '))}</span>`
              : ''
          }</figcaption></figure>`
        )
        .join('\n      ')}
    </div>
  </div>
</section>`
  : '';

const wall = portfolio.length
  ? `
<section class="section wall" id="wall" aria-labelledby="wall-title">
  <div class="wrap">
    <div class="section-head">
      <h2 id="wall-title">${esc(c.wall.headline)}</h2>
      <p>${esc(c.wall.text)}</p>
    </div>
    <div class="masonry">${portfolio.map((p) => proofImg(p)).join('')}</div>
  </div>
</section>
<dialog id="lightbox" aria-label="Enlarged message"><button type="button" class="lb-close" aria-label="Close">×</button><img alt=""></dialog>`
  : '';

const audience = `
<section class="section audience" aria-labelledby="aud-title">
  <div class="wrap">
    <h2 id="aud-title">${esc(c.audience.headline)}</h2>
    <div class="aud-grid">
      <div class="aud-col aud-yes">
        <h3>${esc(c.audience.forTitle)}</h3>
        <ul class="ticks">${c.audience.for.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>
      <div class="aud-col aud-no">
        <h3>${esc(c.audience.notTitle)}</h3>
        <ul class="crosses">${c.audience.not.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>
    </div>
  </div>
</section>`;

const faq = `
<section class="section faq" id="faq" aria-labelledby="faq-title">
  <div class="wrap faq-grid">
    <h2 id="faq-title">${esc(c.faq.headline)}</h2>
    <div class="faq-list">
      ${c.faq.items
        .map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
        .join('\n      ')}
    </div>
  </div>
</section>`;

const finalCta = `
<section class="final" aria-labelledby="final-title">
  <div class="wrap final-inner">
    <h2 id="final-title" class="display">${esc(c.cta.headline)}</h2>
    <p>${esc(c.cta.text)}</p>
    <p class="final-close">${esc(c.cta.closing)}</p>
    ${clarityCta(c.cta.button, 'btn btn-gold btn-lg')}
  </div>
</section>`;

const contactItems = [
  `<li><span>Booking</span>${clarityLink ? `<a href="${esc(clarityLink)}" target="_blank" rel="noopener">Book a Clarity Session</a>` : '<a href="book/">Book a session</a>'}</li>`,
  email && `<li><span>Email</span><a href="mailto:${esc(email)}">${esc(email)}</a></li>`,
  waDigits && `<li><span>WhatsApp</span><a href="https://wa.me/${waDigits}" target="_blank" rel="noopener">${esc(whatsapp)}</a></li>`,
  facebookUrl && `<li><span>Facebook</span><a href="${esc(facebookUrl)}" target="_blank" rel="noopener me">Follow on Facebook</a></li>`,
  instagramUrl && `<li><span>Instagram</span><a href="${esc(instagramUrl)}" target="_blank" rel="noopener me">@${esc(instaHandle)}</a></li>`,
  linkedinUrl && `<li><span>LinkedIn</span><a href="${esc(linkedinUrl)}" target="_blank" rel="noopener me">Connect on LinkedIn</a></li>`,
].filter(Boolean);

const contact = `
<footer class="contact" id="contact">
  <div class="wrap contact-grid">
    <div>
      <h2>${esc(c.contact.headline)}</h2>
      ${contactItems.length ? '' : '<p class="muted">Booking details are on the way. Check back soon.</p>'}
    </div>
    ${contactItems.length ? `<ul class="contact-list">${contactItems.join('')}</ul>` : ''}
  </div>
  <div class="wrap legal"><p>© ${new Date().getFullYear()} ${esc(c.footer.copy)}</p></div>
</footer>`;

// ---------- page ----------
const title = c.site.title;
const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(c.site.description)}">
<meta name="keywords" content="${esc(c.site.keywords)}">
<meta name="author" content="${esc(c.site.name)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="theme-color" content="#23714b">
<link rel="canonical" href="${siteUrl}/">
<link rel="icon" href="images/favicon.svg" type="image/svg+xml">

<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(c.site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(c.site.description)}">
<meta property="og:url" content="${siteUrl}/">
<meta property="og:image" content="${abs(c.site.ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${esc(c.site.locale)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(c.site.description)}">
<meta name="twitter:image" content="${abs(c.site.ogImage)}">

<link rel="preload" href="fonts/plus-jakarta-sans-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/figtree-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" as="image" type="image/webp" href="images/kemi-800.webp" imagesrcset="images/kemi-480.webp 480w, images/kemi-800.webp 800w, images/kemi-1024.webp 1024w" imagesizes="(min-width: 900px) 460px, 86vw">
<link rel="stylesheet" href="css/styles.css">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header}
<main id="main">
${hero}
${proof}
${problem}
${reframe}
${work}
${offer}
${about}
${results}
${wall}
${audience}
${faq}
${finalCta}
</main>
${contact}
<script src="js/main.js" defer></script>
</body>
</html>
`;


// ---------- booking pages (form, then thank-you with calendar) ----------
const bk = c.book;
const calHost = (() => { try { return new URL(calendarLink).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })();
const embeddable = ['calendly.com', 'cal.com', 'zcal.co', 'savvycal.com', 'tidycal.com', 'youcanbook.me', 'acuityscheduling.com', 'as.me', 'calendar.google.com', 'hubspot.com', 'meetings.hubspot.com'];
const canEmbed = calHost && embeddable.some((h) => calHost === h || calHost.endsWith('.' + h));

const bookHead = (title, depth, noindexAlso = true) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | ${esc(c.site.name)}</title>
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="#0d3523">
<link rel="icon" href="${depth}images/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${depth}fonts/figtree-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${depth}css/styles.css">
</head>
<body class="book-page">`;
const bookHeader = (depth) => `
<header class="site-header is-scrolled">
  <div class="wrap nav">
    <div class="brand-wrap">
      <a class="brand" href="${depth || './'}" aria-label="${esc(c.site.name)}, home">${esc(c.site.name)}</a>
      ${socialNav}
    </div>
    <a class="btn btn-gold nav-cta" href="${depth || './'}">Back to site</a>
  </div>
</header>`;
const stepper = (active) => `<ol class="stepper" aria-label="Booking steps">${bk.steps
  .map((t, i) => `<li class="${i < active ? 'is-done' : i === active ? 'is-active' : ''}"${i === active ? ' aria-current="step"' : ''}><span>${i + 1}</span>${esc(t)}</li>`)
  .join('')}</ol>`;
const chips = (name, items, type = 'checkbox', required = false) =>
  `<div class="chips">${items
    .map(
      (t, i) =>
        `<label class="chip"><input type="${type}" name="${name}" value="${esc(t)}"${required && i === 0 ? ' required' : ''}><span>${esc(t)}</span></label>`
    )
    .join('')}</div>`;

const bookPage = `${bookHead(bk.title, '../')}
${bookHeader('../')}
<main>
  <section class="book-top">
    <div class="wrap">
      ${stepper(0)}
      <h1>${esc(bk.title)}</h1>
      <p class="lede">${esc(bk.intro)}</p>
    </div>
  </section>
  <section class="book-body">
    <div class="wrap">
      <form class="book-form" name="clarity-intake" method="POST" action="/book/thank-you/" data-email="${esc(real(c.contact.email) || '')}" data-netlify="true" netlify-honeypot="bot-field">
        <input type="hidden" name="form-name" value="clarity-intake">
        <p class="hp" aria-hidden="true"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>

        <fieldset>
          <legend>About you</legend>
          <div class="field"><label for="fullName">Full name</label><input id="fullName" name="fullName" type="text" autocomplete="name" required></div>
          <div class="field-row">
            <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>
            <div class="field"><label for="whatsapp">WhatsApp number</label><input id="whatsapp" name="whatsapp" type="tel" autocomplete="tel" placeholder="+234 …" required></div>
          </div>
          <div class="field"><label for="role">What do you do?</label><input id="role" name="role" type="text" placeholder="For example: fashion designer, founder, student, coach" required></div>
          <div class="field"><label for="profile">Your main profile link or handle</label><input id="profile" name="profile" type="text" placeholder="Instagram, LinkedIn or any page where people find you"></div>
        </fieldset>

        <fieldset>
          <legend>${esc(bk.serviceLabel)}</legend>
          ${chips('service', c.work.tiers.map((t) => t.name), 'radio', true)}
        </fieldset>

        <fieldset>
          <legend>${esc(bk.challengesLabel)}</legend>
          ${chips('challenges', bk.challenges)}
        </fieldset>

        <fieldset>
          <legend>${esc(bk.platformsLabel)}</legend>
          ${chips('platforms', bk.platforms)}
        </fieldset>

        <fieldset>
          <legend>${esc(bk.goalLabel)}</legend>
          <div class="field"><label class="sr-only" for="goal">${esc(bk.goalLabel)}</label><textarea id="goal" name="goal" rows="5" required></textarea></div>
        </fieldset>

        <label class="consent"><input type="checkbox" name="consent" value="yes" required><span>${esc(bk.consent)}</span></label>
        <button class="btn btn-green btn-lg btn-block" type="submit">${esc(bk.submit)}</button>
        <p class="form-note">Prefer to talk first? ${email ? `Email <a href="mailto:${esc(email)}">${esc(email)}</a>` : 'Message me on any of the social links above'}.</p>
      </form>
    </div>
  </section>
</main>
<script src="../js/book.js" defer></script>
</body>
</html>
`;

const th = bk.thanks;
const thanksPage = `${bookHead(th.title, '../../')}
${bookHeader('../../')}
<main>
  <section class="book-top">
    <div class="wrap">
      ${stepper(1)}
      <h1>${esc(th.title)}</h1>
      <p class="lede">${esc(th.text)}</p>
    </div>
  </section>
  <section class="book-body">
    <div class="wrap thanks-grid">
      <aside class="check-card">
        <h2>${esc(th.checklistTitle)}</h2>
        <ul class="todo">
          ${th.checklist.map((t, i) => `<li><label class="chip"><input type="checkbox"${i === 0 ? '' : ''}><span>${esc(t)}</span></label></li>`).join('\n          ')}
        </ul>
        ${real(th.afterNote) ? `<p class="after-note">${esc(th.afterNote)}</p>` : ''}
      </aside>
      <div class="cal-card">
        ${
          calendarLink
            ? `${canEmbed ? `<iframe class="cal-frame" id="cal-frame" title="Pick a day and time" data-src="${esc(calendarLink)}" loading="lazy"></iframe>` : ''}
        <a class="btn btn-gold btn-lg${canEmbed ? ' cal-alt' : ''}" id="cal-link" href="${esc(calendarLink)}" target="_blank" rel="noopener">${esc(th.calendarButton)}</a>`
            : `<p class="no-cal">${esc(th.noCalendar)}</p>
        ${waDigits ? `<a class="btn btn-gold btn-lg" href="https://wa.me/${waDigits}" target="_blank" rel="noopener">Message me on WhatsApp</a>` : ''}`
        }
      </div>
    </div>
  </section>
</main>
<script src="../../js/book.js" defer></script>
</body>
</html>
`;

// ---------- write dist ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
const copyDir = (from, to) => {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) {
    const s = path.join(from, f);
    const d = path.join(to, f);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else if (f !== 'source.jpg') fs.copyFileSync(s, d);
  }
};
copyDir(path.join(ROOT, 'css'), path.join(DIST, 'css'));
copyDir(path.join(ROOT, 'js'), path.join(DIST, 'js'));
copyDir(path.join(ROOT, 'images'), path.join(DIST, 'images'));
copyDir(path.join(ROOT, 'fonts'), path.join(DIST, 'fonts'));
copyDir(path.join(ROOT, 'admin'), path.join(DIST, 'admin'));
copyDir(path.join(ROOT, 'content'), path.join(DIST, 'content'));

fs.writeFileSync(path.join(DIST, 'index.html'), page);
fs.mkdirSync(path.join(DIST, 'book', 'thank-you'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'book', 'index.html'), bookPage);
fs.writeFileSync(path.join(DIST, 'book', 'thank-you', 'index.html'), thanksPage);
fs.writeFileSync(
  path.join(DIST, '404.html'),
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | ${esc(c.site.name)}</title><link rel="stylesheet" href="/css/styles.css"></head><body class="nf"><main class="nf-main"><h1>This page doesn't exist.</h1><p>Head back and find what you were looking for.</p><a class="btn btn-gold btn-lg" href="/">Go to the homepage</a></main></body></html>`
);
fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>\n</urlset>\n`
);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
fs.writeFileSync(
  path.join(DIST, '_headers'),
  `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/images/*\n  Cache-Control: public, max-age=31536000, immutable\n/css/*\n  Cache-Control: public, max-age=86400\n/js/*\n  Cache-Control: public, max-age=86400\n`
);

console.log(`Built dist/ (${(page.length / 1024).toFixed(1)} KB html) · results section: ${hasResults ? 'shown' : 'hidden (no testimonials yet)'} · calendar link: ${calendarLink ? 'set' : 'not set'}`);
