// The shell overlay: a small command interpreter over the page's content.
(function () {
  'use strict';

  var EMAIL = 'parthsharma.work2002@gmail.com';
  var LINKS = {
    github: 'https://github.com/elatedblade',
    linkedin: 'https://www.linkedin.com/in/parth-sharma-work2002/',
    x: 'https://x.com/elatedblade',
    live: 'https://hammerthefounder.in/'
  };
  var PROJECTS = [
    ['hammer-the-founder', 'live', 'managed job-search platform, django + next.js'],
    ['fastapi-blog', 'solo', 'fastapi backend with jwt auth and async email'],
    ['kidney-stone-detection', 'research', 'ct scan classifier, 97% test accuracy, paper accepted by JETNR'],
    ['ai-agent-cli', 'learning', 'toy coding agent with a hand-written tool-calling loop'],
    ['adversarial-threat-detection', 'experiment', 'fgsm attacks vs an autoencoder detector'],
    ['aerial-drawing', 'cv', 'draw in the air with hand tracking'],
    ['neural-style-transfer', 'experiment', 'vgg19 style transfer on apple silicon'],
    ['digital-attendance', 'cv', 'face recognition attendance with firebase']
  ];
  var FILES = {
    'projects/': '#projects',
    'research.md': '#research',
    'advent/': '#aoc',
    'stack/': '#stack',
    'log': '#log',
    'contact': '#contact'
  };

  var shell, out, input, form, opener;
  var hist = JSON.parse(sessionStorage.getItem('shell-hist') || '[]');
  var hi = hist.length;

  // ---------- output helpers ----------
  function line(text, cls) {
    var p = document.createElement('p');
    p.className = 'ln' + (cls ? ' ' + cls : '');
    if (text instanceof Node) p.appendChild(text); else p.textContent = text;
    out.appendChild(p);
    return p;
  }
  function frag(parts) {
    var f = document.createDocumentFragment();
    parts.forEach(function (x) {
      if (typeof x === 'string') f.appendChild(document.createTextNode(x));
      else f.appendChild(x);
    });
    return f;
  }
  function link(text, href, external) {
    var a = document.createElement('a');
    a.href = href; a.textContent = text;
    if (external) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function grid(rows) {
    var g = document.createElement('div');
    g.className = 'grid';
    rows.forEach(function (r) {
      var a = document.createElement('span'), b = document.createElement('span');
      if (r[0] instanceof Node) a.appendChild(r[0]); else a.textContent = r[0];
      if (r[1] instanceof Node) b.appendChild(r[1]); else b.textContent = r[1];
      g.appendChild(a); g.appendChild(b);
    });
    out.appendChild(g);
  }
  function blank() { line(' '); }

  function jump(hash, after) {
    line('→ ' + hash.slice(1), 'echo');
    setTimeout(function () {
      close();
      var el = document.querySelector(hash);
      if (!el) return;
      if (window.portfolioReveal) window.portfolioReveal(el.closest('.sec') || el);
      if (after) after(el);
      el.scrollIntoView({ block: 'start' });
    }, 220);
  }
  function openUrl(url) {
    var w = window.open(url, '_blank', 'noopener');
    if (!w) line(frag(['popup blocked. open it yourself: ', link(url, url, true)]));
  }
  function findProject(name) {
    if (!name) return null;
    name = name.replace(/\/$/, '').toLowerCase();
    return PROJECTS.find(function (p) { return p[0] === name || p[0].indexOf(name) === 0; }) || null;
  }

  // ---------- commands ----------
  var CMDS = {
    help: {
      desc: 'list commands',
      run: function () {
        grid(Object.keys(CMDS).filter(function (k) { return !CMDS[k].hidden; }).map(function (k) { return [k, CMDS[k].desc]; }));
      }
    },
    whoami: {
      desc: 'who is this',
      run: function () {
        line('parth sharma');
        line('python developer. backend systems and applied machine learning.', 'echo');
        line('cs graduate (chandigarh university, 2025), based in saharanpur, india.', 'echo');
      }
    },
    ls: {
      desc: 'list files',
      args: function () { return ['projects']; },
      run: function (a) {
        if (a[0] && a[0].replace(/\/$/, '') === 'projects') return CMDS.projects.run([]);
        if (a[0] && a[0] !== '~' && a[0] !== '.') return line('ls: ' + a[0] + ': no such file or directory', 'err');
        line(Object.keys(FILES).join('   '));
      }
    },
    cat: {
      desc: 'read a file: cat research.md',
      args: function () { return Object.keys(FILES); },
      run: function (a) {
        if (!a[0]) return line('usage: cat <file>. try ls', 'err');
        var key = Object.keys(FILES).find(function (k) { return k === a[0] || k.replace(/\/$/, '') === a[0].replace(/\/$/, ''); });
        if (!key) {
          if (findProject(a[0])) return CMDS.open.run(a);
          return line('cat: ' + a[0] + ': no such file', 'err');
        }
        jump(FILES[key]);
      }
    },
    cd: { hidden: true, desc: '', args: function () { return Object.keys(FILES); }, run: function (a) { return CMDS.cat.run(a); } },
    projects: {
      desc: 'list projects',
      run: function () {
        grid(PROJECTS.map(function (p) { return [p[0], '[' + p[1] + '] ' + p[2]]; }));
        line('open one: open <name>', 'echo');
      }
    },
    open: {
      desc: 'expand a project: open fastapi-blog',
      args: function () { return PROJECTS.map(function (p) { return p[0]; }); },
      run: function (a) {
        var p = findProject(a[0]);
        if (!p) return line(a[0] ? 'open: no project called ' + a[0] : 'usage: open <project>. try projects', 'err');
        var idx = PROJECTS.indexOf(p);
        jump('#projects', function () {
          var d = document.querySelectorAll('#projects details.proj')[idx];
          if (d) { d.open = true; setTimeout(function () { d.scrollIntoView({ block: 'start' }); d.querySelector('summary').focus({ preventScroll: true }); }, 30); }
        });
      }
    },
    live: { desc: 'visit hammerthefounder.in', run: function () { line('opening ' + LINKS.live, 'echo'); openUrl(LINKS.live); } },
    aoc: {
      desc: 'advent of code: aoc, aoc 2026 3',
      run: function (a) {
        var api = window.portfolioAoc;
        if (!api || !api.ready) return line('aoc data is still loading', 'err');
        api.ready.then(function () {
          if (a.length) {
            var y = +a[0], d = +a[1];
            if (!d && a[0] && +a[0] <= 25) { d = +a[0]; y = api.years()[0]; }
            if (!y || !d) return line('usage: aoc [year] <day>', 'err');
            jump('#aoc', function () {
              if (!api.open(y, d)) setTimeout(function () { open(); line('aoc: day ' + d + ' of ' + y + ' is not solved yet', 'err'); }, 50);
            });
            return;
          }
          grid(api.summary().map(function (s) {
            return [String(s.year), s.solved + '/' + s.total + ' days' + (s.live ? ', in progress' : '')];
          }));
          line('read a solution: aoc <year> <day>', 'echo');
        });
      }
    },
    stack: {
      desc: 'skills, by honest level',
      run: function () {
        grid([
          ['strong', 'python, c++, javascript, html, css'],
          ['backend', 'fastapi, django, drf, sqlalchemy, pydantic, postgresql, celery, redis'],
          ['ml', 'pytorch, fastai, opencv, mediapipe'],
          ['familiar', 'java, typescript, sql, next.js, react'],
          ['learning', 'docker, mlops, llm apps, aws']
        ]);
      }
    },
    contact: {
      desc: 'how to reach me',
      run: function () {
        grid([['email', link(EMAIL, 'mailto:' + EMAIL)], ['github', link('elatedblade', LINKS.github, true)], ['linkedin', link('parth-sharma-work2002', LINKS.linkedin, true)], ['x', link('@elatedblade', LINKS.x, true)]]);
      }
    },
    mail: { desc: 'write me an email', run: function () { line('opening your mail client...', 'echo'); location.href = 'mailto:' + EMAIL; } },
    github: { desc: 'open github', run: function () { openUrl(LINKS.github); } },
    linkedin: { desc: 'open linkedin', run: function () { openUrl(LINKS.linkedin); } },
    resume: {
      desc: 'download my resume (pdf)',
      run: function () {
        line('downloading Parth_Sharma_Resume.pdf ...', 'echo');
        var a = document.createElement('a');
        a.href = 'assets/Parth_Sharma_Resume.pdf'; a.download = 'Parth_Sharma_Resume.pdf';
        document.body.appendChild(a); a.click(); a.remove();
        line(frag(['if nothing happened: ', link('open the pdf', 'assets/Parth_Sharma_Resume.pdf', true)]));
      }
    },
    theme: {
      desc: 'theme [dark|light]',
      args: function () { return ['dark', 'light']; },
      run: function (a) { line('theme: ' + window.portfolioTheme(a[0]), 'echo'); }
    },
    neofetch: {
      desc: 'system info, about me',
      run: function () {
        line('parth@portfolio');
        line('---------------', 'echo');
        grid([
          ['os', 'macOS on apple silicon'],
          ['shell', 'zsh'],
          ['languages', 'python, c++, javascript'],
          ['focus', 'backend + ai engineering'],
          ['local llms', 'ollama'],
          ['music', 'edm, electronic pop'],
          ['games', 'minecraft (runs servers too)']
        ]);
      }
    },
    history: { desc: 'previous commands', run: function () { hist.forEach(function (h, i) { line(String(i + 1).padStart(3, ' ') + '  ' + h); }); } },
    date: { desc: 'print the date', run: function () { line(new Date().toString()); } },
    echo: { desc: 'print text', run: function (a) { line(a.join(' ')); } },
    clear: { desc: 'clear the screen', run: function () { out.innerHTML = ''; } },
    sudo: { hidden: true, desc: '', run: function () { line('parth is not in the sudoers file. this incident will be reported.', 'err'); } },
    rm: { hidden: true, desc: '', run: function () { line('rm: permission denied. nice try.', 'err'); } },
    exit: { desc: 'close the shell', run: function () { close(); } }
  };
  var ALIASES = { '?': 'help', 'h': 'help', 'q': 'exit', 'quit': 'exit', 'email': 'mail', 'skills': 'stack', 'advent': 'aoc', 'about': 'whoami', 'cls': 'clear', 'dir': 'ls', 'linkedin.com': 'linkedin' };

  function exec(raw) {
    var text = raw.trim();
    var echo = document.createElement('p');
    echo.className = 'ln echo';
    echo.textContent = 'parth@portfolio:~$ ' + text;
    out.appendChild(echo);
    if (!text) return;
    hist.push(text); hist = hist.slice(-50); hi = hist.length;
    sessionStorage.setItem('shell-hist', JSON.stringify(hist));
    var parts = text.split(/\s+/);
    var name = parts[0].toLowerCase();
    name = ALIASES[name] || name;
    var cmd = CMDS[name];
    if (!cmd) {
      line(parts[0] + ': command not found. try help', 'err');
    } else {
      try { cmd.run(parts.slice(1)); } catch (e) { line(name + ': something broke', 'err'); }
    }
    out.scrollTop = out.scrollHeight;
  }

  function complete() {
    var v = input.value;
    var parts = v.split(/\s+/);
    var pool, word;
    if (parts.length <= 1) {
      word = parts[0] || '';
      pool = Object.keys(CMDS).filter(function (k) { return !CMDS[k].hidden; });
    } else {
      var c = CMDS[ALIASES[parts[0]] || parts[0]];
      if (!c || !c.args) return;
      word = parts[parts.length - 1];
      pool = c.args();
    }
    var hits = pool.filter(function (k) { return k.indexOf(word) === 0; });
    if (hits.length === 1) {
      parts[parts.length - 1] = hits[0];
      input.value = parts.join(' ') + (parts.length === 1 ? ' ' : '');
    } else if (hits.length > 1) {
      line(hits.join('   '), 'echo');
      var pre = hits.reduce(function (a, b) { var i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(0, i); });
      parts[parts.length - 1] = pre;
      input.value = parts.join(' ');
      out.scrollTop = out.scrollHeight;
    }
  }

  // ---------- open / close ----------
  function open() {
    if (!shell.hidden) { input.focus(); return; }
    opener = document.activeElement;
    shell.hidden = false;
    document.body.style.overflow = 'hidden';
    if (!out.childNodes.length) {
      line('welcome. this shell reads the same content as the page.', 'echo');
      line('type help to see what it can do.', 'echo');
    }
    input.focus();
  }
  function close() {
    if (shell.hidden) return;
    shell.hidden = true;
    document.body.style.overflow = '';
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  document.addEventListener('DOMContentLoaded', function () {
    shell = document.getElementById('shell');
    out = document.getElementById('shell-out');
    input = document.getElementById('shell-input');
    form = document.getElementById('shell-form');

    document.getElementById('shell-btn').addEventListener('click', open);
    document.getElementById('shell-x').addEventListener('click', close);
    shell.addEventListener('mousedown', function (e) { if (e.target === shell) close(); });
    shell.querySelector('.shell-win').addEventListener('click', function (e) {
      if (!e.target.closest('a, button') && !window.getSelection().toString()) input.focus();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value;
      input.value = '';
      exec(v);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { e.preventDefault(); complete(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) { hi--; input.value = hist[hi]; } }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length) { hi++; input.value = hist[hi] || ''; } }
      else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
    });

    // Keep focus inside the dialog.
    shell.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab' || e.target === input) return;
      var f = shell.querySelectorAll('a, button, input');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (shell.hidden) open(); else close();
      } else if (e.key === '/' && !typing && shell.hidden && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        open();
      }
    });
  });
})();
