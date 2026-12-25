import { useEffect, useMemo, useState } from 'react';
import { TABLES, resetDb } from './engine.js';
import { CodeBlock, Explain, Output, runFriendly } from './ui.jsx';

const NUM = new Set(['id', 'dept_id', 'manager_id', 'salary', 'age', 'hire_year', 'emp_id', 'budget']);
const ALIAS = { employees: 'e', departments: 'd', projects: 'p' };
const JOINS = {
  employees: [
    { t: 'departments', a: 'd', on: 'e.dept_id = d.id', label: 'its department', pfx: 'department' },
    { t: 'projects', a: 'p', on: 'p.emp_id = e.id', label: 'its projects', pfx: 'project' },
    { t: 'employees', a: 'm', on: 'e.manager_id = m.id', label: 'its manager', pfx: 'manager' },
  ],
  departments: [{ t: 'employees', a: 'e', on: 'e.dept_id = d.id', label: 'its employees', pfx: 'employee' }],
  projects: [{ t: 'employees', a: 'e', on: 'p.emp_id = e.id', label: 'its owner', pfx: 'owner' }],
};
const JOIN_KINDS = [['INNER', 'only matches'], ['LEFT', 'keep all of mine'], ['RIGHT', 'keep all of theirs'], ['FULL OUTER', 'keep everything']];
const OPS = [
  ['=', 'equals'], ['<>', 'is not'], ['>', 'is greater than'], ['>=', 'is at least'], ['<', 'is less than'], ['<=', 'is at most'],
  ['contains', 'contains'], ['starts', 'starts with'], ['ends', 'ends with'], ['in', 'is one of (a, b, c)'], ['null', 'is empty'], ['notnull', 'is filled in'],
];
const NOVAL = new Set(['null', 'notnull']);

const nm = (t) => (t === 'projects' ? 'title' : 'name');
const quote = (v, num) => {
  const t = String(v).trim();
  return num && t !== '' && !Number.isNaN(Number(t)) ? t : `'${t.replace(/'/g, "''")}'`;
};

function condSql(f, num) {
  const c = f.col;
  if (f.op === 'null') return `${c} IS NULL`;
  if (f.op === 'notnull') return `${c} IS NOT NULL`;
  const v = String(f.val ?? '').trim();
  if (v === '') return null;
  if (f.op === 'contains') return `${c} LIKE '%${v.replace(/'/g, "''")}%'`;
  if (f.op === 'starts') return `${c} LIKE '${v.replace(/'/g, "''")}%'`;
  if (f.op === 'ends') return `${c} LIKE '%${v.replace(/'/g, "''")}'`;
  if (f.op === 'in') return `${c} IN (${v.split(',').map((x) => quote(x, num)).join(', ')})`;
  return `${c} ${f.op} ${quote(v, num)}`;
}

/** [{col, op, val, link}] → "a AND b" with brackets where AND/OR mix. */
function whereSql(filters, isNum) {
  const parts = filters.map((f) => ({ s: condSql(f, isNum(f.col)), link: f.link })).filter((p) => p.s);
  if (!parts.length) return '';
  const groups = [[parts[0].s]];
  parts.slice(1).forEach((p) => { if (p.link === 'OR') groups.push([p.s]); else groups[groups.length - 1].push(p.s); });
  if (groups.length === 1) return groups[0].join(' AND ');
  return groups.map((g) => (g.length > 1 ? `(${g.join(' AND ')})` : g[0])).join(' OR ');
}

