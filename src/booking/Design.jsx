import { useState } from 'react';
import { motion } from 'framer-motion';
import { REQUIREMENTS, SCHEMA, APIS, COMPARE } from './data.js';

const TABS = [
  ['req', '📋 Requirements'],
  ['data', '🗄️ Data & code'],
  ['api', '🔌 APIs'],
  ['compare', '🎬 Movie vs 🚌 Bus'],
];

function Requirements() {
  return (
    <>
      <div className="bk-two even">
        <div className="panel">
          <h3 className="bk-h3">It must do</h3>
          <ul className="bk-list">{REQUIREMENTS.functional.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
        <div className="panel">
          <h3 className="bk-h3">It must be</h3>
          <ul className="bk-list">{REQUIREMENTS.nonFunctional.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      </div>
      <div className="panel bk-math">
        <h3 className="bk-h3">🧮 Back of the envelope: a stadium drop</h3>
        <div className="bk-sums">
          <div><b>50,000</b><span>seats</span></div>
          <i>÷</i>
          <div><b>4</b><span>tickets per buyer (cap)</span></div>
          <i>=</i>
          <div><b>12,500</b><span>winning orders at least</span></div>
          <i>vs</i>
          <div><b>10,000,000</b><span>hopeful fans (assumed)</span></div>
        </div>
        <p>If every order takes the maximum, only about <strong>1 fan in 800</strong> can win. The system’s main job is not selling: it is saying “no” quickly, cheaply and honestly, while the few winners get a calm checkout. That is why the design leans on a CDN, a waiting room and in-memory holds before anything touches the database.</p>
      </div>
      <div className="panel">
        <h3 className="bk-h3">⚖️ Choose consistency per data type</h3>
        <div className="bk-scroll">
          <table className="bk-table">
            <thead><tr><th>Data</th><th>Consistency</th><th>Why</th></tr></thead>
            <tbody>
              <tr><th>Sold seats, payments</th><td><span className="bk-pill good">Strong</span></td><td>A wrong answer costs money and trust.</td></tr>
              <tr><th>Seat holds</th><td><span className="bk-pill warn">Atomic, short-lived</span></td><td>Must pick one winner; the database backs it up.</td></tr>
              <tr><th>Seat map on screen</th><td><span className="bk-pill">A few seconds stale</span></td><td>A failed hold simply redraws the map.</td></tr>
              <tr><th>Search results, reviews</th><td><span className="bk-pill">Eventual</span></td><td>Nobody is harmed by a slightly old list.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function DataCode() {
  return (
    <div className="bk-stack">
      {SCHEMA.map((s) => (
        <div key={s.title} className="panel">
          <h3 className="bk-h3">{s.title}</h3>
          <p className="bk-blurb">{s.note}</p>
          <pre className="bk-code">{s.code}</pre>
        </div>
      ))}
    </div>
  );
}

function Apis() {
  return (
    <div className="panel">
      <div className="bk-scroll">
        <table className="bk-table">
          <thead><tr><th>Endpoint</th><th>What to know</th><th>Responses</th></tr></thead>
          <tbody>
            {APIS.map((a) => (
              <tr key={a.method + a.path}>
                <th><span className={`bk-method ${a.method.toLowerCase()}`}>{a.method}</span><code>{a.path}</code></th>
                <td>{a.note}</td>
                <td className="nowrap">{a.codes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="bk-blurb">A “409 seat taken” is a successful outcome of a healthy system. Alert on 5xx errors and latency, not on conflicts.</p>
    </div>
  );
}

function Compare() {
  return (
    <div className="panel">
      <div className="bk-scroll">
        <table className="bk-table">
          <thead><tr><th></th><th>🎬 Movies & events (BookMyShow-style)</th><th>🚌 Buses (redBus-style)</th></tr></thead>
          <tbody>
            {COMPARE.map((r) => <tr key={r.what}><th>{r.what}</th><td>{r.movie}</td><td>{r.bus}</td></tr>)}
          </tbody>
        </table>
      </div>
      <p className="bk-blurb">For an aggregator, the operator’s system may be the real owner of a seat: <b>block</b> it there, take payment, then <b>confirm</b>. If the confirm fails, refund. It is the same hold → pay → confirm saga with one more participant.</p>
    </div>
  );
}

const VIEWS = { req: Requirements, data: DataCode, api: Apis, compare: Compare };

export default function Design() {
  const [tab, setTab] = useState('req');
  const View = VIEWS[tab];
  return (
    <section id="bk-design" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">📐 Design sheet</span>
        <h2>From requirements to SQL</h2>
        <p>The reference design written down, the way you would explain it in a review or an interview.</p>
      </motion.div>
      <div className="trace-tabs bk-center" role="tablist" aria-label="Design sheet">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip wide ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      <motion.div key={tab} className="bk-view" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <View />
      </motion.div>
    </section>
  );
}
