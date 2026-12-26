import {
  TIERS, used, tileCount, tileLostWithDc, dbMemberLostWithDc, shardCols, dbReplicas, dbShards, flow, NO_FAULTS, fmtPct, fmtMin,
} from './sim.js';
import { fmt } from '../sim/netflix.js';

const groupNote = (n, tiles) => (n > tiles ? `each tile ≈ ${fmt(n / tiles)} servers` : null);

function Tier({ cfg, env, sim, tier, onToggle }) {
  const t = TIERS[tier];
  const n = cfg[tier];
  const tiles = tileCount(n);
  const down = env.down[tier] || [];
  const u = sim.util[tier];
  return (
    <div className="yt-tier">
      <div className="yt-tier-head">
        <b>{t.icon} {t.name}</b>
        <span>
          {fmt(Math.round(sim.live[tier]))} of {fmt(n)} up
          {u != null && <em className={u > 1 ? 'bad' : u > 0.8 ? 'warn' : ''}> · {u >= 2 ? 'nothing left' : `${Math.round(u * 100)}% busy`}</em>}
        </span>
      </div>
      <div className="yt-tiles">
        {Array.from({ length: tiles }, (_, i) => {
          const isDown = down.includes(i);
          const dc = env.dcDown && tileLostWithDc(cfg, tier, i);
          return (
            <button key={i} className={`yt-tile ${isDown ? 'down' : dc ? 'dc' : ''}`} aria-pressed={isDown}
              aria-label={`${t.one} ${i + 1}: ${isDown ? 'down, click to restart' : 'click to take down'}`}
              title={dc ? 'Lost with the data centre' : isDown ? 'Restart' : 'Take down'} onClick={() => onToggle(tier, i)}>
              {isDown ? '✕' : dc ? '🔌' : i + 1}
            </button>
          );
        })}
      </div>
      {groupNote(n, tiles) && <div className="ctl-hint">{groupNote(n, tiles)}</div>}
    </div>
  );
}

function Database({ cfg, env, sim, onToggle }) {
  const cols = shardCols(cfg);
  const replicas = dbReplicas(cfg);
  const shards = dbShards(cfg);
  const down = env.down.db || [];
  return (
    <div className="yt-tier yt-tier-db">
      <div className="yt-tier-head">
        <b>🗄️ Database {cfg.db === 'sharded' ? `· ${shards} shards` : cfg.db === 'replicas' ? '· primary + replicas' : '· one server'}</b>
        <span>
          {replicas + 1} cop{replicas ? 'ies' : 'y'} each
          <em className={sim.db.util > 1 ? 'bad' : sim.db.util > 0.8 ? 'warn' : ''}> · {sim.db.util >= 2 ? 'a shard is gone' : `${Math.round(sim.db.util * 100)}% busy`}</em>
        </span>
      </div>
      <div className="yt-shards">
        {Array.from({ length: cols }, (_, c) => (
          <div key={c} className="yt-shard">
            {Array.from({ length: replicas + 1 }, (_, m) => {
              const isDown = down.includes(`${c}:${m}`);
              const dc = env.dcDown && dbMemberLostWithDc(cfg, c, m);
              const primary = sim.db.cols[c]?.primary === m;
              const failing = primary && sim.db.cols[c]?.failing;
              return (
                <button key={m} className={`yt-tile ${isDown ? 'down' : dc ? 'dc' : failing ? 'failing' : primary ? 'primary' : ''}`} aria-pressed={isDown}
                  aria-label={`Shard ${c + 1} copy ${m + 1}${primary ? ', primary' : ''}: ${isDown ? 'down, click to restart' : 'click to take down'}`}
                  onClick={() => onToggle('db', `${c}:${m}`)}>
                  {isDown ? '✕' : dc ? '🔌' : failing ? '…' : primary ? 'P' : 'R'}
                </button>
              );
            })}
            <small>{cfg.db === 'sharded' ? `S${c + 1}` : 'DB'}</small>
          </div>
        ))}
      </div>
      <div className="ctl-hint">
        P = primary (takes writes) · R = replica (serves reads){shards > cols ? ` · each column ≈ ${fmt(shards / cols)} shards` : ''}
      </div>
    </div>
  );
}

