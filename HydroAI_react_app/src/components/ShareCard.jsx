import React, { useEffect, useState } from 'react';
import { renderCard, canvasToBlob } from '../card.js';
import { saveBlob } from '../download.js';

export default function ShareCard({ res, vals, engine }) {
  const [state, setState] = useState('idle'); // idle | busy | done | error
  const [preview, setPreview] = useState(null);
  const canShare = typeof navigator !== 'undefined' && !!navigator.canShare && !!navigator.share && typeof File !== 'undefined';

  // live preview of the card, redrawn shortly after the numbers change
  const sig = JSON.stringify(vals);
  useEffect(() => {
    let dead = false;
    const t = setTimeout(async () => {
      try { const cv = await renderCard({ res, vals, engine }); if (!dead) setPreview(cv.toDataURL('image/png')); } catch { /* preview is optional */ }
    }, 250);
    return () => { dead = true; clearTimeout(t); };
    // eslint-disable-next-line
  }, [sig, res.score]);

  const make = async () => canvasToBlob(await renderCard({ res, vals, engine }));
  const name = `hydroai-result-${Math.round(res.score)}.png`;
  const save = async () => {
    setState('busy');
    try { setState((await saveBlob(await make(), name)) ? 'done' : 'idle'); } catch { setState('error'); }
  };
  const share = async () => {
    setState('busy');
    try {
      const file = new File([await make()], name, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'My HydroAI water check' });
      else if (!(await saveBlob(file, file.name))) { setState('idle'); return; }
      setState('done');
    } catch (e) { setState(e && e.name === 'AbortError' ? 'idle' : 'error'); }
  };

  return (
    <div className="sharebox">
      <h2 id="save-h">Save your result card</h2>
      <p className="muted small">A picture of your score, Droppy, what the water is fit for, and each measurement. It is made on your device and updates as you change the numbers.</p>
      {preview && <img className="card-preview" src={preview} alt={`Preview of your result card, score ${Math.round(res.score)}`} />}
      <div className="share-actions">
        <button type="button" className="chip on big" onClick={save} disabled={state === 'busy'}>{state === 'busy' ? 'Making your card…' : 'Save result card (PNG)'}</button>
        {canShare && <button type="button" className="chip alt big" onClick={share} disabled={state === 'busy'}>Share</button>}
      </div>
      <p className="muted small" role="status">
        {state === 'done' && 'Saved. Check your downloads.'}
        {state === 'error' && 'Sorry, the card could not be made in this browser.'}
      </p>
    </div>
  );
}
