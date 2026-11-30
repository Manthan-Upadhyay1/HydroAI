// Verifies the JavaScript ANN + WQI formula against predictions exported from Python.
import { readFileSync } from 'node:fs';
import { createEngine } from '../src/engine.js';

const model = JSON.parse(readFileSync(new URL('../src/hydroai_model.json', import.meta.url)));
const eng = createEngine(model);
let worstW = 0, worstP = 0, bad = 0;
for (const t of model.tests) {
  const { do: DO, ph, bod, fc } = t.in;
  const a = eng.predict({ DO, pH: ph, BOD: bod, FC: fc });
  const b = eng.predict({ DO, pH: ph, BOD: bod, FC: null });
  const dFormula = Math.abs(a.formula - t.formula);
  const dFull = Math.abs(a.ann - t.full_wqi);
  const dEst = Math.abs(b.ann - t.est_wqi);
  const dProb = Math.max(...a.probs.map((p, i) => Math.abs(p - t.full_probs[model.classes[i]])), ...b.probs.map((p, i) => Math.abs(p - t.est_probs[model.classes[i]])));
  worstW = Math.max(worstW, dFormula, dFull, dEst); worstP = Math.max(worstP, dProb);
  if (dFormula > 1e-6 || dFull > 0.05 || dEst > 0.05 || dProb > 0.001) { bad++; console.log('MISMATCH', t.in, { dFormula, dFull, dEst, dProb }); }
}
console.log(`checked ${model.tests.length} samples | worst WQI diff ${worstW.toExponential(2)} | worst prob diff ${worstP.toExponential(2)}`);
// validation behaves like the Python predictor
const v = eng.predict({ DO: 7, pH: 78.2, BOD: 2, FC: 100 });
if (v.ok) { console.log('FAIL: pH 78.2 should be rejected'); bad++; } else console.log('invalid pH rejected:', v.errors[0].msg);
process.exit(bad ? 1 : 0);
