import { useState } from 'react';
import { rich } from '../playbook/Playbook.jsx';

export { rich };

export function Sec({ icon, title, children, id }) {
  return <section className="pbl-sec" id={id}><h3><span>{icon}</span> {title}</h3>{children}</section>;
}

export function Prose({ items }) {
  return <div className="pbl-prose">{items.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>;
}

export function Bullets({ items, className = '' }) {
  return <ul className={`ln-list ${className}`}>{items.map((t, i) => <li key={i}>{rich(t)}</li>)}</ul>;
}

export function Table({ head, rows, className = '' }) {
  return (
    <div className="ln-tablewrap">
      <table className={`ln-table ${className}`}>
        {head && <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>}
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{rich(String(c))}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/* Question with a reveal: used for interview follow-ups and flashcards. */
export function Reveal({ q, a, more, label = 'Show a strong answer' }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`ln-reveal ${open ? 'open' : ''}`}>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open}><span className="q">{rich(q)}</span><i aria-hidden="true">{open ? '−' : '+'}</i></button>
      {open ? <div className="a">{more ? <><p>{rich(a)}</p><p>{rich(more)}</p></> : rich(a)}</div> : <small>{label}</small>}
    </div>
  );
}

export function Followups({ items }) {
  return <div className="ln-follow">{items.map((f, i) => <Reveal key={i} q={f.q} a={f.hint || f.a} more={f.more} label={f.more ? 'Show the answer' : 'Show the hint'} />)}</div>;
}

export function Callout({ tone = 'info', title, children }) {
  return <div className={`ln-callout ${tone}`}>{title && <b>{title}</b>}<div>{children}</div></div>;
}

export function Related({ items, onGo }) {
  if (!items?.length) return null;
  return <p className="ln-related"><b>Go deeper:</b> {items.map(([ep, id, label]) => <button key={ep + id} className="link" onClick={() => onGo(ep, id)}>{label}</button>)}</p>;
}
