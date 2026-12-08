import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Demo, Slider, Seg, Btn, Stat, Meter, Check, LineChart, Legend, useTick, clamp, sum, rng, fmtN, fmtMs } from '../ui.jsx';

/* =====================================================================
   18 · Monitoring + alerts
   ===================================================================== */
const NM = 120;
const INCIDENTS = [
  { v: 'deploy', l: '🚀 Bad deploy', d: 'A release at 10:00 introduces a bug: errors jump immediately.', fault: 60 },
  { v: 'leak', l: '🧠 Memory leak', d: 'Memory climbs slowly from 10:00-ish; the process dies when it hits 100%.', fault: 40 },
  { v: 'db', l: '🐌 Slow database', d: 'A missing index makes queries crawl; latency balloons, then timeouts appear.', fault: 60 },
  { v: 'spike', l: '📈 Traffic spike', d: 'A viral post quadruples traffic; CPU saturates.', fault: 60 },
];
const METRICS = [
  { v: 'err', l: 'Error rate', unit: '%', color: '#ff7a59', max: 15 },
  { v: 'lat', l: 'p95 latency', unit: 'ms', color: '#b57bff', max: 1200 },
  { v: 'sat', l: 'Saturation (CPU / memory)', unit: '%', color: '#f5c542', max: 100 },
  { v: 'rps', l: 'Traffic', unit: 'rps', color: '#4cc9f0', max: 2400 },
];
function genMetrics(inc) {
  const r = rng(3);
  const rps = []; const err = []; const lat = []; const sat = [];
  for (let i = 0; i < NM; i++) {
    let tr = 500 + 60 * Math.sin(i / 9) + (r() - 0.5) * 40;
    let e = 0.3 + r() * 0.25 + ([14, 33, 47].includes(i) ? 1.8 : 0);
    let l = 120 + (r() - 0.5) * 30;
    let s = 45 + 6 * Math.sin(i / 11) + (r() - 0.5) * 5;
    if (inc === 'deploy' && i >= 60) { e = 9 + r() * 2; l *= 1.2; }
    if (inc === 'leak') { if (i >= 40) s = Math.min(100, 45 + (i - 40) * 0.9 + (r() - 0.5) * 2); if (i >= 40) l += (i - 40) * 1.2; if (s >= 99) { e = 12 + r() * 3; l += 400; } }
    if (inc === 'db' && i >= 60) { l = 120 + Math.min(i - 60, 30) * 30 + (r() - 0.5) * 60; if (i >= 80) e = 3 + r() * 2; }
    if (inc === 'spike' && i >= 60) { tr *= 1 + Math.min(3, (i - 60) / 3); s = Math.min(99, s + (i - 60) * 5); l = 120 + (s - 45) * 8; if (s > 90) e = 5 + r() * 2; }
    rps.push(tr); err.push(e); lat.push(l); sat.push(s);
  }
  return { rps, err, lat, sat };
}

