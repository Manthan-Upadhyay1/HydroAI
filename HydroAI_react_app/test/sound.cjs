const { chromium } = require('playwright');
const mock = () => {
  window.__au = { created: 0, osc: [], peaks: [], resumed: 0 };
  const param = (name) => ({ value: 0, setValueAtTime(v) { this.value = v; if (name === 'gain') window.__au.peaks.push(v); }, linearRampToValueAtTime(v) { if (name === 'gain') window.__au.peaks.push(v); }, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect(n) { return n; }, start() {}, stop() {} });
  window.AudioContext = function () {
    window.__au.created++; this.state = 'running'; this.currentTime = 0; this.destination = {};
    this.resume = () => { window.__au.resumed++; return Promise.resolve(); };
    this.createGain = () => ({ ...node(), gain: param('gain') });
    this.createDynamicsCompressor = () => node();
    this.createBiquadFilter = () => ({ ...node(), frequency: param('f') });
    this.createOscillator = () => { const o = { ...node(), frequency: param('freq'), type: 'sine' }; o.start = () => window.__au.osc.push(o.type); return o; };
  };
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ok = (c, m) => { if (!c) errs.push('FAIL: ' + m); else console.log('ok:', m); };
  const url = 'file://' + process.cwd() + '/dist/index.html';
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  await p.addInitScript(mock);
  await p.goto(url); await p.waitForTimeout(900); await p.keyboard.press('Escape');
  const n = () => p.evaluate(() => window.__au.osc.length);
  ok(await n() === 0, 'silent on first load (no audio created: ' + (await p.evaluate(() => window.__au.created)) + ')');
  await p.click('text=City drain'); await p.waitForTimeout(400);
  const sick = await n(); ok(sick >= 2, 'mood change to sick plays sound (' + sick + ' notes)');
  await p.waitForTimeout(300); await p.click('text=Mountain stream'); await p.waitForTimeout(400);
  const happy = (await n()) - sick; ok(happy >= 8, 'happy sound has arpeggio + bubble pops (' + happy + ' notes)');
  await p.waitForTimeout(300); const before = await n(); await p.click('text=Village pond'); await p.waitForTimeout(300);
  ok((await n()) > before, 'unsure/worried sound plays for another mood');
  const peak = await p.evaluate(() => Math.max(...window.__au.peaks)); ok(peak <= 0.4, 'note volume capped (peak ' + peak + ')');
  // same class again -> no sound
  await p.waitForTimeout(300); const b2 = await n(); await p.fill('#num-DO', '4.9'); await p.waitForTimeout(300);
  ok((await n()) === b2, 'no sound when the mood does not change');
  // mute
  await p.click('.sound-btn'); ok((await p.getAttribute('.sound-btn', 'aria-pressed')) === 'false', 'mute toggle flips aria-pressed');
  await p.waitForTimeout(300); const b3 = await n(); await p.click('text=City drain'); await p.waitForTimeout(300);
  ok((await n()) === b3, 'muted: mood change is silent');
  await p.reload(); await p.waitForTimeout(700); await p.keyboard.press('Escape'); await p.click('text=City drain'); await p.click('text=Mountain stream'); await p.waitForTimeout(300);
  ok((await n()) === 0, 'mute choice is remembered after reload');
  await p.click('.sound-btn'); ok((await n()) === 1, 'turning sound back on plays a confirming blip');
  await p.screenshot({ path: 'shots2/sound-desktop.png', clip: { x: 0, y: 0, width: 1280, height: 90 } });
  await ctx.close();
  const m = await b.newContext({ viewport: { width: 390, height: 844 } }); const q = await m.newPage(); await q.addInitScript(mock);
  await q.goto(url); await q.waitForTimeout(700); await q.keyboard.press('Escape'); await q.waitForTimeout(200);
  await q.screenshot({ path: 'shots2/sound-mobile.png', clip: { x: 0, y: 0, width: 390, height: 150 } });
  ok((await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'mobile header has no overflow');
  await b.close(); console.log(errs.length ? 'ISSUES:\n' + errs.join('\n') : 'ALL SOUND TESTS OK');
})();
