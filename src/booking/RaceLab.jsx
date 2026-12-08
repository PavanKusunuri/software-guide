import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { STRATEGIES, DUEL, ROWS, COLS, SEATS, seatName, makeCrowd, runRace } from './race.js';

const PLAY_MS = 3600; // how long a replay takes on screen, whatever the simulated duration

function Duel({ strategy }) {
  const steps = DUEL[strategy];
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  useEffect(() => { setI(0); setAuto(false); }, [strategy]);
  useEffect(() => {
    if (!auto) return;
    if (i >= steps.length - 1) { setAuto(false); return; }
    const id = setTimeout(() => setI(i + 1), 2600);
    return () => clearTimeout(id);
  }, [auto, i, steps]);

  const step = steps[Math.min(i, steps.length - 1)];
  const person = (key, name, face) => {
    const state = step[key];
    return (
      <div className={`bk-person ${step.who === key ? 'acting' : ''} ${state || ''}`}>
        <span className="face">{face}</span>
        <b>{name}</b>
        <small>{state === 'won' ? '🎟️ has a ticket' : state === 'lost' ? 'seat taken' : state === 'waiting' ? '⏳ waiting' : step.who === key ? 'acting…' : 'wants C4'}</small>
      </div>
    );
  };
  const seatText = { free: 'AVAILABLE', locked: '🔒 ROW LOCKED', held: '⏱ HELD', sold: 'BOOKED', double: '💥 SOLD TWICE' }[step.seat];

  return (
    <div className="panel bk-duel">
      <h3>🐢 Slow motion: two people, one seat</h3>
      <div className="bk-duel-stage">
        {person('a', 'Asha', '👩🏽')}
        <motion.div key={step.seat} className={`bk-bigseat ${step.seat}`} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300 }}>
          <b>C4</b>
          <small>{seatText}</small>
        </motion.div>
        {person('b', 'Ravi', '👨🏽')}
      </div>
      <ol className="bk-timeline">
        {steps.map((s, n) => (
          <li key={s.text} className={n === i ? 'on' : n < i ? 'past' : ''}>
            <button onClick={() => { setAuto(false); setI(n); }}><i className={s.who}>{s.who === 'a' ? 'A' : 'R'}</i><span>{s.text}</span></button>
          </li>
        ))}
      </ol>
      <div className="trace-nav">
        <button className="btn small" disabled={i === 0} onClick={() => { setAuto(false); setI(i - 1); }}>← Back</button>
        <button className="btn small" onClick={() => { if (!auto && i === steps.length - 1) setI(0); setAuto((a) => !a); }}>{auto ? '⏸ Pause' : '▶ Play'}</button>
        <button className="btn small" disabled={i === steps.length - 1} onClick={() => { setAuto(false); setI(i + 1); }}>Next →</button>
      </div>
    </div>
  );
}

