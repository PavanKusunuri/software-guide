import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { LEVELS, simulate, summarize } from './ordering.js';
import './ordering.css';

const SCALE = 0.07;
const AX = 60; const BX = 440; const TOP = 34;
const COLOR = { msg: '#4cc9f0', retry: '#f5c542', copy: '#b57bff', ack: '#2ecc71' };

export default function OrderingLab() {
  const [level, setLevel] = useState(0);
  const [loss, setLoss] = useState(25);
  const [reorder, setReorder] = useState(40);
  const [dup, setDup] = useState(15);
  const [seed, setSeed] = useState(8);
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(true);
  const raf = useRef(0);

  const sim = useMemo(() => simulate({ level, loss: loss / 100, reorder: reorder / 100, dup: dup / 100, seed }), [level, loss, reorder, dup, seed]);

  // restart playback whenever the scenario changes
  useEffect(() => { setNow(0); setPlaying(true); }, [sim]);
  useEffect(() => {
    if (!playing) return undefined;
    let last = performance.now();
    const tick = (ts) => {
      const dt = ts - last; last = ts;
      setNow((n) => {
        const next = n + dt * 0.9;
        if (next >= sim.end) { setPlaying(false); return sim.end; }
        return next;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, sim]);

  const s = summarize(sim.events, sim.n, now);
  const log = sim.events.filter((e) => e.t <= now && e.kind !== 'show').slice(-4);
  const H = TOP + sim.end * SCALE + 10;
  const y = (t) => TOP + t * SCALE;
  const done = now >= sim.end;
  const info = LEVELS[level];

  return (
    <section id="wa-ordering" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🧪 Lab · Delivery &amp; ordering</span>
        <h2>Why chat messages arrive once, in order</h2>
        <p>The network drops, delays and duplicates packets. Alice sends 8 messages to Bob. Start with nothing and add one safeguard at a time, then replay the same bad network each time.</p>
      </motion.div>

      <div className="panel ol">
        <div className="ol-levels">
          {LEVELS.map((l) => (
            <button key={l.id} className={`chip ${level === l.id ? 'on' : ''}`} onClick={() => setLevel(l.id)}>{l.icon} {l.label}</button>
          ))}
        </div>
        <p className="ol-promise"><b>{info.promise}</b> · {info.text}</p>

        <div className="ol-controls">
          <label>Packets lost: {loss}%<input type="range" min="0" max="50" value={loss} onChange={(e) => setLoss(+e.target.value)} /></label>
          <label>Packets delayed (reordered): {reorder}%<input type="range" min="0" max="80" value={reorder} onChange={(e) => setReorder(+e.target.value)} /></label>
          <label>Packets duplicated: {dup}%<input type="range" min="0" max="50" value={dup} onChange={(e) => setDup(+e.target.value)} /></label>
        </div>

        <div className="ol-main">
          <div className="ol-chart">
            <svg viewBox={`0 0 500 ${H}`} role="img" aria-label="Message sequence chart: packets travelling from Alice to Bob over time">
              <text x={AX} y="16" textAnchor="middle" fontSize="13" fontWeight="700" fill="#eef1f8">📱 Alice</text>
              <text x={BX} y="16" textAnchor="middle" fontSize="13" fontWeight="700" fill="#eef1f8">📱 Bob</text>
              <line x1={AX} x2={AX} y1={TOP - 6} y2={H} stroke="rgba(255,255,255,.2)" />
              <line x1={BX} x2={BX} y1={TOP - 6} y2={H} stroke="rgba(255,255,255,.2)" />
              <line x1="20" x2="480" y1={y(now)} y2={y(now)} stroke="rgba(255,255,255,.18)" strokeDasharray="3 5" />
              {sim.packets.filter((p) => p.t0 <= now).map((p, i) => {
                const fromX = p.type === 'ack' ? BX : AX;
                const toX = p.type === 'ack' ? AX : BX;
                const f = Math.min(1, (now - p.t0) / (p.t1 - p.t0));
                const reach = p.lost ? Math.min(f, 0.55) : f;
                const x2 = fromX + (toX - fromX) * reach;
                const y2 = y(p.t0 + (p.t1 - p.t0) * reach);
                const dead = p.lost && f >= 0.55;
                return (
                  <g key={i}>
                    <line x1={fromX} y1={y(p.t0)} x2={x2} y2={y2} stroke={COLOR[p.kind]} strokeWidth={p.type === 'ack' ? 1.6 : 2.4} strokeDasharray={p.type === 'ack' ? '4 4' : undefined} opacity=".9" />
                    {p.type === 'msg' && p.kind !== 'copy' && <text x={fromX + (fromX < 200 ? 8 : -8)} y={y(p.t0) - 3} fontSize="10" fill={COLOR[p.kind]} textAnchor={fromX < 200 ? 'start' : 'end'}>{p.kind === 'retry' ? '↻' : ''}m{p.id + 1}</text>}
                    {dead && <text x={x2} y={y2 + 4} fontSize="14" textAnchor="middle" fill="#ff3b4e" fontWeight="800">✕</text>}
                    {!p.lost && f >= 1 && p.type === 'msg' && <circle cx={toX} cy={y2} r="3.5" fill={COLOR[p.kind]} />}
                  </g>
                );
              })}
            </svg>
            <div className="ol-legend">
              <span style={{ color: COLOR.msg }}>━ message</span><span style={{ color: COLOR.retry }}>━ retry</span><span style={{ color: COLOR.copy }}>━ network duplicate</span>
              {level >= 1 && <span style={{ color: COLOR.ack }}>┅ ack</span>}<span style={{ color: '#ff3b4e' }}>✕ lost</span>
            </div>
          </div>

          <div className="ol-bob">
            <div className="ol-phone">
              <header>Bob’s screen</header>
              <div className="ol-msgs">
                {s.shown.length === 0 && <em>Nothing yet…</em>}
                {s.shown.map((id, i) => {
                  const dupe = s.shown.indexOf(id) !== i;
                  const early = s.shown.slice(0, i).some((p) => p > id);
                  return (
                    <motion.div key={i} className={`ol-bubble ${dupe ? 'dupe' : ''} ${early ? 'early' : ''}`} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }}>
                      m{id + 1}{dupe && <small>duplicate</small>}{early && !dupe && <small>out of order</small>}
                    </motion.div>
                  );
                })}
              </div>
            </div>
            <ul className="ol-log">
              {log.map((e, i) => (
                <li key={`${e.t}-${i}`}>{e.kind === 'ignored' ? `m${e.id + 1}: repeat ignored` : `m${e.id + 1}: held, still waiting for m${e.waiting + 1}`}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="ol-bar">
          <button className="btn small" onClick={() => { if (done) { setNow(0); } setPlaying(!playing || done); }}>{playing && !done ? '⏸ Pause' : done ? '↺ Replay' : '▶ Play'}</button>
          <input type="range" min="0" max={Math.round(sim.end)} value={Math.round(now)} onChange={(e) => { setPlaying(false); setNow(+e.target.value); }} aria-label="Timeline" />
          <button className="btn small ghost" onClick={() => setSeed((x) => x + 1)}>🎲 New network luck</button>
        </div>

        <div className="ol-stats">
          <div><small>Delivered to Bob</small><b className={s.delivered === sim.n ? 'green' : 'red'}>{s.delivered} / {sim.n}</b></div>
          <div><small>Lost for good</small><b className={done && s.missing ? 'red' : ''}>{done ? s.missing : '…'}</b></div>
          <div><small>Shown twice</small><b className={s.dups ? 'red' : ''}>{s.dups}</b></div>
          <div><small>Out of order</small><b className={s.outOfOrder ? 'red' : ''}>{s.outOfOrder}</b></div>
        </div>

        <div className="ol-lesson"><b>Try this:</b> level 1 fixes loss but Bob may now see repeats, because a lost <i>ack</i> looks the same as a lost message. Level 2 fixes the repeats, yet messages can still swap places. Level 3 holds early messages until the gap fills, so the chat reads correctly. Real apps add one more trick: a gap that never fills is eventually requested from the server rather than waited on forever, and on reconnect the app asks “what is the last message I have?” and fetches the rest.</div>
      </div>
    </section>
  );
}