function FilterEditor({ cols, filters, setFilters, title = 'Only rows where…' }) {
  const upd = (i, p) => setFilters(filters.map((f, k) => (k === i ? { ...f, ...p } : f)));
  return (
    <div className="sq-bstep">
      <h4>{title}</h4>
      {filters.map((f, i) => (
        <div className="sq-frow" key={i}>
          {i > 0 && <select className="link" value={f.link} onChange={(e) => upd(i, { link: e.target.value })}><option>AND</option><option>OR</option></select>}
          <select value={f.col} onChange={(e) => upd(i, { col: e.target.value })}>{cols.map((c) => <option key={c.ref} value={c.ref}>{c.label}</option>)}</select>
          <select value={f.op} onChange={(e) => upd(i, { op: e.target.value })}>{OPS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
          {!NOVAL.has(f.op) && <input value={f.val} placeholder="value" onChange={(e) => upd(i, { val: e.target.value })} />}
          <button className="sq-x" aria-label="Remove filter" onClick={() => setFilters(filters.filter((_, k) => k !== i))}>×</button>
        </div>
      ))}
      <button className="sq-mini" onClick={() => setFilters([...filters, { col: (cols[1] || cols[0]).ref, op: '=', val: '', link: 'AND' }])}>+ Add a condition</button>
      {filters.length === 0 && <span className="sq-note"> No conditions → all rows.</span>}
    </div>
  );
}

const colsOf = (table, alias, pfx, withAlias) => TABLES[table].map((c) => ({ ref: withAlias ? `${alias}.${c}` : c, name: c, label: withAlias ? `${c} (${pfx || table})` : c, num: NUM.has(c), table, pfx }));

function FindBuilder({ onSql }) {
  const [table, setTable] = useState('employees');
  const [join, setJoin] = useState(null); // index into JOINS[table]
  const [kind, setKind] = useState('INNER');
  const [picked, setPicked] = useState(['name', 'salary']);
  const [star, setStar] = useState(false);
  const [sum, setSum] = useState('none');
  const [sumCol, setSumCol] = useState('salary');
  const [per, setPer] = useState('');
  const [hav, setHav] = useState({ on: false, op: '>=', val: '' });
  const [filters, setFilters] = useState([]);
  const [sortCol, setSortCol] = useState('');
  const [dir, setDir] = useState('DESC');
  const [limit, setLimit] = useState('');
  const [distinct, setDistinct] = useState(false);

  const J = join !== null ? JOINS[table][join] : null;
  const a0 = ALIAS[table];
  const all = useMemo(() => {
    const base = colsOf(table, a0, table, !!J);
    return J ? [...base, ...colsOf(J.t, J.a, J.pfx, true)] : base;
  }, [table, J, a0]);
  const isNum = (ref) => all.find((c) => c.ref === ref)?.num;
  const sel = (c) => {
    // duplicate plain names across the two tables get a clear output name
    const dup = J && all.filter((x) => x.name === c.name).length > 1;
    return dup && c.pfx !== table ? `${c.ref} AS ${c.pfx}_${c.name}` : dup ? `${c.ref} AS ${table.replace(/s$/, '')}_${c.name}` : c.ref;
  };
  const changeTable = (t) => { setTable(t); setJoin(null); setPicked([nm(t)]); setFilters([]); setSortCol(''); setPer(''); setSumCol(TABLES[t].find((c) => NUM.has(c) && c !== 'id') || 'id'); };
  const togglePick = (ref) => setPicked((p) => (p.includes(ref) ? p.filter((x) => x !== ref) : [...p, ref]));
  const safePicked = picked.filter((r) => all.some((c) => c.ref === r));
  const numCols = all.filter((c) => c.num);

  const sql = useMemo(() => {
    const L = [];
    let selectList;
    const aggName = { count: 'COUNT(*)', sum: `SUM(${sumCol})`, avg: `AVG(${sumCol})`, min: `MIN(${sumCol})`, max: `MAX(${sumCol})` }[sum];
    const grouped = sum !== 'none';
    if (grouped) {
      const nick = { count: 'how_many', sum: 'total', avg: 'average', min: 'smallest', max: 'biggest' }[sum];
      selectList = `${per ? `${per}, ` : ''}${aggName} AS ${nick}`;
      L.push(`SELECT ${selectList}`);
    } else if (star || safePicked.length === 0) {
      L.push(`SELECT ${distinct ? 'DISTINCT ' : ''}*`);
    } else {
      L.push(`SELECT ${distinct ? 'DISTINCT ' : ''}${all.filter((c) => safePicked.includes(c.ref)).map(sel).join(', ')}`);
    }
    L.push(`FROM ${table}${J ? ` ${a0}` : ''}`);
    if (J) L.push(`${kind} JOIN ${J.t} ${J.a}\n  ON ${J.on}`);
    const w = whereSql(filters, isNum);
    if (w) L.push(`WHERE ${w}`);
    if (grouped && per) L.push(`GROUP BY ${per}`);
    if (grouped && per && hav.on && String(hav.val).trim() !== '') L.push(`HAVING ${aggName} ${hav.op} ${hav.val}`);
    if (sortCol) L.push(`ORDER BY ${grouped && sortCol === '__agg' ? { count: 'how_many', sum: 'total', avg: 'average', min: 'smallest', max: 'biggest' }[sum] : sortCol} ${dir}`);
    if (String(limit).trim() !== '' && Number(limit) > 0) L.push(`LIMIT ${Math.floor(Number(limit))}`);
    return `${L.join('\n')};`;
  }, [table, J, kind, safePicked, star, sum, sumCol, per, hav, filters, sortCol, dir, limit, distinct, all]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onSql(sql); }, [sql]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="sq-bgrid">
        <div className="sq-bstep">
          <h4><span>1</span> Where is the data?</h4>
          <div className="sq-seg">{Object.keys(TABLES).map((t) => <button key={t} className={table === t ? 'on' : ''} onClick={() => changeTable(t)}>{t}</button>)}</div>
          <label className="sq-lbl">Also bring in…
            <select value={join ?? ''} onChange={(e) => { const jj = e.target.value === '' ? null : Number(e.target.value); setJoin(jj); setPicked(jj === null ? [nm(table)] : [`${a0}.${nm(table)}`, `${JOINS[table][jj].a}.${nm(JOINS[table][jj].t)}`]); setFilters([]); setPer(''); setSortCol(''); }}>
              <option value="">(nothing, just {table})</option>
              {JOINS[table].map((j, i) => <option key={i} value={i}>{j.label}</option>)}
            </select>
          </label>
          {J && (
            <div className="sq-seg sq-seg-wrap">{JOIN_KINDS.map(([k, n]) => <button key={k} title={n} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{k}<small>{n}</small></button>)}</div>
          )}
        </div>

        <div className="sq-bstep">
          <h4><span>2</span> What do you want to see?</h4>
          <div className="sq-seg">
            <button className={sum === 'none' ? 'on' : ''} onClick={() => setSum('none')}>The rows</button>
            <button className={sum !== 'none' ? 'on' : ''} onClick={() => setSum(sum === 'none' ? 'count' : sum)}>A summary (count, total…)</button>
          </div>
          {sum === 'none' ? (
            <>
              <label className="sq-check"><input type="checkbox" checked={star} onChange={(e) => setStar(e.target.checked)} /> All columns (*)</label>
              {!star && <div className="sq-colchips">{all.map((c) => <button key={c.ref} className={safePicked.includes(c.ref) ? 'on' : ''} onClick={() => togglePick(c.ref)}>{c.label}</button>)}</div>}
              <label className="sq-check"><input type="checkbox" checked={distinct} onChange={(e) => setDistinct(e.target.checked)} /> Remove duplicates (DISTINCT)</label>
            </>
          ) : (
            <>
              <label className="sq-lbl">Calculate
                <select value={sum} onChange={(e) => setSum(e.target.value)}>
                  <option value="count">How many rows</option><option value="sum">Total (sum)</option><option value="avg">Average</option><option value="min">Smallest</option><option value="max">Biggest</option>
                </select>
              </label>
              {sum !== 'count' && <label className="sq-lbl">of column<select value={sumCol} onChange={(e) => setSumCol(e.target.value)}>{numCols.map((c) => <option key={c.ref} value={c.ref}>{c.label}</option>)}</select></label>}
              <label className="sq-lbl">…for each (group)<select value={per} onChange={(e) => setPer(e.target.value)}><option value="">(all rows together)</option>{all.map((c) => <option key={c.ref} value={c.ref}>{c.label}</option>)}</select></label>
              {per && (
                <div className="sq-frow">
                  <label className="sq-check"><input type="checkbox" checked={hav.on} onChange={(e) => setHav({ ...hav, on: e.target.checked })} /> Only groups where the result is</label>
                  <select value={hav.op} onChange={(e) => setHav({ ...hav, op: e.target.value })}>{['>=', '>', '<=', '<', '='].map((o) => <option key={o}>{o}</option>)}</select>
                  <input value={hav.val} placeholder="number" onChange={(e) => setHav({ ...hav, val: e.target.value })} />
                </div>
              )}
            </>
          )}
        </div>

        <FilterEditor cols={all} filters={filters} setFilters={setFilters} title="3 · Only rows where…" />

        <div className="sq-bstep">
          <h4><span>4</span> Order and size</h4>
          <div className="sq-frow">
            <select value={sortCol} onChange={(e) => setSortCol(e.target.value)}>
              <option value="">(no sorting)</option>
              {sum !== 'none' && per && <option value="__agg">the summary result</option>}
              {all.map((c) => <option key={c.ref} value={c.ref}>{c.label}</option>)}
            </select>
            <div className="sq-seg"><button className={dir === 'ASC' ? 'on' : ''} onClick={() => setDir('ASC')}>↑ small first</button><button className={dir === 'DESC' ? 'on' : ''} onClick={() => setDir('DESC')}>↓ big first</button></div>
          </div>
          <label className="sq-lbl">Show at most<input type="number" min="1" value={limit} placeholder="all" onChange={(e) => setLimit(e.target.value)} /> rows</label>
        </div>
      </div>
    </>
  );
}

