// Advent of Code: reads the live file tree of elatedblade/AdventOfCode, falls back to a snapshot.
(function () {
  'use strict';
  var REPO = 'elatedblade/AdventOfCode';
  var BRANCH = 'main';
  // Snapshot from 2026-12-05, used when the GitHub API is unreachable or rate limited.
  var SNAPSHOT = [
    '2023/DAY 1/part1.py', '2023/DAY 1/part2.py',
    '2026/Day 1/sol1.py', '2026/Day 1/sol2.py',
    '2026/Day 2/sol1.py', '2026/Day 2/sol2.py',
    '2026/Day 3/sol.py',
    '2026/Day 4/sol1.py', '2026/Day 4/sol2.py'
  ];

  // Advent of Code has 25 puzzles up to 2024 and 12 from 2025 on.
  function dayCount(y) { return y >= 2025 ? 12 : 25; }
  // Puzzles unlock at midnight US Eastern (05:00 UTC).
  function unlocked(y, d) { return Date.now() >= Date.UTC(y, 11, d, 5); }

  function parse(paths) {
    var years = {};
    paths.forEach(function (p) {
      var m = /^(\d{4})\/day\s*(\d+)\/(.+\.py)$/i.exec(p);
      if (!m) return;
      var y = +m[1], d = +m[2];
      years[y] = years[y] || {};
      (years[y][d] = years[y][d] || []).push(p);
    });
    Object.keys(years).forEach(function (y) {
      Object.keys(years[y]).forEach(function (d) { years[y][d].sort(); });
    });
    return years;
  }

  function loadTree() {
    var cached = sessionStorage.getItem('aoc-tree');
    if (cached) return Promise.resolve(JSON.parse(cached));
    return fetch('https://api.github.com/repos/' + REPO + '/git/trees/' + BRANCH + '?recursive=1')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var paths = j.tree.filter(function (t) { return t.type === 'blob'; }).map(function (t) { return t.path; });
        sessionStorage.setItem('aoc-tree', JSON.stringify(paths));
        return paths;
      })
      .catch(function () { return SNAPSHOT; });
  }

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var KW = 'and|as|assert|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield';
  var TOKENS = new RegExp('(#[^\\n]*)|("""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\')|\\b(' + KW + ')\\b', 'g');
  function highlight(src) {
    var out = '', last = 0, m;
    TOKENS.lastIndex = 0;
    while ((m = TOKENS.exec(src))) {
      out += esc(src.slice(last, m.index));
      var cls = m[1] ? 'com' : m[2] ? 'str' : 'kw';
      out += '<span class="' + cls + '">' + esc(m[0]) + '</span>';
      last = TOKENS.lastIndex;
    }
    return out + esc(src.slice(last));
  }

  var state = { years: {}, year: null, day: null };

  function rawUrl(path) {
    return 'https://raw.githubusercontent.com/' + REPO + '/' + BRANCH + '/' + path.split('/').map(encodeURIComponent).join('/');
  }

  function openFile(path) {
    var code = document.getElementById('aoc-code');
    document.getElementById('aoc-file').textContent = path;
    document.querySelectorAll('#aoc-files button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.path === path));
    });
    code.className = 'code loading';
    code.textContent = 'fetching ' + path.split('/').pop() + ' ...';
    fetch(rawUrl(path))
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) { code.className = 'code'; code.innerHTML = highlight(t.replace(/^\s*\n/, '').replace(/\s+$/, '')); })
      .catch(function () {
        code.className = 'code loading';
        code.innerHTML = 'could not fetch this file. read it on <a href="https://github.com/' + REPO + '/blob/' + BRANCH + '/' + path.split('/').map(encodeURIComponent).join('/') + '" target="_blank" rel="noopener">github</a>.';
      });
  }

  function closeViewer() {
    var viewer = document.getElementById('aoc-viewer');
    if (viewer.hidden) return;
    var hadFocus = viewer.contains(document.activeElement);
    viewer.hidden = true;
    var day = document.querySelector('.day.solved[data-day="' + state.day + '"]');
    document.querySelectorAll('.day.solved').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    state.day = null;
    // Send keyboard users back to the day they opened, and keep the grid in view.
    if (day && hadFocus) day.focus({ preventScroll: true });
    if (day && day.getBoundingClientRect().top < 0) day.scrollIntoView({ block: 'center' });
  }

  function openDay(y, d) {
    var files = (state.years[y] || {})[d];
    if (!files) return false;
    state.day = d;
    document.querySelectorAll('.day.solved').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.day === d)); });
    var viewer = document.getElementById('aoc-viewer');
    var bar = document.getElementById('aoc-files');
    bar.innerHTML = '';
    files.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.path = p; b.textContent = p.split('/').pop();
      b.addEventListener('click', function () { openFile(p); });
      bar.appendChild(b);
    });
    viewer.hidden = false;
    openFile(files[0]);
    return true;
  }

  function renderYear(y) {
    state.year = y;
    document.querySelectorAll('#aoc-tabs button').forEach(function (b) {
      b.setAttribute('aria-selected', String(+b.dataset.year === y));
      b.tabIndex = +b.dataset.year === y ? 0 : -1;
    });
    var list = document.getElementById('aoc-days');
    list.innerHTML = '';
    var solved = state.years[y] || {};
    for (var d = 1; d <= dayCount(y); d++) {
      var li = document.createElement('li');
      var isSolved = !!solved[d], isOpen = unlocked(y, d);
      var el = document.createElement(isSolved ? 'button' : 'div');
      el.className = 'day ' + (isSolved ? 'solved' : isOpen ? 'open' : 'locked');
      el.dataset.day = d;
      var label = 'day ' + d + ', ' + (isSolved ? 'solved, ' + solved[d].length + ' file' + (solved[d].length > 1 ? 's' : '') : isOpen ? 'not solved' : 'locked');
      el.setAttribute('aria-label', label);
      el.innerHTML = '<span class="n">' + String(d).padStart(2, '0') + '</span><span class="st">' + (isSolved ? '&#9733;' : '') + '</span>';
      if (isSolved) {
        el.type = 'button';
        el.setAttribute('aria-pressed', 'false');
        el.addEventListener('click', (function (dd) {
          // A second click on the open day closes the viewer.
          return function () { if (state.day === dd && !document.getElementById('aoc-viewer').hidden) closeViewer(); else openDay(y, dd); };
        })(d));
      }
      li.appendChild(el);
      list.appendChild(li);
    }
    document.getElementById('aoc-viewer').hidden = true;
    state.day = null;
  }

  function summary(y) {
    var solvedDays = Object.keys(state.years[y] || {}).length;
    var total = dayCount(y);
    var now = new Date();
    var live = now.getUTCFullYear() === y && now.getUTCMonth() === 11 && solvedDays < total;
    return { solved: solvedDays, total: total, live: live };
  }

  function renderPs() {
    var rows = document.getElementById('ps-rows');
    rows.innerHTML = '';
    years().forEach(function (y) {
      var s = summary(y);
      var row = document.createElement('div');
      row.className = 'ps-row'; row.setAttribute('role', 'row');
      row.innerHTML =
        '<span role="cell">parth</span>' +
        '<span role="cell">' + y + '</span>' +
        '<span role="cell"' + (s.live ? ' class="run"' : '') + '>' + (s.live ? 'R' : 'T') + '</span>' +
        '<span role="cell">python3 aoc.py --year ' + y + ' <span class="f"># ' + s.solved + '/' + s.total + ' days' + (s.live ? ', running' : ', stopped') + '</span></span>';
      rows.appendChild(row);
    });
  }

  function years() { return Object.keys(state.years).map(Number).sort(function (a, b) { return b - a; }); }

  function renderTabs() {
    var tabs = document.getElementById('aoc-tabs');
    tabs.innerHTML = '';
    years().forEach(function (y) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.year = y; b.textContent = y;
      b.addEventListener('click', function () { renderYear(y); });
      tabs.appendChild(b);
    });
    tabs.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var ys = years(), i = ys.indexOf(state.year);
      var n = ys[(i + (e.key === 'ArrowRight' ? 1 : ys.length - 1)) % ys.length];
      renderYear(n);
      tabs.querySelector('[data-year="' + n + '"]').focus();
    });
  }

  // Used by the shell's `aoc` command.
  window.portfolioAoc = {
    ready: null,
    summary: function () { return years().map(function (y) { var s = summary(y); return { year: y, solved: s.solved, total: s.total, live: s.live }; }); },
    open: function (y, d) { renderYear(y); return openDay(y, d); },
    years: years
  };

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.getElementById('aoc-days')) return;
    var viewer = document.getElementById('aoc-viewer');
    document.getElementById('aoc-close').addEventListener('click', closeViewer);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || viewer.hidden) return;
      var shell = document.getElementById('shell');
      if (shell && !shell.hidden) return; // Esc belongs to the shell while it is open
      closeViewer();
    });
    window.portfolioAoc.ready = loadTree().then(function (paths) {
      state.years = parse(paths);
      renderPs();
      renderTabs();
      var ys = years();
      if (ys.length) renderYear(ys[0]);
    });
  });
})();
