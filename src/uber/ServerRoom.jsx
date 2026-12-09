import { fmt } from '../sim/netflix.js';
import { TIERS } from './sim.js';
import { groups, groupName } from './Diagram.jsx';
import { FAILURES } from './data.js';

const pc = (p) => `${(p * 100).toFixed(p > 0.9995 || p < 0.0005 ? 0 : 1)}%`;
const anyDown = (faults) => faults.region != null || Object.values(faults.dead).some((d) => Object.keys(d).length);
const busy = (t) => (t.util >= 2 ? 'nothing left' : `${Math.round(t.util * 100)}% busy`);
const loadClass = (u) => (u > 1 ? 'bad' : u > 0.8 ? 'warn' : '');

// The same load and design with nothing broken, side by side with what is happening now.
function Impact({ sim, healthy, faults, backlog }) {
  if (!anyDown(faults)) {
    return <p className="ub-impact-idle">Everything is running. <b>Click any server</b>, here or in the diagram, to take it down and see what changes.</p>;
  }
  const rows = [
    ['Ride requests handled', pc(healthy.success), pc(sim.success), sim.success < healthy.success - 0.001],
    ['Riders who get a car', pc(healthy.gotRide), pc(sim.gotRide), sim.gotRide < healthy.gotRide - 0.001],
    ['API latency', `${Math.round(healthy.latency)} ms`, `${Math.round(sim.latency)} ms`, sim.latency > healthy.latency * 1.15],
    ['Time to match', `${healthy.timeToMatch.toFixed(1)} s`, `${sim.timeToMatch.toFixed(1)} s`, sim.timeToMatch > healthy.timeToMatch * 1.1],
    ['Pickup wait', `${healthy.pickupMin.toFixed(1)} min`, `${sim.pickupMin.toFixed(1)} min`, sim.pickupMin > healthy.pickupMin * 1.01],
    ['Charges waiting', '0', fmt(backlog.pay), backlog.pay >= 1],
    ['Events not processed', '0', fmt(backlog.events), backlog.events >= 1],
  ];
  const hurt = sim.success < healthy.success - 0.001;
  const degraded = !hurt && rows.some((r) => r[3]);
  const lost = sim.lostPerMin - healthy.lostPerMin;
  const verdict = sim.settling > 0 ? `⏳ Failing over: ${sim.settling} s until the system has reacted.`
    : hurt ? `🔴 Riders are affected: about ${fmt(lost)} more ride requests fail every minute.`
      : degraded ? '🟡 Rides still work, but something got slower, worse or is queuing.'
        : '🟢 Absorbed. The survivors have enough headroom and riders cannot tell.';
  const broken = TIERS.filter((t) => sim.tiers[t.id].dead > 0 && !sim.tiers[t.id].off).slice(0, 3);

  return (
    <>
      <p className="ub-verdict">{verdict}</p>
      <div className="ub-scroll">
        <table className="ub-table ub-impact">
          <thead><tr><th>What users feel</th><th>All healthy</th><th>Right now</th></tr></thead>
          <tbody>
            {rows.map(([label, before, after, worse]) => (
              <tr key={label} className={worse ? 'worse' : ''}><th>{label}</th><td>{before}</td><td>{after}{worse ? ' ▼' : ''}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {broken.map((t) => (
        <p key={t.id} className="ub-why">💡 <b>{t.name} ({FAILURES[t.id].kind.toLowerCase()}):</b> {FAILURES[t.id].during} {FAILURES[t.id].after}</p>
      ))}
      {faults.region != null && <p className="ub-why">💡 <b>Region:</b> a standby region can take over only if it already exists and has room.</p>}
    </>
  );
}

function Tier({ sim, faults, tier, onToggle }) {
  const t = sim.tiers[tier.id];
  const dead = faults.dead[tier.id] || {};
  const tiles = groups(t.n);
  return (
    <div className="ub-tier">
      <div className="ub-tier-head">
        <b>{tier.icon} {tier.name}</b>
        <span>
          {fmt(t.alive)} of {fmt(t.n)} up<em className={loadClass(t.util)}> · {busy(t)}</em>
          {t.left > 0 && <em className="warn"> · rerouting {t.left} s</em>}
        </span>
      </div>
      <div className="ub-tiles">
        {tiles.map((ids, i) => {
          const down = ids.filter((k) => dead[k] != null).length;
          return (
            <button key={ids[0]} className={`ub-box ${down === ids.length ? 'down' : down ? 'part' : ''}`} aria-pressed={down === ids.length}
              aria-label={`${down === ids.length ? 'Restart' : 'Take down'} ${groupName(tier.id, ids)}`}
              title={down === ids.length ? 'Restart' : 'Take down'} onClick={() => onToggle(tier.id, ids)}>
              {down === ids.length ? '✕' : i + 1}
            </button>
          );
        })}
      </div>
      {t.n > tiles.length && <div className="ctl-hint">each tile ≈ {fmt(t.n / tiles.length)} servers</div>}
    </div>
  );
}

function Database({ cfg, sim, faults, onToggle }) {
  const t = sim.tiers.db;
  const primaries = faults.dead.db || {};
  const standbys = faults.dead.standby || {};
  const cols = groups(cfg.n.db);
  const copy = (tier, ids, dead, letter, extra) => {
    const down = ids.filter((k) => dead[k] != null).length;
    return (
      <button className={`ub-box ${down === ids.length ? 'down' : down ? 'part' : extra}`} aria-pressed={down === ids.length}
        aria-label={`${down === ids.length ? 'Restart' : 'Take down'} ${groupName(tier, ids)}`} onClick={() => onToggle(tier, ids)}>
        {down === ids.length ? '✕' : letter}
      </button>
    );
  };
  return (
    <div className="ub-tier ub-tier-db">
      <div className="ub-tier-head">
        <b>🗄️ Trip database · {fmt(cfg.n.db)} shard{cfg.n.db > 1 ? 's' : ''}</b>
        <span>
          {cfg.replicas ? '2 copies each' : '1 copy each'}<em className={loadClass(t.util)}> · {busy(t)}</em>
          {t.lost > 0 && <em className="bad"> · data unreachable</em>}
          {t.left > 0 && <em className="warn"> · promoting {t.left} s</em>}
        </span>
      </div>
      <div className="ub-shards">
        {cols.map((ids, i) => {
          const promoted = cfg.replicas && ids.some((k) => primaries[k] != null && standbys[k] == null);
          return (
            <div key={ids[0]} className="ub-shard">
              {copy('db', ids, primaries, 'P', 'primary')}
              {cfg.replicas && copy('standby', ids, standbys, promoted ? (t.left > 0 ? '…' : 'P') : 'S', promoted ? 'covered' : '')}
              <small>{ids.length > 1 ? `${ids[0] + 1}–${ids[ids.length - 1] + 1}` : `S${i + 1}`}</small>
            </div>
          );
        })}
      </div>
      <div className="ctl-hint">P = primary (takes writes){cfg.replicas ? ' · S = standby (takes over if the primary dies)' : ' · no standby: switch it on in the control room'}</div>
    </div>
  );
}

export default function ServerRoom({ cfg, sim, healthy, faults, backlog, onToggle, onKill, onZone, onRegion, onRepair }) {
  const tiers = TIERS.filter((t) => t.id !== 'db' && !sim.tiers[t.id].off);
  return (
    <div className="panel ub-room" id="ub-room">
      <div className="ub-room-head">
        <div>
          <h3>🖥️ Server room: break things</h3>
          <span className="trace-sub">Click a server to take it down. Click again to restart it.</span>
        </div>
        <div className="ub-room-actions">
          <button className="btn small danger" onClick={onKill}>🐒 Kill one at random</button>
          <button className={`btn small ${faults.zone ? '' : 'danger'}`} onClick={onZone} aria-pressed={faults.zone}>🏢 {faults.zone ? 'Restore the zone' : 'Lose a zone'}</button>
          <button className={`btn small ${faults.region != null ? '' : 'danger'}`} onClick={onRegion} aria-pressed={faults.region != null}>🌍 {faults.region != null ? 'Restore the region' : 'Lose the region'}</button>
          <button className="btn small" onClick={onRepair} disabled={!anyDown(faults)}>↺ Restart everything</button>
        </div>
      </div>

      <div className="ub-impact-box" aria-live="polite">
        <Impact sim={sim} healthy={healthy} faults={faults} backlog={backlog} />
      </div>

      <div className="ub-tiers">
        {tiers.map((t) => <Tier key={t.id} sim={sim} faults={faults} tier={t} onToggle={onToggle} />)}
        <Database cfg={cfg} sim={sim} faults={faults} onToggle={onToggle} />
      </div>
    </div>
  );
}
