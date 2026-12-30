import { useState } from 'react';
import { motion } from 'framer-motion';
import ArchMap from './ArchMap.jsx';
import { simulate, defaultBuild, short } from './surge.js';

export default function Surge({ study }) {
  const cfg = study.surge;
  const [build, setBuild] = useState(() => defaultBuild(cfg));
  const [rps, setRps] = useState(cfg.start);
  const sim = simulate(cfg, build, rps);
  const atPeak = rps >= cfg.max;

  const min = Math.log10(cfg.start / 4);
  const toSlider = (v) => ((Math.log10(v) - min) / (Math.log10(cfg.max) - min)) * 100;
  const fromSlider = (p) => (p >= 100 ? cfg.max : Math.round(10 ** (min + (p / 100) * (Math.log10(cfg.max) - min))));

  const set = (id, patch) => setBuild((b) => ({ ...b, [id]: { ...b[id], ...patch } }));
  const info = Object.fromEntries(study.nodes.map((n) => [n.id, n]));

  // diagram: show sources and everything switched on
  const always = study.nodes.filter((n) => !cfg.nodes.some((s) => s.id === n.id)).map((n) => n.id);
  const visible = new Set([...always, ...cfg.nodes.filter((n) => sim.nodes[n.id].on).map((n) => n.id)]);
  const state = {};
  for (const n of cfg.nodes) {
    const s = sim.nodes[n.id];
    if (!s.on) continue;
    if (n.boosts) { state[n.id] = { badge: `×${build[n.id].count}`, sub: 'adds capacity' }; continue; }
    const tone = s.failed > 0 ? 'hot' : s.util > 0.8 ? 'warm' : 'ok';
    state[n.id] = { tone, badge: `×${build[n.id].count}`, meter: s.util, sub: s.waiting > 0 ? `${short(s.waiting)}/s waiting` : `${short(s.load)}/s · ${Math.round(s.util * 100)}%` };
  }
  const flow = (a, b) => {
    const s = sim.nodes[b];
    const load = s?.load || rps;
    return { count: Math.log10(load + 1) * 1.6, bad: s?.failed ? s.failed / s.load : 0 };
  };

  return (
    <section className="section" id="cs-surge">
      <div className="section-head">
        <span className="eyebrow">Chapter 3 · Survive the surge</span>
        <h2>Handle the peak without burning money</h2>
        <p>Turn parts on, add copies, and drag traffic to the peak. Red means requests are failing; waiting is queued but safe.</p>
      </div>

      <div className="panel cs-load">
        <div className="ctl-head">
          <b>Incoming traffic</b>
          <span className="big">{short(rps)} <small>{cfg.unit}</small></span>
        </div>
        <input type="range" min="0" max="100" value={toSlider(rps)} onChange={(e) => setRps(fromSlider(+e.target.value))} aria-label="Incoming traffic" />
        <div className="btn-row">
          <button className="btn" onClick={() => setRps(cfg.start)}>Quiet day</button>
          <button className="btn danger" onClick={() => setRps(cfg.max)}>💥 Hit with peak ({short(cfg.max)}/s)</button>
          <button className="btn ghost" onClick={() => { setBuild(defaultBuild(cfg)); setRps(cfg.start); }}>Reset</button>
        </div>
      </div>

      <div className="cs-surge">
        <div className="panel cs-mapwrap">
          <ArchMap study={study} visible={visible} state={state} flow={flow} label={`${study.name} under load`} />
          <div className="cs-counters">
            <div><b className={sim.errorPct >= 0.5 ? 'red' : 'green'}>{sim.errorPct.toFixed(sim.errorPct < 10 ? 1 : 0)}%</b><small>failed</small></div>
            <div><b>{sim.latency} ms</b><small>latency (goal &lt; {cfg.sloMs})</small></div>
            <div><b>{short(sim.waiting)}/s</b><small>queued</small></div>
            <div><b>${sim.cost}</b><small>cost per hour</small></div>
          </div>
          <motion.div key={`${sim.healthy}-${atPeak}`} className={`cs-verdict ${sim.healthy ? 'good' : 'bad'}`} initial={{ scale: 0.9 }} animate={{ scale: 1 }} role="status">
            {sim.healthy
              ? atPeak ? `🏆 Peak survived for $${sim.cost}/hour. Can you do it cheaper?` : '✅ Healthy. Now push harder.'
              : `🔥 ${bottleneck(cfg, sim, info)}`}
          </motion.div>
        </div>

        <div className="panel cs-parts">
          <h3>Your parts</h3>
          {cfg.nodes.map((n) => {
            const b = build[n.id];
            const on = n.required || b.on;
            return (
              <div key={n.id} className={`cs-part ${on ? '' : 'off'} ${sim.nodes[n.id].failed > 0 ? 'hot' : ''}`}>
                <label className="toggle">
                  <input type="checkbox" checked={on} disabled={n.required} onChange={(e) => set(n.id, { on: e.target.checked })} />
                  <span className="track"><span className="thumb" /></span>
                  <span>{info[n.id].icon} {info[n.id].label}</span>
                </label>
                <div className="stepper">
                  <button aria-label={`Fewer ${info[n.id].label}`} disabled={!on || b.count <= 1} onClick={() => set(n.id, { count: b.count - 1 })}>−</button>
                  <b>{b.count}</b>
                  <button aria-label={`More ${info[n.id].label}`} disabled={!on || b.count >= n.max} onClick={() => set(n.id, { count: Math.min(n.max, b.count + (n.max > 20 ? 5 : 1)) })}>+</button>
                </div>
              </div>
            );
          })}
          <p className="cs-note">Teaching capacities, not vendor limits.</p>
        </div>
      </div>
    </section>
  );
}

function bottleneck(cfg, sim, info) {
  const worst = cfg.nodes.filter((n) => sim.nodes[n.id].failed > 0).sort((a, b) => sim.nodes[b.id].failed - sim.nodes[a.id].failed)[0];
  if (!worst) return `No errors, but latency is over ${cfg.sloMs} ms. Find the busiest part.`;
  return `${info[worst.id].label} is dropping ${short(sim.nodes[worst.id].failed)} requests a second. Scale it, or stop so much reaching it.`;
}
