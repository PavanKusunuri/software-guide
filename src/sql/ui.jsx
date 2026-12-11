import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { TABLES, run, rows as qrows, resetDb, sandboxRun, subscribe, revision } from './engine.js';
import { tokenize, explain, filterParts, statements } from './parse.js';

/* inline formatter: **bold**, `code` */
export function rich(text) {
  return String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    return p;
  });
}

export function useRev() {
  const [r, setR] = useState(revision());
  useEffect(() => subscribe(() => setR(revision())), []);
  return r;
}

export function SqlCode({ sql }) {
  return <>{tokenize(sql).map((t, i) => (t.t === 'ws' ? t.s : <span key={i} className={`tk-${t.t}`}>{t.s}</span>))}</>;
}

export function CodeBlock({ sql, onUse, useLabel = 'Try it ▶' }) {
  return (
    <div className="sq-codeblock">
      <pre><SqlCode sql={sql} /></pre>
      {onUse && <button className="sq-mini" onClick={() => onUse(sql)}>{useLabel}</button>}
    </div>
  );
}

const cell = (v) => (v === null || v === undefined ? <span className="sq-null">NULL</span> : String(v));

export function ResultTable({ columns, rows, max = 200 }) {
  return (
    <div className="sq-tablewrap">
      <table className="sq-table">
        <thead><tr>{columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.slice(0, max).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className={typeof v === 'number' ? 'num' : ''}>{cell(v)}</td>)}</tr>)}
          {rows.length === 0 && <tr><td colSpan={columns.length || 1} className="sq-empty">No rows matched.</td></tr>}
        </tbody>
      </table>
      {rows.length > max && <p className="sq-note">Showing first {max} of {rows.length} rows.</p>}
    </div>
  );
}

export const SqlEditor = forwardRef(function SqlEditor({ value, onChange, onRun, minRows = 3, placeholder }, ref) {
  const ta = useRef(null);
  const pre = useRef(null);
  useImperativeHandle(ref, () => ({
    insert(text) {
      const el = ta.current; const s = el.selectionStart; const e = el.selectionEnd;
      onChange(value.slice(0, s) + text + value.slice(e));
      requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = s + text.length; });
    },
    focus() { ta.current?.focus(); },
  }));
  const lines = Math.min(14, Math.max(minRows, value.split('\n').length + 1));
  const sync = () => { if (pre.current && ta.current) { pre.current.scrollTop = ta.current.scrollTop; pre.current.scrollLeft = ta.current.scrollLeft; } };
  return (
    <div className="sq-ed" style={{ height: lines * 22 + 20 }}>
      <pre ref={pre} aria-hidden="true"><SqlCode sql={value} />{'\n'}</pre>
      <textarea
        ref={ta} value={value} spellCheck={false} placeholder={placeholder} aria-label="SQL editor"
        onChange={(e) => onChange(e.target.value)} onScroll={sync}
        onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun?.(); } }}
      />
    </div>
  );
});

export function Explain({ sql }) {
  const lines = useMemo(() => { try { return statements(sql).flatMap((s) => explain(s)); } catch { return []; } }, [sql]);
  if (!lines.length) return null;
  return (
    <div className="sq-explain">
      <h4>In plain English</h4>
      <ol>{lines.map((l, i) => <li key={i}><b>{l.clause}</b><span>{rich(l.text)}</span></li>)}</ol>
    </div>
  );
}

