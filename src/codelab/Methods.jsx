import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import GEN from './generated.json';
import Runner from './Runner.jsx';
import Viz from './Viz.jsx';
import { Index, readParam, rich, scrollTop, useUrlState } from './ui.jsx';
import '../playbook/playbook.css';
import './codelab.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';

const pad = (n) => String(n).padStart(2, '0');
const firstSentence = (s) => (s.match(/^.*?[.!?](?=\s|$)/) || [s])[0];

/**
 * One explorer page for a language: type tabs, a searchable index, an animated method card
 * with a runnable example, and a cheat-sheet table of every method.
 */
export default function Methods({ ep, lang, types, title, eyebrow, lead, runtimeNote }) {
  const [typeId, setTypeId] = useState(() => readParam('t', (v) => types.some((t) => t.id === v), types[0].id));
  const type = types.find((t) => t.id === typeId);
  const [name, setName] = useState(() => {
    const t = types.find((x) => x.id === readParam('t', (v) => types.some((y) => y.id === v), types[0].id));
    return readParam('m', (v) => t.items.some((i) => i.n === v), t.items[0].n);
  });
  const [q, setQ] = useState('');
  useUrlState(ep, typeId, { m: name });

  const item = type.items.find((i) => i.n === name) || type.items[0];
  const idx = type.items.indexOf(item);
  const key = `${lang}.${type.id}.${item.n}`;
  const gen = GEN[key];

  const pickType = useCallback((id) => {
    const t = types.find((x) => x.id === id);
    setTypeId(id); setName(t.items[0].n); setQ('');
  }, [types]);
  const go = useCallback((n) => { setName(n); scrollTop('method-top'); }, []);
  useEffect(() => { if (!type.items.some((i) => i.n === name)) setName(type.items[0].n); }, [type, name]);

  const needle = q.trim().toLowerCase();
  const matches = useCallback((it) => !needle || `${it.n} ${it.sig} ${it.d} ${it.tip}`.toLowerCase().includes(needle), [needle]);
  const groups = useMemo(() => type.groups.map((g) => ({
    ...g, items: type.items.filter((i) => i.c === g.id && matches(i)).map((i) => ({ id: i.n, label: i.n, mark: i.mut ? '✎' : null, markTitle: 'changes the original' })),
  })), [type, matches]);
  const found = groups.reduce((n, g) => n + g.items.length, 0);

  const prev = type.items[idx - 1]; const next = type.items[idx + 1];
  const grp = type.groups.find((g) => g.id === item.c);
  const callText = item.call !== undefined ? item.call : item.stmt;
  const showViz = gen.viz && (gen.viz.pre || gen.viz.res);
  const recvName = item.recv || 'input';

  return (
    <>
      <section id={ep} className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">{eyebrow}</span>
          <PageTitle>{title}</PageTitle>
          <p>{lead}</p>
        </motion.div>

        <div className="cl-types" role="tablist" aria-label={`${lang === 'js' ? 'JavaScript' : 'Python'} data types`}>
          {types.map((t) => (
            <button key={t.id} role="tab" aria-selected={t.id === typeId} className={t.id === typeId ? 'on' : ''} style={{ '--cc': t.color }} onClick={() => pickType(t.id)}>
              <span className="cl-ticon">{t.icon}</span>
              <b>{t.label}</b>
              <small>{t.items.length} entries</small>
            </button>
          ))}
        </div>
        <p className="cl-blurb">{rich(type.blurb)}</p>
        <p className="cl-note">{runtimeNote}</p>

        <div className="dp-search cl-search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${type.label} methods… (try “remove”, “copy”, “sort”)`} aria-label="Search methods" />
          {needle && <span className="cl-found">{found} match{found === 1 ? '' : 'es'}</span>}
        </div>
      </section>

      <section id="method-top" className="section pb-layout cl-layout">
        <Index groups={groups} current={item.n} onPick={go} label={`${type.label} methods`} />

        <motion.article key={key} className="pbl cl-method" style={{ '--cc': grp.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <header className="cl-mhead">
            <span className="pbl-num">{pad(idx + 1)}</span>
            <div>
              <span className="pbl-cat">{type.icon} {type.label} · {grp.label}</span>
              <LessonTitle className="cl-mname">{item.n}{item.since && <small className="cl-since">{item.since}</small>}</LessonTitle>
              <code className="cl-sig">{item.sig}</code>
            </div>
          </header>

          <section className="pbl-callout">
            <b>💡 What it does</b>
            <p>{rich(item.d)}</p>
          </section>

          {showViz && (
            <section className="pbl-sec">
              <h3><span>🎬</span> Watch it happen</h3>
              <Viz viz={gen.viz} call={callText} recv={recvName} mut={item.mut} resetKey={key} />
            </section>
          )}

          <section className="pbl-sec cl-facts">
            <div><h4>↩ Returns</h4><p>{rich(item.ret)}</p></div>
            <div className="tip"><h4>🧠 Remember</h4><p>{rich(item.tip)}</p></div>
          </section>

          <section className="pbl-sec">
            <h3><span>⌨️</span> Try it: edit and run</h3>
            <Runner key={key} lang={lang} code={gen.code} sample={gen.out} title={`${type.label}.${item.n}`} />
          </section>

          <nav className="pbl-nav">
            {prev ? <button onClick={() => go(prev.n)}><small>← Previous</small><b>{pad(idx)} · {prev.n}</b></button> : <span />}
            {next ? <button className="next" onClick={() => go(next.n)}><small>Next →</small><b>{pad(idx + 2)} · {next.n}</b></button> : <span />}
          </nav>
        </motion.article>
      </section>

      <section className="section">
        <h3 className="dp-h">📋 Cheat sheet: every {type.label} entry on one page</h3>
        <p className="dp-sub">✎ means it changes the original. Click any row to open it.</p>
        <div className="cl-table-wrap">
          <table className="cl-table">
            <thead><tr><th>Method</th><th>Changes original?</th><th>Returns</th><th>What it does</th></tr></thead>
            <tbody>
              {type.groups.map((g) => {
                const rows = type.items.filter((i) => i.c === g.id && matches(i));
                if (!rows.length) return null;
                return [
                  <tr key={`h-${g.id}`} className="grp" style={{ '--cc': g.color }}><td colSpan={4}>{g.label}</td></tr>,
                  ...rows.map((i) => (
                    <tr key={i.n} className={i.n === item.n ? 'on' : ''} onClick={() => go(i.n)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && go(i.n)}>
                      <td><code>{i.n}</code></td>
                      <td className={i.mut ? 'warn' : 'ok'}>{i.mut ? '✎ yes' : 'no'}</td>
                      <td>{rich(i.ret)}</td>
                      <td>{rich(firstSentence(i.d))}</td>
                    </tr>
                  )),
                ];
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
