// Interactive ASCII portrait: each character is a particle on a spring.
// Characters near the pointer are pushed out to the edge of a circle, then ease back home.
// The <pre> stays in the DOM as the source text, the layout box and the no-JS / reduced-motion fallback.
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var RADIUS = 30;      // px, size of the hole around the pointer
  var PAD = 44;         // px, canvas bleed so pushed characters are not clipped
  var SPRING = 0.11;    // pull toward target
  var DAMP = 0.74;      // velocity kept per frame
  var REST = 0.04;      // px, below this everything counts as settled

  function init() {
    var pre = document.querySelector('.ascii');
    if (!pre) return;
    var rows = pre.textContent.replace(/\n+$/, '').split('\n');

    var canvas = document.createElement('canvas');
    canvas.className = 'ascii-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    pre.appendChild(canvas);
    pre.classList.add('ascii-live');
    var ctx = canvas.getContext('2d');

    var parts = [], cw = 0, lh = 0, font = '', W = 0, H = 0, dpr = 1;
    var mouse = { x: -1e4, y: -1e4, on: false };
    var raf = 0, color = '', alpha = 0.78;

    function readColor() {
      var cs = getComputedStyle(pre);
      color = cs.getPropertyValue('--accent').trim() || '#7fdcb1';
      alpha = parseFloat(cs.getPropertyValue('--ascii-alpha')) || 0.78;
    }

    function layout() {
      var cs = getComputedStyle(pre);
      var size = parseFloat(cs.fontSize);
      font = cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily;
      lh = parseFloat(cs.lineHeight) || size * 1.02;
      ctx.font = font;
      cw = ctx.measureText('M').width;
      var rect = pre.getBoundingClientRect();
      W = rect.width + PAD * 2; H = rect.height + PAD * 2;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.style.left = -PAD + 'px'; canvas.style.top = -PAD + 'px';

      parts = [];
      rows.forEach(function (row, r) {
        for (var c = 0; c < row.length; c++) {
          var ch = row[c];
          if (ch === ' ') continue;
          var hx = PAD + c * cw, hy = PAD + r * lh;
          parts.push({ ch: ch, hx: hx, hy: hy, x: hx, y: hy, vx: 0, vy: 0 });
        }
      });
      readColor();
      draw();
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = font;
      ctx.textBaseline = 'top';
      ctx.fillStyle = color;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var dx = p.x - p.hx, dy = p.y - p.hy;
        var moved = dx * dx + dy * dy;
        // Displaced characters glow a little brighter, like the reference.
        ctx.globalAlpha = moved > 1 ? Math.min(1, alpha + moved / 400) : alpha;
        ctx.fillText(p.ch, p.x, p.y);
      }
      ctx.globalAlpha = 1;
    }

    function step() {
      raf = 0;
      var busy = false, R = RADIUS, R2 = R * R;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var tx = p.hx, ty = p.hy;
        if (mouse.on) {
          var dx = p.hx + cw / 2 - mouse.x, dy = p.hy + lh / 2 - mouse.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            var d = Math.sqrt(d2) || 0.001;
            var push = R - d;
            tx = p.hx + (dx / d) * push;
            ty = p.hy + (dy / d) * push;
          }
        }
        p.vx = (p.vx + (tx - p.x) * SPRING) * DAMP;
        p.vy = (p.vy + (ty - p.y) * SPRING) * DAMP;
        p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.vx) > REST || Math.abs(p.vy) > REST || Math.abs(tx - p.x) > REST || Math.abs(ty - p.y) > REST) busy = true;
        else { p.x = tx; p.y = ty; p.vx = p.vy = 0; }
      }
      draw();
      if (busy || mouse.on) raf = requestAnimationFrame(step);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }

    function setPointer(e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
      kick();
    }
    function leave() { mouse.on = false; mouse.x = mouse.y = -1e4; kick(); }

    canvas.addEventListener('pointermove', setPointer);
    canvas.addEventListener('pointerdown', setPointer);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointercancel', leave);
    canvas.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') leave(); });

    // Re-layout when the portrait changes size (breakpoints, zoom) and recolour on theme change.
    if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); }).observe(pre);
    new MutationObserver(function () { readColor(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    layout();
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Wait for Geist Mono so character widths match the <pre> exactly.
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(init);
  });
})();