// What is different right now because of the things you broke, compared with the same design intact.
function Impact({ cfg, env, sim }) {
  const broken = env.dcDown || Object.values(env.down).some((a) => a.length);
  if (!broken) {
    return <p className="yt-impact-idle">Everything is running. <b>Click any server</b>, here or in the diagram, to take it down and see what changes.</p>;
  }
  const ok = flow(cfg, NO_FAULTS);
  const rows = [
    ['Video delivered', fmtPct(ok.videoOk), fmtPct(sim.videoOk), sim.videoOk < ok.videoOk - 0.001],
    ['Pages loading', fmtPct(ok.pageOk), fmtPct(sim.pageOk), sim.pageOk < ok.pageOk - 0.001],
    ['Video start', `${Math.round(ok.startup)} ms`, `${Math.round(sim.startup)} ms`, sim.startup > ok.startup * 1.15],
    ['Page latency', `${Math.round(ok.latency)} ms`, `${Math.round(sim.latency)} ms`, sim.latency > ok.latency * 1.15],
    ['Thumbnails', fmtPct(ok.thumbOk), fmtPct(sim.thumbOk), sim.thumbOk < ok.thumbOk - 0.001],
    ['Uploads accepted', fmtPct(ok.uploadOk), fmtPct(sim.uploadOk), sim.uploadOk < ok.uploadOk - 0.001],
    ['New video live in', fmtMin(ok.publishMin), fmtMin(sim.publishMin), sim.publishMin > ok.publishMin * 1.15],
  ];
  const notes = [];
  if (sim.db.failing > 0) notes.push('A replica is being promoted to primary. Writes to that shard fail until it finishes.');
  if (sim.db.deadShards > 0) notes.push('Every copy of a shard is gone: its rows cannot be read except where the cache still holds them.');
  if (sim.qualityDrop > 0.01) notes.push(`Players stepped down quality to cut origin traffic by ${Math.round(sim.qualityDrop * 100)}% instead of stalling.`);
  if (cfg.fallbacks && sim.recsDegraded > 0.01) notes.push('Recommendations are short of capacity, so some viewers see a generic list. Pages still load.');
  if ((sim.eventsU ?? 0) > 1) notes.push('View events are queuing. Nothing is lost in this model; the numbers are just late.');
  if (env.dcDown && sim.pageOk < 0.5 && sim.offload > 0.3) notes.push('Videos already cached at the edge keep streaming even though new pages are failing.');
  if (cfg.cache && (env.down.mcache || []).length && sim.db.util > 1) notes.push('Reads the cache used to absorb now hit the database, which cannot take them. One failure became two.');
  if (!cfg.fallbacks && cfg.ranking === 'ml' && sim.recsPass < 0.99) notes.push('Pages wait for recommendations and fail with them. Switch on “Graceful fallbacks”.');
  if (sim.util.video > 1 && sim.util.edge > 1) notes.push('The edge overflowed onto the origin, and the origin is not sized for it.');
  if ((sim.util.worker ?? 0) > 1) notes.push('Uploads are safe in the queue and viewers notice nothing. New videos are simply late.');
  const hurt = rows.some((r) => r[3]);
  if (!hurt && !notes.length) notes.push('Nobody can tell. There was enough spare capacity to absorb it, which is the point of headroom.');

  return (
    <>
      <div className="bk-scroll yt-scroll">
        <table className="yt-table yt-impact">
          <thead><tr><th>What users feel</th><th>All healthy</th><th>Right now</th></tr></thead>
          <tbody>
            {rows.map(([label, before, after, worse]) => (
              <tr key={label} className={worse ? 'worse' : ''}><th>{label}</th><td>{before}</td><td>{after}{worse ? ' ▼' : ''}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {notes.map((n) => <p key={n} className="yt-note">💡 {n}</p>)}
    </>
  );
}

export default function ServerRoom({ cfg, env, sim, onToggle, onKill, onDc, onRevive }) {
  const broken = env.dcDown || Object.values(env.down).some((a) => a.length);
  return (
    <div className="panel yt-room" id="yt-room">
      <div className="yt-room-head">
        <div>
          <h3>🖥️ Server room: break things</h3>
          <span className="trace-sub">Click a server to take it down. Click again to restart it.</span>
        </div>
        <div className="yt-room-actions">
          <button className="btn small danger" onClick={onKill}>🐒 Kill one at random</button>
          <button className={`btn small ${env.dcDown ? '' : 'danger'}`} onClick={onDc} aria-pressed={env.dcDown}>🔌 {env.dcDown ? 'Restore data centre' : 'Lose a data centre'}</button>
          <button className="btn small" onClick={onRevive} disabled={!broken}>↺ Restart everything</button>
        </div>
      </div>

      <div className="yt-impact-box" aria-live="polite">
        <Impact cfg={cfg} env={env} sim={sim} />
      </div>

      <div className="yt-tiers">
        {Object.keys(TIERS).filter((k) => used(cfg, k)).map((k) => <Tier key={k} cfg={cfg} env={env} sim={sim} tier={k} onToggle={onToggle} />)}
        <Database cfg={cfg} env={env} sim={sim} onToggle={onToggle} />
      </div>
    </div>
  );
}
