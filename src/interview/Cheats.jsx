import { useState } from 'react';
import { Table } from '../learn/parts.jsx';
import { SHEETS as CARDS } from './cheats.js';
import { TABLE_SHEETS } from './cheatTables.js';
import { getParam, replaceItem } from '../nav/routes.js';

const SHEETS = [...CARDS, ...TABLE_SHEETS];

function TableSheet({ s }) {
  return (
    <>
      <Table head={['', ...s.cols]} rows={s.rows} className="wrapfirst" />
      <ul className="iv-picks">{s.picks.map(([when, what]) => <li key={when}><span>{when}</span><b>{what}</b></li>)}</ul>
      <p className="iv-hint"><b>Watch out:</b> {s.trap}</p>
    </>
  );
}

export default function Cheats({ onGo }) {
  const [id, setId] = useState(() => { try { const h = getParam('c'); return SHEETS.some((s) => s.id === h) ? h : SHEETS[0].id; } catch { return SHEETS[0].id; } });
  const pick = (v) => { setId(v); try { const u = new URL(location.href); u.searchParams.set('c', v); history.replaceState(null, '', u); } catch { /* ignore */ } };
  const s = SHEETS.find((x) => x.id === id);
  return (
    <div className="iv-stack">
      <div className="iv-card">
        <h3>Trade-off cheat sheets</h3>
        <p className="iv-muted">Interviewers want a choice <b>and</b> its cost. For each decision: when to pick it, when to avoid it, and the catch. The later ones compare the options row by row. General guidance, not rules; the right answer always depends on your numbers.</p>
        <div className="iv-presets" role="tablist" aria-label="Cheat sheets">
          {SHEETS.map((x) => <button key={x.id} role="tab" aria-selected={x.id === id} className={x.id === id ? 'on' : ''} onClick={() => pick(x.id)}>{x.icon} {x.title}</button>)}
        </div>
      </div>
      <div className="iv-card">
        <h3>{s.icon} {s.title}</h3>
        <p className="iv-muted">{s.intro}</p>
        {s.rows ? <TableSheet s={s} /> : (
          <>
            <div className="iv-opts">
              {s.options.map((o) => (
                <article key={o.name} className="iv-opt">
                  <header><b>{o.name}</b><small>{o.tag}</small></header>
                  <p className="lbl good">Pick when</p><ul>{o.pick.map((t) => <li key={t}>{t}</li>)}</ul>
                  <p className="lbl bad">Avoid when</p><ul>{o.avoid.map((t) => <li key={t}>{t}</li>)}</ul>
                  <p className="lbl warn">Watch out</p><ul>{o.watch.map((t) => <li key={t}>{t}</li>)}</ul>
                </article>
              ))}
            </div>
            <p className="iv-hint"><b>Say it like this:</b> “{s.say}”</p>
          </>
        )}
        <p className="iv-learn">Go deeper: {s.learn.map(([ep, lid, label]) => <button key={ep + lid} className="link" onClick={() => onGo(ep, 't', lid)}>{label}</button>)}</p>
      </div>
    </div>
  );
}
