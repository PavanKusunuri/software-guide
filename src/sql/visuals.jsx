import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { rows as qrows, run } from './engine.js';
import { CodeBlock, ResultTable, useRev, rich } from './ui.jsx';

/* =============== JOINS =============== */
const MODES = {
  dept: {
    label: 'Employees ⟷ Departments',
    L: 'SELECT id, name, dept_id AS k FROM employees ORDER BY id', R: 'SELECT id, name FROM departments ORDER BY id',
    match: (l, r) => l.k !== null && l.k === r.id, lKey: 'dept_id', rKey: 'id', lName: 'employees e', rName: 'departments d',
    sql: (T) => `SELECT e.name AS employee, d.name AS department\nFROM employees e\n${T} JOIN departments d\n  ON e.dept_id = d.id;`,
    say: (l, r, rs) => `${l.name} has dept_id ${l.k ?? 'NULL'}`,
  },
  proj: {
    label: 'Employees ⟷ Projects',
    L: 'SELECT id, name, id AS k FROM employees ORDER BY id', R: 'SELECT id, title AS name, emp_id AS k FROM projects ORDER BY id',
    match: (l, r) => r.k !== null && r.k === l.id, lKey: 'id', rKey: 'emp_id', lName: 'employees e', rName: 'projects p', rShowKey: true,
    sql: (T) => `SELECT e.name AS employee, p.title AS project\nFROM employees e\n${T} JOIN projects p\n  ON p.emp_id = e.id;`,
    say: (l) => `${l.name} (id ${l.id}) looks for projects with emp_id ${l.id}`,
  },
  self: {
    label: 'Employees ⟷ Employees (managers)',
    L: 'SELECT id, name, manager_id AS k FROM employees ORDER BY id', R: 'SELECT id, name FROM employees ORDER BY id',
    match: (l, r) => l.k !== null && l.k === r.id, lKey: 'manager_id', rKey: 'id', lName: 'employees e', rName: 'employees m',
    sql: (T) => `SELECT e.name AS employee, m.name AS manager\nFROM employees e\n${T} JOIN employees m\n  ON e.manager_id = m.id;`,
    say: (l) => `${l.name} has manager_id ${l.k ?? 'NULL'}`,
  },
};

function compute(type, L, R, match) {
  const out = []; const used = new Set();
  L.forEach((l, i) => {
    const ms = type === 'cross' ? R : R.filter((r) => match(l, r));
    ms.forEach((r) => { out.push({ l, r, step: i + 1 }); used.add(r.id); });
    if (!ms.length && (type === 'left' || type === 'full')) out.push({ l, r: null, step: i + 1 });
  });
  if (type === 'right' || type === 'full') R.forEach((r) => { if (!used.has(r.id)) out.push({ l: null, r, step: L.length + 1 }); });
  return out;
}

function Venn({ type }) {
  return (
    <svg viewBox="0 0 150 90" className="sq-venn" role="img" aria-label={`${type} join Venn diagram`}>
      <defs>
        <clipPath id="vcA"><circle cx="58" cy="45" r="34" /></clipPath>
        <clipPath id="vcB"><circle cx="92" cy="45" r="34" /></clipPath>
      </defs>
      {type === 'cross' ? <rect x="20" y="8" width="110" height="74" rx="8" className="vfill" /> : (
        <>
          {(type === 'left' || type === 'full') && <circle cx="58" cy="45" r="34" className="vfill" />}
          {(type === 'right' || type === 'full') && <circle cx="92" cy="45" r="34" className="vfill" />}
          {type === 'inner' && <circle cx="92" cy="45" r="34" className="vfill" clipPath="url(#vcA)" />}
          {(type === 'left' || type === 'right') && <circle cx="92" cy="45" r="34" className="vfill" clipPath="url(#vcA)" />}
        </>
      )}
      <circle cx="58" cy="45" r="34" className="vline" /><circle cx="92" cy="45" r="34" className="vline" />
      <text x="40" y="49" className="vt">A</text><text x="110" y="49" className="vt">B</text>
    </svg>
  );
}

const TYPES = [['inner', 'INNER'], ['left', 'LEFT'], ['right', 'RIGHT'], ['full', 'FULL OUTER'], ['cross', 'CROSS']];

