import { useMemo, useState } from 'react';

const LATENCY = [
  ['L1 cache reference', 1], ['Main memory reference', 100], ['Compress 1 KB', 3000], ['Send 1 KB over 1 Gbps network', 10000],
  ['SSD random read', 100000], ['Read 1 MB sequentially from memory', 50000], ['Round trip within a data centre', 500000],
  ['Read 1 MB sequentially from SSD', 1000000], ['Disk (HDD) seek', 10000000], ['Read 1 MB sequentially from HDD', 20000000],
  ['Round trip across continents', 150000000],
];
const fmtNs = (ns) => (ns < 1000 ? `${ns} ns` : ns < 1e6 ? `${ns / 1000} µs` : ns < 1e9 ? `${ns / 1e6} ms` : `${ns / 1e9} s`);
const human = (s) => { // "if 1 ns were 1 second"
  if (s < 90) return `${Math.round(s)} s`; if (s < 5400) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${Math.round(s / 3600)} hours`; if (s < 86400 * 400) return `${Math.round(s / 86400)} days`;
  return `${(s / (86400 * 365)).toFixed(1)} years`;
};
const POW = [['2^10', '1 thousand', '1 KB'], ['2^20', '1 million', '1 MB'], ['2^30', '1 billion', '1 GB'], ['2^40', '1 trillion', '1 TB'], ['2^50', '1 quadrillion', '1 PB']];
const NINES = [['99%', '3.65 days'], ['99.9%', '8.76 hours'], ['99.99%', '52.6 minutes'], ['99.999%', '5.26 minutes']];
const CAPACITY = [
  ['Simple web/app server', '1k–10k requests/s (CPU-bound work is far lower)'],
  ['Relational DB (single primary)', '~5k–20k simple queries/s, writes lower'],
  ['In-memory cache (Redis/Memcached)', '~50k–200k ops/s per node, sub-millisecond'],
  ['Kafka partition', '~10 MB/s per partition is a safe planning figure'],
  ['Object storage (S3-class)', 'Effectively unlimited, ~tens of ms per request'],
  ['1 Gbps network link', '~125 MB/s theoretical'],
];
const SECS = [['1 day', '86,400 s ≈ 10^5 s'], ['1 month', '≈ 2.6 × 10^6 s'], ['1 year', '≈ 3 × 10^7 s'], ['1M requests/day', '≈ 12 QPS'], ['100M requests/day', '≈ 1,200 QPS'], ['1B requests/day', '≈ 12,000 QPS']];

const PRESETS = {
  url: { name: 'URL shortener', dau: 10e6, acts: 10, read: 90, wb: 500, rb: 500, years: 5, repl: 3, peak: 3, per: 2000 },
  feed: { name: 'Social feed (text)', dau: 200e6, acts: 20, read: 95, wb: 1000, rb: 2000, years: 5, repl: 3, peak: 2.5, per: 1000 },
  chat: { name: 'Chat app', dau: 500e6, acts: 40, read: 50, wb: 100, rb: 100, years: 3, repl: 3, peak: 3, per: 5000 },
  photo: { name: 'Photo sharing', dau: 100e6, acts: 10, read: 95, wb: 1e6, rb: 2e5, years: 5, repl: 3, peak: 2.5, per: 500 },
  video: { name: 'Video platform', dau: 100e6, acts: 3, read: 99.9, wb: 3e8, rb: 2e6, years: 5, repl: 3, peak: 2, per: 300 },
};
const FIELDS = [
  ['dau', 'Daily active users', ''], ['acts', 'Requests per user per day', ''], ['read', 'Read share (%)', '%'], ['wb', 'Bytes per write', 'B'], ['rb', 'Bytes per read', 'B'],
  ['years', 'Retention (years)', ''], ['repl', 'Replication factor', '×'], ['peak', 'Peak ÷ average', '×'], ['per', 'QPS one server handles', ''],
];
const fmtN = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K` : `${Math.round(n * 10) / 10}`);
const fmtB = (n) => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']; let i = 0; let v = n; while (v >= 1000 && i < u.length - 1) { v /= 1000; i += 1; } return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${u[i]}`; };
const fmtBps = (n) => { const u = ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps']; let i = 0; let v = n * 8; while (v >= 1000 && i < u.length - 1) { v /= 1000; i += 1; } return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${u[i]}`; };

export default function Estimate() {
  const [p, setP] = useState(PRESETS.url);
  const [pk, setPk] = useState('url');
  const r = useMemo(() => {
    const n = (k) => Math.max(0, Number(p[k]) || 0);
    const reqDay = n('dau') * n('acts'); const avg = reqDay / 86400; const peak = avg * n('peak');
    const rShare = Math.min(100, n('read')) / 100;
    const writesDay = reqDay * (1 - rShare);
    const perDay = writesDay * n('wb'); const total = perDay * 365 * n('years') * n('repl');
    return {
      reqDay, avg, peak, readPeak: peak * rShare, writePeak: peak * (1 - rShare), writesDay, perDay, total,
      ingress: peak * (1 - rShare) * n('wb'), egress: peak * rShare * n('rb'),
      servers: n('per') ? Math.ceil(peak / n('per')) : 0, withRoom: n('per') ? Math.ceil((peak * 1.3) / n('per')) : 0,
      cache: reqDay * rShare * n('rb') * 0.2,
    };
  }, [p]);
  const logMax = Math.log10(1.5e8);

  return (
    <div className="iv-stack">
      <div className="iv-card">
        <h3>🧮 Capacity calculator</h3>
        <p className="iv-muted">Pick a starting point, then change any number. All figures are simplified teaching estimates; the habit is to say your assumptions out loud and round.</p>
        <div className="iv-presets">
          {Object.entries(PRESETS).map(([k, v]) => <button key={k} className={pk === k ? 'on' : ''} onClick={() => { setP(v); setPk(k); }}>{v.name}</button>)}
        </div>
        <div className="iv-inputs">
          {FIELDS.map(([k, label, unit]) => (
            <label key={k}><span>{label}{unit && <em> ({unit})</em>}</span>
              <input type="number" inputMode="decimal" min="0" value={p[k]} onChange={(e) => { setP({ ...p, [k]: e.target.value }); setPk(''); }} />
            </label>
          ))}
        </div>
        <div className="iv-out">
          <div><small>Requests / day</small><b>{fmtN(r.reqDay)}</b></div>
          <div><small>Average QPS</small><b>{fmtN(r.avg)}</b></div>
          <div><small>Peak QPS</small><b>{fmtN(r.peak)}</b><i>{fmtN(r.readPeak)} reads · {fmtN(r.writePeak)} writes</i></div>
          <div><small>New data / day</small><b>{fmtB(r.perDay)}</b><i>{fmtN(r.writesDay)} writes</i></div>
          <div><small>Total storage ({p.years}y × {p.repl} copies)</small><b>{fmtB(r.total)}</b></div>
          <div><small>Peak ingress</small><b>{fmtBps(r.ingress)}</b></div>
          <div><small>Peak egress</small><b>{fmtBps(r.egress)}</b></div>
          <div><small>App servers needed</small><b>{fmtN(r.servers)}</b><i>{fmtN(r.withRoom)} with 30% headroom</i></div>
          <div><small>Cache size (hottest 20% of a day's reads)</small><b>{fmtB(r.cache)}</b></div>
        </div>
        <p className="iv-hint"><b>Say it like this:</b> “About {fmtN(r.avg)} QPS on average and {fmtN(r.peak)} at peak, so {r.peak > 1e4 ? 'we need many servers and a cache in front of the database' : 'a modest fleet behind a load balancer will do for requests'}{r.egress * 8 > 1e10 ? ', but peak egress of ' + fmtBps(r.egress) + ' means media must be served from a CDN, not our servers' : ''}. Storage grows by about {fmtB(r.perDay)} a day, roughly {fmtB(r.total)} over {p.years} years with replication.”</p>
      </div>

      <div className="iv-card">
        <h3>⚡ Latency numbers every engineer should know</h3>
        <p className="iv-muted">Orders of magnitude, bars on a log scale. The last column rescales time so 1 ns feels like 1 second, which shows why we cache and avoid cross-region calls.</p>
        <div className="iv-lat">
          {LATENCY.map(([n, ns]) => (
            <div key={n}>
              <span>{n}</span>
              <div className="bar"><i style={{ width: `${Math.max(2, (Math.log10(ns) / logMax) * 100)}%` }} /></div>
              <b>{fmtNs(ns)}</b>
              <small>feels like {human(ns)}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="iv-grid2">
        <div className="iv-card"><h3>Powers of two</h3>
          <table className="iv-table"><thead><tr><th>Power</th><th>Value</th><th>Bytes</th></tr></thead><tbody>{POW.map((r2) => <tr key={r2[0]}>{r2.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody></table>
        </div>
        <div className="iv-card"><h3>Availability → downtime per year</h3>
          <table className="iv-table"><thead><tr><th>Uptime</th><th>Downtime / year</th></tr></thead><tbody>{NINES.map((r2) => <tr key={r2[0]}>{r2.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody></table>
        </div>
      </div>

      <div className="iv-grid2">
        <div className="iv-card"><h3>Time and request conversions</h3>
          <table className="iv-table"><tbody>{SECS.map((r2) => <tr key={r2[0]}><td>{r2[0]}</td><td>{r2[1]}</td></tr>)}</tbody></table>
        </div>
        <div className="iv-card"><h3>Rough single-node capacity</h3>
          <table className="iv-table"><tbody>{CAPACITY.map((r2) => <tr key={r2[0]}><td>{r2[0]}</td><td>{r2[1]}</td></tr>)}</tbody></table>
          <p className="iv-muted">Planning figures only; real throughput depends on hardware, data size and query shape. Measure before you promise.</p>
        </div>
      </div>
    </div>
  );
}
