import { useState } from 'react';
import { Badge, Chapter, Slider, Sources } from '../../casekit/ui.jsx';
import { fmt } from '../../casekit/sim.js';

// events per second (thousands) and the deadline each type must meet, in hours
const TYPES = [
  { id: 'play', name: 'Song played', note: 'pays artists', rate: 400, due: 4 },
  { id: 'metric', name: 'Daily active users', note: 'company figures', rate: 200, due: 24 },
  { id: 'tap', name: 'Button tapped', note: 'nice to know', rate: 400, due: 72 },
];
const HOURS = 6; // the flood lasts this long

/** Hours needed to finish each type's events, sharing one queue or with capacity reserved per type. */
function delays(flood, capacity, lanes) {
  const rates = TYPES.map((t) => t.rate * (t.id === 'tap' ? flood : 1));
  const total = rates.reduce((a, b) => a + b, 0);
  const normal = TYPES.reduce((a, t) => a + t.rate, 0);
  return TYPES.map((t, i) => {
    const load = lanes ? rates[i] : total;
    const cap = lanes ? (capacity * t.rate) / normal : capacity;
    const backlog = Math.max(0, load - cap) * HOURS;
    return { ...t, now: rates[i], hours: backlog / cap };
  });
}

export default function Lab() {
  const [flood, setFlood] = useState(10);
  const [cap, setCap] = useState(1300);
  const [lanes, setLanes] = useState(false);
  const rows = delays(flood, cap, lanes);
  const late = rows.filter((r) => r.hours > r.due);
  const play = rows[0];
  return (
    <Chapter id="lab" eyebrow="🛣️ Lanes lab" title="One noisy event, one shared road" lead="A buggy release floods the system with “button tapped” for six hours. Who gets stuck in the traffic jam?">
      <div className="ck-two">
        <div className="panel">
          <div className="ck-lab-row" role="group" aria-label="Queue design">
            <button className={`chip ${lanes ? '' : 'on'}`} aria-pressed={!lanes} onClick={() => setLanes(false)}>One shared queue</button>
            <button className={`chip ${lanes ? 'on' : ''}`} aria-pressed={lanes} onClick={() => setLanes(true)}>One lane per type</button>
          </div>
          <Slider label="“Button tapped” compared with normal" min={1} max={30} step={1} value={flood} text={`${flood}×`} onChange={setFlood} />
          <Slider label="Processing capacity" min={1000} max={12000} step={100} value={cap} text={`${fmt(cap * 1000)} events/s`} onChange={setCap} />
          <p className="ctl-hint">Normal traffic is 1M events a second. With lanes, each type keeps its normal share of the capacity.</p>
          <Badge level="model" /><Sources keys={['events']} />
        </div>
        <div className="panel">
          <h3 className="ck-h3">How late is each type when the flood ends?</h3>
          <div className="ck-bars">
            {rows.map((r) => {
              const bad = r.hours > r.due;
              return (
                <div key={r.id} className="ck-bar">
                  <span><b>{r.name}</b><br /><small className="ctl-hint">{r.note}, due in {r.due} h</small></span>
                  <i><b style={{ width: `${Math.min(100, (r.hours / r.due) * 100)}%`, background: bad ? '#ff3b4e' : '#2ecc71' }} /></i>
                  <em style={{ color: bad ? '#ff6b73' : '#2ecc71' }}>{r.hours < 0.1 ? 'on time' : `${r.hours.toFixed(1)} h`}</em>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className={`ck-verdict ${play.hours > play.due ? 'bad' : late.length ? 'warn' : 'good'}`} aria-live="polite">
        {play.hours > play.due ? <><b>Artists’ payments are late because of button taps.</b> In a shared queue everything waits behind the noise. Try separate lanes with the same capacity.</>
          : lanes && flood > 1 ? <><b>The jam stays in its own lane.</b> {late.length ? 'Button taps miss their deadline, and nobody is harmed.' : 'Every type meets its deadline.'} You did not need any extra servers.</>
            : <><b>Everything is on time.</b> {flood > 1 ? 'But you are paying for enough capacity to process a bug.' : 'Now raise the flood.'}</>}
      </p>
    </Chapter>
  );
}
