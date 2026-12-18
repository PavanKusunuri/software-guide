import { useEffect, useRef, useState } from 'react';
import { Lru, rng, zipfSampler } from './logic.js';
import { fmt } from '../sim/netflix.js';

const URLS = 10000;
const TICK = 150; // requests simulated per animation frame step

export default function CacheLab() {
  const [size, setSize] = useState(500);
  const [skew, setSkew] = useState(1.0);
  const [code, setCode] = useState('302');
  const [returning, setReturning] = useState(40);
  const [stats, setStats] = useState({ n: 0, hit: 0, dots: [], series: [] });
  const [run, setRun] = useState(0);
  const [on, setOn] = useState(true);
  const live = useRef(null);

  useEffect(() => {
    const rand = rng(7);
    live.current = { cache: new Lru(size), pick: zipfSampler(URLS, skew, rand), n: 0, hit: 0, series: [], dots: [] };
    setStats({ n: 0, hit: 0, dots: [], series: [] });
  }, [size, skew, run]);

  useEffect(() => {
    if (!on) return undefined;
    const id = setInterval(() => {
      const s = live.current;
      if (!s || s.n >= 30000) return;
      for (let i = 0; i < TICK; i++) {
        const k = s.pick();
        const h = s.cache.get(k);
        if (!h) s.cache.put(k);
        s.n++; if (h) s.hit++;
        if (i >= TICK - 40) { s.dots.push(h); if (s.dots.length > 40) s.dots.shift(); }
      }
      s.series.push(s.hit / s.n);
      setStats({ n: s.n, hit: s.hit, dots: [...s.dots], series: [...s.series] });
    }, 120);
    return () => clearInterval(id);
  }, [on, size, skew, run]);

  const rate = stats.n ? stats.hit / stats.n : 0;
  const peak = 100000; // redirects per second we pretend to serve
  const dbLoad = peak * (1 - rate);
  const dbCap = 10000;
  // 301: returning visitors never ask us again. 302: every click comes back to us.
  const seen = code === '301' ? 1000 * (1 - returning / 100) : 1000;
  const W = 420; const H = 90;
  const path = stats.series.map((v, i) => `${i ? 'L' : 'M'}${(i / Math.max(1, stats.series.length - 1)) * W},${H - v * H}`).join(' ');

  return (
    <div className="panel us-lab">
      <div className="us-title"><h3>⚡ The redirect path: a cache in front of the database</h3></div>
      <p className="us-blurb">{fmt(URLS, 0)} short links, but a few are wildly popular (a tweet goes viral). Requests flow through an LRU cache. Green dot = served from memory, red dot = had to ask the database.</p>
      <div className="us-controls">
        <label>Cache holds {fmt(size, 0)} links ({fmt((size / URLS) * 100, 1)}% of all)<input type="range" min="0" max="5000" step="50" value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        <label>Popularity skew: {skew.toFixed(1)} <small>{skew < 0.8 ? '(everything equally popular)' : skew > 1.1 ? '(a few links dominate)' : '(typical web traffic)'}</small><input type="range" min="0.4" max="1.4" step="0.1" value={skew} onChange={(e) => setSkew(+e.target.value)} /></label>
        <div className="us-row">
          <button className="btn small" onClick={() => setOn(!on)}>{on ? '⏸ Pause' : '▶ Play'}</button>
          <button className="btn small ghost" onClick={() => setRun((r) => r + 1)}>↺ Restart</button>
        </div>
      </div>
      <div className="us-dots" aria-label="Recent requests">{Array.from({ length: 40 }, (_, i) => <i key={i} className={stats.dots[i] === undefined ? '' : stats.dots[i] ? 'hit' : 'miss'} />)}</div>
      <div className="us-two">
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="us-spark" role="img" aria-label="Cache hit rate over time">
            <line x1="0" x2={W} y1={H * 0.05} y2={H * 0.05} stroke="rgba(255,255,255,.12)" strokeDasharray="4 4" />
            <path d={path} fill="none" stroke="#2ecc71" strokeWidth="2.5" />
          </svg>
          <small className="us-note">Hit rate over {fmt(stats.n, 0)} requests</small>
        </div>
        <div className="us-stats one">
          <div><small>Cache hit rate</small><b className={rate > 0.8 ? 'green' : 'red'}>{fmt(rate * 100, 1)}%</b></div>
          <div><small>Database load at {fmt(peak, 0)} reads/s</small><b className={dbLoad > dbCap ? 'red' : 'green'}>{fmt(dbLoad, 0)}/s</b></div>
          <div><small>One database handles about</small><b>{fmt(dbCap, 0)}/s</b></div>
        </div>
      </div>
      {dbLoad > dbCap && stats.n > 3000 && <p className="us-warn">⚠ The database would be overloaded. Grow the cache, or add replicas/shards.</p>}

      <h4 className="us-h4">301 or 302? Who remembers the redirect</h4>
      <div className="us-row">
        <button className={`chip ${code === '301' ? 'on' : ''}`} onClick={() => setCode('301')}>301 Moved Permanently</button>
        <button className={`chip ${code === '302' ? 'on' : ''}`} onClick={() => setCode('302')}>302 Found (temporary)</button>
      </div>
      <label className="us-label">Clicks from people who already visited: {returning}%<input type="range" min="0" max="90" step="10" value={returning} onChange={(e) => setReturning(+e.target.value)} /></label>
      <div className="us-stats">
        <div><small>Clicks in the real world</small><b>1,000</b></div>
        <div><small>Requests our servers see</small><b>{seen}</b></div>
        <div><small>Clicks we can count</small><b className={code === '301' ? 'red' : 'green'}>{seen}</b></div>
      </div>
      <div className="us-lesson"><b>The trade-off:</b> a 301 is cached by the browser, so repeat visits never reach you (cheaper) — but you also never see them, so click analytics undercount and you cannot change or disable the destination for people who already cached it. Most shorteners that sell analytics use 302.</div>
    </div>
  );
}