/* Row-by-row: shows how WHERE judges every row. */
function FilterWatch({ sql, rev }) {
  const [state, setState] = useState(null);
  const [play, setPlay] = useState(0);
  useEffect(() => {
    let live = true;
    const last = statements(sql).filter((s) => /^select/i.test(s)).pop();
    const parts = last && filterParts(last);
    if (!parts) { setState(null); return undefined; }
    const q = `SELECT *, CASE WHEN (${parts.where}) THEN 1 WHEN (${parts.where}) IS NULL THEN 2 ELSE 0 END AS __p FROM ${parts.from}`;
    qrows(q).then((r) => { if (live) setState({ rows: r, where: parts.where, from: parts.from }); }).catch(() => live && setState(null));
    return () => { live = false; };
  }, [sql, rev]);
  if (!state || !state.rows.length) return null;
  const cols = Object.keys(state.rows[0]).filter((c) => c !== '__p');
  const pass = state.rows.filter((r) => r.__p === 1).length;
  return (
    <div className="sq-watch">
      <div className="sq-watch-head">
        <h4>Watch WHERE judge each row</h4>
        <span className="sq-pill">{pass} of {state.rows.length} rows kept</span>
        <button className="sq-mini" onClick={() => setPlay((p) => p + 1)}>↻ Replay</button>
      </div>
      <p className="sq-note">Test: <code>{state.where}</code></p>
      <div className="sq-tablewrap">
        <table className="sq-table sq-judge" key={play}>
          <thead><tr><th />{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {state.rows.map((r, i) => (
              <tr key={i} className={`v${r.__p}`} style={{ animationDelay: `${i * 90}ms` }}>
                <td className="verdict">{r.__p === 1 ? '✔ keep' : r.__p === 2 ? '? NULL → drop' : '✘ drop'}</td>
                {cols.map((c) => <td key={c} className={typeof r[c] === 'number' ? 'num' : ''}>{cell(r[c])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Output({ res }) {
  const [tab, setTab] = useState(0);
  useEffect(() => setTab(0), [res]);
  if (!res) return null;
  if (res.error) return <div className="sq-error"><b>Oops.</b> {res.friendly}{res.friendly !== res.error && <small>SQLite says: {res.error}</small>}</div>;
  const sets = res.sets || [];
  const cur = sets[Math.min(tab, sets.length - 1)];
  return (
    <div className="sq-out">
      {sets.length > 1 && <div className="sq-tabs-sm">{sets.map((s, i) => <button key={i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>Result {i + 1}</button>)}</div>}
      {res.note && <div className="sq-ok">{res.note}</div>}
      {cur && <>
        <div className="sq-meta">{cur.rows.length} row{cur.rows.length === 1 ? '' : 's'} · {cur.columns.length} column{cur.columns.length === 1 ? '' : 's'} · {res.ms.toFixed(1)} ms</div>
        <ResultTable columns={cur.columns} rows={cur.rows} />
      </>}
    </div>
  );
}

/** Run SQL on the live DB and add a friendly summary for commands that change data. */
export async function runFriendly(sql) {
  const res = await run(sql);
  if (res.error) return res;
  if (res.wrote) {
    const stmts = statements(sql);
    const w = stmts.filter((s) => /^(insert|update|delete)/i.test(s)).pop();
    const created = stmts.find((s) => /^create\s+table/i.test(s));
    res.note = w ? `✔ Done. ${res.changes} row${res.changes === 1 ? '' : 's'} affected.` : created ? '✔ Table created.' : '✔ Done.';
    if (!res.sets.length) {
      const m = (w || created || '').match(/(?:into|update|delete\s+from|table(?:\s+if\s+not\s+exists)?)\s+(\w+)/i);
      if (m) {
        const r = await run(`SELECT * FROM ${m[1]}`);
        if (!r.error) { res.sets = r.sets; res.note += ` Here is ${m[1]} now:`; }
      }
    }
  }
  return res;
}

export function Schema({ onPick }) {
  return (
    <div className="sq-schema">
      {Object.entries(TABLES).map(([t, cols]) => (
        <div key={t} className="sq-tbl">
          <button className="sq-tname" onClick={() => onPick?.(t, true)}>{t}</button>
          <div className="sq-cols">{cols.map((c) => <button key={c} onClick={() => onPick?.(c, false)}>{c}</button>)}</div>
        </div>
      ))}
      <p className="sq-note">Links: <code>employees.dept_id → departments.id</code> · <code>employees.manager_id → employees.id</code> · <code>projects.emp_id → employees.id</code></p>
    </div>
  );
}

const KW = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'BETWEEN', 'LIKE', 'IS NULL', 'ORDER BY', 'DESC', 'LIMIT', 'GROUP BY', 'HAVING', 'COUNT(*)', 'AS', 'JOIN', 'LEFT JOIN', 'ON', 'DISTINCT'];

export function Playground({ initial, id, palette = true, heading = 'Your turn: write it, run it' }) {
  const [sql, setSql] = useState(initial);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [ran, setRan] = useState('');
  const ed = useRef(null);
  const rev = useRev();
  useEffect(() => { setSql(initial); setRes(null); setRan(''); }, [id, initial]);

  const doRun = useCallback(async (text) => {
    const code = text ?? sql;
    setBusy(true);
    const r = await runFriendly(code);
    setRes(r); setRan(code); setBusy(false);
  }, [sql]);

  // allow lesson buttons to load a query into this editor
  useEffect(() => {
    const h = (e) => { setSql(e.detail.sql); if (e.detail.run) doRun(e.detail.sql); ed.current?.focus(); };
    const ins = (e) => ed.current?.insert(`${e.detail} `);
    window.addEventListener('sql:load', h);
    window.addEventListener('sql:insert', ins);
    return () => { window.removeEventListener('sql:load', h); window.removeEventListener('sql:insert', ins); };
  }, [doRun]);

  return (
    <div className="sq-play" id="sq-play">
      <div className="sq-play-head">
        <h3>{heading}</h3>
        <span className="sq-hint">Ctrl/⌘ + Enter to run</span>
      </div>
      {palette && (
        <div className="sq-pal">
          <div className="sq-pal-row">{KW.map((k) => <button key={k} className="kw" onClick={() => ed.current?.insert(`${k} `)}>{k}</button>)}</div>
          <div className="sq-pal-row">
            {Object.entries(TABLES).map(([t, cols]) => (
              <span key={t} className="grp"><button className="tb" onClick={() => ed.current?.insert(`${t} `)}>{t}</button>{cols.map((c) => <button key={c} className="co" onClick={() => ed.current?.insert(`${c} `)}>{c}</button>)}</span>
            ))}
          </div>
        </div>
      )}
      <SqlEditor ref={ed} value={sql} onChange={setSql} onRun={() => doRun()} />
      <div className="sq-actions">
        <button className="sq-run" onClick={() => doRun()} disabled={busy}>{busy ? 'Running…' : '▶ Run'}</button>
        <button className="sq-ghost" onClick={() => { setSql(initial); setRes(null); }}>Start over</button>
        <button className="sq-ghost" onClick={async () => { await resetDb(); setRes({ sets: [], ms: 0, note: '↺ Data restored to the original tables.' }); }}>Reset data</button>
      </div>
      <Output res={res} />
      {res && !res.error && ran && <FilterWatch sql={ran} rev={rev} />}
      {ran && <Explain sql={ran} />}
    </div>
  );
}

/* ---------- Challenges ---------- */
const norm = (rows, ordered) => {
  const m = rows.map((r) => JSON.stringify(r.map((v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v))));
  return ordered ? m : m.sort();
};

export async function check(ch, user) {
  try {
    const [a, b] = await Promise.all([sandboxRun(user, ch.verify), sandboxRun(ch.solution, ch.verify)]);
    if (a.columns.length !== b.columns.length) return { ok: false, msg: `You returned ${a.columns.length} column${a.columns.length === 1 ? '' : 's'}; the question needs ${b.columns.length}.`, shown: a };
    if (a.rows.length !== b.rows.length) return { ok: false, msg: `You got ${a.rows.length} row${a.rows.length === 1 ? '' : 's'}; expected ${b.rows.length}.`, shown: a };
    const same = JSON.stringify(norm(a.rows, ch.ordered)) === JSON.stringify(norm(b.rows, ch.ordered));
    return same ? { ok: true, shown: a } : { ok: false, msg: ch.ordered ? 'Right number of rows, but the values or the order differ.' : 'Right number of rows, but some values differ. Re-read the question.', shown: a };
  } catch (e) {
    return { ok: false, msg: String(e.message || e), shown: null };
  }
}

export function ChallengeCard({ ch, done, onDone, label }) {
  const [sql, setSql] = useState('');
  const [out, setOut] = useState(null);
  const [hint, setHint] = useState(false);
  const [sol, setSol] = useState(false);
  const go = async () => {
    const r = await check(ch, sql);
    setOut(r);
    if (r.ok) onDone(ch.id);
  };
  return (
    <div className={`sq-chal ${done ? 'done' : ''}`}>
      <div className="sq-chal-q"><span className="sq-tick">{done ? '✔' : '○'}</span><p>{label && <em>{label} · </em>}{ch.q}</p></div>
      <SqlEditor value={sql} onChange={setSql} onRun={go} minRows={2} placeholder="Type your SQL here…" />
      <div className="sq-actions">
        <button className="sq-run" onClick={go} disabled={!sql.trim()}>Check my answer</button>
        <button className="sq-ghost" onClick={() => setHint(!hint)}>💡 Hint</button>
        <button className="sq-ghost" onClick={() => setSol(!sol)}>{sol ? 'Hide' : 'Show'} answer</button>
      </div>
      {hint && <p className="sq-hintbox">{ch.hint}</p>}
      {sol && <CodeBlock sql={ch.solution} onUse={setSql} useLabel="Copy to editor" />}
      {out && (out.ok ? <div className="sq-ok">🎉 Correct! Your query gives exactly the expected result.</div> : <div className="sq-error">{out.msg}</div>)}
      {out?.shown && <ResultTable columns={out.shown.columns} rows={out.shown.rows} max={8} />}
    </div>
  );
}

export const loadIntoPlayground = (sql, runIt = false) => {
  window.dispatchEvent(new CustomEvent('sql:load', { detail: { sql, run: runIt } }));
  document.getElementById('sq-play')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

export const insertIntoPlayground = (text) => window.dispatchEvent(new CustomEvent('sql:insert', { detail: text }));
