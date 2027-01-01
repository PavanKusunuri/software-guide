// Small hands-on labs that sit inside the WhatsApp chapters.
import { useState } from 'react';
import { Panel, Range, Sums, Sources, bold } from '../deepcase/ui.jsx';
import { LineChart, Legend, fmtN } from '../playbook/ui.jsx';

const bytes = (b) => {
  if (b >= 1e12) return `${(b / 1e12).toFixed(1)} TB`;
  if (b >= 1e9) return `${(b / 1e9).toFixed(1)} GB`;
  if (b >= 1e6) return `${(b / 1e6).toFixed(1)} MB`;
  if (b >= 1e3) return `${(b / 1e3).toFixed(1)} KB`;
  return `${Math.round(b)} B`;
};
const secs = (s) => (s < 1 ? `${Math.round(s * 1000)} ms` : s < 90 ? `${s.toFixed(s < 10 ? 1 : 0)} s` : `${(s / 60).toFixed(1)} min`);

/* ---------- 1. back-of-the-envelope ---------- */
export function Napkin() {
  const [inB, setIn] = useState(19);
  const [copies, setCopies] = useState(2.1);
  const [peak, setPeak] = useState(1.55);
  const [size, setSize] = useState(300);
  const avgIn = (inB * 1e9) / 86400;
  const peakIn = avgIn * peak;
  const peakOut = peakIn * copies;
  const perDay = inB * 1e9 * size;
  return (
    <Panel title="✏️ Napkin lab: from “billions a day” to “per second”" level="model">
      <p className="dc-blurb">The defaults are the 2014 figures (reported): about <b>19 billion messages in</b> and 40 billion out per day, with roughly 147 million phones connected at peak. Move them and see what follows.</p>
      <div className="dc-two">
        <div>
          <Range label="Messages sent per day" value={inB} set={setIn} min={1} max={150} fmt={(v) => `${v} billion`} />
          <Range label="Copies delivered per message" value={copies} set={setCopies} min={1} max={10} step={0.1} fmt={(v) => `${v.toFixed(1)}×`} />
          <Range label="Busiest moment vs average" value={peak} set={setPeak} min={1} max={4} step={0.05} fmt={(v) => `${v.toFixed(2)}×`} />
          <Range label="Bytes per text message (assumed)" value={size} set={setSize} min={100} max={2000} step={50} fmt={bytes} />
        </div>
        <div>
          <Sums items={[
            [`${fmtN(avgIn)}/s`, 'messages arriving, average'],
            [`${fmtN(peakIn)}/s`, 'messages arriving, peak'],
            [`${fmtN(peakOut)}/s`, 'deliveries, peak', 'amber'],
            [bytes(perDay), 'of text per day'],
            [`${bytes(peakOut * size)}/s`, 'text leaving servers, peak'],
          ]} />
          <p className="dc-note">{bold('A day has **86,400 seconds**, so 1 billion a day is about 11,600 a second. Notice how small the text volume is next to the message count: the hard parts are **connections and operations**, not bytes.')}</p>
        </div>
      </div>
      <Sources keys={['hs']} />
    </Panel>
  );
}

/* ---------- 2. group fan-out: pairwise vs Sender Keys ---------- */
export function GroupLab() {
  const [n, setN] = useState(256);
  const [d, setD] = useState(2);
  const [size, setSize] = useState(1000);
  const [up, setUp] = useState(200);
  const [churn, setChurn] = useState(false);
  const devices = n * d - 1; // every member's devices, except the one sending
  const time = (b) => (b * 8) / (up * 1000);
  const rekey = (n - 1) * ((n - 1) * d - 1);
  return (
    <Panel title="👪 Group lab: encrypt for everyone, or once?" level="model">
      <div className="dc-two">
        <div>
          <Range label="People in the group" value={n} set={setN} min={3} max={1024} />
          <Range label="Devices per person" value={d} set={setD} min={1} max={5} />
          <Range label="Message size (text plus any media key)" value={size} set={setSize} min={100} max={10000} step={100} fmt={bytes} />
          <Range label="Sender’s upload speed" value={up} set={setUp} min={20} max={5000} step={20} fmt={(v) => `${v} kbit/s`} />
          <label className="dc-check"><input type="checkbox" checked={churn} onChange={(e) => setChurn(e.target.checked)} /> Someone has just left the group</label>
        </div>
        <div>
          <h4 className="dc-h3 dc-center">A separate ciphertext per device (pairwise)</h4>
          <Sums items={[
            [fmtN(devices), 'encryptions by the phone', 'red'],
            [bytes(devices * size), 'uploaded', 'red'],
            [secs(time(devices * size)), 'on this connection', 'red'],
          ]} />
          <h4 className="dc-h3 dc-center">Sender Key: encrypt once, server copies</h4>
          <Sums items={[
            ['1', 'encryption by the phone', 'green'],
            [bytes(size), 'uploaded', 'green'],
            [secs(time(size)), 'on this connection', 'green'],
          ]} />
          <p className="dc-note dc-center">Either way the server makes <b>{fmtN(devices)}</b> deliveries. Sender Keys save the sender’s phone, not the server.</p>
          {churn && (
            <p className="dc-lesson">{bold(`**The bill for leaving:** every Sender Key is thrown away. As each of the ${fmtN(n - 1)} remaining people next speaks, their phone first sends a new key to the other devices: up to about **${fmtN(rekey)}** small encrypted messages in total. The cost is spread out, but it grows with the square of the group.`)}</p>
          )}
        </div>
      </div>
      <Sources keys={['whitepaper']} />
    </Panel>
  );
}