export function JoinVisual({ spec = 'inner', onOpen }) {
  const parts = spec.split(':');
  const t0 = parts[1] || 'inner';
  const m0 = parts[2] || 'dept';
  const [type, setType] = useState(t0);
  const [mode, setMode] = useState(m0);
  const [data, setData] = useState({ L: [], R: [] });
  const [step, setStep] = useState(0);
  const [play, setPlay] = useState(false);
  const rev = useRev();
  const cfg = MODES[mode];

  useEffect(() => { setType(t0); setMode(m0); setStep(0); setPlay(false); }, [spec]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { let live = true; Promise.all([qrows(cfg.L), qrows(cfg.R)]).then(([L, R]) => live && setData({ L, R })); return () => { live = false; }; }, [mode, rev, cfg]);
  const out = useMemo(() => compute(type, data.L, data.R, cfg.match), [type, data, cfg]);
  const last = type === 'right' || type === 'full' ? data.L.length + 1 : data.L.length;
  useEffect(() => { setStep(0); setPlay(false); }, [type, mode]);
  useEffect(() => {
    if (!play) return undefined;
    const id = setInterval(() => setStep((s) => { if (s >= last) { setPlay(false); return s; } return s + 1; }), 650);
    return () => clearInterval(id);
  }, [play, last]);

  const T = type === 'full' ? 'FULL OUTER' : type.toUpperCase();
  const shown = out.filter((o) => o.step <= step);
  const cur = step >= 1 && step <= data.L.length ? data.L[step - 1] : null;
  const curMatches = cur ? (type === 'cross' ? data.R : data.R.filter((r) => cfg.match(cur, r))) : [];
  const finalStep = step === data.L.length + 1;
  const leftover = finalStep ? out.filter((o) => o.step === step).map((o) => o.r.id) : [];
  const sqlText = type === 'cross' ? cfg.sql('CROSS').replace(/\n\s+ON [^;]*;/, ';') : cfg.sql(T);

  let caption = 'Press ▶ Play or Next to start. The join walks down the left table one row at a time.';
  if (cur) {
    const base = cfg.say(cur);
    if (type === 'cross') caption = `${cur.name} is paired with **every** right row (${data.R.length}).`;
    else if (curMatches.length) caption = `${base} → matches **${curMatches.map((r) => r.name).join(', ')}** ✔ ${curMatches.length > 1 ? `(${curMatches.length} result rows)` : ''}`;
    else caption = `${base} → **no match**. ${type === 'left' || type === 'full' ? 'Kept, with NULL on the right.' : 'Row dropped.'}`;
  } else if (finalStep) caption = `Left table finished. Right rows nobody matched (${leftover.length}) are added with NULL on the left.`;
  else if (step > last) caption = 'Done.';

  return (
    <div className="sq-vis sq-join">
      <div className="sq-vis-head">
        <h3>Watch the join work</h3>
        <div className="sq-seg">{Object.entries(MODES).map(([k, m]) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{m.label}</button>)}</div>
      </div>
      <div className="sq-seg sq-seg-types">{TYPES.map(([k, n]) => <button key={k} className={type === k ? 'on' : ''} onClick={() => setType(k)}>{n}</button>)}</div>

      <div className="sq-join-grid">
        <div className="sq-jcol">
          <h5>LEFT · {cfg.lName}</h5>
          {data.L.map((l, i) => {
            const state = step === 0 ? '' : i + 1 < step ? 'done' : i + 1 === step ? 'cur' : '';
            const hasM = type === 'cross' || data.R.some((r) => cfg.match(l, r));
            return (
              <div key={l.id} className={`sq-jrow ${state} ${state === 'done' && !hasM ? 'nomatch' : ''}`}>
                <b>{l.name}</b><small>{cfg.lKey}: {l.k ?? <span className="sq-null">NULL</span>}</small>
              </div>
            );
          })}
        </div>
        <div className="sq-jmid">
          <Venn type={type} />
          <div className="sq-jcount">{shown.length}<small>result rows</small></div>
        </div>
        <div className="sq-jcol">
          <h5>RIGHT · {cfg.rName}</h5>
          {data.R.map((r) => {
            const hit = curMatches.some((m) => m.id === r.id) || leftover.includes(r.id);
            return (
              <div key={r.id} className={`sq-jrow ${hit ? 'hit' : ''}`}>
                <b>{r.name}</b><small>{cfg.rShowKey ? `emp_id: ${r.k ?? 'NULL'}` : `${cfg.rKey}: ${r.id}`}</small>
              </div>
            );
          })}
        </div>
      </div>

      <p className="sq-caption">{rich(caption)}</p>
      <div className="sq-actions">
        <button className="sq-ghost" onClick={() => { setStep(0); setPlay(false); }}>⏮ Restart</button>
        <button className="sq-ghost" onClick={() => setStep((s) => Math.max(0, s - 1))}>◀ Back</button>
        <button className="sq-run" onClick={() => { if (step >= last) setStep(0); setPlay((p) => !p); }}>{play ? '⏸ Pause' : '▶ Play'}</button>
        <button className="sq-ghost" onClick={() => setStep((s) => Math.min(last, s + 1))}>Next ▶</button>
        <button className="sq-ghost" onClick={() => { setPlay(false); setStep(last); }}>Show all</button>
      </div>

      <div className="sq-result-mini">
        <ResultTable columns={['employee', mode === 'dept' ? 'department' : mode === 'proj' ? 'project' : 'manager']}
          rows={shown.map((o) => [o.l?.name ?? null, o.r?.name ?? null])} max={100} />
      </div>
      <CodeBlock sql={sqlText} onUse={(s) => onOpen?.(s)} useLabel="Open in editor ▶" />
    </div>
  );
}

