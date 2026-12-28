/* In-browser SQL engine: real SQLite (sql.js, WebAssembly). Loaded lazily so the rest of the site stays light. */
import { statements } from './parse.js';

export const SEED = `
CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT);
CREATE TABLE employees (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, dept_id INTEGER, manager_id INTEGER,
  salary INTEGER, city TEXT, age INTEGER, hire_year INTEGER
);
CREATE TABLE projects (id INTEGER PRIMARY KEY, title TEXT NOT NULL, emp_id INTEGER, budget INTEGER);
INSERT INTO departments VALUES (1,'Engineering','Bengaluru'),(2,'Sales','Mumbai'),(3,'Marketing','Delhi'),(4,'HR','Pune'),(5,'Legal','Mumbai');
INSERT INTO employees VALUES
 (1,'Asha',1,NULL,150000,'Bengaluru',41,2015),
 (2,'Ravi',1,1,120000,'Bengaluru',34,2017),
 (3,'Meera',1,1,110000,'Pune',29,2019),
 (4,'Kiran',1,2,90000,'Bengaluru',26,2021),
 (5,'Neha',2,NULL,130000,'Mumbai',38,2016),
 (6,'Arjun',2,5,80000,'Mumbai',27,2022),
 (7,'Priya',2,5,85000,'Delhi',30,2020),
 (8,'Sam',3,1,95000,'Delhi',32,2018),
 (9,'Tara',3,8,70000,'Delhi',25,2023),
 (10,'Vikram',4,1,75000,'Pune',36,2019),
 (11,'Divya',4,10,60000,'Pune',24,2024),
 (12,'Zara',NULL,1,65000,'Mumbai',23,2024);
INSERT INTO projects VALUES
 (1,'Website Revamp',2,40000),(2,'Mobile App',3,90000),(3,'Data Pipeline',2,60000),
 (4,'Ad Campaign',8,30000),(5,'Sales Portal',6,50000),(6,'Hiring Drive',10,15000),
 (7,'Skunkworks',NULL,20000);
`;

export const TABLES = {
  departments: ['id', 'name', 'city'],
  employees: ['id', 'name', 'dept_id', 'manager_id', 'salary', 'city', 'age', 'hire_year'],
  projects: ['id', 'title', 'emp_id', 'budget'],
};

let SQL = null;
let loading = null;
let db = null;
let rev = 0;
const subs = new Set();

export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
export const revision = () => rev;
const bump = () => { rev += 1; subs.forEach((f) => f()); };

async function loadSql() {
  if (SQL) return SQL;
  if (!loading) {
    loading = (async () => {
      const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([
        import('sql.js/dist/sql-wasm.js'),
        import('sql.js/dist/sql-wasm.wasm?url'),
      ]);
      SQL = await initSqlJs({ locateFile: () => wasmUrl });
      return SQL;
    })();
  }
  return loading;
}

export async function ready() {
  const S = await loadSql();
  if (!db) { db = new S.Database(); db.exec(SEED); }
  return db;
}

export async function resetDb() {
  const S = await loadSql();
  if (db) db.close();
  db = new S.Database();
  db.exec(SEED);
  bump();
}

const FRIENDLY = [
  [/no such table: (\S+)/i, (m) => `There is no table called “${m[1]}”. Your tables are: employees, departments, projects.`],
  [/no such column: (\S+)/i, (m) => `There is no column called “${m[1]}” here. Check the spelling, or look at the table list on the right.`],
  [/ambiguous column name: (\S+)/i, (m) => `“${m[1]}” exists in more than one table. Say which one, like e.${m[1]} or d.${m[1]}.`],
  [/near "([^"]*)": syntax error/i, (m) => `Something is off near “${m[1]}”. Check for a missing comma, quote, bracket or keyword just before it.`],
  [/incomplete input/i, () => 'The command looks unfinished. Did you forget part of it (like a closing bracket or quote)?'],
  [/UNIQUE constraint failed: (\S+)/i, (m) => `That value already exists in ${m[1]}, and it must be unique. Pick a different one.`],
  [/NOT NULL constraint failed: (\S+)/i, (m) => `${m[1]} cannot be empty. Give it a value.`],
  [/has no column named (\S+)/i, (m) => `That table has no column called “${m[1]}”.`],
  [/table (\S+) already exists/i, (m) => `A table called ${m[1]} already exists.`],
  [/misuse of aggregate/i, () => 'Aggregate functions (COUNT, SUM…) can’t be used inside WHERE. Use HAVING to filter groups.'],
];
export function friendlyError(msg) {
  for (const [re, f] of FRIENDLY) { const m = msg.match(re); if (m) return f(m); }
  return msg;
}

/** Run SQL on the live database. Returns {sets:[{columns,rows}], changes, ms, error, kind}. */
export async function run(sql) {
  const d = await ready();
  const t0 = performance.now();
  try {
    const sets = d.exec(sql).map((r) => ({ columns: r.columns, rows: r.values }));
    const lastStmt = statements(sql).pop() || '';
    if (!sets.length && /^select/i.test(lastStmt)) { // a SELECT with zero rows: still show its column headers
      const st = d.prepare(lastStmt);
      sets.push({ columns: st.getColumnNames(), rows: [] });
      st.free();
    }
    const changes = d.getRowsModified();
    const kind = (sql.trim().match(/^\w+/) || [''])[0].toUpperCase();
    const wrote = /\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|REPLACE)\b/i.test(sql);
    if (wrote) bump();
    return { sets, changes, ms: performance.now() - t0, kind, wrote };
  } catch (e) {
    return { error: String(e.message || e), friendly: friendlyError(String(e.message || e)), sets: [] };
  }
}

/** Quick read helper: rows as objects. */
export async function rows(sql) {
  const d = await ready();
  const r = d.exec(sql)[0];
  if (!r) return [];
  return r.values.map((v) => Object.fromEntries(r.columns.map((c, i) => [c, v[i]])));
}

/** Run user SQL (and optional verify query) on a fresh private copy of the data. */
export async function sandboxRun(sql, verify) {
  const S = await loadSql();
  const tmp = new S.Database();
  try {
    tmp.exec(SEED);
    const out = tmp.exec(sql);
    const res = verify ? tmp.exec(verify) : out;
    const last = res[res.length - 1];
    return last ? { columns: last.columns, rows: last.values } : { columns: [], rows: [] };
  } finally { tmp.close(); }
}
