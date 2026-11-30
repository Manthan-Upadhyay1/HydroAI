import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playMood } from '../sound.js';
import ParamCard from '../components/ParamCard.jsx';
import Result from '../components/Result.jsx';
import { DroppyMini } from '../components/Droppy.jsx';
import Tour, { tourAlreadySeen } from '../components/Tour.jsx';
import Explore from '../components/Explore.jsx';
import FeatureTiles from '../components/FeatureTiles.jsx';
import { CLASSES, PRESETS, ORDER } from '../params.js';

export default function Check({ engine, go }) {
  const [vals, setVals] = useState({ DO: 6.5, pH: 7.6, BOD: 2.5, FC: 300 });
  const [useFC, setUseFC] = useState(true);
  const [preset, setPreset] = useState(null);
  const [dragKey, setDragKey] = useState(null);
  const [tour, setTour] = useState(false);

  // first visit: offer the tour; stop the "excited" wiggle when the pointer is released
  useEffect(() => {
    const t = tourAlreadySeen() ? null : setTimeout(() => setTour(true), 500);
    const up = () => setDragKey(null);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { if (t) clearTimeout(t); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, []);

  const input = useMemo(() => ({ ...vals, FC: useFC ? vals.FC : null }), [vals, useFC]);
  const errs = useMemo(() => engine.validate(input), [engine, input]);
  const res = useMemo(() => engine.predict(input), [engine, input]);
  const q = useMemo(() => engine.subIndices(input), [engine, input]);
  // each measurement gets its own little Droppy whose mood follows how healthy that number is
  const moodOf = (k) => { const v = q[k]; return v == null || Number.isNaN(v) ? 0 : v <= 50 ? 0 : v <= 100 ? 1 : v < 200 ? 2 : 3; };
  // Droppy makes a sound when its mood changes (never on first load)
  const prevCls = useRef(null);
  useEffect(() => {
    if (!res || !res.ok) return;
    if (prevCls.current !== null && prevCls.current !== res.cls) playMood(res.cls);
    prevCls.current = res.cls;
  }, [res]);
  const errFor = (k) => { const e = errs.find((x) => x.key === k); return e ? e.msg : null; };

  const set = (k) => (v) => { setPreset(null); setVals((s) => ({ ...s, [k]: v })); };
  const apply = (p) => { setPreset(p.id); setVals({ ...p.v }); setUseFC(true); };
  const surprise = () => {
    const t = engine.model.tests.filter((x) => x.in.do <= 15);
    const pick = t[Math.floor(Math.random() * t.length)].in;
    setPreset('real'); setVals({ DO: Number(pick.do.toFixed(1)), pH: Number(pick.ph.toFixed(1)), BOD: Number(pick.bod.toFixed(1)), FC: Math.round(pick.fc) }); setUseFC(true);
  };

  const c = res && res.ok ? CLASSES[res.cls] : null;
  return (
    <div className="page check">
      <header className="hero">
        <h1>How healthy is your water?</h1>
        <p className="lede">Type in your water-test numbers. Droppy turns them into one easy score and tells you what is pulling it down.</p>
        <div className="presets" role="group" aria-label="Try an example">
          <span className="presets-label">Try one:</span>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={`chip ${preset === p.id ? 'on' : ''}`} onClick={() => apply(p)}>{p.label}</button>
          ))}
          <button type="button" className={`chip alt ${preset === 'real' ? 'on' : ''}`} onClick={surprise}>A real sample</button>
          <button type="button" className="chip alt" onClick={() => setTour(true)}>Take the tour</button>
        </div>
      </header>

      <FeatureTiles onBatch={() => go && go('batch')} onTour={() => setTour(true)} />

      <div className="check-grid">
        <div className="params">
          {ORDER.map((k) => (
            <ParamCard
              key={k} k={k} value={vals[k]} onChange={set(k)}
              median={engine.median(k)} error={errFor(k)}
              optionalOn={useFC} onToggle={setUseFC}
              mood={moodOf(k)} dragging={dragKey === k} onDrag={setDragKey}
            />
          ))}
        </div>
        <aside className="result-col"><Result res={res} vals={input} engine={engine} errors={errs} excited={dragKey !== null} /></aside>
      </div>

      <Explore engine={engine} res={res} vals={input} />

      <Tour open={tour} onClose={() => setTour(false)} />

      {c && (
        <a className="minibar" href="#result" onClick={(e) => { e.preventDefault(); document.getElementById('result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
          <DroppyMini cls={res.cls} size={34} />
          <span className="mini-score">{Math.round(res.score)}</span>
          <span className="mini-name">{c.name}{!res.hasFC ? ' (estimate)' : ''}</span>
          <span className="mini-go">See why</span>
        </a>
      )}
    </div>
  );
}
