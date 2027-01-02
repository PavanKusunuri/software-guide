import { TIERS, TIER_IDS, used, blocksOf, copiesOf, countOf, primaryOf, blockKeys, downCount, tierName, fmt } from './sim.js';
import { COMPONENTS } from './data.js';
import { Badge } from './parts.jsx';

// Large, touch-friendly view of one tier's servers, with a short explanation of what it does.
export default function Rack({ cfg, st, selected, onSelect, onToggle, onTier }) {
  const tier = TIERS[selected];
  const comp = COMPONENTS[selected];
  const on = used(selected, cfg);
  const blocks = on ? blocksOf(selected, cfg) : 0;
  const count = countOf(selected, cfg);
  const each = on ? count / blocks : 0;
  const lost = on ? downCount(selected, cfg, st) : 0;
  const all = on ? blockKeys(selected, cfg).length : 0;

  return (
    <div>
      <div className="us-tierchips" role="group" aria-label="Choose a part of the system">
        {TIER_IDS.map((id) => (
          <button key={id} className={`chip wide ${selected === id ? 'on' : ''} ${used(id, cfg) ? '' : 'us-off'}`} aria-pressed={selected === id} onClick={() => onSelect(id)}>
            {TIERS[id].icon} {tierName(id, cfg)}
            {used(id, cfg) && downCount(id, cfg, st) > 0 && <i className="us-dot" title="has servers down" />}
          </button>
        ))}
      </div>

      {on ? (
        <div className="us-rack-body">
          <div className="us-rack-head">
            <b>{tier.icon} {tierName(selected, cfg)}: {fmt(count)} {selected === 'db' ? `shards × ${copiesOf(cfg)} copies` : `server${count > 1 ? 's' : ''}`}</b>
            <span>{each > 1.001 ? `one square ≈ ${each < 10 ? Number(each.toFixed(1)) : fmt(each)} ${selected === 'db' ? 'shards' : 'servers'}` : 'one square = one server'}</span>
            <button className="btn small" onClick={() => onTier(selected, lost < all)}>{lost < all ? '⛔ Take all down' : '♻️ Restore all'}</button>
            {lost > 0 && lost < all && <button className="btn small" onClick={() => onTier(selected, false)}>♻️ Restore all</button>}
          </div>
          <div className="us-servers">
            {selected === 'db'
              ? Array.from({ length: blocks }, (_, i) => (
                <div key={i} className="us-shard">
                  <small>Shard group {i + 1}</small>
                  {Array.from({ length: copiesOf(cfg) }, (__, m) => {
                    const key = `db:${i}:${m}`;
                    const primary = primaryOf(i, cfg, st) === m;
                    return (
                      <button key={key} className={`us-server ${st.down[key] ? 'down' : ''} ${primary ? 'primary' : ''}`} aria-pressed={!!st.down[key]} onClick={() => onToggle(key)}>
                        {st.down[key] ? '✕ down' : primary ? '👑 primary' : 'replica'}
                      </button>
                    );
                  })}
                  {(st.promote[i] ?? 0) > 0 && <em>promoting… {Math.ceil(st.promote[i])}s</em>}
                </div>
              ))
              : blockKeys(selected, cfg).map((key, i) => (
                <button key={key} className={`us-server ${st.down[key] ? 'down' : ''}`} aria-pressed={!!st.down[key]} onClick={() => onToggle(key)}>
                  {st.down[key] ? '✕ down' : `● ${i + 1}`}
                </button>
              ))}
          </div>
        </div>
      ) : <p className="us-note">{tier.name} is not used in this design. Change the design in the control room to use it.</p>}

      <div className="selected-card">
        <span className="def-icon">{comp.icon}</span>
        <div>
          <b>{comp.title}</b> <em>· {comp.real}</em> <Badge level={comp.how.level} />
          <p>{comp.what} {comp.why}</p>
          <a href={`#us-def-${selected}`}>Full definition ↓</a>
        </div>
      </div>
    </div>
  );
}
