import React, { useMemo } from 'react';
import { assessUse, NOT_TESTED } from '../usage.js';

const MARK = { pass: '✓', fail: '✕', needs: '?' };
const WORD = { pass: 'Meets the limits', fail: 'Does not meet the limits', needs: 'Needs a bacteria test' };

export default function UseCard({ vals }) {
  const a = useMemo(() => assessUse(vals), [vals]);
  const hasFC = vals.FC != null;
  return (
    <section className="usecard" id="use" aria-labelledby="use-h">
      <h3 className="sec" id="use-h">Can you use this water?</h3>
      <div className={`drink drink-${a.level}`} role="status">
        <b>{a.drinking.title}</b>
        <p>{a.drinking.text}</p>
      </div>
      <p className="muted small">
        {a.best === 'below'
          ? 'Official CPCB best-use class: below Class E, because the pH is outside 6 to 8.5.'
          : <>Official CPCB best-use class: <b>Class {a.best}</b>, {a.uses.find((u) => u.id === a.best).official.toLowerCase()}.</>}
        {!hasFC && a.ceiling !== a.best && a.ceiling !== 'below' && <> With a good bacteria test it could reach <b>Class {a.ceiling}</b>.</>}
      </p>
      <ul className="uses">
        {a.uses.map((u) => (
          <li key={u.id} className={`use ${u.status}`}>
            <span className="use-mark" aria-hidden="true">{MARK[u.status]}</span>
            <div>
              <span className="use-name">{u.name} <small>Class {u.id}</small></span>
              <span className="use-why"><span className="sr">{WORD[u.status]}. </span>{u.status === 'fail' ? u.fails.join('; ') : u.status === 'pass' ? WORD.pass : WORD.needs}</span>
            </div>
          </li>
        ))}
      </ul>
      <details className="more">
        <summary>What this does not check</summary>
        <p className="muted small">
          Droppy uses CPCB&rsquo;s official &ldquo;designated best use&rdquo; limits for oxygen, pH, waste (BOD) and germs. CPCB counts <i>total</i> coliform, while Droppy reads <i>fecal</i> coliform, so a pass is the best case. Fish and wildlife (Class D) also needs ammonia, and farming (Class E) needs conductivity, sodium absorption ratio and boron. Not tested at all: {NOT_TESTED}. Only a certified laboratory can say water is safe to drink.
        </p>
      </details>
    </section>
  );
}
