import React from 'react';

const jump = (id) => {
  const el = document.getElementById(id) || document.getElementById('result');
  if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
};

export default function FeatureTiles({ onBatch, onTour }) {
  const tiles = [
    { n: '1', t: 'Live score', d: 'Gauge and what moves it', on: () => jump('result') },
    { n: '2', t: 'Best use', d: 'Drinking, bathing, fish, farming', on: () => jump('use') },
    { n: '3', t: 'What if', d: 'Change a number, see the effect', on: () => jump('whatif') },
    { n: '4', t: 'Droppy\u2019s thinking', d: 'How sure the network is', on: () => jump('thinking') },
    { n: '5', t: 'Result card', d: 'Save a picture as PNG', on: () => jump('savecard') },
    { n: '6', t: 'Batch upload', d: 'Score a whole CSV file', on: onBatch },
    { n: '?', t: 'Quick tour', d: 'What each number means', on: onTour },
  ];
  return (
    <nav className="tiles" aria-label="What you can do here">
      {tiles.map((x) => (
        <button key={x.t} type="button" className="tile sticker" onClick={x.on}>
          <span className="tile-n" aria-hidden="true">{x.n}</span>
          <span className="tile-t">{x.t}</span>
          <span className="tile-d">{x.d}</span>
        </button>
      ))}
    </nav>
  );
}
