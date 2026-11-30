import React, { useEffect, useRef, useState } from 'react';
import Droppy from './Droppy.jsx';
import { PARAMS } from '../params.js';

// Short first-time tour. Non-modal bottom sheet that highlights the input it is talking about.
const STEPS = [
  { id: 'welcome', cls: 0, title: 'Hi, I am Droppy!', body: 'Give me four water-test numbers and I will turn them into one score from 0 to 150. Lower is better. Let me show you what each number means. It takes under a minute.' },
  { id: 'DO', target: 'param-DO', cls: 0, title: 'Oxygen', body: `Fish breathe oxygen that is dissolved in the water. ${PARAMS.DO.goodNote.replace('5 or more is healthy', 'Five or more is healthy')}. You get it from a dissolved oxygen (DO) meter or a lab report.` },
  { id: 'pH', target: 'param-pH', cls: 1, title: 'Sour or soapy', body: 'pH tells you if water is acidic (low) or alkaline (high). Seven is neutral. Healthy rivers and lakes sit between 6.5 and 8.5. A cheap pH strip or meter works.' },
  { id: 'BOD', target: 'param-BOD', cls: 2, title: 'Waste that eats oxygen', body: 'BOD shows how much waste, like sewage or food scraps, is using up the oxygen. Three or less is healthy. This one needs a lab, and the result is usually written as BOD in mg/L.' },
  { id: 'FC', target: 'param-FC', cls: 3, title: 'Germs from sewage', body: 'Fecal coliform counts germs that come from sewage or animal waste. No lab result yet? Switch it to “Skip it” and I will estimate the score and show a likely range.' },
  { id: 'result', target: 'result', cls: 0, title: 'Your score', body: 'Everything updates as you type or drag. Below the score you can try “What if…?” and save a result card to share.' },
];

let seenThisSession = false;
const KEY = 'hydroai_tour_done';
export function tourAlreadySeen() {
  if (seenThisSession) return true;
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}
function markSeen() {
  seenThisSession = true;
  try { localStorage.setItem(KEY, '1'); } catch { /* storage can be blocked */ }
}

export default function Tour({ open, onClose }) {
  const [i, setI] = useState(0);
  const next = useRef(null);
  const step = STEPS[i];

  useEffect(() => { if (open) setI(0); }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const el = step.target ? document.getElementById(step.target) : null;
    if (el) {
      el.classList.add('tour-hl');
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
    if (next.current) next.current.focus({ preventScroll: true });
    return () => { if (el) el.classList.remove('tour-hl'); };
  }, [open, i, step.target]);

  const close = () => { markSeen(); onClose(); };
  useEffect(() => {
    if (!open) return undefined;
    const on = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
    // eslint-disable-next-line
  }, [open]);

  if (!open) return null;
  const last = i === STEPS.length - 1;
  return (
    <div className="tour sticker" role="dialog" aria-label={`Tour, step ${i + 1} of ${STEPS.length}`}>
      <div className="tour-droppy"><Droppy cls={step.cls} size={78} label="" /></div>
      <div className="tour-body">
        <p className="tour-step">Step {i + 1} of {STEPS.length}</p>
        <h3>{step.title}</h3>
        <p>{step.body}</p>
        <div className="tour-actions">
          <button type="button" className="chip small alt" onClick={close}>Skip tour</button>
          <span className="tour-spacer" />
          {i > 0 && <button type="button" className="chip small" onClick={() => setI(i - 1)}>Back</button>}
          <button type="button" ref={next} className="chip small on" onClick={() => (last ? close() : setI(i + 1))}>{last ? 'Got it' : 'Next'}</button>
        </div>
      </div>
    </div>
  );
}
