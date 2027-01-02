import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChapterHead, Badge, Sources, TryIt } from './parts.jsx';

const FRESH = { cached: false, blocked: false, clicks: 0, seen: 0, harmed: 0, log: [] };

function press(state, status) {
  const clicks = state.clicks + 1;
  let entry;
  let { cached, seen, harmed } = state;
  if (cached) {
    if (state.blocked) harmed++;
    entry = state.blocked
      ? { tone: 'bad', text: 'The browser used its saved copy and went to the blocked site. Your server was never asked.' }
      : { tone: 'warn', text: 'The browser used its saved copy. Your server saw nothing, so this click is not counted.' };
  } else {
    seen++;
    if (state.blocked) entry = { tone: 'good', text: 'The server answered with a warning page instead of redirecting.' };
    else {
      entry = { tone: 'good', text: `Server replied ${status} with the long URL. Counted.` };
      cached = status === 301;
    }
  }
  return { ...state, cached, seen, harmed, clicks, log: [{ id: clicks, ...entry }, ...state.log].slice(0, 5) };
}

export default function RedirectLab({ run }) {
  const [status, setStatus] = useState(302);
  const [s, setS] = useState(FRESH);
  const pick = (code) => { setStatus(code); setS(FRESH); };

  return (
    <section id="us-redirect" className="section">
      <ChapterHead n="3 · The redirect" title="One digit changes who is in control">
        Click the same link a few times, then block it as malicious and click again.
      </ChapterHead>

      <div className="panel">
        <div className="us-title"><h3>↪️ 301 or 302?</h3><Badge level="model" /></div>
        <div className="us-row" role="group" aria-label="Redirect status">
          {[[302, '302 Found (temporary)'], [301, '301 Moved Permanently']].map(([code, label]) => (
            <button key={code} className={`chip wide ${status === code ? 'on' : ''}`} aria-pressed={status === code} onClick={() => pick(code)}>{label}</button>
          ))}
        </div>
        <div className="us-row us-gap">
          <button className="btn small primary" onClick={() => setS((x) => press(x, status))}>👆 Same person clicks</button>
          <button className="btn small danger" disabled={s.blocked} onClick={() => setS((x) => ({ ...x, blocked: true }))}>{s.blocked ? '⛔ Link is blocked' : '⛔ Block this link'}</button>
          <button className="btn small ghost" onClick={() => setS(FRESH)}>↺ Start over</button>
        </div>
        <div className="us-sums" aria-live="polite">
          <div><b>{s.clicks}</b><span>times clicked</span></div>
          <div><b>{s.seen}</b><span>times your server was asked</span></div>
          <div><b className={s.harmed ? 'red' : ''}>{s.harmed}</b><span>visits to the site after you blocked it</span></div>
        </div>
        <ol className="us-log">
          {s.log.map((e) => <motion.li key={e.id} className={e.tone} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>Click {e.id}: {e.text}</motion.li>)}
        </ol>
      </div>

      <div className="us-two">
        <div className="panel">
          <h3 className="us-h3">301: less load, less control</h3>
          <ul className="us-list">
            <li>A browser or proxy may keep the answer without being told to</li>
            <li>Repeat clicks cost you nothing</li>
            <li>You lose those clicks from your statistics, and cannot reliably change or block the link for them</li>
          </ul>
        </div>
        <div className="panel">
          <h3 className="us-h3">302: you see every click</h3>
          <ul className="us-list">
            <li>Not cached unless you send headers that allow it</li>
            <li>Counting, editing and blocking keep working</li>
            <li>You pay for every request, which is why the cache in the next chapter matters</li>
          </ul>
        </div>
      </div>

      <div className="panel">
        <p className="us-blurb">The demo assumes a browser that keeps a 301. Real behaviour depends on the client and on the <code>Cache-Control</code> headers you send: a short <code>max-age</code> on either status is a useful middle ground.</p>
        <div className="us-foot">
          <TryIt run={run} id="permanent">Run the fleet with 301</TryIt>
          <Sources keys={['rfc']} />
        </div>
      </div>
    </section>
  );
}
