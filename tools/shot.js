const { chromium } = require('playwright');
(async () => {
  const [url, out, w = '1440', h = '900', full = '1'] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(+(process.env.WAIT || 1500));
  await p.screenshot({ path: out, fullPage: full === '1' });
  if (process.env.STYLES) {
    const s = await p.evaluate(() => {
      const g = el => el && getComputedStyle(el);
      const body = g(document.body), h = document.querySelector('h1,h2');
      const fonts = new Set([...document.querySelectorAll('*')].slice(0,400).map(e => getComputedStyle(e).fontFamily));
      const colors = {};
      [...document.querySelectorAll('*')].slice(0,800).forEach(e => { const c = getComputedStyle(e); colors[c.color]=(colors[c.color]||0)+1; colors['bg '+c.backgroundColor]=(colors['bg '+c.backgroundColor]||0)+1; });
      return { bodyBg: body.backgroundColor, bodyColor: body.color, fonts: [...fonts], fontSize: body.fontSize, colors: Object.entries(colors).sort((a,b)=>b[1]-a[1]).slice(0,20) };
    });
    console.log(JSON.stringify(s, null, 1));
  }
  if (errs.length) console.log('ERRORS:', errs.join('\n'));
  await b.close();
})();
