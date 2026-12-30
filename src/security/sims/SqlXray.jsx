/* Types a payload letter by letter and shows how the database reads every character. */
import { useEffect, useRef, useState } from 'react';
import { Demo, Check, Btn, Stat } from '../../playbook/ui.jsx';
import { Verdict } from '../sx.jsx';
import { prefersReduced, useOnScreen } from './live.js';

const PEOPLE = [{ n: 'admin', i: '👑' }, { n: 'maya', i: '👩' }, { n: 'sam', i: '🧑' }];
const RUNS = [
  { id: 'ok', l: 'maya (normal)', name: 'maya', pass: 'blue-kite-42', rows: ['maya'], fine: true, why: 'The name and password both match, so Maya gets in. This is how it should work.' },
  { id: 'probe', l: "o'brien", name: "o'brien", pass: 'x', rows: [], why: 'Not even an attack, just an Irish surname. The extra quote breaks the query and the app crashes. Attackers type one quote to look for exactly this error.' },
  { id: 'comment', l: "admin'--", name: "admin'--", pass: 'x', rows: ['admin'], why: 'The quote ends the name, and -- turns the password check into a comment. The database only checks name = admin.' },
  { id: 'or', l: "' OR 1=1--", name: "' OR 1=1--", pass: 'x', rows: ['admin', 'maya', 'sam'], why: '1=1 is true for every row, so every user matches. The app logs in the first one: admin.' },
];

/** Reads SQL the way a database does. Each character gets a role: code, data (inside quotes) or comment. */
function read(parts) {
  let mode = 'code'; const out = [];
  const chars = parts.flatMap(([text, user]) => [...text].map((ch) => ({ ch, user })));
  chars.forEach((c, i) => {
    if (mode === 'dash') { mode = 'comment'; out.push({ ...c, role: 'code' }); return; } // second dash of --
    if (mode === 'comment') { out.push({ ...c, role: 'comment' }); return; }
    if (mode === 'data') { if (c.ch === "'") { mode = 'code'; out.push({ ...c, role: 'code' }); } else out.push({ ...c, role: 'data' }); return; }
    if (c.ch === "'") { mode = 'data'; out.push({ ...c, role: 'code' }); return; }
    if (c.ch === '-' && chars[i + 1]?.ch === '-') { mode = 'dash'; out.push({ ...c, role: 'code' }); return; }
    out.push({ ...c, role: 'code' });
  });
  return { chars: out, broken: mode === 'data' };
}

export function SqlXray() {
  const ref = useRef(null);
  const visible = useOnScreen(ref);
  const [still] = useState(prefersReduced);
  const [run, setRun] = useState(RUNS[2]);
  const [k, setK] = useState(still ? 99 : 0);
  const [param, setParam] = useState(false);
  const typed = run.name.slice(0, k);
  const done = k >= run.name.length;

  useEffect(() => {
    if (done || !visible) return undefined;
    const id = setTimeout(() => setK((n) => n + 1), k === 0 ? 700 : 330);
    return () => clearTimeout(id);
  }, [k, done, visible]);

  const start = (r = run) => { setRun(r); setK(still ? 99 : 0); };
  const { chars, broken } = param
    ? { chars: read([['SELECT * FROM users WHERE name = ? AND pass = ?', false]]).chars, broken: false }
    : read([["SELECT * FROM users WHERE name = '", false], [typed, true], ["' AND pass = '", false], [run.pass, true], ["'", false]]);
  const escaped = chars.filter((c) => c.user && c.role === 'code').length;
  const rows = !done || broken ? [] : param ? (run.fine ? run.rows : []) : run.rows;
  // Group neighbours with the same look into one span, so the text wraps naturally and stays selectable.
  const groups = [];
  chars.forEach((c) => { const cls = `${c.role} ${c.user ? 'user' : ''}`; const g = groups[groups.length - 1]; if (g && g.cls === cls) g.t += c.ch; else groups.push({ cls, t: c.ch }); });

  return (
    <div ref={ref}>
      <Demo
        stage={<>
          <div className="pb-row">{RUNS.map((r) => <Btn key={r.id} small tone={r.id === run.id ? 'primary' : ''} onClick={() => start(r)}>{r.l}</Btn>)}<Btn small onClick={() => start()}>↻ Type again</Btn></div>
          <div className="sm-type"><small>Username</small><span>{typed}<i className={done ? '' : 'on'} /></span></div>
          <div className="sm-sql" aria-label="The SQL query, coloured by how the database reads it">{groups.map((g, i) => <span key={i} className={g.cls}>{g.t}</span>)}</div>
          {param && <div className="sm-params"><small>Sent separately, as values</small><span>1 → <b>{typed || ' '}</b></span><span>2 → <b>{run.pass}</b></span></div>}
          <div className="sm-legend"><span><i className="code" />SQL you wrote</span><span><i className="data" />typed text, read as data</span><span><i className="danger" />typed text, read as SQL</span><span><i className="comment" />ignored comment</span></div>
          <div className="sm-people">{PEOPLE.map((p) => <div key={p.n} className={rows.includes(p.n) ? (run.fine ? 'ok' : 'bad') : ''}><b>{p.i}</b><span>{p.n}</span><small>{rows.includes(p.n) ? 'matched' : '—'}</small></div>)}</div>
          {!done ? <Verdict>⌨️ Typing… watch what happens when the quote arrives.</Verdict>
            : param ? <Verdict tone="ok">{run.fine ? '✅ Maya logs in as usual. Parameters change nothing for real users.' : `🛡️ The database looks for someone whose name is literally ${run.name} and finds nobody.`}</Verdict>
              : <Verdict tone={run.fine ? 'ok' : broken ? 'warn' : 'bad'}>{run.fine ? '✅ ' : broken ? '⚠️ Syntax error. ' : '💥 '}{run.why}</Verdict>}
        </>}
        controls={<>
          <Check label="Use parameters (?)" checked={param} onChange={(v) => { setParam(v); start(); }} hint="Send the SQL and the values separately." />
          <p className="pb-dim small">Look for red letters. Red means that text typed by a stranger has become part of your program.</p>
        </>}
        stats={<>
          <Stat label="Typed letters read as SQL" value={escaped} tone={escaped ? 'bad' : 'ok'} />
          <Stat label="Users matched" value={rows.length} tone={rows.length && !run.fine ? 'bad' : ''} />
          <Stat label="Query shape" value={param ? 'locked' : escaped ? 'changed' : 'intact'} tone={escaped ? 'bad' : 'ok'} />
        </>}
      />
    </div>
  );
}
