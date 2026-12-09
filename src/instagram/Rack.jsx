import { TIERS, used, blocksOf, copiesOf, primaryOf, blockKeys, downCount, fmt } from './sim.js';
import { COMPONENTS } from './data.js';
import { Badge } from './Badge.jsx';

// Large, touch-friendly view of one tier's servers, with a short explanation of what it does.
export default function Rack({ cfg, st, selected, onSelect, onToggle, onTier }) {
  const tier = TIERS[selected];
  const compKey = Object.keys(COMPONENTS).find((k) => COMPONENTS[k].diagramIds.includes(selected)) ?? 'app';
  const comp = COMPONENTS[compKey];
  const on = tier && used(selected, cfg);
  const blocks = on ? blocksOf(selected, cfg) : 0;
  const each = on ? cfg.n[selected] / blocks : 0;
  const lost = on ? downCount(selected, cfg, st) : 0;

  return (
    <div className="ig-rack">
      <div className="ig-tierchips" role="group" aria-label="Choose a part of the system">
        {Object.entries(TIERS).map(([id, t]) => (
          <button key={id} className={`chip wide ${selected === id ? 'on' : ''} ${used(id, cfg) ? '' : 'ig-off'}`} aria-pressed={selected === id} onClick={() => onSelect(id)}>
            {t.icon} {t.name}
            {used(id, cfg) && downCount(id, cfg, st) > 0 && <i className="ig-dot" title="has servers down" />}
          </button>
        ))}
      </div>

      {on && (
        <div className="ig-rack-body">
          <div className="ig-rack-head">
            <b>{tier.icon} {tier.name}: {fmt(cfg.n[selected])} {selected === 'db' ? `shards × ${copiesOf(cfg)} copies` : `server${cfg.n[selected] > 1 ? 's' : ''}`}</b>
            <span>
              {each > 1.001 ? `one square ≈ ${each < 10 ? Number(each.toFixed(1)) : fmt(each)} ${selected === 'db' ? 'shards' : 'servers'}` : 'one square = one server'}
            </span>
            <button className="btn small" onClick={() => onTier(selected, lost < blockKeys(selected, cfg).length)}>
              {lost < blockKeys(selected, cfg).length ? '⛔ Take all down' : '♻️ Restore all'}
            </button>
            {lost > 0 && lost < blockKeys(selected, cfg).length && <button className="btn small" onClick={() => onTier(selected, false)}>♻️ Restore all</button>}
          </div>
          <div className={`ig-servers ${selected === 'db' ? 'db' : ''}`}>
            {selected === 'db'
              ? Array.from({ length: blocks }, (_, i) => (
                <div key={i} className="ig-shard">
                  <small>Shard group {i + 1}</small>
                  {Array.from({ length: copiesOf(cfg) }, (__, m) => {
                    const key = `db:${i}:${m}`;
                    const primary = primaryOf(i, cfg, st) === m;
                    return (
                      <button key={key} className={`ig-server ${st.down[key] ? 'down' : ''} ${primary ? 'primary' : ''}`} aria-pressed={!!st.down[key]} onClick={() => onToggle(key)}>
                        {st.down[key] ? '✕ down' : primary ? '👑 primary' : 'replica'}
                      </button>
                    );
                  })}
                  {(st.promote[i] ?? 0) > 0 && <em>promoting… {Math.ceil(st.promote[i])}s</em>}
                </div>
              ))
              : blockKeys(selected, cfg).map((key, i) => (
                <button key={key} className={`ig-server ${st.down[key] ? 'down' : ''}`} aria-pressed={!!st.down[key]} onClick={() => onToggle(key)}>
                  {st.down[key] ? '✕ down' : `● ${i + 1}`}
                </button>
              ))}
          </div>
        </div>
      )}
      {tier && !on && <p className="ig-note">{tier.name} is switched off in this design. Turn it on in the control room.</p>}

      <div className="selected-card">
        <span className="def-icon">{comp.icon}</span>
        <div>
          <b>{comp.title}</b> <em>· {comp.real}</em> <Badge level={comp.how.level} />
          <p>{comp.what} {comp.why}</p>
          <a href={`#ig-def-${compKey}`}>Full definition & sources ↓</a>
        </div>
      </div>
    </div>
  );
}