/* =============== GROUP BY / HAVING =============== */
const AGGS = {
  'COUNT(*)': { f: (xs) => xs.length, max: 5, step: 1 },
  'SUM(salary)': { f: (xs) => xs.reduce((a, b) => a + b.salary, 0), max: 500000, step: 10000 },
  'AVG(salary)': { f: (xs) => Math.round(xs.reduce((a, b) => a + b.salary, 0) / xs.length), max: 150000, step: 5000 },
  'MAX(salary)': { f: (xs) => Math.max(...xs.map((x) => x.salary)), max: 150000, step: 5000 },
  'MIN(salary)': { f: (xs) => Math.min(...xs.map((x) => x.salary)), max: 150000, step: 5000 },
};
const STAGES = ['1 · All rows', '2 · GROUP BY', '3 · Aggregate', '4 · HAVING'];

export function GroupVisual({ onOpen, withHaving }) {
  const [emps, setEmps] = useState([]);
  const [by, setBy] = useState('dept_id');
  const [agg, setAgg] = useState('COUNT(*)');
  const [stage, setStage] = useState(0);
  const [min, setMin] = useState(0);
  const rev = useRev();
  useEffect(() => { let live = true; qrows("SELECT e.id, e.name, e.salary, e.city, e.dept_id, COALESCE(d.name,'(no dept)') AS dept FROM employees e LEFT JOIN departments d ON e.dept_id = d.id ORDER BY e.id").then((r) => live && setEmps(r)); return () => { live = false; }; }, [rev]);
  useEffect(() => { setMin(0); }, [agg]);
  useEffect(() => { setStage(withHaving ? 3 : 0); }, [withHaving]);

  const keyOf = (e) => (by === 'dept_id' ? e.dept : e.city);
  const groups = useMemo(() => {
    const m = new Map();
    emps.forEach((e) => { const k = keyOf(e); if (!m.has(k)) m.set(k, []); m.get(k).push(e); });
    return [...m.entries()].map(([k, xs]) => ({ k, xs, v: AGGS[agg].f(xs) }));
  }, [emps, by, agg]); // eslint-disable-line react-hooks/exhaustive-deps
  const a = AGGS[agg];
  const hav = min > 0 ? `\nHAVING ${agg} >= ${min}` : '';
  const sql = `SELECT ${by}, ${agg} AS result\nFROM employees\nGROUP BY ${by}${hav};`;
  const grouped = stage >= 1;

  return (
    <div className="sq-vis sq-group">
      <div className="sq-vis-head"><h3>Sort rows into boxes</h3></div>
      <div className="sq-ctrl">
        <label>GROUP BY<div className="sq-seg">{[['dept_id', 'department'], ['city', 'city']].map(([k, n]) => <button key={k} className={by === k ? 'on' : ''} onClick={() => setBy(k)}>{n}</button>)}</div></label>
        <label>Aggregate<div className="sq-seg">{Object.keys(AGGS).map((k) => <button key={k} className={agg === k ? 'on' : ''} onClick={() => setAgg(k)}>{k}</button>)}</div></label>
      </div>
      <div className="sq-seg sq-seg-types">{STAGES.map((s, i) => <button key={s} className={stage === i ? 'on' : ''} onClick={() => setStage(i)}>{s}</button>)}</div>

      {!grouped ? (
        <div className="sq-pile">{emps.map((e) => <motion.span layoutId={`g${e.id}`} key={e.id} className="sq-chip2"><b>{e.name}</b><small>{keyOf(e)}</small></motion.span>)}</div>
      ) : (
        <div className="sq-boxes">
          {groups.map((g) => {
            const fail = stage >= 3 && min > 0 && g.v < min;
            return (
              <motion.div layout key={g.k} className={`sq-box ${fail ? 'fail' : ''}`}>
                <h5>{by} = {g.k}</h5>
                <div className="sq-box-in">{g.xs.map((e) => <motion.span layoutId={`g${e.id}`} key={e.id} className="sq-chip2"><b>{e.name}</b>{agg !== 'COUNT(*)' && <small>{e.salary.toLocaleString('en-IN')}</small>}</motion.span>)}</div>
                {stage >= 2 && <div className="sq-agg">{agg} = <b>{g.v.toLocaleString('en-IN')}</b></div>}
                {fail && <div className="sq-agg bad">✘ fails HAVING</div>}
              </motion.div>
            );
          })}
        </div>
      )}
      <div className="sq-ctrl">
        <label className="sq-slider">HAVING {agg} ≥ <b>{min || 'off'}</b>
          <input type="range" min="0" max={a.max} step={a.step} value={min} onChange={(e) => { setMin(Number(e.target.value)); if (stage < 3) setStage(3); }} />
        </label>
      </div>
      <p className="sq-caption">{rich(stage === 0 ? 'Here are all 12 rows, ungrouped.' : stage === 1 ? '**GROUP BY** moves rows with the same value into the same box.' : stage === 2 ? 'The aggregate runs **inside each box** and gives one number per box.' : min ? `**HAVING** throws away whole boxes whose number is below ${min}.` : 'Drag the HAVING slider to remove boxes whose number is too small.')}</p>
      <CodeBlock sql={sql} onUse={(s) => onOpen?.(s)} useLabel="Open in editor ▶" />
    </div>
  );
}

