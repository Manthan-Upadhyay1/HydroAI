import React from 'react';
import WhatIf from './WhatIf.jsx';
import Thinking from './Thinking.jsx';
import ShareCard from './ShareCard.jsx';
import { DroppyMini } from './Droppy.jsx';

export default function Explore({ engine, res, vals }) {
  return (
    <section className="explore" aria-labelledby="explore-h">
      <header className="explore-head">
        <h2 id="explore-h" className="big-h">Go deeper</h2>
        <p className="lede">Try changes, see how Droppy thinks, and keep a copy of your result.</p>
      </header>
      {res && res.ok ? (
        <div className="explore-grid">
          <div className="sticker panel" id="whatif"><WhatIf engine={engine} vals={vals} res={res} /></div>
          <div className="explore-side">
            <div className="sticker panel" id="thinking"><Thinking res={res} /></div>
            <div className="sticker panel" id="savecard"><ShareCard res={res} vals={vals} engine={engine} /></div>
          </div>
        </div>
      ) : (
        <div className="sticker panel" id="whatif">
          <div className="think-head"><DroppyMini cls={3} size={34} /><h2>Waiting for valid numbers</h2></div>
          <p className="muted">Fix the highlighted numbers above and the What if sliders, Droppy&rsquo;s thinking and the result card will appear here.</p>
        </div>
      )}
    </section>
  );
}
