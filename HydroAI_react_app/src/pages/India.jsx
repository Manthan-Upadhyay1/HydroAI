import React, { useMemo, useState } from 'react';
import { CLASSES } from '../params.js';
import { USES } from '../usage.js';

const METRICS = {
  median: { label: 'Median score', note: 'Lower is better', get: (s) => s.median_wqi, max: 150, fmt: (v) => v.toFixed(0), asc: true },
  good: { label: 'Fresh and healthy', note: 'Share of samples scoring 50 or less', get: (s) => s.good_share * 100, max: 100, fmt: (v) => `${v.toFixed(0)}%`, asc: false },
  treat: { label: 'Drinkable after treatment', note: 'Share of samples meeting CPCB Class C or better. Germs are fecal coliform, so this is a best case', get: (s) => (s.c_share == null ? 0 : s.c_share * 100), max: 100, fmt: (v) => `${v.toFixed(0)}%`, asc: false },
  unfit: { label: 'Not fit for use', note: 'Share of samples scoring over 100', get: (s) => s.unfit_share * 100, max: 100, fmt: (v) => `${v.toFixed(0)}%`, asc: true },
};

export default function India({ engine }) {
  const { states, class_share: share, dataset, use_share: useShare } = engine.model;
  const [metric, setMetric] = useState('median');
  const [q, setQ] = useState('');
  const m = METRICS[metric];

  const rows = useMemo(() => {
    const r = states.filter((s) => s.State.toLowerCase().includes(q.trim().toLowerCase()));
    return r.sort((a, b) => (m.asc ? m.get(a) - m.get(b) : m.get(b) - m.get(a)));
  }, [states, q, m]);

  const colorFor = (s) => {
    if (metric === 'median') return CLASSES[engine.classify(s.median_wqi)].color;
    return metric === 'good' ? 'var(--c0)' : metric === 'treat' ? 'var(--sky)' : 'var(--c3)';
  };

  return (
    <div className="page india">
      <header className="hero">
        <h1>How does India's water look?</h1>
        <p className="lede">
          Droppy learned from government monitoring records collected in {dataset.years[0] === dataset.years[1] ? dataset.years[0] : `${dataset.years[0]} to ${dataset.years[1]}`}:
          {' '}{dataset.scored_records.toLocaleString('en-IN')} samples from {dataset.stations.toLocaleString('en-IN')} stations in {dataset.states} states and territories.
          {' '}{dataset.full_records.toLocaleString('en-IN')} of them also include a bacteria result, and only those get a score on this page.
        </p>
      </header>

      <section className="sticker panel">
        <h2>Overall mix</h2>
        <p className="muted small">Samples with all four measurements, sorted into Droppy's four groups.</p>
        <div className="stack" role="img" aria-label="Share of samples in each class">
          {CLASSES.map((c, i) => (
            <div key={c.id} className="stack-seg" style={{ flexBasis: `${(share[c.official] || 0) * 100}%`, background: c.color }}>
              {(share[c.official] || 0) > 0.07 ? `${Math.round((share[c.official] || 0) * 100)}%` : ''}
            </div>
          ))}
        </div>
        <div className="legend">
          {CLASSES.map((c) => (
            <div className="legend-item" key={c.id}>
              <span className="dot" style={{ background: c.color }} /><b>{c.name}</b>
              <span className="muted">{Math.round((share[c.official] || 0) * 100)}%</span>
            </div>
          ))}
        </div>
      </section>

      {useShare && (
        <section className="sticker panel">
          <h2>What is the water fit for?</h2>
          <p className="muted small">CPCB &ldquo;designated best use&rdquo; classes, using oxygen, pH, waste and germs. Each sample gets the best class it meets.</p>
          <ul className="league uses-bars">
            {[...USES.map((u) => ({ id: u.id, name: u.name })), { id: 'below E', name: 'Fits none of these' }].map((u) => (
              <li key={u.id}>
                <span className="rank">{u.id === 'below E' ? '–' : u.id}</span>
                <span className="st-name">{u.name}</span>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${Math.max(1, (useShare[u.id] || 0) * 100)}%`, background: 'var(--sky)' }} /></span>
                <span className="bar-val">{Math.round((useShare[u.id] || 0) * 100)}%</span>
              </li>
            ))}
          </ul>
          <p className="callout">About {Math.round(((useShare.A || 0) + (useShare.B || 0) + (useShare.C || 0)) * 100)}% of complete samples meet the criteria for a drinking-water source after treatment (Class C or better). That does not make them safe to drink: CPCB counts total coliform, many pollutants are not measured, and monitoring points are often placed at known pollution hot spots.</p>
        </section>
      )}

      <section className="sticker panel">
        <div className="panel-head">
          <h2>State league table</h2>
          <div className="seg" role="group" aria-label="Rank states by">
            {Object.entries(METRICS).map(([k, v]) => (
              <button key={k} type="button" className={`chip small ${metric === k ? 'on' : ''}`} onClick={() => setMetric(k)}>{v.label}</button>
            ))}
          </div>
        </div>
        <p className="muted small">{m.note}. Only states with at least 30 complete samples are shown.</p>
        <label className="search" htmlFor="state-search">
          <span className="sr">Search states</span>
          <input id="state-search" type="search" placeholder="Search a state" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <ol className="league">
          {rows.map((s, i) => (
            <li key={s.State}>
              <span className="rank">{i + 1}</span>
              <span className="st-name">{s.State}<small>{s.n.toLocaleString('en-IN')} samples</small></span>
              <span className="bar-track"><span className="bar-fill" style={{ width: `${Math.max(2, (m.get(s) / m.max) * 100)}%`, background: colorFor(s) }} /></span>
              <span className="bar-val">{m.fmt(m.get(s))}</span>
            </li>
          ))}
          {rows.length === 0 && <li className="muted">No state matches that search.</li>}
        </ol>
        <p className="muted small">
          Scores need all four measurements, so a state with few complete samples can look better or worse than it really is. Samples come from monitoring points, which are often placed at known pollution hot spots.
        </p>
      </section>
    </div>
  );
}
