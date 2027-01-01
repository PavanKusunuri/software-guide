/* The in-depth parts of a Start Here lesson: animations with code that follows them, worked sections,
   common mistakes and interview questions. The content lives in ./deep/. */
import { rich, Code } from '../playbook/kit.jsx';
import Player from '../aws/Scene.jsx';
import '../aws/aws.css';

/* `hl` lists line numbers and [from, to] ranges. */
export const litLines = (hl = []) => new Set(hl.flatMap((x) => (Array.isArray(x) ? Array.from({ length: x[1] - x[0] + 1 }, (_, i) => x[0] + i) : [x])));

/* A listing that lights up the lines the current animation step is running. */
function Trace({ code, hl }) {
  const on = litLines(hl);
  return (
    <div className="pbl-code bs-trace">
      <div className="pbl-code-head"><span>{code.title}</span><em>{code.lang}</em></div>
      <pre><code>{code.src.split('\n').map((line, i) => <span key={i} className={on.has(i + 1) ? 'on' : undefined}>{line || ' '}</span>)}</code></pre>
    </div>
  );
}

export function Watch({ item }) {
  return (
    <div className="bs-watch">
      <h4>{item.title}</h4>
      {item.intro && <p>{rich(item.intro)}</p>}
      <Player modes={item.modes} label={item.title} aside={(step, mode) => (mode.code ? <Trace code={mode.code} hl={step.hl} /> : null)} />
    </div>
  );
}

function Table({ table }) {
  return (
    <div className="bs-tablewrap" tabIndex={0}>
      <table className="bs-table bs-compare">
        <thead><tr>{table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{table.rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i === 0 ? <th key={i} scope="row">{rich(c)}</th> : <td key={i}>{rich(c)}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Section({ section: s }) {
  return (
    <section className="pbl-sec">
      <h3>{rich(s.h)}</h3>
      {s.p && <div className="pbl-prose">{s.p.map((p) => <p key={p}>{rich(p)}</p>)}</div>}
      {s.list && <dl className="bs-list">{s.list.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{rich(d)}</dd></div>)}</dl>}
      {s.table && <Table table={s.table} />}
      {s.code && <Code code={s.code} />}
      {s.after && <div className="pbl-prose bs-after">{s.after.map((p) => <p key={p}>{rich(p)}</p>)}</div>}
    </section>
  );
}

export function Mistakes({ items }) {
  return (
    <ul className="bs-mistakes">
      {items.map(([t, d]) => <li key={t}><b>{rich(t)}</b><p>{rich(d)}</p></li>)}
    </ul>
  );
}

export function Asked({ items }) {
  return (
    <div className="bs-asked">
      {items.map(([q, a]) => (
        <details key={q}>
          <summary>{rich(q)}</summary>
          <p>{rich(a)}</p>
        </details>
      ))}
    </div>
  );
}
