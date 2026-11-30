const { chromium } = require('playwright');
(async () => {
  const url = 'file://' + process.cwd() + '/dist/index.html';
  const b = await chromium.launch();
  const errs = [];
  const mk = async (w, h, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, ...opts });
    const p = await ctx.newPage();
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
    return { ctx, p };
  };
  const ok = (c, msg) => { if (!c) errs.push('FAIL: ' + msg); else console.log('ok:', msg); };

  // --- tour (fresh profile auto-opens) ---
  let { ctx, p } = await mk(1280, 900);
  await p.goto(url); await p.waitForTimeout(1200);
  ok(await p.locator('.tour').count() === 1, 'tour opens on first visit');
  await p.screenshot({ path: 'shots2/tour-1.png' });
  await p.click('.tour >> text=Next'); await p.waitForTimeout(900);
  ok(await p.locator('#param-DO.tour-hl').count() === 1, 'tour highlights oxygen card');
  await p.screenshot({ path: 'shots2/tour-2.png' });
  for (let i = 0; i < 5; i++) { await p.click('.tour >> text=/Next|Got it/'); await p.waitForTimeout(300); }
  ok(await p.locator('.tour').count() === 0, 'tour closes after last step');
  await p.reload(); await p.waitForTimeout(1200);
  ok(await p.locator('.tour').count() === 0, 'tour does not reopen after being seen');
  await p.click('text=Take the tour'); await p.waitForTimeout(300);
  ok(await p.locator('.tour').count() === 1, 'tour can be replayed');
  await p.keyboard.press('Escape');
  ok(await p.locator('.tour').count() === 0, 'Escape closes tour');

  // --- live Droppy: face mood follows slider, excited while dragging ---
  await p.click('text=City drain'); await p.waitForTimeout(400);
  const faces = await p.locator('.param-face').count();
  ok(faces === 4, 'each card has a face (' + faces + ')');
  const box = await p.locator('#rng-DO').boundingBox();
  await p.mouse.move(box.x + 20, box.y + box.height / 2); await p.mouse.down();
  await p.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 5 });
  await p.waitForTimeout(200);
  ok(await p.locator('.droppy.excited').count() === 1, 'result Droppy excited while dragging');
  ok(await p.locator('.param.is-dragging').count() === 1, 'dragged card flagged');
  await p.screenshot({ path: 'shots2/dragging.png' });
  await p.mouse.up(); await p.waitForTimeout(200);
  ok(await p.locator('.droppy.excited').count() === 0, 'excited stops on release');

  // --- confetti on moving into healthy group ---
  await p.click('text=City drain'); await p.waitForTimeout(300);
  ok(await p.locator('.confetti i').count() === 0, 'no confetti while unhealthy');
  await p.click('text=Mountain stream'); await p.waitForTimeout(500);
  const nconf = await p.locator('.result .result-mascot .confetti i').count();
  ok(nconf >= 20, 'confetti bubbles fire for healthy result (' + nconf + ')');
  await p.screenshot({ path: 'shots2/confetti.png' });

  // --- best use ---
  await p.click('text=Mountain stream'); await p.waitForTimeout(300);
  ok((await p.locator('.drink').textContent()).includes('disinfect first'), 'mountain stream: disinfect-first verdict');
  ok(await p.locator('.use.pass').count() === 5, 'mountain stream meets all five uses');
  await p.click('text=City drain'); await p.waitForTimeout(300);
  ok((await p.locator('.drink').textContent()).includes('Not suitable'), 'city drain: not suitable for drinking');
  ok(await p.locator('.use.fail').count() === 4, 'city drain fails four uses');
  await p.click('text=Village pond'); await p.click('label[for=fc-toggle]'); await p.waitForTimeout(300);
  ok(await p.locator('.use.needs').count() >= 1 || (await p.locator('.drink').textContent()).includes('Not suitable'), 'no-bacteria pond handled');
  await p.click('text=Mountain stream'); await p.click('label[for=fc-toggle]'); await p.waitForTimeout(300);
  ok((await p.locator('.drink').textContent()).includes('bacteria test'), 'no bacteria result: asks for a bacteria test');
  ok(await p.locator('.use.needs').count() === 3, 'A, B, C marked needs-a-test');
  await p.screenshot({ path: 'shots2/bestuse-nofc.png', fullPage: true });
  await p.click('label[for=fc-toggle]'); await p.waitForTimeout(200);
  await p.click('text=Acidic spill'); await p.waitForTimeout(300);
  await p.locator('.usecard').scrollIntoViewIfNeeded();
  await p.screenshot({ path: 'shots2/bestuse-acid.png' });

  // --- what-if ---
  await p.click('text=City drain'); await p.waitForTimeout(500);
  const now = Number(await p.locator('.wi-side .wi-n').first().textContent());
  await p.click('.wi-actions >> text=Set to healthy limit'); await p.waitForTimeout(300);
  const alt = Number(await p.locator('.wi-side .wi-n').nth(1).textContent());
  ok(alt < now, `what-if healthy limit lowers score (${now} -> ${alt})`);
  ok(await p.locator('.wins li').count() >= 3, 'quick wins listed');
  await p.locator('.whatif').scrollIntoViewIfNeeded();
  await p.screenshot({ path: 'shots2/whatif.png', fullPage: false });

  // --- share card download ---
  await p.click('text=Mountain stream'); await p.waitForTimeout(300);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Save result card')]);
  await dl.saveAs('shots2/card-mountain.png'); ok(/hydroai-result-\d+\.png/.test(dl.suggestedFilename()), 'card downloads: ' + dl.suggestedFilename());
  await p.click('text=City drain'); await p.waitForTimeout(300);
  const [d2] = await Promise.all([p.waitForEvent('download'), p.click('text=Save result card')]);
  await d2.saveAs('shots2/card-drain.png');
  await p.click('label[for=fc-toggle]'); await p.waitForTimeout(300);
  const [d3] = await Promise.all([p.waitForEvent('download'), p.click('text=Save result card')]);
  await d3.saveAs('shots2/card-nofc.png');

  // --- batch ---
  await p.goto(url + '#india'); await p.waitForTimeout(400);
  ok(await p.locator('.uses-bars li').count() === 6, 'India page shows best-use mix');
  await p.click('text=Drinkable after treatment'); await p.waitForTimeout(300);
  await p.screenshot({ path: 'shots2/india-use.png', fullPage: true });
  await p.goto(url + '#batch'); await p.reload(); await p.waitForTimeout(500);
  await p.click('text=Download a sample file').catch(() => {});
  require('fs').writeFileSync('shots2/messy.csv', 'Site;Dissolved Oxygen (mg/L);pH;BOD (mg/L);Fecal Coliform (MPN/100ml);Total Coliform\r\nA;6,5;7,2;2;<500;900\r\nB;3.1;6.9;8;12000;40000\r\nC;;7;2;100;5\r\nD;8;7.5;1;;\r\n');
  await p.setInputFiles('#csv-file', 'shots2/messy.csv'); await p.waitForTimeout(500);
  ok(await p.locator('.tbl tbody tr').count() === 4, 'batch preview shows 4 rows');
  ok(await p.locator('.tbl tr.failed').count() === 1, 'one failed row (missing DO)');
  ok(await p.locator('select').first().inputValue() === '1', 'oxygen column auto-detected');
  await p.screenshot({ path: 'shots2/batch-desktop.png', fullPage: true });
  const [bd] = await Promise.all([p.waitForEvent('download'), p.click('text=Download scored CSV')]);
  await bd.saveAs('shots2/messy_out.csv');
  console.log(require('fs').readFileSync('shots2/messy_out.csv', 'utf8'));
  await p.reload(); await p.waitForTimeout(500);
  await p.setInputFiles('#csv-file', { name: 'x.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('x') }); await p.waitForTimeout(300);
  ok(await p.locator('.err').count() === 1, 'xlsx gives a friendly message');
  await ctx.close();

  // --- mobile ---
  ({ ctx, p } = await mk(390, 844, { reducedMotion: 'reduce' }));
  await p.goto(url); await p.waitForTimeout(1200);
  await p.screenshot({ path: 'shots2/m-tour.png' });
  await p.click('.tour >> text=Next'); await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots2/m-tour-2.png' });
  await p.keyboard.press('Escape');
  let ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(ov <= 0, 'mobile check page no overflow ' + ov);
  await p.screenshot({ path: 'shots2/m-check.png', fullPage: true });
  await p.goto(url + '#batch'); await p.waitForTimeout(500);
  await p.setInputFiles('#csv-file', 'shots2/messy.csv'); await p.waitForTimeout(500);
  ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(ov <= 0, 'mobile batch page no overflow ' + ov);
  await p.screenshot({ path: 'shots2/m-batch.png', fullPage: true });
  const tabsOv = await p.evaluate(() => { const t = document.querySelector('.tabs'); return t.scrollWidth - t.clientWidth; });
  console.log('tabs overflow px (scrollable):', tabsOv);
  await ctx.close();
  await b.close();
  console.log(errs.length ? 'ISSUES:\n' + errs.join('\n') : 'ALL OK, no console errors');
})();