function AddBuilder({ onSql }) {
  const [table, setTable] = useState('employees');
  const [vals, setVals] = useState({});
  const need = { employees: ['name'], departments: ['name'], projects: ['title'] }[table];
  const filled = TABLES[table].filter((c) => String(vals[c] ?? '').trim() !== '');
  const sql = filled.length
    ? `INSERT INTO ${table} (${filled.join(', ')})\nVALUES (${filled.map((c) => quote(vals[c], NUM.has(c))).join(', ')});`
    : `INSERT INTO ${table} (...)\nVALUES (...);`;
  useEffect(() => { onSql(sql); }, [sql]); // eslint-disable-line react-hooks/exhaustive-deps
  const missing = need.filter((c) => String(vals[c] ?? '').trim() === '');
  return (
    <div className="sq-bgrid">
      <div className="sq-bstep">
        <h4><span>1</span> Which table?</h4>
        <div className="sq-seg">{Object.keys(TABLES).map((t) => <button key={t} className={table === t ? 'on' : ''} onClick={() => { setTable(t); setVals({}); }}>{t}</button>)}</div>
      </div>
      <div className="sq-bstep">
        <h4><span>2</span> Fill in the new row</h4>
        <div className="sq-fields">
          {TABLES[table].map((c) => (
            <label key={c} className="sq-lbl">{c}{need.includes(c) ? ' *' : ''}
              <input value={vals[c] ?? ''} placeholder={c === 'id' ? 'blank = automatic' : NUM.has(c) ? 'number' : 'text'} onChange={(e) => setVals({ ...vals, [c]: e.target.value })} />
            </label>
          ))}
        </div>
        <p className="sq-note">Leave a box empty to store NULL. * must be filled.{missing.length ? <b className="sq-warn"> Missing: {missing.join(', ')}</b> : null}</p>
      </div>
    </div>
  );
}