/* ---------- 3. one message through storage ---------- */
function journey(days, lostAck) {
  const out = [];
  const add = (text, tone, s, v, r, tick) => out.push({ text, tone, s, v, r, tick });
  add('You tap send. The phone gives the message an ID, encrypts it, and keeps its own copy.', '', true, false, false, '🕓 pending');
  add('The server stores the ciphertext in the recipient device’s queue, then acknowledges. One tick.', 'ok', true, true, false, '✓ sent');
  if (days > 0) add('The recipient is offline. A push notification asks Apple or Google to wake the phone.', 'warn', true, true, false, '✓ sent');
  if (days > 30) {
    add('Day 30 passes and the phone has not connected. The server deletes the message.', 'bad', true, false, false, '✓ sent');
    add('It is gone from the server. You still have your copy, with a single tick, and can send it again.', 'bad', true, false, false, '✓ sent, never delivered');
    return out;
  }
  add(days > 0 ? `${days} day${days > 1 ? 's' : ''} later the phone reconnects and receives what was queued, in order.` : 'The recipient is connected, so the server forwards it at once.', '', true, true, true, '✓ sent');
  if (lostAck) {
    add('The recipient’s acknowledgement is lost as the signal drops. The server does not know it arrived, so it keeps the message.', 'warn', true, true, true, '✓ sent');
    add('On reconnect the server sends it again. The phone recognises the message ID, shows nothing new, and acknowledges again.', 'ok', true, true, true, '✓ sent');
  }
  add('The acknowledgement arrives. The server deletes its copy and tells the sender. Two ticks.', 'ok', true, false, true, '✓✓ delivered');
  return out;
}

export function JourneyLab() {
  const [days, setDays] = useState(2);
  const [lostAck, setLost] = useState(true);
  const [at, setAt] = useState(0);
  const steps = journey(days, lostAck);
  const i = Math.min(at, steps.length - 1);
  const now = steps[i];
  const change = (set) => (v) => { set(v); setAt(0); };
  return (
    <Panel title="📬 Follow one message through storage" level="model">
      <Range label="Recipient stays offline for" value={days} set={change(setDays)} min={0} max={45} fmt={(v) => (v === 0 ? 'no time (online)' : `${v} day${v > 1 ? 's' : ''}`)} />
      <label className="dc-check"><input type="checkbox" checked={lostAck} onChange={(e) => change(setLost)(e.target.checked)} /> Lose the first delivery acknowledgement</label>
      <div className="dc-places">
        <div className={`dc-place ${now.s ? 'has' : ''}`}><span>📱</span><b>Your phone</b><small>{now.tick}</small></div>
        <div className={`dc-place ${now.v ? 'has' : ''}`}><span>🗄️</span><b>Server queue</b><small>{now.v ? 'holds a ciphertext' : 'holds nothing'}</small></div>
        <div className={`dc-place ${now.r ? 'has' : ''}`}><span>📲</span><b>Their phone</b><small>{now.r ? 'has the message' : 'nothing yet'}</small></div>
      </div>
      <ol className="dc-log" aria-live="polite">
        {steps.slice(0, i + 1).map((s, k) => <li key={k} className={s.tone}>{s.text}</li>)}
      </ol>
      <div className="dc-row">
        <button className="btn small" onClick={() => setAt(i + 1)} disabled={i === steps.length - 1}>Next step ▶</button>
        <button className="btn small" onClick={() => setAt(steps.length - 1)} disabled={i === steps.length - 1}>Show all</button>
        <button className="btn small" onClick={() => setAt(0)} disabled={i === 0}>↺ Start again</button>
      </div>
      <p className="dc-note">{bold('The rule on show: **delete only after the next holder confirms**. It can deliver something twice, never zero times within the 30 days, and the message ID turns “twice” back into “once” on screen.')}</p>
      <Sources keys={['privacy']} />
    </Panel>
  );
}

