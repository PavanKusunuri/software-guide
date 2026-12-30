import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import GEN from './generated.json';
import Runner from './Runner.jsx';
import { Index, readParam, rich, scrollTop, useUrlState } from './ui.jsx';
import PY_DATATYPES from './data/py-datatypes.js';
import '../playbook/playbook.css';
import './codelab.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';

const { TYPES, CONCEPTS, TYPE_GROUPS, TABLE } = PY_DATATYPES;
const ALL = [...TYPES, ...CONCEPTS];
const GROUPS = [...TYPE_GROUPS, { id: 'concepts', label: 'Core concepts', color: '#ff6fa8' }];
const ROW = { none: 'NoneType', bytes: 'bytes' };
const pad = (n) => String(n).padStart(2, '0');

export default function PyTypes() {
  const [id, setId] = useState(() => readParam('t', (v) => ALL.some((x) => x.id === v), ALL[0].id));
  useUrlState('pytypes', id);
  const go = useCallback((to) => { setId(to); scrollTop('type-top'); }, []);

  const cur = ALL.find((x) => x.id === id);
  const idx = ALL.indexOf(cur);
  const isType = TYPES.includes(cur);
  const gid = isType ? cur.group : 'concepts';
  const grp = GROUPS.find((g) => g.id === gid);
  const row = isType ? TABLE.find((r) => r[0] === (ROW[cur.id] || cur.id)) : null;
  const gen = GEN[`pytypes.${cur.id}`];
  const prev = ALL[idx - 1]; const next = ALL[idx + 1];

  const groups = useMemo(() => GROUPS.map((g) => ({
    ...g, items: (g.id === 'concepts' ? CONCEPTS : TYPES.filter((t) => t.group === g.id)).map((t) => ({ id: t.id, label: t.title })),
  })), []);

  return (
    <>
      <section id="pytypes" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🧬 Python data types</span>
          <PageTitle>Every Python data type, explained with examples you can run</PageTitle>
          <p>Python has a small set of built-in types, and every program is built from them. Learn what each one is, whether it can <b>change</b> (mutable) or not, and when to pick it, then edit the example and press <b>Run</b>.</p>
        </motion.div>

        <div className="dp-intro">
          <div className="dp-card">
            <h3>🧭 How to read this page</h3>
            <p>Two questions decide almost every choice of type:</p>
            <ul>
              <li><b>Can it change after creation?</b> Mutable types (list, dict, set) are edited in place; immutable ones (int, str, tuple) are never edited, only replaced.</li>
              <li><b>Does order or uniqueness matter?</b> A list keeps order and duplicates; a set keeps neither; a dict looks things up by key.</li>
            </ul>
          </div>
          <div className="dp-card">
            <h3>🧠 Dynamic, but strong</h3>
            <p>You never declare a type: <code>x = 5</code> just works, and later <code>x = "five"</code> is also fine. Names have no type; the <b>values</b> do. Yet Python never silently converts: <code>"5" + 5</code> is an error.</p>
            <p>Check a type with <code>type(x)</code> or <code>isinstance(x, int)</code>.</p>
          </div>
        </div>

        <h3 className="dp-h">📊 All the built-in types at a glance</h3>
        <div className="cl-table-wrap">
          <table className="cl-table">
            <thead><tr><th>Type</th><th>Example</th><th>Mutable?</th><th>Ordered?</th><th>Duplicates?</th><th>Use it for</th></tr></thead>
            <tbody>
              {TABLE.map((r) => {
                const t = TYPES.find((x) => (ROW[x.id] || x.id) === r[0] || (r[0] === 'bytearray' && x.id === 'bytes'));
                return (
                  <tr key={r[0]} onClick={() => t && go(t.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && t && go(t.id)}>
                    <td><code>{r[0]}</code></td><td><code>{r[1]}</code></td>
                    <td className={r[2] === 'yes' ? 'warn' : 'ok'}>{r[2]}</td><td>{r[3]}</td><td>{r[4]}</td><td>{r[5]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="dp-sub" style={{ marginTop: 10 }}>Click a row, or pick a topic below. The methods of list, str, dict, tuple and set live on the <b>Python Methods</b> page.</p>
      </section>

      <section id="type-top" className="section pb-layout cl-layout">
        <Index groups={groups} current={id} onPick={go} label="Python data types" />

        <motion.article key={id} className="pbl" style={{ '--cc': grp.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <header className="pbl-head">
            <span className="pbl-num">{pad(idx + 1)}</span>
            <div>
              <span className="pbl-cat">{cur.icon} {grp.label}</span>
              <LessonTitle className="cl-mname">{cur.title}</LessonTitle>
              {cur.tagline && <p className="pbl-tag">{cur.tagline}</p>}
            </div>
          </header>

          {row && (
            <div className="cl-chips">
              <span className={`cl-chip ${row[2] === 'yes' ? 'warn' : 'ok'}`}>{row[2] === 'yes' ? '✎ mutable' : '🔒 immutable'}</span>
              <span className="cl-chip">ordered: {row[3]}</span>
              <span className="cl-chip">duplicates: {row[4]}</span>
              <span className="cl-chip"><code>{row[1]}</code></span>
            </div>
          )}

          {isType ? (
            <>
              <section className="pbl-callout"><b>💡 What it is</b><p>{rich(cur.what)}</p></section>
              <p className="dp-analogy"><b>🧸 Everyday analogy.</b> {rich(cur.analogy)}</p>
              <section className="pbl-sec">
                <h3><span>📌</span> Key points</h3>
                <ul className="cl-points">{cur.points.map((p, i) => <li key={i}>{rich(p)}</li>)}</ul>
              </section>
            </>
          ) : (
            <section className="pbl-sec">
              <div className="pbl-prose">{cur.body.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
            </section>
          )}

          <section className="pbl-sec">
            <h3><span>⌨️</span> Try it: edit and run</h3>
            <Runner key={id} lang="py" code={gen.code} sample={gen.out} title={cur.title} />
          </section>

          {cur.gotcha && <section className="pbl-sec"><div className="pbl-box watch cl-gotcha"><h4>⚠️ Watch out</h4><p>{rich(cur.gotcha)}</p></div></section>}

          <nav className="pbl-nav">
            {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(idx)} · {prev.title}</b></button> : <span />}
            {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(idx + 2)} · {next.title}</b></button> : <span />}
          </nav>
        </motion.article>
      </section>
    </>
  );
}
