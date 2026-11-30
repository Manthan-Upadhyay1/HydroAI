import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DroppyMini } from './Droppy.jsx';
import Confetti from './Confetti.jsx';
import { CLASSES, PARAMS, ORDER, toT, fromT, fmt } from '../params.js';

// Nearest "healthy" value for a measurement (unchanged if it is already healthy).
function healthyTarget(k, v) {
  const [lo, hi] = PARAMS[k].good;
  if (v < lo) return lo;
  if (Number.isFinite(hi) && v > hi) return hi;
  return v;
}

export default function WhatIf({ engine, vals, res }) {
  const keys = ORDER.filter((k) => vals[k] != null);
  const worst = useMemo(() => [...keys].sort((a, b) => (res.parts[b] || 0) - (res.parts[a] || 0))[0], [keys, res]);
  const [picked, setPicked] = useState(null);
  const [hyp, setHyp] = useState({});
  const [burst, setBurst] = useState(0);
  const prevCls = useRef(null);

  // a new set of measurements starts a fresh what-if
  const sig = keys.map((k) => vals[k]).join('|');
  useEffect(() => { setHyp({}); setPicked(null); prevCls.current = null; }, [sig]);

  const sel = picked && keys.includes(picked) ? picked : worst;
  const p = PARAMS[sel];
  const target = healthyTarget(sel, vals[sel]);
  const hv = hyp[sel] ?? target;

  const alt = engine.predict({ ...vals, [sel]: hv });
  const base = res.score;
  const diff = alt.ok ? alt.score - base : 0;
  const better = Math.round(-diff);

  useEffect(() => {
    if (!alt.ok) return;
    if (prevCls.current !== null && prevCls.current !== 0 && alt.cls === 0 && res.cls !== 0) setBurst((b) => b + 1);
    prevCls.current = alt.cls;
  }, [alt.ok, alt.cls, res.cls]);

  // points saved if each measurement were brought to its healthy limit
  const wins = keys
    .map((k) => {
      const t = healthyTarget(k, vals[k]);
      if (t === vals[k]) return null;
      const r = engine.predict({ ...vals, [k]: t });
      return r.ok ? { k, t, save: Math.round(base - r.score) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.save - a.save);

  const t01 = toT(p, hv);
  const lo = p.good[0] === 0 ? 0 : toT(p, p.good[0]);
  const hi = Number.isFinite(p.good[1]) ? toT(p, p.good[1]) : 1;
  const changed = Math.abs(hv - vals[sel]) > 1e-9;

  let line;
  if (!alt.ok) line = '';
  else if (!changed) line = 'Move the slider to try a different value.';
  else if (Math.abs(diff) < 0.5) line = 'That change would hardly move the score.';
  else if (diff < 0) line = `${better} points better${alt.cls < res.cls ? `, and the group improves to “${CLASSES[alt.cls].name}”` : ''}.`;
  else line = `${Math.round(diff)} points worse${alt.cls > res.cls ? `, dropping to “${CLASSES[alt.cls].name}”` : ''}.`;

  return (
    <section className="whatif" aria-labelledby="whatif-h">
      <h2 id="whatif-h">What if…?</h2>
      <p className="muted small">Pick a measurement and slide it to see how the score would change. Nothing you set here changes your real numbers.</p>

      <div className="seg" role="group" aria-label="Measurement to change">
        {keys.map((k) => (
          <button key={k} type="button" className={`chip small ${sel === k ? 'on' : ''}`} aria-pressed={sel === k} onClick={() => setPicked(k)}>
            {PARAMS[k].name.split(' (')[0]}
          </button>
        ))}
      </div>

      <div className="wi-card">
        <Confetti fire={burst} />
        <div className="wi-row">
          <div className="wi-side">
            <DroppyMini cls={res.cls} size={38} />
            <span className="wi-n">{Math.round(base)}</span>
            <span className="wi-l">now</span>
          </div>
          <span className="wi-arrow" aria-hidden="true">→</span>
          <div className="wi-side">
            {alt.ok ? <DroppyMini key={alt.cls} cls={alt.cls} size={38} /> : null}
            <span className="wi-n" style={{ color: alt.ok && alt.cls === 0 ? 'var(--c0)' : undefined }}>{alt.ok ? Math.round(alt.score) : '–'}</span>
            <span className="wi-l">what if</span>
          </div>
        </div>

        <div className="wi-val">
          <label htmlFor="wi-range">{p.name} at <b>{fmt(hv, sel)} {p.unit}</b> <span className="muted">(now {fmt(vals[sel], sel)})</span></label>
          <div className="slider-wrap" style={{ '--lo': `${lo * 100}%`, '--hi': `${hi * 100}%` }}>
            <input
              id="wi-range" className="slider" type="range" min="0" max="1000" step="1"
              value={Math.round(t01 * 1000)}
              onChange={(e) => setHyp((h) => ({ ...h, [sel]: fromT(p, Number(e.target.value) / 1000) }))}
            />
          </div>
        </div>
        <p className="wi-line" aria-live="polite">{line}</p>
        <div className="wi-actions">
          <button type="button" className="chip small" onClick={() => setHyp((h) => ({ ...h, [sel]: target }))}>Set to healthy limit</button>
          <button type="button" className="chip small alt" onClick={() => setHyp((h) => ({ ...h, [sel]: vals[sel] }))}>Reset</button>
        </div>
      </div>

      {wins.length > 0 ? (
        <div>
          <p className="muted small">Quick wins: points saved if one measurement reached its healthy limit.</p>
          <ul className="wins">
            {wins.map((w) => (
              <li key={w.k}>
                <button type="button" className="win" onClick={() => { setPicked(w.k); setHyp((h) => ({ ...h, [w.k]: w.t })); }}>
                  <span>{PARAMS[w.k].name.split(' (')[0]} to {fmt(w.t, w.k)} {PARAMS[w.k].unit}</span>
                  <b>{w.save > 0 ? `−${w.save} pts` : '≈ 0 pts'}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="muted small">Every measurement is already inside its healthy limit.</p>
      )}
      {!res.hasFC && <p className="muted small">Without a bacteria result these are estimates, so small changes may not show up.</p>}
    </section>
  );
}
