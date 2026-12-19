/* Real SQLite (sql.js, WebAssembly) running in the browser. Loaded lazily the first time a SQL page opens. */
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { SEED } from './seed.js';

let ready = null;
export function loadSql() {
  if (!ready) ready = import('sql.js').then((m) => (m.default || m)({ locateFile: () => wasmUrl }));
  return ready;
}

export async function freshDb() {
  const SQL = await loadSql();
  const db = new SQL.Database();
  db.exec(SEED);
  return db;
}

/** Run SQL (one or many statements). Returns { sets: [{columns, rows}], changes, error }. */
export function run(db, sql) {
  try {
    const sets = db.exec(sql).map((r) => ({ columns: r.columns, rows: r.values }));
    return { sets, changes: db.getRowsModified(), error: null };
  } catch (e) {
    return { sets: [], changes: 0, error: String(e.message || e) };
  }
}

const norm = (v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v);
const key = (rows) => rows.map((r) => JSON.stringify(r.map(norm)));

/** Compare the user's attempt with the reference solution on two fresh databases. */
export async function check(ch, userSql) {
  const a = await freshDb(); const b = await freshDb();
  try {
    const u = run(a, userSql);
    if (u.error) return { ok: false, msg: `SQL error: ${u.error}` };
    const sol = run(b, ch.solution);
    if (sol.error) return { ok: false, msg: 'Internal check error.' };
    const pick = (db, r) => (ch.verify ? run(db, ch.verify).sets.at(-1) : r.sets.at(-1));
    const wantSet = pick(b, sol);
    const gotSet = pick(a, u);
    if (!gotSet) return { ok: false, msg: ch.verify ? 'Your statement ran, but the table does not look right yet.' : 'Your query did not return any rows or columns. Did you forget SELECT?' };
    if (!wantSet) return { ok: false, msg: 'Internal check error.' };
    if (gotSet.columns.length !== wantSet.columns.length) return { ok: false, msg: `Expected ${wantSet.columns.length} column(s) (${wantSet.columns.join(', ')}) but got ${gotSet.columns.length}.` };
    if (gotSet.rows.length !== wantSet.rows.length) return { ok: false, msg: `Expected ${wantSet.rows.length} row(s) but got ${gotSet.rows.length}.` };
    let g = key(gotSet.rows); let w = key(wantSet.rows);
    if (!ch.ordered) { g = [...g].sort(); w = [...w].sort(); }
    for (let i = 0; i < g.length; i++) if (g[i] !== w[i]) return { ok: false, msg: ch.ordered && [...g].sort().join() === [...w].sort().join() ? 'Right rows, wrong order — check your ORDER BY.' : 'Right shape, but some values differ. Re-read the task and compare with the table.' };
    return { ok: true, msg: 'Correct — your result matches the expected one.' };
  } finally { a.close(); b.close(); }
}
