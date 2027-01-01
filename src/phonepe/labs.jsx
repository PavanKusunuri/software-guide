// Small hands-on labs that sit inside the PhonePe chapters.
import { useState } from 'react';
import { Panel, Range, Sums, Sources, bold } from '../deepcase/ui.jsx';
import { fmtN } from '../playbook/ui.jsx';

const secs = (s) => (s < 90 ? `${Math.round(s)} s` : s < 5400 ? `${(s / 60).toFixed(1)} min` : `${(s / 3600).toFixed(1)} h`);

/* ---------- 1. back-of-the-envelope and Little's law ---------- */
export function Napkin() {
  const [day, setDay] = useState(360);
  const [peak, setPeak] = useState(2);
  const [reads, setReads] = useState(8);
  const [wait, setWait] = useState(1);
  const avg = (day * 1e6) / 86400;
  const top = avg * peak;
  return (
    <Panel title="✏️ Napkin lab: one day of payments, per second" level="model">
      <p className="dc-blurb">The default, <b>360 million payments a day</b>, follows a 2025 vendor write-up that says “more than 360 million” (reported). Move the last slider and watch the number of open payments, with no change in traffic.</p>
      <div className="dc-two">
        <div>
          <Range label="Payments per day" value={day} set={setDay} min={50} max={1000} step={10} fmt={(v) => `${v} million`} />
          <Range label="Peak vs average" value={peak} set={setPeak} min={1} max={5} step={0.1} fmt={(v) => `${v.toFixed(1)}×`} />
          <Range label="Reads per payment" value={reads} set={setReads} min={1} max={30} />
          <Range label="Seconds each payment waits for banks" value={wait} set={setWait} min={1} max={30} fmt={(v) => `${v} s`} />
        </div>
        <div>
          <Sums items={[
            [`${fmtN(avg)}/s`, 'payments, average'],
            [`${fmtN(top)}/s`, 'payments, peak'],
            [`${fmtN(top * reads)}/s`, 'status and history reads, peak'],
            [`${fmtN(top * 6)}/s`, 'store writes, peak (6 each)'],
            [fmtN(top * wait), 'payments open at once', wait > 5 ? 'red' : 'green'],
          ]} />
          <p className="dc-note">{bold('**Little’s law:** open items = arrival rate × time each one stays. A slow bank does not add a single payment, yet it multiplies what your servers must hold.')}</p>
        </div>
      </div>
      <Sources keys={['aerospike', 'tstore1']} />
    </Panel>
  );
}

/* ---------- 2. the documented status-check schedule ---------- */
function schedule(until) {
  const times = [22];
  let t = 22;
  for (const [gap, span] of [[3, 30], [6, 60], [10, 60], [30, 60], [60, Infinity]]) {
    const end = t + span;
    while (t + gap <= end && times[times.length - 1] < until) {
      t += gap;
      times.push(t);
    }
    if (times[times.length - 1] >= until) break;
  }
  return times;
}

