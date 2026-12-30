import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Demo, Slider, Seg, Btn, Stat, Meter, Log, Check, useTick, clamp, sum, rng, fmtMs } from '../ui.jsx';

/* =====================================================================
   15 · Health checks
   ===================================================================== */
const mkServer = (id, o = {}) => ({ id, state: 'up', warm: 0, inRot: true, fails: 0, passes: 0, next: 0, ok: 0, bad: 0, crashedAt: null, ...o });

export function HealthDemo() {
  const [interval, setIv] = useState(4);
  const [thr, setThr] = useState(3);
  const [ready, setReady] = useState(true);
  const [view, setView] = useState({ servers: [], now: 0, ok: 0, bad: 0, detect: null, win: [] });
  const S = useRef({ servers: [1, 2, 3, 4].map((i) => mkServer(i)), now: 0, rr: 0, win: [], detect: null, id: 5, ok: 0, bad: 0 });
  const P = useRef({}); P.current = { interval, thr, ready };

  useTick(() => {
    const s = S.current; const { interval: iv, thr: th } = P.current;
    s.now += 0.25;
    s.servers.forEach((sv) => {
      if (sv.state === 'starting') { sv.warm -= 0.25; if (sv.warm <= 0) sv.state = 'up'; }
      if (s.now >= sv.next) {
        sv.next = s.now + iv;
        if (sv.state === 'up') { sv.fails = 0; sv.passes += 1; if (!sv.inRot && sv.passes >= 2) sv.inRot = true; }
        else {
          sv.passes = 0; sv.fails += 1;
          if (sv.fails >= th && sv.inRot) { sv.inRot = false; if (sv.crashedAt != null) { s.detect = s.now - sv.crashedAt; sv.crashedAt = null; } }
        }
      }
    });
    let ok = 0; let bad = 0;
    for (let k = 0; k < 5; k++) {
      const pool = s.servers.filter((x) => x.inRot);
      if (!pool.length) { bad += 1; continue; }
      const sv = pool[s.rr++ % pool.length];
      if (sv.state === 'up') { sv.ok += 1; ok += 1; } else { sv.bad += 1; bad += 1; }
    }
    s.ok += ok; s.bad += bad; s.win.push([ok, bad]); if (s.win.length > 24) s.win.shift();
    setView({ servers: s.servers.map((x) => ({ ...x })), now: s.now, ok: s.ok, bad: s.bad, detect: s.detect, win: s.win.slice() });
  }, 100);

  const act = (id, kind) => {
    const s = S.current; const sv = s.servers.find((x) => x.id === id); if (!sv) return;
    if (kind === 'crash') { sv.state = 'crashed'; sv.crashedAt = s.now; }
    if (kind === 'hang') { sv.state = 'hung'; sv.crashedAt = s.now; }
    if (kind === 'fix') { sv.state = 'starting'; sv.warm = 3; sv.crashedAt = null; }
  };
  const add = () => {
    const s = S.current; if (s.servers.length >= 6) return;
    s.servers.push(mkServer(s.id++, { state: 'starting', warm: 8, inRot: !P.current.ready }));
  };
  const reset = () => { S.current = { servers: [1, 2, 3, 4].map((i) => mkServer(i)), now: 0, rr: 0, win: [], detect: null, id: 5, ok: 0, bad: 0 }; };

  const recent = view.win.slice(-8);
  const rOk = sum(recent.map((x) => x[0])); const rBad = sum(recent.map((x) => x[1]));
  const label = { up: 'healthy', crashed: 'crashed', hung: 'hung (not answering)', starting: 'starting up…' };
  return (
    <Demo
      stage={
        <>
          <div className="pb-lb"><div className="pb-lbnode">🚦 Load balancer<small>probes every {interval}s · removes a server after {thr} failed probes</small></div></div>
          <div className="pb-servers six">
            {view.servers.map((sv) => (
              <motion.div key={sv.id} layout className={`pb-server hc ${sv.state !== 'up' ? 'sick' : ''} ${!sv.inRot ? 'out' : ''}`}>
                <b>Server {sv.id}</b>
                <span className={`pb-badge ${!sv.inRot ? 'bad' : sv.fails ? 'warn' : 'ok'}`}>{!sv.inRot ? '⛔ out of rotation' : sv.fails ? `⚠ ${sv.fails}/${thr} probes failed` : '✅ in rotation'}</span>
                <small className="pb-dim">truth: {label[sv.state]}{sv.state === 'starting' ? ` (${Math.max(0, sv.warm).toFixed(0)}s)` : ''}</small>
                <small>{sv.ok} ok · <span className={sv.bad ? 'bad' : ''}>{sv.bad} failed</span></small>
                <div className="pb-row tight">
                  <button onClick={() => act(sv.id, 'crash')} title="Process dies">💥</button>
                  <button onClick={() => act(sv.id, 'hang')} title="Deadlock / hung">🧊</button>
                  <button onClick={() => act(sv.id, 'fix')} title="Restart">🔄</button>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="pb-ctl-head"><span>Last few seconds of user requests</span><b>{rBad ? `${Math.round((rBad / (rOk + rBad)) * 100)}% failing` : 'all good'}</b></div>
          <div className="pb-strip">{view.win.map((w, i) => <i key={i} style={{ background: w[1] ? `rgba(255,59,78,${0.35 + 0.65 * (w[1] / 5)})` : '#2ecc7188' }} title={`${w[1]} failed`} />)}</div>
        </>
      }
      controls={
        <>
          <Slider label="Probe interval" value={interval} min={1} max={10} onChange={setIv} fmt={(v) => `${v} s`} />
          <Slider label="Failures before removal" value={thr} min={1} max={5} onChange={setThr} />
          <p className="pb-flag">Worst-case detection ≈ interval × threshold = <b>{interval * thr}s</b> of failed requests to a dead server.</p>
          <Check label="Readiness gating for new servers" checked={ready} onChange={setReady} hint="New servers get traffic only after passing 2 probes." />
          <div className="pb-col"><Btn onClick={add}>➕ Launch a new server (8 s warm-up)</Btn><Btn small onClick={reset}>↺ Reset</Btn></div>
          <p className="pb-dim small">Server buttons: 💥 crash · 🧊 hang · 🔄 restart</p>
        </>
      }
      stats={
        <>
          <Stat label="Failed requests" value={view.bad} tone={view.bad ? 'bad' : 'ok'} sub={`of ${view.ok + view.bad} total`} />
          <Stat label="Time to detect last failure" value={view.detect == null ? '—' : `${view.detect.toFixed(1)} s`} tone={view.detect > 6 ? 'warn' : ''} />
          <Stat label="Servers in rotation" value={`${view.servers.filter((x) => x.inRot).length} / ${view.servers.length}`} />
        </>
      }
      note="Until the load balancer notices, a quarter of users hit the dead server. Faster probes and a lower threshold shrink the blast radius, but too aggressive and a single slow response ejects healthy servers (flapping). Launch a new server with readiness gating on and off to see why warm-up matters."
    />
  );
}

/* =====================================================================
   16 · Timeouts + retries
   ===================================================================== */
const PROFILES = [
  { v: 'healthy', l: 'Healthy', t: 'fast, rare slow tail' },
  { v: 'flaky', l: 'Flaky', t: '35% errors' },
  { v: 'slow', l: 'Overloaded', t: 'everything is slow' },
  { v: 'down', l: 'Hung', t: 'accepts requests, never answers' },
];
const expo = (r) => -Math.log(1 - r());
function attempt(profile, r, timeout) {
  let lat; let err = false;
  if (profile === 'healthy') { if (r() < 0.01) { err = true; lat = 50; } else lat = r() < 0.05 ? 1800 + r() * 1500 : 60 + expo(r) * 70; }
  else if (profile === 'flaky') { if (r() < 0.35) { err = true; lat = 150; } else lat = 80 + expo(r) * 60; }
  else if (profile === 'slow') lat = 800 + expo(r) * 900;
  else lat = Infinity;
  if (lat > timeout) return { dur: timeout, res: 'timeout' };
  return { dur: lat, res: err ? 'error' : 'ok' };
}
const backoffMs = (kind, k, r) => (kind === 'none' ? 0 : kind === 'exp' ? 200 * 2 ** k : r() * 200 * 2 ** k);
function runReq(profile, cfg, r) {
  const parts = []; let t = 0;
  for (let k = 0; k <= cfg.retries; k++) {
    const a = attempt(profile, r, cfg.timeout);
    parts.push({ type: 'try', start: t, dur: a.dur, res: a.res }); t += a.dur;
    if (a.res === 'ok') return { parts, total: t, ok: true };
    if (k < cfg.retries) { const w = backoffMs(cfg.backoff, k, r); if (w) { parts.push({ type: 'wait', start: t, dur: w }); t += w; } }
  }
  return { parts, total: t, ok: false };
}
const OUT = [4, 8]; const CAPB = 24;
function storm(cfg) {
  const r = rng(11);
  const load = Array(24).fill(0);
  const ev = [];
  const push = (e) => { let lo = 0; let hi = ev.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ev[m].t < e.t) lo = m + 1; else hi = m; } ev.splice(lo, 0, e); };
  for (let i = 0; i < 360; i++) push({ t: i / 30 + r() * 0.03, k: 0 });
  let okReq = 0; let fin = 0;
  while (ev.length) {
    const e = ev.shift();
    const b = Math.min(23, Math.floor(e.t * 2));
    load[b] += 1;
    const down = e.t >= OUT[0] && e.t < OUT[1];
    const shed = load[b] > CAPB;
    if (!down && !shed) { okReq += 1; fin += 1; continue; }
    if (e.k < cfg.retries) push({ t: e.t + (down ? cfg.timeout / 1000 : 0.05) + backoffMs(cfg.backoff, e.k, r) / 1000, k: e.k + 1 });
    else fin += 1;
  }
  return { load, okPct: (okReq / 360) * 100, total: sum(load) };
}

export function RetryDemo() {
  const [profile, setProfile] = useState('healthy');
  const [timeout, setTimeoutMs] = useState(1000);
  const [retries, setRetries] = useState(2);
  const [backoff, setBackoff] = useState('jitter');
  const [one, setOne] = useState(null);
  const cfg = { timeout, retries, backoff };

  const agg = useMemo(() => {
    const r = rng(5); const res = Array.from({ length: 400 }, () => runReq(profile, cfg, r));
    const tot = res.map((x) => x.total).sort((a, b) => a - b);
    return { ok: res.filter((x) => x.ok).length / 4, p95: tot[Math.floor(tot.length * 0.95)], amp: sum(res.map((x) => x.parts.filter((p) => p.type === 'try').length)) / 400 };
  }, [profile, timeout, retries, backoff]); // eslint-disable-line
  const st = useMemo(() => storm(cfg), [timeout, retries, backoff]); // eslint-disable-line

  const send = () => setOne({ k: Date.now(), ...runReq(profile, cfg, Math.random) });
  const W = 640; const scale = (ms) => (ms / Math.max(6000, one?.total || 0)) * (W - 20);
  const peak = Math.max(...st.load);

  return (
    <Demo
      stage={
        <>
          <h4 className="pb-h4">① One request, attempt by attempt</h4>
          <div className="pb-row"><Btn tone="primary" onClick={send}>📨 Send a request</Btn><span className="pb-dim small">Service is <b>{PROFILES.find((p) => p.v === profile).t}</b>. Click repeatedly — outcomes are random.</span></div>
          <svg viewBox={`0 0 ${W} 74`} className="pb-svg gantt">
            <line x1={10} x2={W - 10} y1={52} y2={52} className="tl-tick" />
            {one && one.parts.map((p, i) => p.type === 'wait'
              ? <g key={i}><rect x={10 + scale(p.start)} y={26} width={scale(p.dur)} height={20} className="g-wait" /><text x={10 + scale(p.start) + scale(p.dur) / 2} y={40} textAnchor="middle" className="tick">wait</text></g>
              : <g key={i}><motion.rect initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.12 }} x={10 + scale(p.start)} y={26} width={Math.max(3, scale(p.dur))} height={20} rx={4} className={`g-${p.res}`} /><text x={10 + scale(p.start) + 4} y={20} className="tick">{p.res === 'ok' ? '200 OK' : p.res === 'timeout' ? '⏱ timeout' : '500'}</text></g>)}
            {one && <text x={W - 10} y={70} textAnchor="end" className="tick" fill={one.ok ? '#2ecc71' : '#ff3b4e'}>{one.ok ? '✅ user got an answer' : '❌ gave up'} after {fmtMs(one.total)}</text>}
            {!one && <text x={W / 2} y={40} textAnchor="middle" className="tick">press the button…</text>}
          </svg>
          <h4 className="pb-h4">② What the retry policy does during an outage <small className="pb-dim">(the service is down from second 4 to 8)</small></h4>
          <svg viewBox="0 0 640 150" className="pb-svg">
            <rect x={20 + (OUT[0] / 12) * 610} y={6} width={((OUT[1] - OUT[0]) / 12) * 610} height={120} className="out-zone" />
            <text x={20 + ((OUT[0] + OUT[1]) / 24) * 610} y={20} textAnchor="middle" className="tick" fill="#ff8a93">outage</text>
            {st.load.map((v, i) => <rect key={i} x={20 + i * 25.4} y={126 - (v / Math.max(40, peak)) * 110} width={21} height={(v / Math.max(40, peak)) * 110} rx={2} fill={v > CAPB ? '#ff3b4e' : '#4cc9f0'} />)}
            <line x1={20} x2={630} y1={126 - (CAPB / Math.max(40, peak)) * 110} y2={126 - (CAPB / Math.max(40, peak)) * 110} stroke="#f5c542" strokeDasharray="5 4" />
            <text x={628} y={126 - (CAPB / Math.max(40, peak)) * 110 - 4} textAnchor="end" className="tick" fill="#f5c542">service capacity</text>
            <text x={20} y={144} className="tick">time (0–12 s) →  bars = requests the service receives per half-second (red = over capacity)</text>
          </svg>
        </>
      }
      controls={
        <>
          <Seg label="Downstream service is…" value={profile} onChange={(v) => { setProfile(v); setOne(null); }} options={PROFILES} />
          <Slider label="Timeout per attempt" value={timeout} min={100} max={3000} step={100} onChange={setTimeoutMs} fmt={(v) => `${v} ms`} />
          <Slider label="Max retries" value={retries} min={0} max={5} onChange={setRetries} />
          <Seg label="Wait between retries" value={backoff} onChange={setBackoff} options={[{ v: 'none', l: 'None' }, { v: 'exp', l: 'Exponential' }, { v: 'jitter', l: 'Exp. + jitter' }]} />
        </>
      }
      stats={
        <>
          <Stat label="Requests that succeed" value={`${agg.ok.toFixed(0)}%`} tone={agg.ok > 95 ? 'ok' : agg.ok > 70 ? 'warn' : 'bad'} sub="over 400 simulated calls" />
          <Stat label="p95 latency for the caller" value={fmtMs(agg.p95)} tone={agg.p95 > 3000 ? 'bad' : agg.p95 > 1200 ? 'warn' : 'ok'} />
          <Stat label="Load amplification in outage" value={`${(st.total / 360).toFixed(1)}×`} tone={st.total / 360 > 2.5 ? 'bad' : 'ok'} sub={`${st.okPct.toFixed(0)}% of users eventually served`} />
        </>
      }
      note="Retries rescue transient blips but multiply traffic exactly when the service is weakest. Set retries to 5 with 'None' and watch the retry storm keep the service over capacity even after it recovers; exponential backoff with jitter spreads the retries out."
    />
  );
}

