import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { STOPS, LEGS, BUS_SEATS, maskFor, isFree, bits, bitString, emptyBus, seatMask, fill, makeRequests } from './segments.js';
import { rng } from './race.js';

const COLORS = ['#4cc9f0', '#f5c542', '#2ecc71', '#b57bff', '#ff9e3d', '#e5589b', '#6ab4ff', '#7ee0b8'];
const TRAVELLERS = 30;
const short = (i) => STOPS[i].slice(0, 3).toUpperCase();

// one seat drawn as its legs, coloured by whichever passenger occupies each
function Legs({ passengers, journey, whole }) {
  return (
    <div className="bk-legs">
      {Array.from({ length: LEGS }, (_, leg) => {
        const n = passengers.findIndex((p) => leg >= p.from && leg < p.to);
        const blocked = whole && passengers.length > 0 && n < 0; // sold but empty
        const wanted = journey != null && (journey >> leg) & 1;
        return <i key={leg} className={`${blocked ? 'blocked' : ''} ${wanted ? 'wanted' : ''}`} style={n >= 0 ? { background: COLORS[n % COLORS.length] } : undefined} />;
      })}
    </div>
  );
}

export default function SegmentLab() {
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(2);
  const [bus, setBus] = useState(emptyBus);
  const [seed, setSeed] = useState(11);
  const [msg, setMsg] = useState('Pick a journey, then tap a free seat.');

  const want = maskFor(from, to);
  const book = (i) => {
    const mask = seatMask(bus[i], 'segment');
    if (!isFree(mask, want)) {
      setMsg(`Seat ${i + 1} is taken for part of that journey: ${bitString(mask)} AND ${bitString(want)} ≠ 0.`);
      return;
    }
    setBus((b) => b.map((p, n) => (n === i ? [...p, { from, to }] : p)));
    setMsg(`Seat ${i + 1} sold ${STOPS[from]} → ${STOPS[to]}. Its legs are now ${bitString(mask | want)}.`);
  };
  const chooseFrom = (v) => { setFrom(v); if (to <= v) setTo(v + 1); };

  const compare = useMemo(() => {
    const reqs = makeRequests(TRAVELLERS, rng(seed));
    return { segment: fill(reqs, 'segment'), whole: fill(reqs, 'whole') };
  }, [seed]);

  const freeSeats = bus.filter((p) => isFree(seatMask(p, 'segment'), want)).length;
  const sqlValue = want; // bit 0 = first leg

  return (
    <section id="bk-bus" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🚌 Lab · The bus twist</span>
        <h2>One seat, several tickets</h2>
        <p>A cinema seat is either free or sold. A bus seat can be sold <b>again</b> after a passenger gets off, if the system tracks each leg of the route.</p>
      </motion.div>

      <div className="bk-two">
        <div className="panel">
          <div className="bk-route" aria-hidden="true">
            {STOPS.map((name, i) => (
              <div key={name} className={`stop ${i >= from && i <= to ? 'on' : ''} ${i < to && i >= from ? 'line' : ''}`}><i /><span>{name}</span></div>
            ))}
          </div>
          <div className="bk-journey">
            <label>Board at
              <select value={from} onChange={(e) => chooseFrom(+e.target.value)}>
                {STOPS.slice(0, -1).map((n, i) => <option key={n} value={i}>{n}</option>)}
              </select>
            </label>
            <label>Get off at
              <select value={to} onChange={(e) => setTo(+e.target.value)}>
                {STOPS.map((n, i) => (i > from ? <option key={n} value={i}>{n}</option> : null))}
              </select>
            </label>
            <span className="bk-pill">{freeSeats} of {BUS_SEATS} seats free for this journey</span>
          </div>

          <div className="bk-bus">
            {bus.map((passengers, i) => {
              const free = isFree(seatMask(passengers, 'segment'), want);
              return (
                <button key={i} className={`bk-berth ${free ? 'free' : 'taken'}`} onClick={() => book(i)} aria-label={`Seat ${i + 1}, ${free ? 'free' : 'not free'} for this journey`}>
                  <b>Seat {i + 1}</b>
                  <Legs passengers={passengers} journey={want} />
                  <small>{bitString(seatMask(passengers, 'segment'))}</small>
                </button>
              );
            })}
          </div>
          <div className="bk-leglabels">
            {Array.from({ length: LEGS }, (_, l) => <span key={l}>leg {l + 1}: {short(l)}→{short(l + 1)}</span>)}
          </div>
          <div className="bk-verdict" aria-live="polite"><span>{msg}</span></div>
          <div className="trace-nav">
            <button className="btn small ghost" onClick={() => { setBus(emptyBus()); setMsg('Bus cleared.'); }}>↺ Empty the bus</button>
          </div>
        </div>

        <div className="bk-stack">
          <div className="panel">
            <h3 className="bk-h3">The overlap test is one AND</h3>
            <div className="bk-mask">
              <span>Your journey</span>
              <div>{bits(want).map((b, i) => <b key={i} className={b ? 'on' : ''}>{b}</b>)}</div>
            </div>
            <p className="bk-blurb">One bit per leg. A seat can take you only if <code>seat_legs AND your_legs = 0</code>. Claiming it is a single conditional update, so two travellers cannot both win overlapping legs:</p>
            <pre className="bk-code">{`UPDATE trip_seat
   SET legs = legs | ${sqlValue}
 WHERE trip_id = :trip AND seat_no = :seat
   AND (legs & ${sqlValue}) = 0;
-- 1 row: yours.  0 rows: overlapping sale.`}</pre>
            <p className="bk-blurb">The screen lists leg 1 first; in the integer, leg 1 is the lowest bit. An equally valid design stores one row per leg with a unique key on <code>(trip, seat, leg)</code>, which is easier to query and audit.</p>
          </div>

          <div className="panel">
            <h3 className="bk-h3">Same {TRAVELLERS} travellers, two designs</h3>
            <div className="bk-versus">
              {[['segment', 'Sell by leg'], ['whole', 'Sell whole trip']].map(([mode, label]) => (
                <div key={mode}>
                  <b>{label}</b>
                  <motion.span key={`${seed}-${mode}`} className={`bk-big ${mode}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{compare[mode].served}</motion.span>
                  <small>travellers seated</small>
                  {compare[mode].bus.map((p, i) => <Legs key={i} passengers={p} whole={mode === 'whole'} />)}
                </div>
              ))}
            </div>
            <p className="bk-note">Hatched cells are sold but empty. The traveller stream is random and illustrative.</p>
            <div className="trace-nav"><button className="btn small" onClick={() => setSeed((s) => s + 1)}>🎲 New travellers</button></div>
          </div>
        </div>
      </div>
      <p className="sourcesnote">📘 A reference design for any inventory with stops along the way (buses, trains). It is not a claim about how redBus or any operator stores inventory.</p>
    </section>
  );
}
