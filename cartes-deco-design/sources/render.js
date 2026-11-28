const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'meta.json')));
  const png = path.join(__dirname, 'png'); fs.mkdirSync(png, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ deviceScaleFactor: 2 });   // 1700x1100 ≈ 510 dpi pour 85x55 mm
  const p = await ctx.newPage();
  for (const m of meta) for (const s of ['recto', 'verso']) {
    const n = String(m.n).padStart(2, '0');
    await p.goto('file://' + path.join(__dirname, 'out', `m${n}_${s}.html`));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.locator('#card').screenshot({ path: path.join(png, `modele${n}_${s}.png`) });
  }
  await b.close();
  console.log('rendered');
})();
