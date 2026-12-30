import { useState } from 'react';
import { Badge, Chapter, Slider, Sources } from '../../casekit/ui.jsx';
import { fmt } from '../../casekit/sim.js';

const RELAY = 15000; // sessions per relay, from Discord's Maxjourney post
const SIZES = [1e3, 1e4, 1e5, 1e6];
const RATE = 1 / 3600; // one message per person per hour

export default function Lab() {
  const [pos, setPos] = useState(4); // log10 of the people online
  const [passive, setPassive] = useState(false);
  const [relays, setRelays] = useState(false);
  const n = Math.round(10 ** pos / 100) * 100;
  const cost = (size, p = passive) => size * RATE * size * (p ? 0.1 : 1);
  const helpers = relays ? Math.max(1, Math.ceil((n * (passive ? 0.1 : 1)) / RELAY)) : 0;
  const deliveries = cost(n);
  // With relays the guild process sends each message once per relay.
  const guildWork = relays ? n * RATE * helpers : deliveries;
  const LIMIT = 200e3; // sends per second one process can do (teaching number)
  const busy = guildWork / LIMIT;
  const max = Math.log10(cost(1e6, false));
  return (
    <Chapter id="lab" eyebrow="📡 Fan-out lab" title="Why big servers are not just bigger" lead="Everyone sends one message an hour. Slide the size of the community up, and watch the one process that has to tell everybody.">
      <div className="ck-two">
        <div className="panel">
          <Slider label="People online in this server" min={3} max={6} step={0.05} value={pos} text={fmt(n)} onChange={setPos} />
          <div className="ck-lab-row">
            <button className={`chip ${passive ? 'on' : ''}`} aria-pressed={passive} onClick={() => setPassive(!passive)}>{passive ? '✓ ' : ''}Passive connections</button>
            <button className={`chip ${relays ? 'on' : ''}`} aria-pressed={relays} onClick={() => setRelays(!relays)}>{relays ? '✓ ' : ''}Relays</button>
          </div>
          <div className="ck-stats">
            <div><span>Messages sent</span><b>{fmt(n * RATE)}/s</b></div><div><span>Copies delivered</span><b>{fmt(deliveries)}/s</b></div><div><span>Relays working</span><b>{helpers}</b></div>
            <div><span>Guild process busy</span><b style={{ color: busy > 1 ? '#ff6b73' : busy > 0.7 ? '#f5c542' : '#2ecc71' }}>{busy < 0.01 ? '<1' : fmt(busy * 100)}%</b></div>
          </div>
          <Badge level="model" /><Sources keys={['max']} />
        </div>
        <div className="panel">
          <h3 className="ck-h3">Copies per second at different sizes</h3>
          <div className="ck-bars">
            {SIZES.map((s) => (
              <div key={s} className="ck-bar"><span>{fmt(s)} online</span><i><b style={{ width: `${Math.max(2, (Math.log10(Math.max(1.1, cost(s))) / max) * 100)}%` }} /></i><em>{fmt(cost(s))}/s</em></div>
            ))}
          </div>
          <p className="ctl-hint" style={{ marginTop: 12 }}>Each row has 10 times more people and 100 times more copies. The bars use a logarithmic scale; otherwise only the last one would be visible.</p>
        </div>
      </div>
      <p className={`ck-verdict ${busy > 1 ? 'bad' : busy > 0.7 ? 'warn' : 'good'}`} aria-live="polite">
        {busy > 1 ? <><b>The guild process cannot keep up.</b> It uses one CPU core, so a bigger machine hardly helps. {!relays ? 'Let relays do the copying.' : 'Stop sending to people who are not looking.'}</>
          : relays ? <><b>The guild sends each message {helpers} {helpers === 1 ? 'time' : 'times'} instead of {fmt(n * (passive ? 0.1 : 1))}.</b> The relays do the rest side by side on other cores.</>
            : <><b>One process handles this comfortably.</b> Most communities never need anything more.</>}
      </p>
    </Chapter>
  );
}
