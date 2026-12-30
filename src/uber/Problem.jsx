import { useState } from 'react';
import Chapter from './Chapter.jsx';
import Flow from './Flow.jsx';
import { Badge, Sources } from './Badge.jsx';
import { fmt } from '../sim/netflix.js';

const HEADLINES = [
  { value: '4.1 billion', label: 'trips in July–September 2026 (rides and deliveries)', level: 'documented', src: 'q3' },
  { value: '215M', label: 'monthly active platform consumers, same quarter', level: 'documented', src: 'q3' },
  { value: '40M+', label: 'trips a day, from the results for late 2025', level: 'reported', src: 'q4' },
  { value: '1M / sec', label: 'location writes the 2015 design aimed to handle', level: 'reported', src: 'talk' },
];

const REQUIREMENTS = {
  must: [
    'Show the cars near a rider',
    'Quote a price and an arrival time before the rider commits',
    'Match the request to a suitable driver and offer it to them',
    'Track the trip from pickup to drop-off',
    'Charge the rider and pay the driver',
    'Keep a record that support, safety and regulators can trust',
  ],
  be: [
    'Fast: a match within seconds',
    'Available: one failed server must not stop a city',
    'Exact about who is on which trip',
    'Able to absorb a sudden local spike',
    'Cheap enough that infrastructure is a tiny part of each fare',
    'Relaxed where nobody is harmed: a car icon a few seconds old is fine',
  ],
};

function Napkin() {
  const [drivers, setDrivers] = useState(2);
  const [every, setEvery] = useState(4);
  const [trips, setTrips] = useState(45);
  const writes = (drivers * 1e6) / every;
  const tripRate = (trips * 1e6) / 86_400;
  const tbPerDay = (writes * 86_400 * 100) / 1e12; // about 100 bytes per update
  const slider = (label, value, set, min, max, step, unit) => (
    <label className="ub-range">
      <span>{label} <b>{value}{unit}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
    </label>
  );
  return (
    <div className="panel">
      <div className="ub-head"><h3 className="ub-h3">🧮 Back of the envelope</h3><Badge level="model" /></div>
      <div className="ub-two">
        <div>
          {slider('Drivers online at once', drivers, setDrivers, 0.1, 5, 0.1, 'M')}
          {slider('Each reports its position every', every, setEvery, 1, 30, 1, ' s')}
          {slider('Trips per day', trips, setTrips, 1, 100, 1, 'M')}
        </div>
        <div className="ub-sums">
          <div><b>{fmt(writes)}</b><span>position writes per second</span></div>
          <div><b>{fmt(tripRate)}</b><span>trips created per second (average)</span></div>
          <div><b>{fmt(writes / tripRate)}×</b><span>more position writes than trips</span></div>
          <div><b>{tbPerDay.toFixed(1)} TB</b><span>of positions a day at 100 bytes each</span></div>
        </div>
      </div>
      <p className="ub-blurb">A trip is rare and precious. A position is constant and worthless a few seconds later. <b>They need completely different storage</b>, and most of the design follows from that. The defaults are assumptions, not Uber’s figures.</p>
    </div>
  );
}

export default function Problem({ onSimulate }) {
  return (
    <Chapter as="h1" id="ub-problem" eyebrow="💼 Chapter 1 · The business problem · Uber" title="Tap once. A car is already on its way."
      lead="That promise is the business. It is hard because the thing being sold is a moving person, demand is local and sudden, and money and safety are involved.">
      <div className="ub-intro">
        <div className="legend">{['documented', 'reported', 'general', 'model'].map((l) => <Badge key={l} level={l} />)}</div>
        <p>This is a <b>reference design built next to what Uber has published</b>. Much of how Uber works today is not public. Claims are tagged, and every capacity and price inside the simulator is invented for teaching.</p>
        <button className="btn primary" onClick={onSimulate}>🎮 Skip to the simulator</button>
      </div>

      <div className="ub-headlines">
        {HEADLINES.map((h) => (
          <div key={h.value} className="panel">
            <b>{h.value}</b>
            <span>{h.label}</span>
            <Badge level={h.level} />
            <Sources keys={[h.src]} />
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="ub-head"><h3 className="ub-h3">Who needs what, and who pays</h3><Badge level="general" /></div>
        <Flow id="ub-biz" height={190} label="Riders request, drivers drive, the platform matches them, takes the fare and pays the driver"
          nodes={[
            ['rider', 90, 50, '🧍 Riders', 'a car soon, fair price', 'user'],
            ['app', 380, 95, '🚕 The platform', 'match, price, track', 'hot'],
            ['driver', 670, 50, '🚗 Drivers', 'steady trips, fair pay', 'user'],
            ['fare', 90, 150, '💳 Fare', 'rider pays', 'data'],
            ['payout', 670, 150, '💰 Payout', 'fare less a service fee', 'new'],
          ]}
          edges={[['rider', 'app', 'request'], ['app', 'driver', 'offer'], ['fare', 'app'], ['app', 'payout'], ['rider', 'fare', null, 'dashed'], ['payout', 'driver', null, 'dashed']]} />
        <p className="ub-blurb">It is a <b>two-sided marketplace</b>: too few drivers and riders leave, too few riders and drivers leave. Dynamic pricing is the lever that pulls the two back into balance.</p>
      </div>

      <div className="ub-two">
        <div className="panel">
          <h3 className="ub-h3">It must do</h3>
          <ul className="ub-list">{REQUIREMENTS.must.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
        <div className="panel">
          <h3 className="ub-h3">It must be</h3>
          <ul className="ub-list">{REQUIREMENTS.be.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      </div>

      <Napkin />
    </Chapter>
  );
}
