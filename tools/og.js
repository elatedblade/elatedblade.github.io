// Renders the social preview (assets/og.png, 1200x630) and favicon PNGs with Playwright.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ascii = html.match(/<pre class="ascii" aria-hidden="true">([\s\S]*?)<\/pre>/)[1];
  // Embedded as a data URL: setContent pages cannot load file:// fonts.
  const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'assets/fonts/geist-mono-latin-wght-normal.woff2')).toString('base64');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: G; src: url(${font}) format('woff2'); font-weight: 100 900; }
    * { box-sizing: border-box; margin: 0; }
    body { width: 1200px; height: 630px; background: #0c0d0e; font-family: G, monospace; color: #d5d6d1; padding: 44px; }
    .win { height: 100%; border: 1px solid #25282b; background: #0f1112; display: flex; flex-direction: column; }
    .bar { height: 44px; border-bottom: 1px solid #25282b; display: flex; align-items: center; padding: 0 22px; color: #7a7e7c; font-size: 18px; }
    .bar b { color: #7fdcb1; font-weight: 500; }
    .in { flex: 1; display: grid; grid-template-columns: 1fr 380px; gap: 24px; padding: 40px 44px 36px; align-items: center; }
    .cmd { color: #a2a59f; font-size: 22px; } .cmd i { color: #7fdcb1; font-style: normal; }
    h1 { font-size: 76px; font-weight: 600; letter-spacing: -0.03em; line-height: 1.05; margin: 14px 0 18px; }
    .lede { font-size: 26px; line-height: 1.45; color: #d5d6d1; max-width: 30ch; }
    .ls { margin-top: 34px; font-size: 19px; color: #a2a59f; line-height: 1.6; }
    .ls span { color: #d5d6d1; margin-right: 18px; }
    .cur { display: inline-block; width: 12px; height: 22px; background: #7fdcb1; vertical-align: -3px; margin-left: 6px; }
    pre { font-family: G, monospace; font-size: 7.4px; line-height: 1.02; color: #7fdcb1; opacity: .85; justify-self: end; }
  </style></head><body><div class="win">
    <div class="bar"><b>parth</b>@portfolio:~</div>
    <div class="in"><div>
      <p class="cmd"><i>$</i> whoami</p>
      <h1>parth sharma</h1>
      <p class="lede">python backends and practical machine learning.</p>
      <p class="ls"><i style="color:#7fdcb1;font-style:normal">$</i> ls ~/projects<br><span>hammer-the-founder/</span><span>fastapi-blog/</span><br><span>kidney-stone-detection/</span><span>aoc/</span><span class="cur"></span></p>
    </div><pre>${ascii}</pre></div>
  </div></body></html>`);
  await p.evaluate(async () => { await document.fonts.load('600 76px G'); await document.fonts.load('400 22px G'); await document.fonts.ready; });
  await p.screenshot({ path: path.join(root, 'assets/og.png') });
  // favicons from the SVG
  const svg = fs.readFileSync(path.join(root, 'assets/favicon.svg'), 'utf8');
  for (const s of [32, 180]) {
    const q = await b.newPage({ viewport: { width: s, height: s } });
    await q.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${s}" height="${s}" `)}</body>`);
    await q.screenshot({ path: path.join(root, s === 180 ? 'assets/apple-touch-icon.png' : 'assets/favicon-32.png') });
  }
  await b.close(); console.log('og.png + favicons written');
})();