/* =====================================================================
   17 · Circuit breaker
   ===================================================================== */
const THREADS = 12;
const fresh = () => ({ state: 'closed', win: [], openedAt: 0, now: 0, calls: [], held: [], acc: 0, st: { down: 0, saved: 0, fail: 0, ok: 0, exh: 0 }, lat: 50, log: [], id: 0 });

export function BreakerDemo() {
  const [on, setOn] = useState(true);
  const [fail, setFail] = useState(0);
  const [thr, setThr] = useState(5);
  const [openS, setOpenS] = useState(6);
  const [rate, setRate] = useState(8);
  const [, force] = useState(0);
  const S = useRef(fresh());
  const P = useRef({}); P.current = { on, fail, thr, openS, rate };

  const note = (text, tone) => { const s = S.current; s.log = [{ id: s.id++, text, tone }, ...s.log].slice(0, 5); };

  useTick(() => {
    const s = S.current; const p = P.current;
    s.now += 1;
    s.held = s.held.filter((t) => t > s.now);
    s.acc += p.rate / 4;
    let probe = false;
    while (s.acc >= 1) {
      s.acc -= 1;
      let result;
      if (p.on && s.state === 'open') { if (s.now - s.openedAt >= p.openS * 4) { s.state = 'half'; note('⏳ Cool-down over → HALF-OPEN: letting one probe call through', 'warn'); } }
      if (p.on && s.state === 'open') result = 'rej';
      else if (p.on && s.state === 'half' && probe) result = 'rej';
      else {
        if (s.state === 'half') probe = true;
        if (s.held.length >= THREADS) result = 'exh';
        else {
          const good = Math.random() >= p.fail / 100;
          result = good ? 'ok' : 'fail';
          if (!good) s.held.push(s.now + 8);
          s.st.down += 1;
        }
        if (p.on && (result === 'ok' || result === 'fail')) {
          if (s.state === 'half') {
            if (result === 'ok') { s.state = 'closed'; s.win = []; note('✅ Probe succeeded → CLOSED again, traffic resumes', 'ok'); }
            else { s.state = 'open'; s.openedAt = s.now; note('❌ Probe failed → back to OPEN', 'bad'); }
          } else {
            s.win.push(result === 'fail' ? 1 : 0); if (s.win.length > 10) s.win.shift();
            if (sum(s.win) >= p.thr) { s.state = 'open'; s.openedAt = s.now; note(`🔌 ${sum(s.win)} of the last ${s.win.length} calls failed → breaker OPEN. Failing fast, downstream gets a rest.`, 'bad'); }
          }
        }
      }
      if (result === 'rej') s.st.saved += 1; else if (result === 'fail') s.st.fail += 1; else if (result === 'ok') s.st.ok += 1; else s.st.exh += 1;
      s.lat = s.lat * 0.95 + (result === 'fail' ? 2000 : result === 'ok' ? 50 : 1) * 0.05;
      s.calls.push(result); if (s.calls.length > 40) s.calls.shift();
    }
    force((x) => x + 1);
  }, 250);

  const s = S.current;
  const left = s.state === 'open' ? Math.max(0, (openS * 4 - (s.now - s.openedAt)) / 4) : 0;
  return (
    <Demo
      stage={
        <>
          <div className="pb-flowrow">
            <div className="pb-qbox"><b>🧩 Your service</b><small>{rate} calls/s</small></div>
            <i>→</i>
            <div className={`pb-breaker ${on ? s.state : 'off'}`}>
              {on ? (
                <>
                  {[['closed', 'CLOSED', 'calls flow normally'], ['open', 'OPEN', `fail fast${s.state === 'open' ? ` · retry in ${left.toFixed(1)}s` : ''}`], ['half', 'HALF-OPEN', 'one probe call']].map(([k, t, d]) => (
                    <div key={k} className={`pb-bstate ${k} ${s.state === k ? 'cur' : ''}`}><b>{t}</b><small>{d}</small></div>
                  ))}
                </>
              ) : <div className="pb-bstate cur"><b>no breaker</b><small>every call goes downstream</small></div>}
            </div>
            <i>→</i>
            <div className={`pb-qbox ${fail > 50 ? 'danger' : ''}`}><b>🛰️ Downstream</b><small>{fail}% of calls fail (each one holds a thread for 2 s)</small></div>
          </div>
          <div className="pb-ctl-head"><span>Recent calls</span><span className="pb-dim small">✓ ok · ✗ failed downstream · ⚡ rejected instantly · 💥 no free thread</span></div>
          <div className="pb-calls">{s.calls.map((c, i) => <i key={i} className={c}>{c === 'ok' ? '✓' : c === 'fail' ? '✗' : c === 'rej' ? '⚡' : '💥'}</i>)}</div>
          <Meter value={s.held.length} max={THREADS} label="Your service's thread pool" right={`${s.held.length} / ${THREADS} busy`} />
          {s.held.length >= THREADS && <p className="pb-flag bad">Thread pool exhausted! Your service can no longer answer ANY request — one failing dependency has taken you down too (cascading failure).</p>}
          <Log items={s.log} max={4} />
        </>
      }
      controls={
        <>
          <Check label="Circuit breaker enabled" checked={on} onChange={(v) => { setOn(v); S.current = fresh(); }} />
          <Slider label="Downstream failure rate" value={fail} min={0} max={100} step={5} onChange={setFail} fmt={(v) => `${v}%`} />
          <div className="pb-row"><Btn tone="danger" onClick={() => setFail(100)}>💀 Kill it</Btn><Btn onClick={() => setFail(0)}>🩹 Heal it</Btn></div>
          <Slider label="Trip when failures in last 10 ≥" value={thr} min={2} max={10} onChange={setThr} disabled={!on} />
          <Slider label="Stay open for" value={openS} min={2} max={15} onChange={setOpenS} fmt={(v) => `${v} s`} disabled={!on} />
          <Slider label="Traffic" value={rate} min={2} max={24} onChange={setRate} fmt={(v) => `${v} calls/s`} />
          <Btn small onClick={() => { S.current = fresh(); }}>↺ Reset</Btn>
        </>
      }
      stats={
        <>
          <Stat label="Avg call latency" value={fmtMs(s.lat)} tone={s.lat > 400 ? 'bad' : s.lat > 150 ? 'warn' : 'ok'} />
          <Stat label="Calls sent downstream" value={s.st.down} sub={`${s.st.saved} saved by the breaker`} />
          <Stat label="Failed / exhausted" value={`${s.st.fail} / ${s.st.exh}`} tone={s.st.exh ? 'bad' : ''} />
        </>
      }
      note="Experiment: set the failure rate to 100%. Without a breaker, threads pile up and your own service dies. With it, after a few failures the breaker opens, calls fail instantly (and you can serve a fallback), then it probes periodically and closes when the downstream recovers."
    />
  );
}
