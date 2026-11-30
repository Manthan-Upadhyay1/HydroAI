import React from 'react';
import { DroppyMini } from './Droppy.jsx';
import { CLASSES, fmt } from '../params.js';

export default function Thinking({ res }) {
  return (
    <div className="thinking">
      <div className="think-head">
        <DroppyMini cls={res.cls} size={34} />
        <h2 id="think-h">Droppy&rsquo;s thinking</h2>
      </div>
      <p className="muted small">The neural network reads your numbers and says how sure it is about each group.</p>
      <div className="probs">
        {CLASSES.map((cl, i) => (
          <div className="prob" key={cl.id}>
            <span>{cl.name}</span>
            <span className="bar-track"><span className="bar-fill" style={{ width: `${Math.round(res.probs[i] * 100)}%`, background: cl.color }} /></span>
            <span className="bar-val">{Math.round(res.probs[i] * 100)}%</span>
          </div>
        ))}
      </div>
      <ul className="plain small">
        <li>{res.hasFC
          ? <>The exact formula gives <b>{Math.round(res.formula)}</b>. The network&rsquo;s own guess is <b>{Math.round(res.ann)}</b>, so you can see how close it learned to get.</>
          : <>Without a bacteria result the network estimates <b>{Math.round(res.ann)}</b>. Using the three measurements as they are would give {Math.round(res.formula)}, which ignores the missing germs.</>}</li>
        <li>Score = weighted average of how far each measurement is from its healthy limit (oxygen {fmt(5)} mg/L, pH 6.5 to 8.5, waste 3 mg/L, germs 2,500 per 100 mL). Weights: oxygen 0.17, germs 0.16, pH 0.11, waste 0.11.</li>
      </ul>
    </div>
  );
}
