import { useState } from 'react';
import { motion } from 'framer-motion';
import { Badge } from './parts.jsx';

const ANSWER = [
  ['Clarify (5 min)', 'Custom aliases? Expiry? Click statistics? How many new links and clicks? Should the same URL get the same code?'],
  ['Estimate (5 min)', 'Writes and reads per second, records over five years, storage, and from those the code length.'],
  ['API and data (5 min)', 'Two endpoints and one table keyed by code.'],
  ['Codes (10 min)', 'Compare hash, random, counter and ranges. Pick one and say what you give up.'],
  ['Read path (10 min)', 'Cache, edge, 301 or 302, and what happens to a hot link.'],
  ['Scale and failure (10 min)', 'Shard by code, replicate, keep counting off the redirect path, limit abuse.'],
];

const APIS = [
  ['POST', '/links', 'Body: long URL, optional alias and expiry. Returns the short link. An idempotency key makes a retry return the first result.'],
  ['GET', '/{code}', 'Redirect with a Location header. 404 if unknown, 410 if expired or removed.'],
  ['DELETE', '/links/{code}', 'Disable, do not erase: the code must never be handed out again. Also purge it from every cache.'],
  ['GET', '/links/{code}/stats', 'Totals by time, from the analytics store. Only for the owner.'],
];

function Answer() {
  return (
    <div className="panel">
      <div className="us-title"><h3>A 45-minute answer</h3><Badge level="general" /></div>
      <div className="us-scroll">
        <table className="us-table">
          <tbody>{ANSWER.map(([step, what]) => <tr key={step}><th>{step}</th><td>{what}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="us-note">Timings are a guide. Interviewers usually steer towards codes, caching or scale.</p>
    </div>
  );
}

function Requirements() {
  return (
    <div className="us-two">
      <div className="panel">
        <h3 className="us-h3">It must do</h3>
        <ul className="us-list">
          <li>Turn a long URL into a short one</li>
          <li>Redirect a short link to the long one</li>
          <li>Allow custom aliases and an expiry date</li>
          <li>Show how often a link was clicked</li>
          <li>Let owners and moderators switch a link off</li>
        </ul>
      </div>
      <div className="panel">
        <h3 className="us-h3">It must be</h3>
        <ul className="us-list">
          <li>Highly available for redirects, more than for creation</li>
          <li>Fast: a redirect should be barely noticeable</li>
          <li>Durable: a saved link is not lost</li>
          <li>Strict about uniqueness, relaxed about click counts</li>
          <li>Safe against guessing, spam and phishing</li>
        </ul>
      </div>
    </div>
  );
}

function Apis() {
  return (
    <div className="panel">
      <div className="us-title"><h3>A reference API</h3><Badge level="general" /></div>
      <div className="us-scroll">
        <table className="us-table">
          <thead><tr><th>Endpoint</th><th>What to know</th></tr></thead>
          <tbody>{APIS.map(([method, path, note]) => <tr key={method + path}><th><span className={`us-method ${method.toLowerCase()}`}>{method}</span><code>{path}</code></th><td>{note}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

function Safety() {
  return (
    <div className="panel">
      <div className="us-title"><h3>Do not forget abuse</h3><Badge level="general" /></div>
      <ul className="us-list">
        <li><b>Check destinations</b> when a link is made and again later: a harmless page can turn harmful.</li>
        <li><b>Accept only http and https.</b> Refuse <code>javascript:</code> and <code>data:</code> addresses.</li>
        <li><b>Refuse loops,</b> such as a short link pointing to your own short domain.</li>
        <li><b>Limit creation and lookups</b> per key and per address, so codes cannot be harvested.</li>
        <li><b>Do not treat a code as a password.</b> Private documents need their own access check.</li>
        <li><b>Reserve words</b> such as <code>admin</code> or <code>login</code> so nobody can claim them as aliases.</li>
        <li><b>Collect little</b> in click events, and say what you collect.</li>
      </ul>
    </div>
  );
}

const TABS = [['answer', '🎤 How to answer', Answer], ['req', '📋 Requirements', Requirements], ['api', '🔌 APIs', Apis], ['safety', '🛡️ Safety', Safety]];

export default function Design() {
  const [tab, setTab] = useState('answer');
  const View = TABS.find(([k]) => k === tab)[2];
  return (
    <section id="us-design" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">📐 Design sheet</span>
        <h2>The interview answer on one page</h2>
        <p>The design written down the way you would explain it.</p>
      </motion.div>
      <div className="trace-tabs us-center" role="tablist" aria-label="Design sheet">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={`chip wide ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <View />
      </motion.div>
    </section>
  );
}
