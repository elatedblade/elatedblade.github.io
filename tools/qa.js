const { chromium } = require('playwright');
const U = process.env.URL || 'http://localhost:4173/';
const OUT = process.env.OUT || 'tools/shots'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const errs = [];
  async function page(opts) {
    const ctx = await b.newContext(opts);
    const p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    p.on('pageerror', e => errs.push(String(e)));
    return p;
  }
  // 1. desktop dark, natural motion: scroll through then full shot
  let p = await page({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1600);
  await p.screenshot({ path: OUT + '/d-top.png' });
  for (let y = 0; y < 6000; y += 500) { await p.mouse.wheel(0, 500); await p.waitForTimeout(250); }
  await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '/d-full.png', fullPage: true });
  // aoc viewer
  await p.click('.day.solved >> nth=1'); await p.waitForTimeout(1200);
  await (await p.$('#aoc')).screenshot({ path: OUT + '/d-aoc.png' });
  // shell
  await p.keyboard.press('Escape');
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.keyboard.press('/');
  for (const c of ['help', 'projects', 'aoc', 'neofetch', 'foo']) { await p.keyboard.type(c); await p.keyboard.press('Enter'); await p.waitForTimeout(150); }
  await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + '/d-shell.png' });
  // tab complete check
  await p.keyboard.type('open fast'); await p.keyboard.press('Tab');
  console.log('tab ->', await p.inputValue('#shell-input'));
  await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  console.log('shell hidden after open:', await p.$eval('#shell', e => e.hidden), 'fastapi open:', await p.$eval('#projects details.proj:nth-of-type(2)', e => e.open));
  // 2. light
  p = await page({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
  await p.goto(U, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '/l-full.png', fullPage: true });
  // 3. mobile
  p = await page({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark', reducedMotion: 'reduce', isMobile: true, hasTouch: true });
  await p.goto(U, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '/m-top.png' });
  await p.screenshot({ path: OUT + '/m-full.png', fullPage: true });
  const ow = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  console.log('mobile scrollWidth/innerWidth', ow);
  console.log('ERRORS:', errs);
  await b.close();
})();
