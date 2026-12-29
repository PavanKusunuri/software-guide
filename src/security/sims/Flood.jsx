/* A live flood. Every dot is a request with a real sender, a real token bucket and a real queue. */
import { useEffect, useRef, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat } from '../../playbook/ui.jsx';
import { prefersReduced, useLoop, useOnScreen } from './live.js';

const USERS = 40; const USER_RATE = 0.25;           // 40 people, 1 request every 4 s each = 10 dots/s
const ATTACK = {
  off: { n: 0, rate: 0 },
  loud: { n: 6, rate: 10 },                         // 6 machines, each very fast   = 60 dots/s
  wide: { n: 300, rate: 0.2 },                      // 300 machines, each very slow = 60 dots/s
};
const LIMIT = { rate: 1, burst: 2 };                // per sender: 1 request/s, small burst
const EDGE_CATCH = 0.93;
const CAP = 22; const QUEUE = 40;                   // the server answers 22 dots/s and can hold 40
const X = { edge: 0.4, limit: 0.62, server: 0.86 };
const fresh = () => ({ dots: [], fx: [], buckets: {}, queue: [], work: 0, t: 0, done: [], owe: { u: 0, b: 0 }, seed: 0 });

export function FloodSim() {
  const wrap = useRef(null); const cv = useRef(null);
  const visible = useOnScreen(wrap);
  const [playing, setPlaying] = useState(() => !prefersReduced());
  const [attack, setAttack] = useState('off');
  const [edge, setEdge] = useState(false);
  const [limit, setLimit] = useState(false);
  const [size, setSize] = useState({ w: 640, h: 340 });
  const [m, setM] = useState({ ok: 100, load: 0, wait: 80, blocked: 0 });
  const world = useRef(fresh());
  const tick = useRef(0);

  useEffect(() => {
    const el = wrap.current; if (!el) return undefined;
    const fit = () => setSize({ w: Math.max(280, el.clientWidth), h: el.clientWidth < 520 ? 300 : 340 });
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const spawn = (w, bot) => {
    const n = bot ? ATTACK[attack].n : USERS;
    const who = Math.floor(Math.random() * n);
    const y0 = bot ? 0.58 + (who / n) * 0.36 : 0.12 + (who / n) * 0.3;
    w.seed += 1;
    w.dots.push({ id: w.seed, bot, who: `${bot ? attack : 'u'}${who}`, x: 0.09, y: y0, y0, v: 0.3 + Math.random() * 0.1, past: 0 });
  };

  const step = (dt) => {
    const w = world.current; w.t += dt;
    w.owe.u += USERS * USER_RATE * dt; w.owe.b += ATTACK[attack].n * ATTACK[attack].rate * dt;
    while (w.owe.u >= 1) { spawn(w, false); w.owe.u -= 1; }
    while (w.owe.b >= 1) { spawn(w, true); w.owe.b -= 1; }
    const end = (d, res) => { w.done.push({ t: w.t, bot: d.bot, res }); };
    w.dots = w.dots.filter((d) => {
      d.x += d.v * dt;
      const k = Math.min(1, Math.max(0, (d.x - 0.09) / (X.server - 0.09)));
      d.y = d.y0 + (0.5 + (d.y0 - 0.5) * 0.18 - d.y0) * k * k * (3 - 2 * k);
      if (d.past < 1 && d.x >= X.edge) {
        d.past = 1;
        if (edge && d.bot && Math.random() < EDGE_CATCH) { w.fx.push({ x: X.edge, y: d.y, t: 0, c: '#ff3b4e' }); end(d, 'edge'); return false; }
      }
      if (d.past < 2 && d.x >= X.limit) {
        d.past = 2;
        if (limit) {
          const b = w.buckets[d.who] || (w.buckets[d.who] = { n: LIMIT.burst, t: w.t });
          b.n = Math.min(LIMIT.burst, b.n + (w.t - b.t) * LIMIT.rate); b.t = w.t;
          if (b.n < 1) { w.fx.push({ x: X.limit, y: d.y, t: 0, c: '#f5c542' }); end(d, '429'); return false; }
          b.n -= 1;
        }
      }
      if (d.x >= X.server - 0.05) {
        if (w.queue.length >= QUEUE) { w.fx.push({ x: X.server - 0.05, y: d.y, t: 0, c: '#7c879d' }); end(d, 'drop'); return false; }
        w.queue.push(d); return false;
      }
      return true;
    });
    w.work = Math.min(w.work + CAP * dt, Math.max(1, w.queue.length));
    while (w.work >= 1 && w.queue.length) { const d = w.queue.shift(); w.work -= 1; end(d, 'ok'); if (!d.bot) w.fx.push({ x: X.server, y: 0.3, t: 0, c: '#3ddc84', up: true }); }
    w.fx = w.fx.filter((f) => { f.t += dt * 2.2; return f.t < 1; });
    w.done = w.done.filter((d) => w.t - d.t < 5);
  };

  const draw = () => {
    const c = cv.current; if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); const { w: W, h: H } = size;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const g = c.getContext('2d'); const w = world.current;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0a0c16'; g.fillRect(0, 0, W, H); // stays dark in the light theme, which only restyles CSS and SVG
    const small = W < 520;
    const text = (s, x, y, col = '#9aa4b8', px = 12, bold = 600, align = 'center') => { g.font = `${bold} ${px}px Inter, system-ui, sans-serif`; g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y); };
    // gates
    [[X.edge, edge, small ? '🌍 Edge' : '🌍 Edge filter', '61,220,132'], [X.limit, limit, small ? '🚦 Limit' : '🚦 Rate limiter', '245,197,66']].forEach(([x, on, label, rgb]) => {
      g.save(); g.lineWidth = on ? 5 : 1.5; g.strokeStyle = on ? `rgba(${rgb},.85)` : 'rgba(255,255,255,.18)';
      if (on) { g.shadowColor = `rgb(${rgb})`; g.shadowBlur = 14; } else g.setLineDash([5, 6]);
      g.beginPath(); g.moveTo(x * W, 34); g.lineTo(x * W, H - 16); g.stroke(); g.restore();
      text(on ? label : `${label} (off)`, x * W, 20, on ? '#eef1f8' : '#8b94a9', small ? 10.5 : 12.5, 700);
    });
    // senders
    text('👥', W * 0.05, H * 0.24, '#fff', 22);
    text('customers', small ? 4 : W * 0.05, H * 0.24 + 18, '#8fdcf5', 11, 700, small ? 'left' : 'center');
    if (attack !== 'off') { text('🤖', W * 0.05, H * 0.76, '#fff', 22); text('bots', W * 0.05, H * 0.76 + 18, '#ff9aa2', 11, 700); }
    // requests
    w.dots.forEach((d) => { g.beginPath(); g.fillStyle = d.bot ? '#ff4d5e' : '#4cc9f0'; g.globalAlpha = d.bot ? 0.8 : 1; g.arc(d.x * W, d.y * H, d.bot ? 3 : 4.2, 0, 7); g.fill(); });
    g.globalAlpha = 1;
    // server with its queue
    const full = w.queue.length / QUEUE; const col = full > 0.9 ? '#ff3b4e' : full > 0.4 ? '#f5c542' : '#3ddc84';
    const bw = small ? 66 : 92; const bh = 112; const bx = Math.min(X.server * W - bw * 0.35, W - bw - 6); const by = H / 2 - bh / 2;
    g.fillStyle = '#12172a'; g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.fill(); g.stroke();
    g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.clip(); g.fillStyle = `${col}44`; g.fillRect(bx, by + bh * (1 - full), bw, bh * full); g.restore();
    text(full > 0.9 ? '🔥' : '🖥️', bx + bw / 2, by + 50, '#fff', 28);
    text('Server', bx + bw / 2, by + 74, '#eef1f8', 13, 700); text(`${small ? "" : "queue "}${w.queue.length}/${QUEUE}`, bx + bw / 2, by + 92, '#c3cada', 11);
    // effects
    w.fx.forEach((f) => { g.globalAlpha = 1 - f.t; g.strokeStyle = f.c; g.lineWidth = 2; g.beginPath(); if (f.up) { text('✓', f.x * W + 12, f.y * H - f.t * 22, '#3ddc84', 15, 800); } else { g.arc(f.x * W, f.y * H, 3 + f.t * 11, 0, 7); g.stroke(); } });
    g.globalAlpha = 1;
  };

  const measure = () => {
    const w = world.current;
    const u = w.done.filter((d) => !d.bot); const span = Math.min(5, Math.max(1, w.t));
    setM({
      ok: u.length ? (u.filter((d) => d.res === 'ok').length / u.length) * 100 : 100,
      load: (w.done.filter((d) => d.res === 'ok' || d.res === 'drop').length / span / CAP) * 100,
      wait: 80 + (w.queue.length / CAP) * 1000,
      blocked: w.done.filter((d) => d.res === 'edge' || d.res === '429').length / span,
    });
  };

  useLoop((dt) => {
    step(dt); draw();
    tick.current += dt; if (tick.current > 0.25) { tick.current = 0; measure(); }
  }, playing && visible);
  useEffect(() => { draw(); });

  const down = m.ok < 80;
  const say = attack === 'off' ? 'A quiet day: 40 customers, and the server has time to spare. Now start an attack.'
    : attack === 'loud' ? (limit ? '✅ Each machine sends far too much, so the rate limiter spots it and cuts it off.' : edge ? '✅ The edge filter drops most of the junk before it gets near your server.' : '💥 Six machines send more than everyone else together. The queue is full, and customers are turned away.')
      : edge ? '✅ The edge filter looks at how the traffic behaves, not only how much each sender sends.' : limit ? '💥 The rate limiter is on but does not help: every bot sends less than a real customer. You need the edge filter.' : '💥 300 machines, each one slow and polite. Together they fill the queue.';

  return (
    <Demo
      stage={<>
        <div className="sm-canvas" ref={wrap}><canvas ref={cv} style={{ width: size.w, height: size.h }} role="img" aria-label="Requests from customers and bots flowing towards a server" /></div>
        <p className={`pb-flag ${attack !== 'off' && !edge && !(limit && attack === 'loud') ? 'bad' : ''}`} role="status">{say}</p>
      </>}
      controls={<>
        <Seg label="Attack" value={attack} onChange={setAttack} options={[{ v: 'off', l: 'None' }, { v: 'loud', l: '6 loud bots' }, { v: 'wide', l: '300 quiet bots' }]} />
        <Check label="Edge filter (CDN / WAF)" checked={edge} onChange={setEdge} hint="Catches about 93% of bots here." />
        <Check label="Rate limiter" checked={limit} onChange={setLimit} hint="1 request per second per sender." />
        <div className="pb-row"><Btn small onClick={() => setPlaying((p) => !p)}>{playing ? '⏸ Pause' : '▶ Play'}</Btn></div>
      </>}
      stats={<>
        <Stat label="Customers served" value={`${Math.round(m.ok)}%`} tone={down ? 'bad' : m.ok < 97 ? 'warn' : 'ok'} />
        <Stat label="Server load" value={`${Math.round(m.load)}%`} tone={m.load > 100 ? 'bad' : m.load > 80 ? 'warn' : 'ok'} />
        <Stat label="Waiting time" value={m.wait >= 1000 ? `${(m.wait / 1000).toFixed(1)} s` : `${Math.round(m.wait)} ms`} tone={m.wait > 1200 ? 'bad' : m.wait > 500 ? 'warn' : 'ok'} />
        <Stat label="Blocked per second" value={Math.round(m.blocked)} />
      </>}
      note="Blue dots are customers, red dots are bots. Try “300 quiet bots” with only the rate limiter on: this is why big attacks are stopped at the edge. The speeds are scaled down so that you can watch them."
    />
  );
}
