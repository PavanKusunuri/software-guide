import { useState } from 'react';
import { motion } from 'framer-motion';
import KeyLab from './KeyLab.jsx';
import CacheLab from './CacheLab.jsx';
import LimitLab from './LimitLab.jsx';
import RingLab from './RingLab.jsx';
import { Architecture, Failures } from './FlowLab.jsx';
import { capacity } from './logic.js';
import { fmt } from '../sim/netflix.js';
import './urlshort.css';

const JUMPS = [
  ['us-problem', '1 · Problem & numbers'],
  ['us-keys', '2 · Making keys'],
  ['us-read', '3 · Fast redirects'],
  ['us-limit', '4 · Rate limiting'],
  ['us-ring', '5 · Sharding'],
  ['us-flow', '6 · Architecture'],
  ['us-fail', '7 · Failures'],
  ['us-design', '📐 Design sheet'],
];

const Head = ({ n, title, children, as: Heading = 'h2' }) => (
  <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
    <span className="eyebrow">{n}</span><Heading>{title}</Heading><p>{children}</p>
  </motion.div>
);

function Problem() {
  const [perMonth, setPerMonth] = useState(100);
  const [ratio, setRatio] = useState(100);
  const [years, setYears] = useState(5);
  const c = capacity({ perMonth: perMonth * 1e6, readRatio: ratio, years, bytes: 500, peak: 3 });
  return (
    <section id="us-problem" className="section">
      <Head as="h1" n="Chapter 1 · The problem" title="Turn a very long link into a very short one">
        Paste <code>https://example.com/articles/2024/09/some-very-long-title?utm_source=…</code>, get <code>sho.rt/00v5g</code>. Anyone who opens the short link lands on the original. The product is two endpoints. The design is about what happens when billions of people use the second one.
      </Head>
      <div className="us-promises">
        <div className="gloss"><span>✍️</span><div><b>Create</b><p>Long URL in, short key out. Rare, and allowed to be a little slower.</p></div></div>
        <div className="gloss"><span>↪️</span><div><b>Redirect</b><p>Short key in, long URL out. Constant, and must feel instant.</p></div></div>
        <div className="gloss"><span>🚫</span><div><b>Not goals</b><p>Keys must not collide. Links must not vanish. Redirects must stay up even if analytics lags.</p></div></div>
      </div>
      <div className="panel us-lab">
        <div className="us-title"><h3>🧮 Back-of-envelope: how big is this?</h3></div>
        <div className="us-controls">
          <label>New links per month: {perMonth} million<input type="range" min="1" max="1000" value={perMonth} onChange={(e) => setPerMonth(+e.target.value)} /></label>
          <label>Reads for every 1 write: {ratio}<input type="range" min="1" max="1000" value={ratio} onChange={(e) => setRatio(+e.target.value)} /></label>
          <label>Keep links for: {years} years<input type="range" min="1" max="20" value={years} onChange={(e) => setYears(+e.target.value)} /></label>
        </div>
        <div className="us-stats">
          <div><small>Creates / second</small><b>{fmt(c.writeQps, 0)}</b></div>
          <div><small>Redirects / second</small><b>{fmt(c.readQps, 0)}</b></div>
          <div><small>Peak redirects (×3)</small><b className="amber">{fmt(c.peakRead, 0)}</b></div>
          <div><small>Links stored</small><b>{c.total >= 1e9 ? `${(c.total / 1e9).toFixed(1)}B` : fmt(c.total, 1)}</b></div>
          <div><small>Storage (~500 B each)</small><b>{fmt(c.storage / 1e12, 1)} TB</b></div>
          <div><small>Key length for &lt;1% full</small><b className="green">{c.len} chars</b></div>
        </div>
        <div className="us-lesson"><b>Reading the numbers:</b> this is a <b>read-heavy</b> system: redirects outnumber creates {ratio} to 1, and a single database tops out around ten thousand reads a second. That one fact drives the caching, replication and sharding in the next chapters. Storage is small by modern standards; <i>key length</i> is the surprise, since base62 gives 62<sup>7</sup> ≈ 3.5 trillion keys with 7 characters.</div>
      </div>
    </section>
  );
}

export default function UrlShortenerLab() {
  return (
    <div className="us">
      <nav className="us-jump" aria-label="In this case study">
        {JUMPS.map(([id, label]) => <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}>{label}</button>)}
      </nav>
      <Problem />
      <section id="us-keys" className="section">
        <Head n="Chapter 2 · Keys" title="Where does “00v5g” come from?">The short key is the whole product. It must be short, unique, and cheap to produce on many servers at once.</Head>
        <KeyLab />
      </section>
      <section id="us-read" className="section">
        <Head n="Chapter 3 · Reads" title="Redirects must be instant">With reads dominating, the design is mostly about not touching the database.</Head>
        <CacheLab />
      </section>
      <section id="us-limit" className="section">
        <Head n="Chapter 4 · Protection" title="Rate limiting">Anything free and public gets abused. Decide who is allowed how much.</Head>
        <LimitLab />
      </section>
      <section id="us-ring" className="section">
        <Head n="Chapter 5 · Scale out" title="Sharding the key → URL store">Split the data by key, and make adding servers cheap.</Head>
        <RingLab />
      </section>
      <section id="us-flow" className="section">
        <Head n="Chapter 6 · Putting it together" title="The whole picture">Step through the three paths that matter.</Head>
        <Architecture />
      </section>
      <section id="us-fail" className="section">
        <Head n="Chapter 7 · Failures" title="What breaks first?">Good designs fail gracefully.</Head>
        <Failures />
      </section>
      <section id="us-design" className="section">
        <Head n="Design sheet" title="One page to remember">The answer you would give in a design interview.</Head>
        <div className="us-two">
          <div className="panel us-lab">
            <h3 className="us-h4">API</h3>
            <pre className="us-code">{`POST /v1/links
  { "url": "https://…", "alias"?: "my-sale", "ttl"?: 86400 }
  → 201 { "short": "https://sho.rt/00v5g" }
  → 409 alias taken · 429 rate limited

GET  /{key}
  → 302 Location: https://…
  → 404 unknown · 410 expired`}</pre>
            <h3 className="us-h4">Schema</h3>
            <pre className="us-code">{`links(
  key        CHAR(7) PRIMARY KEY,   -- shard key
  long_url   TEXT NOT NULL,
  owner_id   BIGINT,
  created_at TIMESTAMP,
  expires_at TIMESTAMP NULL
)`}</pre>
          </div>
          <div className="panel us-lab">
            <h3 className="us-h4">Decisions and why</h3>
            <table className="ig-table">
              <thead><tr><th>Choice</th><th>Because</th></tr></thead>
              <tbody>
                <tr><td>Counter blocks + base62</td><td>No collisions, no coordination per link. Shuffle or encrypt the number if keys must not be guessable.</td></tr>
                <tr><td>Key-value store, sharded by key</td><td>Lookups are always by key; no joins needed.</td></tr>
                <tr><td>Redis in front</td><td>Popularity is skewed, so a small cache absorbs most reads.</td></tr>
                <tr><td>Consistent hashing</td><td>Adding a shard moves ~1/N of keys, not all of them.</td></tr>
                <tr><td>302 + async click queue</td><td>Analytics stay accurate and never slow a redirect.</td></tr>
                <tr><td>Token bucket per API key</td><td>Allows bursts, caps sustained abuse.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
