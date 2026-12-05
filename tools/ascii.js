const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b64 = fs.readFileSync(process.argv[2] || 'tools/avatar.png').toString('base64');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 560 } });
  const res = await p.evaluate(async ({ b64 }) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const S = 400, c0 = document.createElement('canvas'); c0.width = c0.height = S;
    const x0 = c0.getContext('2d'); x0.drawImage(im, 0, 0, S, S);
    const D = x0.getImageData(0, 0, S, S).data;
    // flood fill background from the top edge, tolerant to the gradient, stopped by outlines
    const bg = new Uint8Array(S * S), q = [];
    for (let i = 0; i < S; i++) { q.push(i); bg[i] = 1; }
    const col = k => [D[k*4], D[k*4+1], D[k*4+2]];
    while (q.length) { const k = q.pop(); const x = k % S, y = (k / S) | 0; const a = col(k);
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x+dx, ny = y+dy;
        if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const n = ny*S+nx; if (bg[n]) continue;
        const bcol = col(n); const dist = Math.abs(a[0]-bcol[0]) + Math.abs(a[1]-bcol[1]) + Math.abs(a[2]-bcol[2]);
        if (dist < 14) { bg[n] = 1; q.push(n); } } }
    function conv(W, crop) {
      const [cx, cy, cw, ch] = crop; const H = Math.round(W * ch / cw * 0.5);
      let s = ''; const ramp = ' .:-=+*#%@';
      for (let y = 0; y < H; y++) { for (let i = 0; i < W; i++) {
        let sum = 0, n = 0, bgc = 0;
        const x1 = cx + Math.floor(i*cw/W), x2 = cx + Math.floor((i+1)*cw/W), y1 = cy + Math.floor(y*ch/H), y2 = cy + Math.floor((y+1)*ch/H);
        for (let yy = y1; yy < Math.max(y2, y1+1); yy++) for (let xx = x1; xx < Math.max(x2, x1+1); xx++) { const k = yy*S+xx;
          const l = (0.2126*D[k*4] + 0.7152*D[k*4+1] + 0.0722*D[k*4+2]) / 255; sum += l; n++; bgc += bg[k]; }
        const l = sum / n, bgf = bgc / n;
        let v = bgf > 0.6 ? 0 : 0.14 + Math.pow(1 - l, 1.1) * 0.86;
        s += ramp[Math.min(ramp.length-1, Math.floor(v * ramp.length))]; }
        s += '\n'; }
      return s.replace(/[ ]+\n/g, '\n');
    }
    return { full: conv(72, [0, 0, 400, 400]), head: conv(64, [90, 10, 290, 300]), headbig: conv(80, [90, 10, 290, 300]) };
  }, { b64 });
  for (const k in res) fs.writeFileSync('tools/ascii-' + k + '.txt', res[k]);
  await p.setContent('<body style="background:#0c0d0e;margin:10px;display:flex;gap:30px">' + Object.keys(res).map(k => '<pre style="color:#7fdcb1;font:6.6px/1.02 Menlo">' + res[k] + '</pre>').join('') + '</body>');
  await p.screenshot({ path: 'tools/ascii-compare.png' });
  await b.close();
})();