export function PollLab() {
  const [after, setAfter] = useState(90);
  const [rate, setRate] = useState(500);
  const all = schedule(after);
  const used = all.slice(0, all.findIndex((t) => t >= after) + 1);
  const learned = used[used.length - 1];
  const axis = Math.max(learned, 60);
  return (
    <Panel title="⏱️ Polling lab: how often should you ask?" level="documented">
      <p className="dc-blurb">{bold('PhonePe asks merchants to check a pending order **first after 20–25 seconds**, then every 3 s for 30 s, every 6 s for 60 s, every 10 s for 60 s, every 30 s for 60 s, then once a minute. Compare that with asking every second.')}</p>
      <Range label="The payment actually resolves after" value={after} set={setAfter} min={5} max={900} step={5} fmt={secs} />
      <Range label="Payments going pending per second (hypothetical)" value={rate} set={setRate} min={10} max={3000} step={10} fmt={fmtN} />
      <svg viewBox="0 0 600 56" style={{ width: '100%', marginTop: 14 }} role="img" aria-label={`${used.length} status checks over ${secs(learned)}`}>
        <line x1="10" x2="590" y1="28" y2="28" stroke="#3a4157" strokeWidth="2" />
        {used.map((t) => <circle key={t} cx={10 + (t / axis) * 580} cy="28" r="4.5" fill="#4cc9f0" />)}
        <line x1={10 + (after / axis) * 580} x2={10 + (after / axis) * 580} y1="8" y2="38" stroke="#2ecc71" strokeWidth="2" strokeDasharray="4 3" />
        <text x="10" y="52" fontSize="11" fill="#9aa4b8">0 s</text>
        <text x="590" y="52" fontSize="11" fill="#9aa4b8" textAnchor="end">{secs(axis)}</text>
      </svg>
      <p className="dc-note">Blue dots are checks. The green line is when the answer became available.</p>
      <Sums items={[
        [String(used.length), 'checks per payment, schedule', 'green'],
        [String(after), 'checks per payment, every second', 'red'],
        [`${fmtN(used.length * rate)}/s`, 'status calls, schedule', 'green'],
        [`${fmtN(after * rate)}/s`, 'status calls, every second', 'red'],
        [secs(learned - after), 'extra wait to learn the result', 'amber'],
      ]} />
      <p className="dc-note">{bold('The schedule trades a **little extra delay** on the slow payments for far fewer calls. Webhooks normally bring the answer first; this is the safety net for when they do not.')}</p>
      <Sources keys={['uat']} />
    </Panel>
  );
}

/* ---------- 3. one payment, many messages ---------- */
const EVENTS = {
  callback: { label: '🏦 Bank’s answer arrives', note: 'bank callback' },
  timeout: { label: '⏱️ Timeout handler fires', note: 'timeout handler' },
  stale: { label: '🐌 Old “failed” from attempt 1 arrives late', note: 'stale failure' },
  dup: { label: '📬 Bank’s answer arrives again', note: 'duplicate callback' },
};
const FRESH = { state: 'PENDING', version: 1, credits: 0, log: [] };

function apply(p, ev, truth, guard) {
  const wants = ev === 'timeout' || ev === 'stale' ? 'FAILED' : truth;
  let text;
  let tone;
  let next = p.state;
  if (guard && ev === 'timeout') {
    text = p.state === 'PENDING' ? 'A timeout proves nothing: stays PENDING and schedules a status check.' : `Already ${p.state}: nothing to do.`;
    tone = 'ok';
  } else if (guard && ev === 'stale') {
    text = 'This message belongs to an earlier attempt, not the current one: ignored.';
    tone = 'ok';
  } else if (guard && p.state !== 'PENDING') {
    text = `UPDATE … WHERE state = 'PENDING' matched 0 rows: already ${p.state}, so ignored.`;
    tone = 'ok';
  } else {
    next = wants;
    text = `${EVENTS[ev].note}: ${p.state} → ${wants}`;
    tone = wants === truth ? 'ok' : 'bad';
  }
  const changed = next !== p.state;
  // every move into COMPLETED tells the shop (and rewards, receipts…) that money arrived
  const credits = p.credits + (next === 'COMPLETED' && (changed || (!guard && ev === 'dup')) ? 1 : 0);
  if (!guard && ev === 'dup' && next === 'COMPLETED' && !changed) {
    text = 'No check for repeats: the “payment received” side effects run again.';
    tone = 'bad';
  }
  return { state: next, version: p.version + (changed ? 1 : 0), credits, log: [{ text, tone, id: p.log.length }, ...p.log] };
}

