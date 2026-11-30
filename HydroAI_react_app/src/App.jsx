import React, { useEffect, useMemo, useState } from 'react';
import model from './hydroai_model.json';
import { createEngine } from './engine.js';
import Check from './pages/Check.jsx';
import Learn from './pages/Learn.jsx';
import India from './pages/India.jsx';
import Batch from './pages/Batch.jsx';
import About from './pages/About.jsx';
import { DroppyMini } from './components/Droppy.jsx';
import { isMuted, setMuted } from './sound.js';

const TABS = [
  { id: 'check', label: 'Check water' },
  { id: 'learn', label: 'Learn' },
  { id: 'india', label: 'India' },
  { id: 'batch', label: 'Batch' },
  { id: 'about', label: 'About' },
];
const fromHash = () => {
  const h = (window.location.hash || '').replace('#', '');
  return TABS.some((t) => t.id === h) ? h : 'check';
};

export default function App() {
  const engine = useMemo(() => createEngine(model), []);
  const [tab, setTab] = useState(fromHash());
  const [muted, setMutedState] = useState(isMuted());
  const toggleSound = () => { setMuted(!muted); setMutedState(!muted); };
  useEffect(() => {
    const on = () => setTab(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = (id) => { window.location.hash = id; setTab(id); window.scrollTo({ top: 0 }); };

  return (
    <>
      <div className="bubbles" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} className={`b b${i + 1}`} />)}</div>
      <header className="topbar">
        <div className="topbar-in">
          <a className="brand" href="#check" onClick={(e) => { e.preventDefault(); go('check'); }}>
            <DroppyMini cls={0} size={30} />
            <span>HydroAI</span>
          </a>
          <nav className="tabs" aria-label="Pages">
            {TABS.map((t) => (
              <button key={t.id} type="button" className={`tab ${tab === t.id ? 'on' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>{t.label}</button>
            ))}
          </nav>
          <button type="button" className={`sound-btn ${muted ? 'off' : ''}`} aria-pressed={!muted} aria-label={muted ? 'Sound effects are off. Turn on' : 'Sound effects are on. Turn off'} title={muted ? 'Sound off' : 'Sound on'} onClick={toggleSound}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
              {muted ? <path d="M16 9l5 6M21 9l-5 6" /> : <><path d="M15.5 9.2a4 4 0 0 1 0 5.6" /><path d="M18 6.8a7.4 7.4 0 0 1 0 10.4" /></>}
            </svg>
            <span className="sound-lbl">{muted ? 'Sound off' : 'Sound on'}</span>
          </button>
        </div>
      </header>
      <main className="wrap">
        {tab === 'check' && <Check engine={engine} go={go} />}
        {tab === 'learn' && <Learn />}
        {tab === 'india' && <India engine={engine} />}
        {tab === 'batch' && <Batch engine={engine} />}
        {tab === 'about' && <About engine={engine} />}
      </main>
      <footer className="foot">
        <p>HydroAI capstone project. Built on CPCB and National Water Data Portal monitoring data. Not a substitute for laboratory testing.</p>
      </footer>
    </>
  );
}