export function MonitoringDemo() {
  const [inc, setInc] = useState('deploy');
  const [metric, setMetric] = useState('err');
  const [thr, setThr] = useState(5);
  const [dur, setDur] = useState(3);
  const M = useMemo(() => genMetrics(inc), [inc]);
  const I = INCIDENTS.find((x) => x.v === inc);
  const impact = M.err.findIndex((e, i) => i > 20 && e > 3);
  const series = metric === 'err' ? M.err : metric === 'lat' ? M.lat : M.sat;
  const MM = METRICS.find((m) => m.v === metric);

  let fire = -1; let run = 0; let episodes = 0; let prev = false;
  series.forEach((v, i) => {
    run = v > thr ? run + 1 : 0;
    const on = run >= dur;
    if (on && !prev && fire < 0) fire = i;
    if (on && !prev && i < I.fault) episodes += 1;
    prev = on;
  });
  const falseAlarms = episodes;
  const tm = (i) => `${String(9 + Math.floor((i + 0) / 60)).padStart(2, '0')}:${String((i + 0) % 60).padStart(2, '0')}`;
  const verdict = fire < 0 ? { tone: 'bad', t: 'Never fired — customers will tell you before your tooling does.' }
    : impact >= 0 && fire <= impact ? { tone: 'ok', t: `Fired at ${tm(fire)} — ${impact - fire} min BEFORE customers were affected 🎉` }
      : fire < I.fault ? { tone: 'bad', t: `Fired at ${tm(fire)} — that was a false alarm; the incident hadn't started yet.` }
        : { tone: 'warn', t: `Fired at ${tm(fire)} — ${fire - impact} min after customers started failing.` };
  const presets = [['🔔 Too twitchy', 'err', 1, 1], ['⚖️ Balanced', 'err', 5, 3], ['😴 Too lax', 'err', 14, 8], ['🧠 Warn on memory', 'sat', 85, 3]];

  const chart = (m, data) => (
    <div key={m.v} className={`pb-mini-chart ${metric === m.v ? 'sel' : ''}`}>
      <div className="pb-ctl-head"><span>{m.l}</span><b style={{ color: m.color }}>{m.v === 'rps' ? fmtN(data[Math.min(data.length - 1, Math.max(0, fire < 0 ? NM - 1 : NM - 1))]) : `${Math.round(data[NM - 1])}${m.unit}`}</b></div>
      <LineChart w={340} h={110} xMax={NM} yMax={m.max} yFmt={(v) => fmtN(v)} series={[{ label: m.v, data, color: m.color, area: true }]}
        hlines={metric === m.v ? [{ y: thr, color: '#ff3b4e', label: `alert > ${thr}${m.unit}` }] : []}
        vlines={[{ x: I.fault, color: '#f5c542' }, ...(impact >= 0 ? [{ x: impact, color: '#ff3b4e' }] : []), ...(fire >= 0 && metric === m.v ? [{ x: fire, color: '#4cc9f0', label: '🔔 alert' }] : [])]} />
    </div>
  );

  return (
    <Demo
      stage={
        <>
          <Seg label="Inject an incident" value={inc} onChange={setInc} options={INCIDENTS} />
          <p className="pb-hintline">{I.d} <span className="pb-dim">Amber line = root cause begins · red line = customers start seeing errors.</span></p>
          <div className="pb-grid2">
            {chart(METRICS[0], M.err)}
            {chart(METRICS[1], M.lat)}
            {chart(METRICS[2], M.sat)}
            {chart(METRICS[3], M.rps)}
          </div>
          <div className={`pb-verdict ${verdict.tone}`}>🔔 {verdict.t}{falseAlarms > 0 && <b> · {falseAlarms} false alarm{falseAlarms > 1 ? 's' : ''} before the incident = alert fatigue</b>}</div>
        </>
      }
      controls={
        <>
          <div className="pb-ctl"><div className="pb-ctl-head"><span>Alert rule</span></div>
            <p className="pb-code inline">ALERT when <b>{MM.l}</b> &gt; <b>{thr}{MM.unit}</b> for <b>{dur} min</b></p>
          </div>
          <Seg label="Metric" value={metric} onChange={(v) => { setMetric(v); setThr(v === 'err' ? 5 : v === 'lat' ? 500 : 85); }} options={METRICS.slice(0, 3).map((m) => ({ v: m.v, l: m.l.split(' ')[0] === 'Saturation' ? 'Saturation' : m.l }))} />
          <Slider label="Threshold" value={thr} min={metric === 'lat' ? 100 : 1} max={metric === 'lat' ? 1200 : metric === 'sat' ? 100 : 15} step={metric === 'lat' ? 50 : 1} onChange={setThr} fmt={(v) => `${v}${MM.unit}`} />
          <Slider label="…sustained for" value={dur} min={1} max={10} onChange={setDur} fmt={(v) => `${v} min`} hint="Filters out one-off blips." />
          <div className="pb-ctl"><div className="pb-ctl-head"><span>Presets</span></div>
            <div className="pb-col">{presets.map(([l, m, t, d]) => <Btn key={l} small onClick={() => { setMetric(m); setThr(t); setDur(d); }}>{l}</Btn>)}</div></div>
        </>
      }
      stats={
        <>
          <Stat label="Time to detect" value={fire < 0 ? 'never' : impact >= 0 ? `${fire - impact > 0 ? '+' : ''}${fire - impact} min` : '—'} tone={verdict.tone} sub="vs. customer impact" />
          <Stat label="False alarms" value={falseAlarms} tone={falseAlarms ? 'bad' : 'ok'} sub="pages when nothing was wrong" />
          <Stat label="The 4 golden signals" value="L · T · E · S" sub="latency, traffic, errors, saturation" />
        </>
      }
      note="Good alerting is a trade-off: sensitive enough to catch real problems early, quiet enough that people still trust the pager. Alert on symptoms users feel (errors, latency) and on saturation for early warning (memory, disk) — then add a runbook link to every alert."
    />
  );
}

