// Theme, boot sequence, section reveal, copy-to-clipboard.
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- theme ----
  function setTheme(t, persist) {
    root.dataset.theme = t;
    var label = document.querySelector('[data-theme-label]');
    if (label) label.textContent = t;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (persist) localStorage.setItem('theme', t);
  }
  window.portfolioTheme = function (t) {
    if (t !== 'dark' && t !== 'light') t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(t, true);
    return t;
  };

  document.addEventListener('DOMContentLoaded', function () {
    setTheme(root.dataset.theme || 'dark', false);
    document.getElementById('theme-btn').addEventListener('click', function () { window.portfolioTheme(); });

    // ---- boot: hero lines print in order ----
    var hero = document.querySelector('.hero');
    hero.querySelectorAll('.boot').forEach(function (el, i) { el.style.setProperty('--i', i + 2); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('booted'); }); });

    // ---- sections: type the command, then show output ----
    var secs = document.querySelectorAll('.sec');
    function show(sec) {
      if (sec.dataset.done) return;
      sec.dataset.done = '1';
      var t = sec.querySelector('.typed');
      if (reduce || !t) { sec.classList.add('shown'); return; }
      var full = t.textContent, i = 0;
      t.textContent = '';
      sec.classList.add('typing');
      (function step() {
        i += 1;
        t.textContent = full.slice(0, i);
        if (i < full.length) setTimeout(step, 18);
        else setTimeout(function () { sec.classList.remove('typing'); sec.classList.add('shown'); }, 120);
      })();
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
      secs.forEach(function (s) { io.observe(s); });
    } else {
      secs.forEach(function (s) { s.classList.add('shown'); });
    }
    // Jumping to an anchor should never land on a hidden section.
    window.portfolioReveal = function (sec) { if (sec) show(sec); };
    if (location.hash) {
      var target = document.querySelector(location.hash);
      if (target && target.classList.contains('sec')) show(target);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var s = document.querySelector(a.getAttribute('href'));
      if (s && s.classList.contains('sec')) show(s);
    });

    // ---- copy email ----
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var done = function () {
          b.textContent = 'copied'; b.setAttribute('data-done', '');
          setTimeout(function () { b.textContent = 'copy'; b.removeAttribute('data-done'); }, 1600);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, function () {});
      });
    });
  });
})();