function ChangeBuilder({ onSql, remove }) {
  const [table, setTable] = useState('employees');
  const [sets, setSets] = useState([{ col: 'salary', how: '=', val: '' }]);
  const [filters, setFilters] = useState([]);
  const cols = useMemo(() => TABLES[table].map((c) => ({ ref: c, label: c, num: NUM.has(c) })), [table]);
  const isNum = (c) => NUM.has(c);
  const w = whereSql(filters, isNum);
  const parts = sets.filter((s) => String(s.val).trim() !== '').map((s) => {
    const v = quote(s.val, isNum(s.col));
    return s.how === '=' ? `${s.col} = ${v}` : `${s.col} = ${s.col} ${s.how} ${v}`;
  });
  const sql = remove
    ? `DELETE FROM ${table}${w ? `\nWHERE ${w}` : ''};`
    : `UPDATE ${table}\nSET ${parts.length ? parts.join(',\n    ') : '...'}${w ? `\nWHERE ${w}` : ''};`;
  useEffect(() => { onSql(sql); }, [sql]); // eslint-disable-line react-hooks/exhaustive-deps
  const updSet = (i, p) => setSets(sets.map((s, k) => (k === i ? { ...s, ...p } : s)));
  return (
    <div className="sq-bgrid">
      <div className="sq-bstep">
        <h4><span>1</span> Which table?</h4>
        <div className="sq-seg">{Object.keys(TABLES).map((t) => <button key={t} className={table === t ? 'on' : ''} onClick={() => { setTable(t); setFilters([]); setSets([{ col: TABLES[t].find((c) => NUM.has(c) && c !== 'id') || TABLES[t][1], how: '=', val: '' }]); }}>{t}</button>)}</div>
      </div>
      {!remove && (
        <div className="sq-bstep">
          <h4><span>2</span> What should change?</h4>
          {sets.map((s, i) => (
            <div className="sq-frow" key={i}>
              <select value={s.col} onChange={(e) => updSet(i, { col: e.target.value })}>{TABLES[table].map((c) => <option key={c}>{c}</option>)}</select>
              <select value={s.how} onChange={(e) => updSet(i, { how: e.target.value })}><option value="=">becomes</option>{isNum(s.col) && <><option value="+">goes up by</option><option value="-">goes down by</option></>}</select>
              <input value={s.val} placeholder="value" onChange={(e) => updSet(i, { val: e.target.value })} />
              {sets.length > 1 && <button className="sq-x" aria-label="Remove" onClick={() => setSets(sets.filter((_, k) => k !== i))}>×</button>}
            </div>
          ))}
          <button className="sq-mini" onClick={() => setSets([...sets, { col: TABLES[table][1], how: '=', val: '' }])}>+ Change another column</button>
        </div>
      )}
      <FilterEditor cols={cols} filters={filters} setFilters={setFilters} title={`${remove ? '2' : '3'} · Only rows where…`} />
      {filters.filter((f) => condSql(f, isNum(f.col))).length === 0 && <div className="sq-warnbox">⚠️ No conditions: this would {remove ? 'delete' : 'change'} <b>every row</b> in the table.</div>}
    </div>
  );
}