/* =====================================================================
   19 · Load test (k6)
   ===================================================================== */
const stagesFor = (profile, peak, ramp) => ({
  smoke: [[30, 2]],
  load: [[ramp, peak], [60, peak], [15, 0]],
  stress: [[ramp, peak], [ramp, peak * 2], [ramp, peak * 3], [15, 0]],
  spike: [[10, 10], [5, peak * 3], [40, peak * 3], [10, 10]],
  soak: [[ramp, peak], [240, peak]],
}[profile]);
function runLoad(stages, { inst, slowDb, soak }) {
  const total = sum(stages.map((s) => s[0]));
  const out = { vus: [], p95: [], err: [], rps: [] };
  const base = slowDb ? 260 : 90;
  for (let t = 0; t < total; t++) {
    let acc = 0; let prev = 0; let vus = 0;
    for (const [d, target] of stages) { if (t < acc + d) { vus = prev + ((target - prev) * (t - acc)) / d; break; } acc += d; prev = target; }
    const C = inst * (slowDb ? 60 : 120) * (soak ? Math.max(0.35, 1 - t * 0.0018) : 1);
    let rt = base;
    for (let k = 0; k < 6; k++) { const off = vus / (1 + rt / 1000); const rho = off / C; rt = rho < 0.97 ? Math.min(8000, base / (1 - rho)) : Math.min(8000, (base / 0.03) * (1 + (rho - 0.97) * 12)); }
    const offered = vus / (1 + rt / 1000); const rho = offered / C;
    out.vus.push(vus); out.p95.push(Math.min(10000, rt * 2.2)); out.err.push(rho > 1 ? (1 - 1 / rho) * 100 : rho > 0.97 ? 0.5 : 0); out.rps.push(Math.min(offered, C));
  }
  return out;
}
const fmtDur = (s) => (s % 60 === 0 && s >= 60 ? `${s / 60}m` : `${s}s`);