export function StateLab() {
  const [truth, setTruth] = useState('COMPLETED');
  const [guard, setGuard] = useState(true);
  const [p, setP] = useState(FRESH);
  const restart = () => setP(FRESH);
  const settled = p.state !== 'PENDING';
  return (
    <Panel title="🚦 State-machine lab: who gets to decide a payment?" level="model">
      <p className="dc-blurb">Several parts of the system send messages about the same payment, in any order. Pick what really happened at the bank, then fire messages.</p>
      <div className="dc-row">
        <span className="dc-note">At the bank it:</span>
        {[['COMPLETED', 'succeeded'], ['FAILED', 'was declined']].map(([v, l]) => (
          <button key={v} className={`chip wide ${truth === v ? 'on' : ''}`} onClick={() => { setTruth(v); restart(); }}>{l}</button>
        ))}
      </div>
      <label className="dc-check"><input type="checkbox" checked={guard} onChange={(e) => { setGuard(e.target.checked); restart(); }} /> Enforce the state-machine rules</label>
      <div className="dc-states">
        {['PENDING', 'COMPLETED', 'FAILED'].map((s) => <span key={s} className={`dc-state ${p.state === s ? 'on' : ''}`}>{s}</span>)}
      </div>
      <div className="dc-row">
        {Object.entries(EVENTS).map(([k, e]) => <button key={k} className="btn small" onClick={() => setP((x) => apply(x, k, truth, guard))}>{e.label}</button>)}
        <button className="btn small" onClick={restart}>↺ Reset</button>
      </div>
      <Sums items={[
        [settled ? (p.state === truth ? 'matches' : 'WRONG') : 'not decided', 'record vs the bank', settled ? (p.state === truth ? 'green' : 'red') : 'amber'],
        [String(p.credits), 'times the shop was told “paid”', p.credits > (truth === 'COMPLETED' ? 1 : 0) ? 'red' : 'green'],
      ]} />
      <ul className="dc-log" aria-live="polite">
        {p.log.slice(0, 5).map((l) => <li key={l.id} className={l.tone}>{l.text}</li>)}
        {!p.log.length && <li>No messages yet. Try the timeout first, then the bank’s answer.</li>}
      </ul>
      <p className="dc-note">{bold('Turn the rules off and try **bank’s answer, then the timeout**. The last writer wins, and a successful payment is now recorded as failed.')}</p>
      <Sources keys={['tstore1', 'webhook']} />
    </Panel>
  );
}

/* ---------- 4. what a failover costs ---------- */
export function FailoverLab() {
  const [tps, setTps] = useState(8000);
  const [notice, setNotice] = useState(3);
  const [decide, setDecide] = useState(5);
  const [flip, setFlip] = useState(2);
  const [share, setShare] = useState(50);
  const total = (notice + decide + flip) * 60;
  const hit = tps * (share / 100) * total;
  return (
    <Panel title="🌏 Failover lab: every minute has a number on it" level="model">
      <div className="dc-two">
        <div>
          <Range label="Payments per second" value={tps} set={setTps} min={1000} max={20000} step={500} fmt={fmtN} />
          <Range label="Share of traffic on the failed site" value={share} set={setShare} min={10} max={100} step={5} fmt={(v) => `${v}%`} />
          <Range label="Minutes to notice" value={notice} set={setNotice} min={0} max={20} />
          <Range label="Minutes to decide" value={decide} set={setDecide} min={0} max={30} />
          <Range label="Minutes to move the traffic" value={flip} set={setFlip} min={1} max={20} />
        </div>
        <div>
          <Sums items={[
            [secs(total), 'until traffic is healthy'],
            [fmtN(hit), 'payments attempted meanwhile', 'red'],
            [`${(total / 259.2).toFixed(1)}×`, 'the monthly downtime a 99.99% target allows, if everyone were affected', 'amber'],
          ]} />
          <p className="dc-note">{bold('PhonePe’s TStore post describes failover as a **manual** action. A person can tell a real outage from a false alarm; the price is the minutes above. The usual way to shorten them is **practice, clear triggers and one button**, not removing the judgement.')}</p>
          <p className="dc-note">99.99% of a 30-day month allows about 4.3 minutes of total downtime.</p>
        </div>
      </div>
      <Sources keys={['tstore2']} />
    </Panel>
  );
}
