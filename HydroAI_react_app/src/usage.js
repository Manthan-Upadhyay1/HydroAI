// CPCB "designated best use" classes A to E, judged from the four measurements Droppy knows.
// Source: https://cpcb.nic.in/water-quality-criteria/
// CPCB's coliform limit is for TOTAL coliform. Droppy has FECAL coliform (a subset), so passing here is a best case.
// Class D also needs free ammonia, class E needs EC, SAR and boron. Those are not measured, so they are listed as unchecked.
import { fmt } from './params.js';

export const USES = [
  { id: 'A', name: 'Drinking source, disinfection only', official: 'Drinking water source without conventional treatment but after disinfection', crit: { DO: [6, Infinity], pH: [6.5, 8.5], BOD: [0, 2], FC: [0, 50] }, unchecked: ['metals, pesticides and total coliform'] },
  { id: 'B', name: 'Bathing and swimming', official: 'Outdoor bathing (organised)', crit: { DO: [5, Infinity], pH: [6.5, 8.5], BOD: [0, 3], FC: [0, 500] }, unchecked: ['total coliform'] },
  { id: 'C', name: 'Drinking source, full treatment', official: 'Drinking water source after conventional treatment and disinfection', crit: { DO: [4, Infinity], pH: [6, 9], BOD: [0, 3], FC: [0, 5000] }, unchecked: ['metals, pesticides and total coliform'] },
  { id: 'D', name: 'Fish and wildlife', official: 'Propagation of wildlife and fisheries', crit: { DO: [4, Infinity], pH: [6.5, 8.5] }, unchecked: ['free ammonia'] },
  { id: 'E', name: 'Farming and industry cooling', official: 'Irrigation, industrial cooling, controlled waste disposal', crit: { pH: [6, 8.5] }, unchecked: ['conductivity, sodium absorption ratio and boron'] },
];

const LABEL = { DO: 'Oxygen', pH: 'pH', BOD: 'Waste (BOD)', FC: 'Germs' };
function why(k, v, [lo, hi]) {
  const val = `${fmt(v, k)}`;
  if (k === 'DO') return `${LABEL[k]} is ${val}, needs ${lo} or more`;
  if (k === 'pH') return `pH is ${val}, needs ${lo} to ${hi}`;
  return `${LABEL[k]} is ${val}, needs ${fmt(hi, k)} or less`;
}

// status: 'pass' | 'fail' | 'needs' (cannot tell without a bacteria result)
export function evalUse(use, vals) {
  const fails = [];
  let needs = false;
  for (const [k, range] of Object.entries(use.crit)) {
    const v = vals[k];
    if (v == null || Number.isNaN(v)) { needs = true; continue; }
    if (v < range[0] || v > range[1]) fails.push(why(k, v, range));
  }
  return { ...use, status: fails.length ? 'fail' : needs ? 'needs' : 'pass', fails };
}

export const DRINKING = {
  disinfect: { level: 'disinfect', short: 'Drinking source after disinfection', batch: 'disinfect only', title: 'Drinking source: disinfect first', text: 'On these numbers the water meets CPCB Class A. It could become drinking water after disinfection (boiling, chlorine or UV), and only if other tests such as metals, pesticides and total coliform are also fine. Never drink straight from a river or lake.' },
  treat: { level: 'treat', short: 'Needs full treatment before drinking', batch: 'needs full treatment', title: 'Not drinkable as it is. Needs full treatment', text: 'The water meets CPCB Class C, so a proper treatment plant (settling, filtering, disinfection) could make it drinkable. Do not drink it as it is.' },
  unknown: { level: 'unknown', short: 'Drinking: add a bacteria test', batch: 'needs bacteria test', title: 'Add a bacteria test to know', text: 'Oxygen, pH and waste look fine for a drinking source. The germ count decides, so add a bacteria result to find out.' },
  no: { level: 'no', short: 'Not suitable for drinking', batch: 'not suitable', title: 'Not suitable for drinking', text: 'The water does not meet CPCB’s criteria for a drinking-water source, even with treatment.' },
};

export function assessUse(vals) {
  const uses = USES.map((u) => evalUse(u, vals));
  const st = Object.fromEntries(uses.map((u) => [u.id, u.status]));
  const best = (uses.find((u) => u.status === 'pass') || {}).id || 'below';
  // the highest class that is still possible once a bacteria result is added
  const ceiling = (uses.find((u) => u.status === 'pass' || u.status === 'needs') || {}).id || 'below';
  let level;
  if (st.A === 'pass') level = 'disinfect';
  else if (st.B === 'pass' || st.C === 'pass') level = 'treat';
  else if (st.A === 'needs' || st.B === 'needs' || st.C === 'needs') level = 'unknown';
  else level = 'no';
  return { uses, best, ceiling, drinking: DRINKING[level], level };
}

export const NOT_TESTED = 'metals, pesticides, nitrate, fluoride, arsenic, turbidity and temperature';