const MODES = [
  ['find', '🔍', 'Find rows', 'SELECT'],
  ['add', '➕', 'Add a row', 'INSERT'],
  ['change', '🔧', 'Change rows', 'UPDATE'],
  ['remove', '🗑️', 'Remove rows', 'DELETE'],
];

export default function Builder({ onSandbox }) {
  const [mode, setMode] = useState('find');
  const [sql, setSql] = useState('');
  const [res, setRes] = useState(null);
  const [copied, setCopied] = useState(false);
  const go = async () => setRes(await runFriendly(sql));
  const copy = async () => { try { await navigator.clipboard.writeText(sql); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ } };
  const switchMode = (m) => { setMode(m); setRes(null); };
  return (
    <section className="sq-builder">
      <div className="sq-b-head">
        <h2>Build a command by clicking</h2>
        <p>No typing needed. Choose what you want, and the SQL is written for you, live. Read it, run it, then try writing it yourself in the Sandbox.</p>
      </div>
      <div className="sq-modes">{MODES.map(([k, ic, n, kw]) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => switchMode(k)}><span>{ic}</span><b>{n}</b><small>{kw}</small></button>)}</div>

      {mode === 'find' && <FindBuilder key="f" onSql={setSql} />}
      {mode === 'add' && <AddBuilder key="a" onSql={setSql} />}
      {mode === 'change' && <ChangeBuilder key="c" onSql={setSql} />}
      {mode === 'remove' && <ChangeBuilder key="r" onSql={setSql} remove />}

      <div className="sq-b-out">
        <h4>Your SQL</h4>
        <CodeBlock sql={sql} />
        <div className="sq-actions">
          <button className="sq-run" onClick={go}>▶ Run it</button>
          <button className="sq-ghost" onClick={copy}>{copied ? '✔ Copied' : 'Copy'}</button>
          <button className="sq-ghost" onClick={() => onSandbox(sql)}>Edit in Sandbox ✎</button>
          {mode !== 'find' && <button className="sq-ghost" onClick={async () => { await resetDb(); setRes({ sets: [], ms: 0, note: '↺ Data restored to the original tables.' }); }}>Reset data</button>}
        </div>
        <Output res={res} />
        <Explain sql={sql} />
      </div>
    </section>
  );
}