/* ---------- 4. reconnect storm ---------- */
const HORIZON = 900;

/* One second per step. Rejected logins cost the server something too, so a big enough wave slows recovery itself. */
function storm(total, cap, jitter) {
  const due = new Array(HORIZON + 700).fill(0);
  const window = jitter ? Math.max(1, jitter) : 1;
  for (let t = 0; t < window; t++) due[t] = total / window;
  const series = [];
  let done = 0;
  let wasted = 0;
  let at99 = null;
  for (let t = 0; t < HORIZON; t++) {
    const tries = due[t];
    series.push(tries);
    const useful = Math.max(cap * 0.2, cap - 0.01 * Math.max(0, tries - cap));
    const ok = Math.min(tries, useful);
    const rejected = tries - ok;
    done += ok;
    wasted += rejected;
    if (rejected > 0.5) {
      // without jitter a refused phone tries again a second later; with it, at a random moment in the window
      if (jitter) for (let k = 1; k <= window; k++) due[t + k] += rejected / window;
      else due[t + 1] += rejected;
    }
    if (at99 === null && done >= total * 0.99) at99 = t + 1;
  }
  return { series, at99, wasted, peak: Math.max(...series), done };
}

export function StormLab() {
  const [phones, setPhones] = useState(20);
  const [cap, setCap] = useState(230);
  const [spread, setSpread] = useState(120);
  const total = phones * 1e6;
  const a = storm(total, cap * 1000, 0);
  const b = storm(total, cap * 1000, spread);
  const span = Math.min(HORIZON, Math.max(120, (Math.max(a.at99 ?? HORIZON, b.at99 ?? HORIZON)) + 30));
  const when = (r) => (r.at99 === null ? `over ${HORIZON / 60} min` : secs(r.at99));
  return (
    <Panel title="🌩️ Reconnect storm: a data centre blips, everyone comes back" level="model">
      <div className="dc-two">
        <div>
          <Range label="Phones disconnected at once" value={phones} set={setPhones} min={1} max={60} fmt={(v) => `${v} million`} />
          <Range label="Logins the servers can accept per second" value={cap} set={setCap} min={50} max={1000} step={10} fmt={(v) => `${v}K`} />
          <Range label="Random back-off window in the app" value={spread} set={setSpread} min={10} max={600} step={10} fmt={(v) => `${v} s`} />
          <p className="dc-note">The 2014 summary reported about 230,000 logins per second at peak. Here a refused login still costs a little work, so a large enough wave slows its own recovery.</p>
        </div>
        <div>
          <Sums items={[
            [when(a), 'to 99% back, no jitter', 'red'],
            [`${fmtN(a.peak)}/s`, 'biggest wave, no jitter', 'red'],
            [fmtN(a.wasted), 'refused attempts, no jitter', 'red'],
            [when(b), 'to 99% back, with jitter', 'green'],
            [`${fmtN(b.peak)}/s`, 'biggest wave, with jitter', 'green'],
            [fmtN(b.wasted), 'refused attempts, with jitter', 'green'],
          ]} />
        </div>
      </div>
      <Legend items={[{ label: 'retry every second, all together', color: '#ff4d57' }, { label: 'random back-off', color: '#2ecc71' }]} />
      <LineChart h={170} xMax={span} yMax={Math.max(cap * 1000, b.peak) * 3} xLabel="seconds →"
        series={[{ label: 'together', color: '#ff4d57', data: a.series.slice(0, span) }, { label: 'jitter', color: '#2ecc71', data: b.series.slice(0, span) }]}
        hlines={[{ y: cap * 1000, label: 'capacity', color: '#f5c542' }]} />
      <p className="dc-note">{bold('The red wave runs far off the top of the chart. Now try both extremes: a **very short** window leaves arrivals above capacity, and a **very long** one makes people wait when the servers are idle. A good starting window is about **phones ÷ logins per second**.')}</p>
      <Sources keys={['hs']} />
    </Panel>
  );
}