/* =============== PIPELINE =============== */
const PIPE = [
  ['FROM', 'SELECT * FROM employees', 'Start with every row of the table: 12 rows.'],
  ['WHERE', 'SELECT * FROM employees WHERE salary > 80000', 'Each row is tested. Salary 80000 or less is thrown away.'],
  ['GROUP BY', 'SELECT city, COUNT(*) AS people FROM employees WHERE salary > 80000 GROUP BY city', 'Surviving rows are bundled by city. Rows become groups.'],
  ['HAVING', 'SELECT city, COUNT(*) AS people FROM employees WHERE salary > 80000 GROUP BY city HAVING COUNT(*) >= 2', 'Groups smaller than 2 are removed.'],
  ['SELECT', 'SELECT city, COUNT(*) AS people FROM employees WHERE salary > 80000 GROUP BY city HAVING COUNT(*) >= 2', 'Only now are the output columns chosen and named (people).'],
  ['ORDER BY', 'SELECT city, COUNT(*) AS people FROM employees WHERE salary > 80000 GROUP BY city HAVING COUNT(*) >= 2 ORDER BY people DESC', 'Sorted. (ORDER BY can use the nickname people because SELECT already ran.)'],
  ['LIMIT', 'SELECT city, COUNT(*) AS people FROM employees WHERE salary > 80000 GROUP BY city HAVING COUNT(*) >= 2 ORDER BY people DESC LIMIT 1', 'Finally, keep only the first row.'],
];

export function PipelineVisual({ onOpen }) {
  const [i, setI] = useState(0);
  const [res, setRes] = useState(null);
  const [counts, setCounts] = useState([]);
  useEffect(() => { let live = true; Promise.all(PIPE.map((p) => run(p[1]))).then((all) => { if (!live) return; setCounts(all.map((r) => r.sets[0]?.rows.length ?? 0)); setRes(all); }); return () => { live = false; }; }, []);
  const cur = res?.[i]?.sets[0];
  return (
    <div className="sq-vis">
      <div className="sq-vis-head"><h3>The assembly line</h3></div>
      <CodeBlock sql={'SELECT city, COUNT(*) AS people\nFROM employees\nWHERE salary > 80000\nGROUP BY city\nHAVING COUNT(*) >= 2\nORDER BY people DESC\nLIMIT 1;'} onUse={(s) => onOpen?.(s)} useLabel="Open in editor ▶" />
      <div className="sq-pipe">
        {PIPE.map((p, k) => (
          <button key={p[0]} className={`${k === i ? 'on' : ''} ${k < i ? 'past' : ''}`} onClick={() => setI(k)}>
            <span className="n">{k + 1}</span><b>{p[0]}</b><small>{counts[k] ?? '…'} rows</small>
          </button>
        ))}
      </div>
      <p className="sq-caption"><b>{PIPE[i][0]}:</b> {PIPE[i][2]}</p>
      <div className="sq-actions">
        <button className="sq-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>◀ Back</button>
        <button className="sq-run" disabled={i === PIPE.length - 1} onClick={() => setI(i + 1)}>Next step ▶</button>
      </div>
      {cur && <ResultTable columns={cur.columns} rows={cur.rows} max={20} />}
    </div>
  );
}
