// QA for the interactive ASCII portrait: captures frames while the pointer moves across it.
const { chromium } = require('playwright');
const U = process.env.URL || 'http://localhost:4173/';
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const scheme of ['dark', 'light']) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: scheme, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(U, { waitUntil: 'networkidle' }); await p.waitForTimeout(1800);
    const live = await p.$eval('.ascii', e => e.classList.contains('ascii-live'));
    const box = await (await p.$('.ascii')).boundingBox();
    const clip = { x: box.x - 40, y: box.y - 40, width: box.width + 80, height: box.height + 80 };
    await p.screenshot({ path: `tools/shots/ascii-${scheme}-0.png`, clip });
    await p.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.3); await p.waitForTimeout(300);
    await p.screenshot({ path: `tools/shots/ascii-${scheme}-1.png`, clip });
    await p.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.75, { steps: 6 }); await p.waitForTimeout(40);
    await p.screenshot({ path: `tools/shots/ascii-${scheme}-2.png`, clip });
    await p.mouse.move(10, 10); await p.waitForTimeout(1500);
    await p.screenshot({ path: `tools/shots/ascii-${scheme}-3.png`, clip });
    console.log(scheme, 'canvas live:', live, 'box', Math.round(box.width) + 'x' + Math.round(box.height));
  }
  console.log('ERRORS:', errs); await b.close();
})();
