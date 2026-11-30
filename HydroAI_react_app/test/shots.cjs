const { chromium } = require('playwright');(async()=>{
const url = 'file://' + process.cwd() + '/dist/index.html';
const b = await chromium.launch();
const errs = [];
async function shot(name, { w, h, dark, hash, act }) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light', deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errs.push(name + ': ' + m.text()); });
  p.on('pageerror', (e) => errs.push(name + ' PAGEERROR: ' + e.message));
  await p.goto(url + (hash || ''));
  await p.waitForTimeout(500);
  if (act) await act(p);
  await p.waitForTimeout(1200);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (ov > 0) errs.push(`${name}: horizontal overflow ${ov}px`);
  await p.screenshot({ path: `shots/${name}.png`, fullPage: true });
  await ctx.close();
}
await shot('check-desktop', { w: 1280, h: 900 });
await shot('check-desktop-dark', { w: 1280, h: 900, dark: true });
await shot('check-mobile', { w: 390, h: 844 });
await shot('check-mobile-dark', { w: 390, h: 844, dark: true });
await shot('drain-desktop', { w: 1280, h: 900, act: async (p) => { await p.click('text=City drain'); } });
await shot('nofc-desktop', { w: 1280, h: 900, act: async (p) => { await p.click('label[for=fc-toggle]'); } });
await shot('bad-input', { w: 1280, h: 900, act: async (p) => { await p.fill('#num-pH', '78'); } });
for (const h of ['#learn', '#india', '#about']) await shot(h.slice(1) + '-desktop', { w: 1280, h: 900, hash: h });
await shot('india-mobile', { w: 390, h: 844, hash: '#india' });
await shot('about-mobile', { w: 390, h: 844, hash: '#about' });
await b.close();
console.log(errs.length ? 'ISSUES:\n' + errs.join('\n') : 'no console errors, no overflow');
})();
