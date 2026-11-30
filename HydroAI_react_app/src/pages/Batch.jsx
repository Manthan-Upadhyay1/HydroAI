import React, { useMemo, useRef, useState } from 'react';
import { CLASSES, PARAMS, fmt } from '../params.js';
import { parseCSV, detectColumns, scoreAll, summarize, buildOutputCSV, sampleCSV, BATCH_MAX_ROWS } from '../batch.js';
import { saveBlob } from '../download.js';

const NEED = ['DO', 'pH', 'BOD'];

export default function Batch({ engine }) {
  const [file, setFile] = useState(null); // { name, header, rows }
  const [map, setMap] = useState(null);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef(null);

  const results = useMemo(() => (file && map ? scoreAll(engine, file.rows, map) : null), [engine, file, map]);
  const sum = useMemo(() => (results ? summarize(results) : null), [results]);
  const ready = map && NEED.every((k) => map[k] >= 0);

  const load = async (f) => {
    setError('');
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) { setError('Excel files are not supported yet. In Excel choose File, Save As, CSV, then upload that.'); return; }
    if (f.size > 30 * 1024 * 1024) { setError('That file is larger than 30 MB. Please split it into smaller files.'); return; }
    try {
      const { header, rows } = parseCSV(await f.text());
      if (!header.length || !rows.length) { setError('Droppy could not find any rows in that file. It needs a header row and at least one data row.'); return; }
      if (rows.length > BATCH_MAX_ROWS) { setError(`That file has ${rows.length.toLocaleString('en-IN')} rows. The limit is ${BATCH_MAX_ROWS.toLocaleString('en-IN')} per upload.`); return; }
      setFile({ name: f.name, header, rows });
      setMap(detectColumns(header));
    } catch { setError('Droppy could not read that file. Is it a CSV?'); }
  };

  const reset = () => { setFile(null); setMap(null); setError(''); if (input.current) input.current.value = ''; };
  const download = () => {
    const base = file.name.replace(/\.[^.]+$/, '');
    saveBlob(new Blob([buildOutputCSV(file.header, file.rows, results)], { type: 'text/csv;charset=utf-8' }), `${base}_hydroai_scored.csv`);
  };
  const sample = () => saveBlob(new Blob([sampleCSV()], { type: 'text/csv;charset=utf-8' }), 'hydroai_sample.csv');
  const setCol = (k) => (e) => setMap((m) => ({ ...m, [k]: Number(e.target.value) }));

  const labelCol = file && map ? file.header.findIndex((_, i) => !Object.values(map).includes(i)) : -1;
  const preview = results ? results.slice(0, 12) : [];

  return (
    <div className="page batch">
      <header className="hero">
        <h1>Score a whole spreadsheet</h1>
        <p className="lede">Upload a CSV of many water samples and Droppy scores every row. Download the results with the score, the group, what the water is fit for and a note on each row. Your file stays in your browser and is never uploaded.</p>
      </header>

      {!file && (
        <section className="sticker panel">
          <h2>1. Choose your file</h2>
          <label
            className={`drop ${over ? 'over' : ''}`}
            htmlFor="csv-file"
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); }}
          >
            <span className="drop-big">Drop a CSV here</span>
            <span className="muted">or press to browse</span>
            <input ref={input} id="csv-file" type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => load(e.target.files[0])} />
          </label>
          {error && <p className="err" role="alert">{error}</p>}
          <div className="how-to">
            <h3>What the file should look like</h3>
            <ul className="plain">
              <li>One row per sample, with a header row. Droppy finds the columns by name: <b>DO</b> (or Dissolved Oxygen), <b>pH</b>, <b>BOD</b> and optionally <b>Fecal Coliform</b>.</li>
              <li>If the bacteria column is empty for a row, Droppy gives an <b>estimate</b> with a range instead of an exact score.</li>
              <li>Values such as <b>&lt;2</b> or <b>&gt;1600</b> are used as the number shown. Text like “BDL” counts as missing.</li>
              <li>Extra columns, such as station name or date, are kept in the download.</li>
            </ul>
            <button type="button" className="chip" onClick={sample}>Download a sample file</button>
          </div>
        </section>
      )}

      {file && (
        <>
          <section className="sticker panel">
            <div className="panel-head">
              <h2>1. Check the columns</h2>
              <button type="button" className="chip small alt" onClick={reset}>Use a different file</button>
            </div>
            <p className="muted small"><b>{file.name}</b>: {file.rows.length.toLocaleString('en-IN')} rows, {file.header.length} columns.</p>
            <div className="map-grid">
              {['DO', 'pH', 'BOD', 'FC'].map((k) => (
                <label key={k} className="map-field">
                  <span>{PARAMS[k].name.split(' (')[0]}{k === 'FC' ? ' (optional)' : ''}</span>
                  <select value={map[k]} onChange={setCol(k)} aria-invalid={k !== 'FC' && map[k] < 0}>
                    <option value={-1}>{k === 'FC' ? 'None, estimate instead' : 'Choose a column…'}</option>
                    {file.header.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                  </select>
                </label>
              ))}
            </div>
            {!ready && <p className="err" role="alert">Droppy needs a column for oxygen, pH and BOD before it can score anything.</p>}
          </section>

          {ready && sum && (
            <section className="sticker panel">
              <div className="panel-head">
                <h2>2. Results</h2>
                <button type="button" className="chip on" onClick={download}>Download scored CSV</button>
              </div>
              <p>
                <b>{sum.scored.toLocaleString('en-IN')}</b> of {sum.total.toLocaleString('en-IN')} rows scored
                {sum.estimate > 0 && <> ({sum.estimate.toLocaleString('en-IN')} are estimates without bacteria)</>}
                {sum.failed > 0 && <>, <b className="bad">{sum.failed.toLocaleString('en-IN')} could not be scored</b></>}.
              </p>
              {sum.scored > 0 && (
                <>
                  <div className="stack" role="img" aria-label="How the scored rows split across groups">
                    {CLASSES.map((c, i) => (
                      <div key={c.id} className="stack-seg" style={{ flexBasis: `${(sum.byClass[i] / sum.scored) * 100}%`, background: c.color }}>
                        {sum.byClass[i] / sum.scored > 0.07 ? `${Math.round((sum.byClass[i] / sum.scored) * 100)}%` : ''}
                      </div>
                    ))}
                  </div>
                  <div className="legend">
                    {CLASSES.map((c, i) => (
                      <div className="legend-item" key={c.id}><span className="dot" style={{ background: c.color }} /><b>{c.name}</b><span className="muted">{sum.byClass[i].toLocaleString('en-IN')}</span></div>
                    ))}
                  </div>
                </>
              )}
              <div className="table-wrap" tabIndex={0} role="region" aria-label="Preview of scored rows">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      {labelCol >= 0 && <th scope="col">{file.header[labelCol] || 'Sample'}</th>}
                      <th scope="col">Oxygen</th><th scope="col">pH</th><th scope="col">BOD</th><th scope="col">Germs</th>
                      <th scope="col">Score</th><th scope="col">Group</th><th scope="col">Drinking</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((r, i) => (
                      <tr key={i} className={r.ok ? '' : 'failed'}>
                        <td>{i + 1}</td>
                        {labelCol >= 0 && <td className="lbl">{file.rows[i][labelCol]}</td>}
                        <td>{r.vals.DO != null ? fmt(r.vals.DO, 'DO') : '–'}</td>
                        <td>{r.vals.pH != null ? fmt(r.vals.pH, 'pH') : '–'}</td>
                        <td>{r.vals.BOD != null ? fmt(r.vals.BOD, 'BOD') : '–'}</td>
                        <td>{r.vals.FC != null ? fmt(r.vals.FC, 'FC') : '–'}</td>
                        {r.ok ? (
                          <>
                            <td><b>{Math.round(r.score)}</b>{r.type === 'estimate' && <span className="est" title={`Likely ${Math.round(r.lo)} to ${Math.round(r.hi)}`}> est.</span>}</td>
                            <td><span className="pill" style={{ background: CLASSES[r.cls].color }}>{CLASSES[r.cls].name}</span></td>
                            <td>{r.drinking} <span className="est">(Class {r.useClass})</span></td>
                          </>
                        ) : (
                          <td colSpan={3} className="bad">{r.error}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {results.length > preview.length && <p className="muted small">Showing the first {preview.length} rows. The download has all {results.length.toLocaleString('en-IN')}.</p>}
              <p className="muted small">The download adds eight columns: score, class, CPCB best-use class, drinking verdict, score type (exact or estimate), range low, range high, and notes. Droppy is a learning tool, not a lab test.</p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
