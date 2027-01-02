import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChapterHead, Badge, TryIt } from './parts.jsx';
import { STRATEGIES } from './data.js';
import { base62, hash64, hashCode, scramble } from './codes.js';
import { space, fmt, MODEL } from './sim.js';

const START = 300_000_000_000; // large enough to fill all 7 characters
const SAMPLE = 'https://example.com/articles/how-url-shorteners-work?ref=newsletter';

// what each strategy does with one URL, given the links made so far
function make(strategy, url, made) {
  if (strategy === 'hash') {
    const same = made.find((m) => m.strategy === 'hash' && m.url === url);
    const code = hashCode(url);
    return {
      code,
      steps: [`hash(long URL) = ${hash64(url).toString(16).padStart(16, '0')}`, `keep 7 base62 characters → ${code}`, same ? 'found in the database with the same URL → reuse it' : 'check the code is free (if another URL owns it: add a salt and hash again)'],
      reused: !!same,
    };
  }
  if (strategy === 'random') {
    const bytes = crypto.getRandomValues(new Uint32Array(2));
    const code = base62(((BigInt(bytes[0]) << 32n) | BigInt(bytes[1])) % 62n ** 7n);
    return { code, steps: ['ask for random bits', `keep 7 base62 characters → ${code}`, 'insert only if the code is free, otherwise pick again'] };
  }
  const n = START + made.filter((m) => m.strategy === 'counter' || m.strategy === 'ranges').length;
  if (strategy === 'counter') {
    const code = base62(n);
    return { code, steps: [`counter → ${n.toLocaleString('en-US')}`, `write it in base62 → ${code}`, 'no check needed: the number has never been used'], next: base62(n + 1) };
  }
  const mixed = scramble(n);
  const code = base62(mixed);
  return { code, steps: [`next number in this server’s block → ${n.toLocaleString('en-US')}`, `scramble it → ${mixed.toLocaleString('en-US')}`, `write it in base62 → ${code}`], next: base62(scramble(n + 1)) };
}

function Maker() {
  const [strategy, setStrategy] = useState('counter');
  const [url, setUrl] = useState(SAMPLE);
  const [made, setMade] = useState([]);
  const s = STRATEGIES[strategy];
  const last = made[0]?.strategy === strategy ? made[0] : null;

  const shorten = (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setMade((list) => [{ id: list.length ? list[0].id + 1 : 1, strategy, url: url.trim(), ...make(strategy, url.trim(), list) }, ...list]);
  };

  return (
    <div className="panel">
      <div className="us-title"><h3>🔧 Make a code</h3><Badge level="model" /></div>
      <div className="us-row" role="group" aria-label="Strategy">
        {Object.entries(STRATEGIES).map(([k, v]) => <button key={k} className={`chip wide ${strategy === k ? 'on' : ''}`} aria-pressed={strategy === k} onClick={() => setStrategy(k)}>{v.label}</button>)}
      </div>
      <div className="us-two us-gap">
        <div>
          <p className="us-blurb">{s.idea}</p>
          <p className="us-pro">✓ {s.good}</p>
          <p className="us-con">✗ {s.bad}</p>
        </div>
        <div>
          <form className="us-form" onSubmit={shorten}>
            <input type="url" required aria-label="Long URL to shorten" value={url} onChange={(e) => setUrl(e.target.value)} />
            <button className="btn small primary" type="submit">Shorten</button>
          </form>
          <div aria-live="polite">
            {last ? (
              <motion.div key={last.id} className="us-result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <div className="us-short">sho.rt/<b>{last.code}</b></div>
                <ol>{last.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                {last.reused && <p className="us-note">Same URL, same code. Handy for storage, awkward if two people want their own click counts.</p>}
                {last.next && strategy === 'counter' && <p className="us-con">An outsider can guess that the next link is sho.rt/{last.next}.</p>}
                {last.next && strategy === 'ranges' && <p className="us-note">The next one will be sho.rt/{last.next}: unique, but not obviously related.</p>}
              </motion.div>
            ) : <p className="us-note">Press “Shorten” a few times and compare how the codes change.</p>}
          </div>
        </div>
      </div>
      {made.length > 1 && (
        <div className="us-scroll">
          <table className="us-table">
            <thead><tr><th>Code</th><th>Made by</th><th>Long URL</th></tr></thead>
            <tbody>{made.slice(0, 6).map((m) => <tr key={m.id}><th><code>{m.code}</code></th><td>{STRATEGIES[m.strategy].label}</td><td className="us-url">{m.url}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const RATES = [1e6, 1e7, 1e8, 1e9];

function Space({ run }) {
  const [perMonth, setPerMonth] = useState(1e8);
  const stored = perMonth * 12 * MODEL.years;
  return (
    <div className="panel">
      <div className="us-title"><h3>📏 How long must the code be?</h3><Badge level="model" /></div>
      <div className="us-label">New links per month, kept {MODEL.years} years</div>
      <div className="us-row">
        {RATES.map((r) => <button key={r} className={`chip wide ${perMonth === r ? 'on' : ''}`} aria-pressed={perMonth === r} onClick={() => setPerMonth(r)}>{fmt(r)}</button>)}
      </div>
      <div className="us-scroll">
        <table className="us-table">
          <thead><tr><th>Length</th><th>Possible codes (62ⁿ)</th><th>Used after {MODEL.years} years</th><th>First random collision expected after</th></tr></thead>
          <tbody>
            {[5, 6, 7, 8].map((len) => {
              const share = stored / space(len);
              return (
                <tr key={len}>
                  <th>{len}</th>
                  <td>{fmt(space(len))}</td>
                  <td className={share >= 1 ? 'red' : share > 0.05 ? 'amber' : 'green'}>{share >= 1 ? 'runs out' : share < 0.0001 ? '< 0.01%' : `${(share * 100).toFixed(share < 0.01 ? 2 : 1)}%`}</td>
                  <td>about {fmt(Math.sqrt((Math.PI / 2) * space(len)))} links</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="us-blurb">The last column is the birthday paradox. Even with trillions of codes, two random picks clash after a few million links. So random and hashed codes <b>always need a uniqueness check</b> at insert time.</p>
      <div className="us-foot">
        <TryIt run={run} id="shortCodes">Random 6-character codes</TryIt>
        <TryIt run={run} id="tooShort">Run out with 5</TryIt>
      </div>
    </div>
  );
}

export default function KeyLab({ run }) {
  return (
    <section id="us-codes" className="section">
      <ChapterHead n="2 · Short codes" title="Give every link its own name">
        This is the part interviewers spend most time on. Try all four ways.
      </ChapterHead>
      <Maker />
      <Space run={run} />
    </section>
  );
}