export function LoadTestDemo() {
  const [profile, setProfile] = useState('stress');
  const [peak, setPeak] = useState(150);
  const [ramp, setRamp] = useState(30);
  const [inst, setInst] = useState(2);
  const [slowDb, setSlowDb] = useState(false);
  const [t, setT] = useState(9999);
  const [run, setRun] = useState(false);

  const stages = stagesFor(profile, peak, ramp);
  const R = useMemo(() => runLoad(stages, { inst, slowDb, soak: profile === 'soak' }), [profile, peak, ramp, inst, slowDb]); // eslint-disable-line
  const total = R.vus.length;
  const cur = Math.min(t, total);
  useTick(() => setT((x) => { if (x >= total) { setRun(false); return total; } return x + Math.max(1, Math.round(total / 90)); }), 60, run);
  const start = () => { setT(0); setRun(true); };

  const slice = (a) => a.slice(0, cur);
  const knee = R.p95.findIndex((v) => v > 500);
  const done = cur >= total;
  const w = R.rps.slice(0, cur);
  const p95all = (() => { if (!w.length) return 0; const pairs = R.p95.slice(0, cur).map((v, i) => [v, w[i]]).sort((a, b) => a[0] - b[0]); const tot = sum(pairs.map((p) => p[1])); let c = 0; for (const [v, x] of pairs) { c += x; if (c >= tot * 0.95) return v; } return 0; })();
  const errAll = w.length ? sum(R.err.slice(0, cur).map((e, i) => e * w[i])) / (sum(w) + 0.0001) : 0;
  const okLat = p95all < 500; const okErr = errAll < 1;

  const script = `import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
${stages.map(([d, tg]) => `    { duration: '${fmtDur(d)}', target: ${Math.round(tg)} },`).join('\n')}
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],   // 95% of requests under 500 ms
    http_req_failed:   ['rate<0.01'],   // less than 1% errors
  },
};

export default function () {
  const res = http.get('https://api.example.com/products');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);   // think time: a real user pauses
}`;

  return (
    <Demo
      stage={
        <>
          <Seg label="Test type" value={profile} onChange={(v) => { setProfile(v); setT(9999); }} options={[{ v: 'smoke', l: 'Smoke', t: 'does the script even work?' }, { v: 'load', l: 'Load', t: 'expected peak' }, { v: 'stress', l: 'Stress', t: 'push until it breaks' }, { v: 'spike', l: 'Spike', t: 'sudden surge' }, { v: 'soak', l: 'Soak', t: 'long steady run — finds leaks' }]} />
          <Legend items={[{ label: 'Virtual users', color: '#4cc9f0' }, { label: 'p95 response time', color: '#b57bff' }, { label: 'Errors %', color: '#ff3b4e' }]} />
          <LineChart h={100} xMax={total} yMax={Math.max(10, ...R.vus) * 1.1} series={[{ label: 'vus', data: slice(R.vus), color: '#4cc9f0', area: true }]} />
          <LineChart h={120} xMax={total} yMax={2500} yFmt={(v) => (v >= 1000 ? `${+(v / 1000).toFixed(1)}s` : `${Math.round(v)}ms`)} series={[{ label: 'p95', data: slice(R.p95), color: '#b57bff', area: true }]} hlines={[{ y: 500, color: '#f5c542', label: 'threshold 500 ms' }]} vlines={knee >= 0 && cur > knee ? [{ x: knee, color: '#ff3b4e', label: `knee: ${Math.round(R.vus[knee])} VUs` }] : []} />
          <LineChart h={80} xMax={total} yMax={100} yFmt={(v) => `${Math.round(v)}%`} series={[{ label: 'err', data: slice(R.err), color: '#ff3b4e', area: true }]} />
          <div className="pb-row"><Btn tone="primary" onClick={start} disabled={run}>{run ? `Running… ${cur}s / ${total}s` : '▶ Run the test'}</Btn></div>
          {done && t < 9999 && (
            <pre className="pb-code k6out">{`     ${okLat ? '✓' : '✗'} http_req_duration..: p(95)=${Math.round(p95all)}ms  (threshold: <500ms)
     ${okErr ? '✓' : '✗'} http_req_failed.....: ${errAll.toFixed(2)}%  (threshold: <1%)
       vus_max............: ${Math.round(Math.max(...R.vus))}
       peak throughput....: ${Math.round(Math.max(...R.rps))} req/s
     ${okLat && okErr ? 'All thresholds passed ✅' : 'Some thresholds crossed ❌'}`}</pre>
          )}
        </>
      }
      controls={
        <>
          <p className="pb-ctl-head"><span>🎯 The test (k6)</span></p>
          <Slider label="Peak virtual users" value={peak} min={10} max={600} step={10} onChange={setPeak} disabled={profile === 'smoke'} />
          <Slider label="Ramp time" value={ramp} min={10} max={120} step={5} onChange={setRamp} fmt={(v) => `${v}s`} disabled={profile === 'smoke' || profile === 'spike'} />
          <p className="pb-ctl-head"><span>🖥️ The system under test</span></p>
          <Slider label="App servers" value={inst} min={1} max={6} onChange={setInst} fmt={(v) => `${v} (${v * 120} rps)`} />
          <Check label="Slow database query" checked={slowDb} onChange={setSlowDb} hint="Base latency ×3, capacity halved." />
        </>
      }
      stats={
        <>
          <Stat label="Comfortable limit" value={knee < 0 ? 'not reached' : `≈ ${Math.round(R.vus[Math.max(0, knee - 1)])} VUs`} tone={knee < 0 ? 'ok' : 'warn'} sub="where p95 first crosses 500 ms" />
          <Stat label="Max throughput" value={`${Math.round(Math.max(...R.rps))} req/s`} />
          <Stat label="Thresholds" value={!done || t >= 9999 ? '—' : okLat && okErr ? 'PASS' : 'FAIL'} tone={!done || t >= 9999 ? '' : okLat && okErr ? 'ok' : 'bad'} />
        </>
      }
      note="Latency doesn't rise gently — it stays flat, then bends sharply (the 'knee') as the system nears capacity. Load testing finds that knee before your users do. Change the servers or switch on the slow query and re-run. The k6 script below is generated from your settings."
      extra={<pre className="pb-code script">{script}</pre>}
    />
  );
}

/* =====================================================================
   20 · Graceful degradation
   ===================================================================== */
const SVCS = [
  { id: 'catalog', icon: '📦', name: 'Catalog', tier: 'P0', fb: 'Serving a cached copy of the product page' },
  { id: 'pay', icon: '💳', name: 'Checkout & pricing', tier: 'P0', fb: 'Buy button replaced by “Notify me when checkout is back”' },
  { id: 'stock', icon: '🏷️', name: 'Inventory', tier: 'P1', fb: '“Availability confirmed at checkout” (optimistic)' },
  { id: 'reviews', icon: '⭐', name: 'Reviews', tier: 'P1', fb: 'Showing cached star rating; review list hidden' },
  { id: 'recs', icon: '✨', name: 'Recommendations', tier: 'P2', fb: 'Showing a static “Popular right now” list' },
];

