// Cross-checks the JavaScript best-use classifier against the Python reference (use/best_use.py) on 600 vectors.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { assessUse } from '../src/usage.js';
const fx = JSON.parse(readFileSync(new URL('./usage_fixtures.json', import.meta.url)));
let bad = 0;
for (const r of fx) {
  const a = assessUse({ DO: r.DO, pH: r.pH, BOD: r.BOD, FC: r.FC });
  const best = a.best === 'below' ? 'below E' : a.best;
  const st = Object.fromEntries(a.uses.map((u) => [u.id, u.status]));
  if (best !== r.best || a.level !== r.drink || JSON.stringify(st) !== JSON.stringify(r.st)) { bad++; if (bad < 5) console.log('MISMATCH', r, best, a.level, st); }
}
assert.equal(bad, 0);
// hand-checked cases
const t = (v) => assessUse(v);
assert.equal(t({ DO: 9.2, pH: 7.6, BOD: 1, FC: 20 }).best, 'A');
assert.equal(t({ DO: 9.2, pH: 7.6, BOD: 1, FC: 20 }).level, 'disinfect');
assert.equal(t({ DO: 5, pH: 7.6, BOD: 3, FC: 500 }).best, 'B');   // limits are inclusive
assert.equal(t({ DO: 4.8, pH: 7.9, BOD: 4.5, FC: 3500 }).best, 'D');
assert.equal(t({ DO: 1.5, pH: 7.1, BOD: 55, FC: 400000 }).best, 'E');
assert.equal(t({ DO: 6, pH: 4.2, BOD: 3, FC: 120 }).best, 'below');
assert.equal(t({ DO: 7, pH: 7.5, BOD: 1, FC: null }).level, 'unknown');
assert.equal(t({ DO: 7, pH: 7.5, BOD: 1, FC: null }).ceiling, 'A');
assert.equal(t({ DO: 2, pH: 7.5, BOD: 1, FC: null }).level, 'no');
console.log(`usage tests passed (${fx.length} Python fixtures agree)`);
