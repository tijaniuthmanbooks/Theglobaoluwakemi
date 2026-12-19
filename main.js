(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');

  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });

  // Rotating hero headline
  var slides = document.querySelectorAll('.rotator .slide');
  if (slides.length > 1 && !reduce) {
    var si = 0;
    setInterval(function () {
      if (document.hidden) return;
      slides[si].classList.remove('is-active'); slides[si].setAttribute('aria-hidden', 'true');
      si = (si + 1) % slides.length;
      slides[si].classList.add('is-active'); slides[si].removeAttribute('aria-hidden');
    }, 6500);
  }

  // Pause / play for the scrolling feed
  var feed = document.querySelector('.showcase');
  var ft = document.querySelector('.feed-toggle');
  if (feed && ft) {
    ft.addEventListener('click', function () {
      var paused = feed.classList.toggle('is-paused');
      ft.setAttribute('aria-pressed', String(paused));
      ft.textContent = paused ? ft.getAttribute('data-play') : ft.getAttribute('data-pause');
    });
  }

  // Rotating review card
  var card = document.querySelector('[data-rotator]');
  if (card) {
    var rvs = card.querySelectorAll('.rv');
    var dots = card.querySelectorAll('.rv-dot');
    var ri = 0, timer;
    function show(n) {
      rvs[ri].classList.remove('is-active'); rvs[ri].setAttribute('aria-hidden', 'true'); dots[ri].classList.remove('is-active');
      ri = (n + rvs.length) % rvs.length;
      rvs[ri].classList.add('is-active'); rvs[ri].removeAttribute('aria-hidden'); dots[ri].classList.add('is-active');
    }
    function start() { if (!reduce && rvs.length > 1) timer = setInterval(function () { if (!document.hidden) show(ri + 1); }, 5500); }
    function stop() { clearInterval(timer); }
    dots.forEach(function (d, i) { d.addEventListener('click', function () { stop(); show(i); start(); }); });
    card.addEventListener('mouseenter', stop); card.addEventListener('mouseleave', start);
    card.addEventListener('focusin', stop); card.addEventListener('focusout', start);
    start();
  }

  // Lightbox for message screenshots
  var lb = document.getElementById('lightbox');
  if (lb && lb.showModal) {
    var lbImg = lb.querySelector('img');
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lightbox]');
      if (b) { lbImg.src = b.getAttribute('data-lightbox'); lbImg.alt = b.getAttribute('data-alt') || ''; lb.showModal(); return; }
      if (e.target === lb || e.target.closest('.lb-close')) lb.close();
    });
  }
})();

// Netlify Identity invite and recovery links land on the homepage; send them to the CMS login.
if (/(invite|recovery)_token=/.test(window.location.hash)) {
  window.location.replace('/admin/' + window.location.hash);
}