export function DegradeDemo() {
  const [up, setUp] = useState({ catalog: true, pay: true, stock: true, reviews: true, recs: true });
  const [graceful, setGraceful] = useState(true);
  const [load, setLoad] = useState(100);

  const shed = (tier) => graceful && ((tier === 'P2' && load > 100) || (tier === 'P1' && load > 160));
  const state = (s) => (!up[s.id] ? 'down' : shed(s.tier) ? 'shed' : 'ok');
  const sts = SVCS.map((s) => ({ ...s, st: state(s) }));
  const anyDown = sts.some((s) => s.st === 'down');
  const overloaded = !graceful && load > 115;
  const pageOk = graceful ? true : !anyDown && !overloaded;
  const p0Share = graceful ? clamp(300 / load, 0, 1) : clamp(100 / load, 0, 1) * (anyDown ? 0 : 1);
  const buy = graceful ? up.pay && p0Share > 0.5 : pageOk && up.pay;
  const degraded = graceful ? sts.filter((s) => s.st !== 'ok').length : 0;

  const widget = (s) => {
    const bad = s.st !== 'ok';
    return (
      <motion.div layout key={s.id} className={`pb-widget ${s.st}`}>
        <b>{s.icon} {s.name} <em className={`tier ${s.tier}`}>{s.tier}</em></b>
        <small>{s.st === 'ok' ? 'live data' : `↪ ${s.fb}`}</small>
        {bad && <span className="pb-badge warn">{s.st === 'shed' ? 'shed to protect checkout' : 'fallback'}</span>}
      </motion.div>
    );
  };

  return (
    <Demo
      stage={
        <>
          <div className={`pb-browser ${pageOk ? '' : 'err'}`}>
            <div className="pb-urlbar">🔒 shop.example.com/product/42</div>
            {pageOk ? (
              <div className="pb-page-body">
                {sts.map(widget)}
                <div className={`pb-buy ${buy ? '' : 'off'}`}>{buy ? '🛒 Buy now' : '🚫 Checkout unavailable'}</div>
              </div>
            ) : (
              <div className="pb-page-body error"><div className="big">500</div><b>Something went wrong.</b><small>{anyDown ? `One failing dependency (${sts.filter((s) => s.st === 'down').map((s) => s.name).join(', ')}) took the whole page down.` : 'The system is overloaded and every request is timing out — including the ones that matter most.'}</small></div>
            )}
          </div>
          <Meter value={load} max={300} tone={load > 160 ? 'bad' : load > 100 ? 'warn' : 'ok'} label="Demand vs. capacity" right={`${load}%`} />
        </>
      }
      controls={
        <>
          <Seg label="When something fails…" value={graceful ? 'g' : 'a'} onChange={(v) => setGraceful(v === 'g')} options={[{ v: 'a', l: 'All-or-nothing' }, { v: 'g', l: 'Degrade gracefully' }]} />
          <div className="pb-ctl"><div className="pb-ctl-head"><span>Dependencies (untick to break)</span></div>
            {SVCS.map((s) => <Check key={s.id} label={<>{s.icon} {s.name} <em className={`tier ${s.tier}`}>{s.tier}</em></>} checked={up[s.id]} onChange={(v) => setUp({ ...up, [s.id]: v })} />)}
          </div>
          <Slider label="Traffic (100% = capacity)" value={load} min={50} max={300} step={10} onChange={setLoad} fmt={(v) => `${v}%`} hint="Above 100% something has to give — you choose what." />
          <p className="pb-dim small">P0 = must work (money) · P1 = important · P2 = nice-to-have</p>
        </>
      }
      stats={
        <>
          <Stat label="Page loads?" value={pageOk ? 'Yes' : 'No — 500'} tone={pageOk ? 'ok' : 'bad'} />
          <Stat label="Customers can buy?" value={buy ? 'Yes' : 'No'} tone={buy ? 'ok' : 'bad'} />
          <Stat label="Features degraded" value={`${degraded} / 5`} tone={degraded ? 'warn' : 'ok'} sub={graceful ? 'on purpose' : 'n/a — all-or-nothing'} />
        </>
      }
      note="Decide in advance which features are essential. Everything else gets a fallback (cached, static, hidden, optimistic) so a failing recommendations service never costs you a sale. Under overload, shed the lowest-priority work first so critical requests still get through."
    />
  );
}
