import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { LANES, STATES, FLOWS } from './flows.js';

const LANE_W = 150;
const ROW_H = 46;
const TOP = 62;
const laneX = (id) => LANES.findIndex((l) => l.id === id) * LANE_W + LANE_W / 2;

function Sequence({ steps, at, onPick }) {
  const width = LANES.length * LANE_W;
  const height = TOP + steps.length * ROW_H + 10;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="bk-seq" role="img" aria-label="Message sequence of the selected scenario">
      {LANES.map((l) => (
        <g key={l.id}>
          <line x1={laneX(l.id)} x2={laneX(l.id)} y1={46} y2={height} stroke="rgba(255,255,255,.12)" strokeDasharray="3 6" />
          <text x={laneX(l.id)} y={18} textAnchor="middle" fontSize="18">{l.icon}</text>
          <text x={laneX(l.id)} y={38} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#cdd3e1">{l.name}</text>
        </g>
      ))}
      {steps.map((s, i) => {
        const y = TOP + i * ROW_H + 18;
        const x1 = laneX(s.from);
        const x2 = laneX(s.to);
        const self = s.from === s.to;
        const dir = x2 > x1 ? 1 : -1;
        const current = i === at;
        const color = s.bad ? '#ff3b4e' : current ? '#4cc9f0' : '#8f9bb3';
        const path = self ? `M${x1},${y - 8} h26 v18 h-22` : `M${x1},${y} L${x2 - dir * 4},${y}`;
        const head = self ? `M${x1 + 11},${y + 5} L${x1 + 2},${y + 10} L${x1 + 11},${y + 15}` : `M${x2 - dir * 11},${y - 5} L${x2 - dir * 2},${y} L${x2 - dir * 11},${y + 5}`;
        // keep labels inside the drawing at the outer lanes
        let tx = (x1 + x2) / 2;
        let anchor = 'middle';
        if (self) {
          const last = x1 > width - LANE_W;
          tx = last ? x1 - 8 : x1 + 34;
          anchor = last ? 'end' : 'start';
        }
        return (
          <g key={i} opacity={i <= at ? (current ? 1 : 0.55) : 0.13} onClick={() => onPick(i)} style={{ cursor: 'pointer' }}>
            <rect x="0" y={y - 24} width={width} height={ROW_H - 2} rx="8" fill={current ? 'rgba(76,201,240,.08)' : 'transparent'} />
            <path d={path} fill="none" stroke={color} strokeWidth={current ? 2.4 : 1.6} />
            <path d={head} fill="none" stroke={color} strokeWidth={current ? 2.4 : 1.6} />
            <text x={tx} y={self ? y + 4 : y - 7} textAnchor={anchor} fontSize="12" fill={s.bad ? '#ff8a93' : '#eef1f8'} fontWeight={current ? 700 : 400}>{s.msg}</text>
            {current && !self && (
              <motion.circle key={`${i}-${s.msg}`} r="5" cy={y} fill={color} initial={{ cx: x1 }} animate={{ cx: x2 }} transition={{ duration: 0.8, ease: 'easeInOut' }} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

const SEAT_TONE = (seat) => (/DOUBLE|Stuck/.test(seat) ? 'bad' : /Booked|Sold/.test(seat) ? 'good' : /Held/.test(seat) ? 'warn' : '');
const MONEY_TONE = (money) => (/TWICE|2 tickets|no ticket|Both/.test(money) ? 'warn' : '');

export default function FlowLab() {
  const [id, setId] = useState('happy');
  const [safe, setSafe] = useState(true);
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(false);

  const flow = FLOWS.find((f) => f.id === id);
  const steps = safe || !flow.unsafe ? flow.safe : flow.unsafe;
  const i = Math.min(at, steps.length - 1);
  const s = steps[i];

  // on narrow screens the drawing scrolls sideways, so keep the current arrow in view
  const scroller = useRef(null);
  useEffect(() => {
    const box = scroller.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    const middle = (laneX(s.from) + laneX(s.to)) / 2 / (LANES.length * LANE_W);
    box.scrollTo({ left: middle * box.scrollWidth - box.clientWidth / 2, behavior: 'smooth' });
  }, [s]);

  useEffect(() => {
    if (!auto) return;
    if (i >= steps.length - 1) { setAuto(false); return; }
    const t = setTimeout(() => setAt(i + 1), 2400);
    return () => clearTimeout(t);
  }, [auto, i, steps]);

  const pick = (next) => { setId(next); setSafe(true); setAt(0); setAuto(false); };
  const toggleSafe = (v) => { setSafe(v); setAt(0); setAuto(false); };

  return (
    <section id="bk-flows" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🧨 Lab · Failure</span>
        <h2>When money and seats disagree</h2>
        <p>Payments are slow, networks retry and caches fail over. Step through each case, then <b>remove the safeguard</b> and see what breaks.</p>
      </motion.div>

      <div className="trace-tabs bk-center">
        {FLOWS.map((f) => (
          <button key={f.id} className={`chip wide ${id === f.id ? 'on' : ''}`} onClick={() => pick(f.id)}>{f.label}</button>
        ))}
      </div>

      <div className="panel bk-flowhead">
        <p>{flow.summary}</p>
        {flow.unsafe && (
          <div className="bk-switch" role="group" aria-label="Safeguard">
            <span>Safeguard: <b>{flow.guard}</b></span>
            <button className={`chip wide ${safe ? 'on' : ''}`} aria-pressed={safe} onClick={() => toggleSafe(true)}>🛡️ With it</button>
            <button className={`chip wide ${!safe ? 'on danger' : ''}`} aria-pressed={!safe} onClick={() => toggleSafe(false)}>🧨 Without it</button>
          </div>
        )}
      </div>

      <div className="bk-two flow">
        <div className="panel bk-scroll" ref={scroller}>
          <Sequence steps={steps} at={i} onPick={(n) => { setAuto(false); setAt(n); }} />
        </div>
        <div className="bk-stack bk-sticky">
          <div className={`panel bk-explain ${s.bad ? 'bad' : ''}`} aria-live="polite">
            <div className="trace-num">{i + 1}<small>/{steps.length}</small></div>
            <b>{s.msg}</b>
            <p>{s.note}</p>
            <div className="trace-nav">
              <button className="btn small" disabled={i === 0} onClick={() => { setAuto(false); setAt(i - 1); }}>← Back</button>
              <button className="btn small" onClick={() => { if (!auto && i === steps.length - 1) setAt(0); setAuto((a) => !a); }}>{auto ? '⏸ Pause' : '▶ Play'}</button>
              <button className="btn small" disabled={i === steps.length - 1} onClick={() => { setAuto(false); setAt(i + 1); }}>Next →</button>
            </div>
          </div>
          <div className="panel bk-state">
            <h3>State after this step</h3>
            <dl>
              <dt>🪑 Seat C4</dt><dd><span className={`bk-pill ${SEAT_TONE(s.seat)}`}>{s.seat}</span></dd>
              <dt>💰 Money</dt><dd><span className={`bk-pill ${MONEY_TONE(s.money)}`}>{s.money}</span></dd>
              <dt>🧾 Booking</dt>
              <dd className="bk-states">
                {STATES.map((st) => <span key={st.id} className={s.booking === st.id ? 'on' : ''}>{st.label}</span>)}
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
