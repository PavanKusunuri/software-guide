import Chapter from './Chapter.jsx';
import { Badge, Sources } from './Badge.jsx';

const DRILLS = [
  { icon: '📡', title: 'A push server dies', run: 'pushDown', impact: 'Its phones get no offers and no moving car until they reconnect.', defence: 'Heartbeats, reconnect with random delays, resend what was not acknowledged.' },
  { icon: '📍', title: 'A location server dies', run: 'geoDown', impact: 'Its part of the map looks empty for a few seconds.', defence: 'Another server takes the cells; the next driver updates refill them.' },
  { icon: '🗄️', title: 'A database primary dies', run: 'dbPrimary', impact: 'Writes to that shard fail while the standby is promoted.', defence: 'Automatic promotion, and clients that retry with the same idempotency key.' },
  { icon: '🕳️', title: 'The same, with no standby', run: 'noReplica', impact: 'The shard’s trips are unreachable until it is repaired.', defence: 'Keep copies. More shards are not more copies.' },
  { icon: '💳', title: 'Payments are down', run: 'payDown', impact: 'Riders see nothing. Charges pile up.', defence: 'Queue the charge and retry; keep outside systems off the ride path.' },
  { icon: '🗺️', title: 'Routing is down', run: 'etaDown', impact: 'Rides continue, with worse matches and slower pickups.', defence: 'Fall back to straight-line distance instead of refusing.' },
  { icon: '🏟️', title: 'A stadium empties', run: 'hotspot', impact: 'One matching server drowns while the rest idle.', defence: 'Split the hot cell; surge spreads demand out.' },
  { icon: '🌍', title: 'A region is lost', run: 'region', impact: 'Everything stops until traffic moves.', defence: 'A standby region with room, built before the outage.' },
];

const CLASSES = [
  { cls: 'Always-On', what: 'The most critical services', during: 'Keeps running and grows into the spare capacity' },
  { cls: 'Active-Migrate', what: 'Typically the next tier down', during: 'Moved elsewhere before the old copies are stopped' },
  { cls: 'Restore-Later', what: 'Lower tiers', during: 'Stopped at once, brought back later (up to an hour)' },
  { cls: 'Terminate', what: 'Non-production work', during: 'Stopped and not restored during the failover' },
];

export default function FailureChapter({ onTry }) {
  return (
    <Chapter id="ub-failures" eyebrow="🧯 Chapter 7 · Failure handling" title="Assume it breaks. Decide what breaks with it."
      lead="Run each drill in the simulator, then read the impact table in the server room.">
      <div className="ub-drills">
        {DRILLS.map((d) => (
          <article key={d.title} className="panel">
            <span className="def-icon">{d.icon}</span>
            <h3>{d.title}</h3>
            <p><b>Impact:</b> {d.impact}</p>
            <p><b>Defence:</b> {d.defence}</p>
            <button className="btn small danger" onClick={() => onTry(d.run, d.run === 'hotspot' || d.run === 'region' ? 'ub-stage' : 'ub-room')}>💥 Run this drill</button>
          </article>
        ))}
      </div>

      <div className="panel">
        <div className="ub-head"><h3 className="ub-h3">🧱 What fails first, what must not</h3><Badge level="general" /></div>
        <div className="ub-scroll">
          <table className="ub-table">
            <thead><tr><th>Priority</th><th>Feature</th><th>When things are bad</th></tr></thead>
            <tbody>
              <tr><th>1</th><td>Trips already under way</td><td>Protect at all costs: the phone keeps working and syncs later</td></tr>
              <tr><th>2</th><td>Requesting and matching</td><td>Simpler matching and rough ETAs rather than refusals</td></tr>
              <tr><th>3</th><td>Live map, upfront price details</td><td>Show slightly stale data</td></tr>
              <tr><th>4</th><td>Charging, receipts, messages</td><td>Queue and retry: late is acceptable, lost is not</td></tr>
              <tr><th>5</th><td>Analytics, experiments, reports</td><td>Pause and catch up later</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <h3 className="ub-sub">📓 What Uber has published about surviving failure</h3>
      <div className="ub-two top">
        <div className="panel">
          <div className="ub-head"><h3 className="ub-h3">📱 Recovery using the drivers’ phones</h3><Badge level="reported" /></div>
          <p className="ub-blurb">A 2015 talk described the dispatch system periodically sending an encrypted digest of trip state down to driver phones. If a data centre was lost, the new one could ask each phone for its digest and rebuild what was happening, instead of relying on replication having arrived in time.</p>
          <p className="ub-blurb">The same talk’s rules: make everything killable, crash rather than shut down gracefully, and make everything retryable.</p>
          <Sources keys={['talk']} />
        </div>
        <div className="panel">
          <div className="ub-head"><h3 className="ub-h3">🚦 Not everything gets failover capacity</h3><Badge level="documented" /></div>
          <div className="ub-scroll">
            <table className="ub-table">
              <thead><tr><th>Class</th><th>Which services</th><th>In a failover</th></tr></thead>
              <tbody>{CLASSES.map((c) => <tr key={c.cls}><th>{c.cls}</th><td>{c.what}</td><td>{c.during}</td></tr>)}</tbody>
            </table>
          </div>
          <Sources keys={['ufa']} />
        </div>
      </div>
      <p className="ub-note">No engineering post-mortem of a specific Uber outage could be verified while preparing this lesson, so none is retold here.</p>
    </Chapter>
  );
}
