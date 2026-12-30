import { useState } from 'react';
import { Link } from '../nav/NavContext.jsx';
import { track } from '../analytics.js';
import { simulate, PER_SERVER, DB_LIMIT } from './heroSim.js';

const n = (x) => x.toLocaleString('en-US');

const ADVICE = {
  app: 'The app servers are the bottleneck. Add servers, or restore the ones you killed.',
  database: 'The database is now the bottleneck: more app servers will not help. Try the cache.',
};

/* A small, honest taste of the labs: break a tiny web tier and see where it gives way. */
export default function HeroLab() {
  const [traffic, setTraffic] = useState(1500);
  const [servers, setServers] = useState(3);
  const [killed, setKilled] = useState(0);
  const [cache, setCache] = useState(false);
  const sim = simulate({ traffic, servers, killed, cache });
  const used = () => track('simulator_interaction', { lab: 'home-demo' }, { once: true });
  const act = (fn) => () => { fn(); used(); };

  return (
    <div className="hl" aria-label="Demo: scale a web tier">
      <div className="hl-head">
        <b>Try it: keep this service up</b>
        <span className="hl-tag">illustrative model</span>
      </div>

      <label className="hl-slider">
        <span>Traffic <b>{n(traffic)} req/s</b></span>
        <input type="range" min="500" max="5000" step="250" value={traffic} onChange={(e) => { setTraffic(Number(e.target.value)); used(); }} />
      </label>

      <div className="hl-tier">
        <span className="hl-label">App servers ({n(PER_SERVER)} req/s each)</span>
        <div className="hl-servers" aria-label={`${sim.alive} of ${servers} servers up`} role="img">
          {Array.from({ length: servers }, (_, i) => <i key={i} className={i >= sim.alive ? 'dead' : ''} />)}
        </div>
      </div>
      <div className="hl-tier">
        <span className="hl-label">Database load {cache && <em>cache on</em>}</span>
        <div className={`hl-bar ${sim.wanted > DB_LIMIT ? 'over' : ''}`} role="img" aria-label={`${n(sim.wanted)} of ${n(DB_LIMIT)} queries per second`}>
          <i style={{ width: `${Math.min(100, (sim.wanted / DB_LIMIT) * 100)}%` }} />
        </div>
        <small>{n(sim.wanted)} / {n(DB_LIMIT)} queries/s</small>
      </div>

      <div className="hl-btns">
        <button type="button" onClick={act(() => setServers((s) => Math.min(10, s + 1)))} disabled={servers >= 10}>+ Add server</button>
        <button type="button" onClick={act(() => setServers((s) => Math.max(1, s - 1)))} disabled={servers <= 1}>− Remove</button>
        <button type="button" className="danger" onClick={act(() => setKilled((k) => Math.min(servers, k + 1)))} disabled={sim.alive === 0}>Kill a server</button>
        {killed > 0 && <button type="button" onClick={act(() => setKilled(0))}>Restore</button>}
        <button type="button" aria-pressed={cache} className={cache ? 'on' : ''} onClick={act(() => setCache((c) => !c))}>Cache: {cache ? 'on' : 'off'}</button>
      </div>

      <dl className="hl-stats">
        <div><dt>Served</dt><dd>{n(sim.served)}/s</dd></div>
        <div className={sim.failed ? 'bad' : 'ok'}><dt>Failed</dt><dd>{n(sim.failed)}/s</dd></div>
      </dl>
      <p className={`hl-advice ${sim.bottleneck ? 'bad' : 'ok'}`} role="status">
        {sim.bottleneck ? ADVICE[sim.bottleneck] : 'All requests are served. Now raise the traffic or kill a server.'}
      </p>
      <Link ep="playbook" item="vertical-horizontal" className="hl-more">Open the full scaling lab →</Link>
    </div>
  );
}
