// Batch scoring helpers: CSV parsing, column detection, row scoring, CSV export.
import { assessUse } from './usage.js';
// Pure functions (no DOM) so they can be unit-tested in Node.

export const BATCH_MAX_ROWS = 100000;
const CLASS_OFFICIAL = ['Good or better', 'Poor', 'Very Poor', 'Unfit'];

// ---------- CSV parsing (quotes, BOM, CRLF, comma / semicolon / tab) ----------
export function parseCSV(input) {
  let text = String(input);
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const firstLine = text.split(/\r?\n/, 1)[0];
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let q = false;
  for (const ch of firstLine) {
    if (ch === '"') q = !q;
    else if (!q && ch in counts) counts[ch]++;
  }
  const delim = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];

  const rows = [];
  let row = [], cell = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false;
      } else cell += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }

  const nonEmpty = rows.filter((r) => r.some((c) => c.trim() !== ''));
  if (!nonEmpty.length) return { header: [], rows: [], delim };
  const header = nonEmpty[0].map((h) => h.trim());
  const body = nonEmpty.slice(1).map((r) => {
    const out = r.slice(0, header.length);
    while (out.length < header.length) out.push('');
    return out;
  });
  return { header, rows: body, delim };
}

// ---------- column detection ----------
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

export function detectColumns(header) {
  const n = header.map(norm);
  const find = (test) => n.findIndex(test);
  const map = {
    DO: find((h) => h === 'do' || h.startsWith('domgl') || h.includes('dissolvedoxygen') || h === 'oxygen'),
    pH: find((h) => h === 'ph' || h.startsWith('phvalue') || h.startsWith('phunit') || h === 'phlevel'),
    BOD: find((h) => h === 'bod' || h.startsWith('bod') || h.includes('biochemicaloxygendemand') || h.includes('biologicaloxygendemand')),
    FC: find((h) => (h.includes('fecalcoliform') || h.includes('faecalcoliform') || h === 'fc' || h.startsWith('fcmpn') || h === 'fecal') && !h.includes('total')),
  };
  if (map.FC < 0) map.FC = find((h) => h.includes('coliform') && !h.includes('total'));
  return map;
}

// ---------- value parsing ----------
// "<2" and ">1600" are common in lab sheets. We use the number as written and tell the user.
export function parseValue(raw) {
  if (raw == null) return { value: null };
  let s = String(raw).trim();
  if (s === '') return { value: null };
  let censored = null;
  const m = s.match(/^([<>≤≥]=?)\s*(.+)$/);
  if (m) { censored = m[1]; s = m[2].trim(); }
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  else if (/^\d+,\d+$/.test(s)) s = s.replace(',', '.'); // decimal comma
  if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) return { value: null, bad: String(raw).trim() };
  return { value: Number(s), censored };
}

// ---------- scoring ----------
// map: { DO: colIndex, pH: ..., BOD: ..., FC: colIndex or -1 }
export function scoreRecord(engine, row, map) {
  const notes = [];
  const vals = {};
  const problems = [];
  for (const k of ['DO', 'pH', 'BOD', 'FC']) {
    if (map[k] == null || map[k] < 0) { vals[k] = null; continue; }
    const p = parseValue(row[map[k]]);
    if (p.censored) notes.push(`${k} "${p.censored}${p.value}" used as ${p.value}`);
    if (p.bad) notes.push(`${k} "${p.bad}" is not a number, treated as missing`);
    vals[k] = p.value;
  }
  if (problems.length) return { ok: false, vals, error: problems.join('; ') };
  const res = engine.predict(vals);
  if (!res.ok) return { ok: false, vals, error: res.errors.map((e) => `${e.key}: ${e.msg}`).join('; ') };
  const rounded = Math.round(res.score * 10) / 10;
  const use = assessUse(vals);
  return {
    ok: true,
    vals,
    score: rounded,
    cls: res.cls,
    official: CLASS_OFFICIAL[res.cls],
    useClass: use.best === 'below' ? 'below E' : use.best,
    drinking: use.drinking.batch,
    type: res.hasFC ? 'exact' : 'estimate',
    lo: res.range ? Math.round(res.range[0] * 10) / 10 : null,
    hi: res.range ? Math.round(res.range[1] * 10) / 10 : null,
    note: notes.join('; '),
  };
}

export function scoreAll(engine, rows, map) {
  return rows.map((r) => scoreRecord(engine, r, map));
}

export function summarize(results) {
  const byClass = [0, 0, 0, 0];
  let failed = 0, exact = 0, estimate = 0;
  for (const r of results) {
    if (!r.ok) { failed++; continue; }
    byClass[r.cls]++;
    if (r.type === 'exact') exact++; else estimate++;
  }
  return { total: results.length, scored: results.length - failed, failed, exact, estimate, byClass };
}

// ---------- CSV export ----------
const esc = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const OUT_COLS = ['HydroAI_score', 'HydroAI_class', 'HydroAI_best_use_class', 'HydroAI_drinking', 'HydroAI_score_type', 'HydroAI_range_low', 'HydroAI_range_high', 'HydroAI_notes'];

export function buildOutputCSV(header, rows, results) {
  const out = [[...header, ...OUT_COLS].map(esc).join(',')];
  rows.forEach((r, i) => {
    const x = results[i];
    const extra = x.ok
      ? [x.score, x.official, x.useClass, x.drinking, x.type, x.lo ?? '', x.hi ?? '', x.note]
      : ['', '', '', '', 'not scored', '', '', x.error];
    out.push([...r, ...extra].map(esc).join(','));
  });
  return '﻿' + out.join('\r\n') + '\r\n'; // BOM so Excel reads it as UTF-8
}

// A small example file, including a row without bacteria and one with a mistake.
export function sampleCSV() {
  return [
    'Station,DO,pH,BOD,Fecal Coliform',
    'Mountain stream,9.2,7.6,1.0,20',
    'Village pond,4.8,7.9,4.5,3500',
    'City drain,1.5,7.1,55,400000',
    'Acidic spill,6.0,4.2,3,120',
    'Lake outlet (no bacteria test),7.4,7.8,2.1,',
    'River bend,6.8,7.5,2.8,<500',
    'Typing mistake (pH 78),6.5,78,2,300',
  ].join('\r\n') + '\r\n';
}
