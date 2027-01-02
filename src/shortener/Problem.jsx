import { useState } from 'react';
import { ChapterHead, Badge, Sources } from './parts.jsx';
import { PROMISES } from './data.js';
import { estimate, fmt, MODEL } from './sim.js';

const LOOP = ['✂️ Paste a long URL', '🔤 Get a short code', '💬 Share it', '👆 Someone clicks', '🔎 Look up the code', '↪️ Redirect'];

const MONTHLY = [1e6, 1e7, 1e8, 1e9, 1e10];
const RATIOS = [10, 100, 1000];
const YEARS = [1, 5, 10];

function Pick({ label, options, value, onChange, show }) {
  return (
    <div>
      <div className="us-label">{label}</div>
      <div className="us-row">
        {options.map((o) => <button key={o} className={`chip wide ${value === o ? 'on' : ''}`} aria-pressed={value === o} onClick={() => onChange(o)}>{show(o)}</button>)}
      </div>
    </div>
  );
}

function Estimate() {
  const [perMonth, setPerMonth] = useState(1e8);
  const [ratio, setRatio] = useState(100);
  const [years, setYears] = useState(MODEL.years);
  const e = estimate({ perMonth, ratio, years });
  const outputs = [
    [fmt(e.writes), 'new links a second (average)'],
    [fmt(e.reads), 'redirects a second (average)'],
    [fmt(e.links), `links stored after ${years} year${years > 1 ? 's' : ''}`],
    [`${e.storageTB < 10 ? e.storageTB.toFixed(1) : fmt(e.storageTB)} TB`, 'of records, before copies'],
    [e.length, 'characters keep under 1% of codes used'],
  ];
  return (
    <div className="panel">
      <div className="us-title"><h3>🧮 Back-of-envelope estimate</h3><Badge level="model" /></div>
      <div className="us-picks">
        <Pick label="New links per month" options={MONTHLY} value={perMonth} onChange={setPerMonth} show={fmt} />
        <Pick label="Clicks per new link" options={RATIOS} value={ratio} onChange={setRatio} show={(r) => `${r} : 1`} />
        <Pick label="Keep links for" options={YEARS} value={years} onChange={setYears} show={(y) => `${y} y`} />
      </div>
      <div className="us-sums" aria-live="polite">
        {outputs.map(([big, small]) => <div key={small}><b>{big}</b><span>{small}</span></div>)}
      </div>
      <p className="us-note">Assumes {MODEL.recordBytes} bytes per link and a 30-day month. The takeaway survives any inputs: this is a <b>read-heavy lookup by key</b>, so cache it and shard it by the code.</p>
    </div>
  );
}

export default function Problem() {
  return (
    <section id="us-problem" className="section">
      <ChapterHead n="1 · The problem" title="Make a long address short, forever">
        It looks like one table with two columns. The interesting parts are <b>making unique codes</b>, <b>reading far more than writing</b> and <b>never breaking a link</b>.
      </ChapterHead>

      <div className="panel">
        <div className="us-flow">
          {LOOP.map((s, i) => <span key={s}>{i > 0 && <i aria-hidden="true">→</i>}<b>{s}</b></span>)}
        </div>
      </div>

      <div className="us-promises">
        {PROMISES.map((p) => (
          <div key={p.title} className="gloss"><span>{p.icon}</span><div><b>{p.title}</b><p>{p.text}</p></div></div>
        ))}
      </div>

      <Estimate />

      <div className="panel">
        <div className="us-title"><h3>📌 “Forever” is a promise: goo.gl</h3><Badge level="documented" /></div>
        <p className="us-blurb">Google announced in 2024 that goo.gl short links would stop responding after 25 August 2025. In August 2025 it narrowed the plan: links that showed no activity in late 2024 would still be switched off, and the others would keep working.</p>
        <div className="us-lesson">💡 A short link is a dependency inside other people’s documents. Decide and publish how long links live before you issue the first one.</div>
        <Sources keys={['googl', 'googlNew']} />
      </div>
    </section>
  );
}