export default function RaceLab() {
  const [strategy, setStrategy] = useState('naive');
  const [size, setSize] = useState(60);
  const [seed, setSeed] = useState(7);
  const [run, setRun] = useState(0); // bumps on every replay
  const [clock, setClock] = useState(null); // simulated ms, null = not started
  const reduced = useReducedMotion();

  const crowd = useMemo(() => makeCrowd(size, seed), [size, seed]);
  const results = useMemo(() => Object.fromEntries(Object.keys(STRATEGIES).map((k) => [k, runRace(k, crowd)])), [crowd]);
  const result = results[strategy];

  // changing the inputs puts the hall back to "before the sale"
  useEffect(() => { setClock(null); setRun(0); }, [crowd, strategy]);

  useEffect(() => {
    if (!run) return;
    if (reduced) { setClock(result.duration); return; }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / PLAY_MS);
      setClock(p * result.duration);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const demand = useMemo(() => {
    const d = Array(SEATS).fill(0);
    crowd.forEach((c) => { d[c.seat] += 1; });
    return d;
  }, [crowd]);

  const seats = Array.from({ length: SEATS }, () => ({ books: 0, held: false, waiting: 0, rejects: 0 }));
  if (clock != null) {
    for (const e of result.events) {
      if (e.t > clock) break;
      const s = seats[e.seat];
      if (e.kind === 'book') s.books += 1;
      else if (e.kind === 'hold') s.held = true;
      else if (e.kind === 'wait') s.waiting += 1;
      else s.rejects += 1;
    }
  }
  const finished = clock != null && clock >= result.duration;
  const live = {
    issued: seats.reduce((a, s) => a + s.books, 0),
    double: seats.reduce((a, s) => a + Math.max(0, s.books - 1), 0),
    rejected: seats.reduce((a, s) => a + s.rejects, 0),
  };
  const st = STRATEGIES[strategy];

  return (
    <section id="bk-race" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🏁 Lab · Concurrency</span>
        <h2>The seat race</h2>
        <p>Everyone wants the middle of the hall at the same instant. Pick how the server claims a seat, then open the sale.</p>
      </motion.div>

      <div className="bk-tabs" role="tablist" aria-label="Seat claiming strategy">
        {Object.entries(STRATEGIES).map(([k, v]) => (
          <button key={k} role="tab" aria-selected={strategy === k} className={`bk-tab ${strategy === k ? 'on' : ''} ${v.safe ? 'safe' : 'unsafe'}`} onClick={() => setStrategy(k)}>
            <b>{v.label}</b><small>{v.short}</small>
          </button>
        ))}
      </div>

      <div className="bk-two">
        <div className="panel">
          <div className="bk-hall-head">
            <label>
              <span>Buyers at once: <b className="knob-val">{size}</b></span>
              <input type="range" min="2" max="200" value={size} onChange={(e) => setSize(+e.target.value)} />
            </label>
            <button className="btn primary" onClick={() => { setClock(0); setRun((r) => r + 1); }}>{clock == null ? '▶ Open the sale' : '↻ Replay'}</button>
            <button className="btn ghost" onClick={() => setSeed((s) => s + 1)}>🎲 New crowd</button>
          </div>

          <div className="bk-screen">SCREEN</div>
          <div className="bk-hall" style={{ '--cols': COLS }}>
            {ROWS.map((r, ri) =>
              Array.from({ length: COLS }, (_, c) => {
                const i = ri * COLS + c;
                const s = seats[i];
                const state = s.books > 1 ? 'double' : s.books === 1 ? 'sold' : s.held ? 'held' : 'free';
                return (
                  <div key={i} className={`bk-seat ${state}`} title={`${seatName(i)}: ${demand[i]} want it${s.books ? `, ${s.books} ticket(s) issued` : ''}`}>
                    <b>{seatName(i)}</b>
                    <small>{s.books > 1 ? `×${s.books} 💥` : s.books === 1 ? '✓' : clock == null && demand[i] ? `${demand[i]}👤` : ''}</small>
                    {s.waiting > 0 && !finished && s.waiting > s.books + s.rejects - 1 && <em>⏳</em>}
                    <AnimatePresence>
                      {s.rejects > 0 && !finished && (
                        <motion.i key={s.rejects} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -18 }} transition={{ duration: 0.7 }}>✕</motion.i>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }),
            )}
          </div>
          <div className="bk-legend">
            <span><i className="free" /> free</span><span><i className="held" /> held</span><span><i className="sold" /> booked once</span><span><i className="double" /> double booked</span>
          </div>

          <div className={`bk-verdict ${finished ? (result.stats.doubleSold ? 'bad' : 'good') : ''}`} aria-live="polite">
            {clock == null ? (
              <span>{size} buyers are poised. Numbers on the seats show how many want each one.</span>
            ) : (
              <span>
                <b>{live.issued}</b> tickets issued · <b className={live.double ? 'red' : ''}>{live.double}</b> double bookings · <b>{live.rejected}</b> told “seat taken”
                {finished && (result.stats.doubleSold
                  ? ' — people will arrive to find someone else in their chair.'
                  : st.safe ? ' — every wanted seat sold exactly once.' : ' — you got lucky this time. Add buyers or draw a new crowd.')}
              </span>
            )}
          </div>
        </div>

        <div className="bk-stack">
          <div className="panel">
            <span className={`bk-flag ${st.safe ? 'safe' : 'unsafe'}`}>{st.safe ? '✓ Never double-books' : '✗ Double-books under load'}</span>
            <pre className="bk-code">{st.code}</pre>
            <p className="bk-blurb">{st.blurb}</p>
          </div>
          <Duel strategy={strategy} />
        </div>
      </div>

      <div className="panel bk-compare">
        <h3>Same crowd of {size}, four designs</h3>
        <div className="bk-scroll">
          <table>
            <thead>
              <tr><th>Design</th><th>Tickets / seats</th><th>Double bookings</th><th>Database transactions</th><th>Most waiting at once</th><th>Time to hear “no”</th></tr>
            </thead>
            <tbody>
              {Object.entries(results).map(([k, r]) => (
                <tr key={k} className={strategy === k ? 'on' : ''} onClick={() => setStrategy(k)}>
                  <th><button onClick={() => setStrategy(k)}>{STRATEGIES[k].label}</button></th>
                  <td>{r.stats.issued} / {r.stats.seatsSold}</td>
                  <td className={r.stats.doubleSold ? 'red' : 'green'}>{r.stats.doubleSold}</td>
                  <td>{r.stats.dbTx}</td>
                  <td>{r.stats.maxWaiting}</td>
                  <td>{r.stats.rejected ? `~${r.stats.loserMs} ms` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="bk-note">🧪 A teaching model with illustrative timings (40 ms between reading and writing; 1 ms for an in-memory claim). The ordering is the lesson, not the milliseconds.</p>
      </div>
    </section>
  );
}
