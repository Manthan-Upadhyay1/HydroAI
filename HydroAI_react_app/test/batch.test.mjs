// Unit test for batch upload logic: parsing, column detection, scoring, export.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createEngine } from '../src/engine.js';
import { parseCSV, detectColumns, parseValue, scoreAll, summarize, buildOutputCSV, sampleCSV } from '../src/batch.js';

const model = JSON.parse(readFileSync(new URL('../src/hydroai_model.json', import.meta.url)));
const eng = createEngine(model);

// parsing
const p = parseCSV('﻿Name;DO;pH\r\n"A;1";6,5;7,1\r\n\r\nB;5;8\r\n');
assert.equal(p.delim, ';'); assert.deepEqual(p.header, ['Name', 'DO', 'pH']);
assert.equal(p.rows.length, 2); assert.equal(p.rows[0][0], 'A;1');
assert.equal(parseCSV('a,b\n"x ""q"" y",2\n').rows[0][0], 'x "q" y');
assert.equal(parseCSV('a,b\n1').rows[0].length, 2); // short rows are padded

// detection
const d = detectColumns(['Station Code', 'Dissolved Oxygen (mg/L)', 'pH', 'BOD (mg/L)', 'Fecal Coliform (MPN/100ml)', 'Total Coliform']);
assert.deepEqual(d, { DO: 1, pH: 2, BOD: 3, FC: 4 });
assert.deepEqual(detectColumns(['do', 'ph', 'bod', 'fc']), { DO: 0, pH: 1, BOD: 2, FC: 3 });
assert.equal(detectColumns(['do', 'ph', 'bod', 'Total Coliform']).FC, -1);
assert.equal(detectColumns(['Station', 'Temp']).DO, -1);

// values
assert.deepEqual(parseValue('<2'), { value: 2, censored: '<' });
assert.equal(parseValue('1,600').value, 1600);
assert.equal(parseValue('6,5').value, 6.5);
assert.equal(parseValue('BDL').value, null);
assert.equal(parseValue('').value, null);

// scoring matches the engine and the sample file behaves as described
const s = parseCSV(sampleCSV());
const map = detectColumns(s.header);
assert.deepEqual(map, { DO: 1, pH: 2, BOD: 3, FC: 4 });
const res = scoreAll(eng, s.rows, map);
const sum = summarize(res);
console.log(sum, res.map((r) => (r.ok ? `${r.score} ${r.official} ${r.type}` : 'ERR ' + r.error)));
const direct = eng.predict({ DO: 9.2, pH: 7.6, BOD: 1.0, FC: 20 });
assert.equal(res[0].score, Math.round(direct.score * 10) / 10);
assert.equal(res[0].cls, 0); assert.equal(res[2].cls, 3);
assert.equal(res[4].type, 'estimate'); assert.ok(res[4].lo < res[4].score && res[4].hi > res[4].score - 1);
assert.equal(res[5].note.includes('used as 500'), true);
assert.equal(res[6].ok, false); assert.match(res[6].error, /pH/);
assert.equal(sum.failed, 1);

// text such as BDL counts as missing: bacteria -> estimate, required measurement -> row not scored
const bdl = scoreAll(eng, [['x', '7', '7.5', '2', 'BDL'], ['x', 'ND', '7.5', '2', '100']], map);
assert.equal(bdl[0].ok, true); assert.equal(bdl[0].type, 'estimate'); assert.match(bdl[0].note, /treated as missing/);
assert.equal(bdl[1].ok, false); assert.match(bdl[1].error, /DO/);

// export round-trips
const csv = buildOutputCSV(s.header, s.rows, res);
const back = parseCSV(csv);
assert.equal(back.rows.length, s.rows.length);
assert.equal(back.header.at(-8), 'HydroAI_score');
assert.equal(back.rows[0].at(-8), String(res[0].score));
assert.equal(back.rows[0].at(-5), 'disinfect only');   // mountain-stream style row, class A
assert.equal(back.rows[4].at(-5), 'needs bacteria test');
assert.equal(back.rows[2].at(-6), 'E');
assert.equal(back.rows[6].at(-4), 'not scored');

// speed on 100k rows
const big = Array.from({ length: 100000 }, (_, i) => ['x', String(2 + (i % 12)), '7.2', String(1 + (i % 30)), String(10 * (i % 5000))]);
const t0 = performance.now(); scoreAll(eng, big, map); console.log('100k rows scored in', Math.round(performance.now() - t0), 'ms');
console.log('batch tests passed');
