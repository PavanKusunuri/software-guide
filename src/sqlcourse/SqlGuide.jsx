import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { rich, Quiz } from '../playbook/kit.jsx';
import { SQL_LESSONS, SQL_CATS } from './content.js';
import { freshDb, run, check } from './engine.js';
import { getParam, replaceItem } from '../nav/routes.js';
import '../playbook/playbook.css';
import './sql.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';

const pad = (n) => String(n).padStart(2, '0');
const store = (k) => ({
  get: () => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } },
  set: (v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
});
const QUIZ = store('scalelab.sql.quiz'); const CHS = store('scalelab.sql.challenges');

function readTopic() {
  try {
    const t = getParam('t');
    if (!t) return SQL_LESSONS[0].id;
    return (SQL_LESSONS.find((l) => l.id === t || String(l.n) === t) || SQL_LESSONS[0]).id;
  } catch { return SQL_LESSONS[0].id; }
}

const show = (v) => (v === null ? <i className="sql-null">NULL</i> : typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(4) : String(v));

function ResultTable({ set }) {
  const rows = set.rows.slice(0, 200);
  return (
    <div className="sql-res">
      <div className="sql-res-scroll">
        <table>
          <thead><tr>{set.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className={typeof v === 'number' ? 'num' : ''}>{show(v)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <small>{set.rows.length} row{set.rows.length === 1 ? '' : 's'}{set.rows.length > 200 ? ' (first 200 shown)' : ''}</small>
    </div>
  );
}

function Output({ out }) {
  if (!out) return <p className="sql-hint">Press <b>▶ Run</b> (or Ctrl/⌘ + Enter) to see the result.</p>;
  if (out.error) return <div className="sql-err" role="alert">❌ {out.error}</div>;
  return (
    <div>
      {out.sets.map((s, i) => <ResultTable key={i} set={s} />)}
      {!out.sets.length && <div className="sql-ok">✔ Statement ran{out.changes ? ` — ${out.changes} row${out.changes === 1 ? '' : 's'} changed` : ''}. Run a SELECT to look at the data.</div>}
    </div>
  );
}

function Editor({ value, onChange, onRun, rows = 7, label }) {
  return (
    <textarea className="sql-editor" aria-label={label} value={value} rows={rows} spellCheck={false} autoCapitalize="off" autoCorrect="off"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun(); }
        if (e.key === 'Tab') { e.preventDefault(); const t = e.target; const s = t.selectionStart; onChange(`${value.slice(0, s)}  ${value.slice(t.selectionEnd)}`); requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; }); }
      }} />
  );
}

/** A live database that lives for the lesson; Reset restores the seed data. */
function useDb() {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const reset = useCallback(async () => { ref.current?.close(); ref.current = await freshDb(); setReady(true); }, []);
  useEffect(() => { reset(); return () => ref.current?.close(); }, [reset]);
  return { db: ref, ready, reset };
}

function Playground({ lesson }) {
  const { db, ready, reset } = useDb();
  const [sql, setSql] = useState(lesson.starter);
  const [out, setOut] = useState(null);
  const go = () => { if (db.current) setOut(run(db.current, sql)); };
  return (
    <div className="sql-box">
      <Editor value={sql} onChange={setSql} onRun={go} rows={Math.min(14, Math.max(5, sql.split('\n').length + 1))} label="SQL editor" />
      <div className="sql-bar">
        <button className="sql-btn go" onClick={go} disabled={!ready}>▶ Run</button>
        <button className="sql-btn" onClick={() => { setSql(lesson.starter); setOut(null); }}>↺ Starter query</button>
        <button className="sql-btn" onClick={async () => { await reset(); setOut(null); }} title="Restore the original data">⟲ Reset data</button>
        {!ready && <em className="sql-dim">loading SQLite…</em>}
      </div>
      <Output out={out} />
    </div>
  );
}

function Challenge({ ch, idx, lessonId, solved, onSolve }) {
  const { db, ready, reset } = useDb();
  const [sql, setSql] = useState(ch.starter || '');
  const [out, setOut] = useState(null);
  const [verdict, setVerdict] = useState(null);
  const [hint, setHint] = useState(false);
  const [sol, setSol] = useState(false);
  const preview = async () => { if (!db.current) return; await reset(); setOut(run(db.current, sql)); };
  const submit = async () => {
    await preview();
    const v = await check(ch, sql);
    setVerdict(v);
    if (v.ok) onSolve(`${lessonId}:${idx}`);
  };
  return (
    <div className={`sql-ch ${solved ? 'solved' : ''}`}>
      <p className="sql-ch-q"><span>{solved ? '✅' : idx + 1}</span><b>{rich(ch.q)}</b></p>
      <Editor value={sql} onChange={(v) => { setSql(v); setVerdict(null); }} onRun={submit} rows={Math.min(8, Math.max(3, sql.split('\n').length + 1))} label={`Answer to challenge ${idx + 1}`} />
      <div className="sql-bar">
        <button className="sql-btn go" onClick={submit} disabled={!ready || !sql.trim()}>✔ Check answer</button>
        <button className="sql-btn" onClick={preview} disabled={!ready || !sql.trim()}>▶ Just run</button>
        <button className="sql-btn" onClick={() => setHint((h) => !h)}>💡 Hint</button>
        <button className="sql-btn" onClick={() => setSol((h) => !h)}>{sol ? 'Hide' : '👁 Show'} solution</button>
      </div>
      {hint && <p className="sql-hintbox">💡 {ch.hint}</p>}
      {sol && <pre className="sql-sol">{ch.solution.replace(/;\s+(?=[A-Z])/g, ';\n')}</pre>}
      {verdict && <div className={verdict.ok ? 'sql-ok pass' : 'sql-err'} role="status">{verdict.ok ? '🎉 ' : '❌ '}{verdict.msg}</div>}
      {out && <Output out={out} />}
    </div>
  );
}

function SchemaPanel() {
  const [t, setT] = useState(null);
  useEffect(() => {
    let live = true;
    freshDb().then((db) => {
      const names = run(db, "SELECT name FROM sqlite_master WHERE type='table' ORDER BY rowid").sets[0].rows.map((r) => r[0]);
      const info = names.map((n) => ({ n, cols: run(db, `PRAGMA table_info(${n})`).sets[0].rows.map((c) => ({ name: c[1], type: c[2], pk: c[5] > 0 })) }));
      db.close(); if (live) setT(info);
    });
    return () => { live = false; };
  }, []);
  return (
    <details className="sql-schema">
      <summary>📋 The shop database (tables &amp; columns) — click to open</summary>
      <div className="sql-schema-grid">
        {(t || []).map((x) => (
          <div key={x.n}><b>{x.n}</b>{x.cols.map((c) => <span key={c.name}>{c.pk ? '🔑 ' : ''}{c.name} <em>{c.type}</em></span>)}</div>
        ))}
      </div>
    </details>
  );
}

function SqlLesson({ lesson, quizDone, onQuiz, chDone, onSolve, go }) {
  const idx = SQL_LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = SQL_LESSONS[idx - 1]; const next = SQL_LESSONS[idx + 1];
  const cat = SQL_CATS[lesson.cat];
  const solvedHere = lesson.challenges.filter((_, i) => chDone.includes(`${lesson.id}:${i}`)).length;
  return (
    <motion.article key={lesson.id} className="pbl sqll" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(lesson.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <LessonTitle>{lesson.icon} {lesson.title}</LessonTitle>
          <p className="pbl-tag">{lesson.tagline}</p>
        </div>
      </header>
      <section className="pbl-callout"><b>😖 The problem</b><p>{rich(lesson.problem)}</p></section>
      <section className="pbl-sec">
        <h3><span>🎯</span> Why you must learn this</h3>
        <div className="pbl-prose">{lesson.why.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
      </section>
      <section className="pbl-sec">
        <h3><span>💡</span> The idea, in plain English</h3>
        <div className="pbl-prose">{lesson.idea.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
        <div className="pbl-terms">{lesson.terms.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}</div>
      </section>
      <section className="pbl-sec">
        <h3><span>🎮</span> Try it — a real database, in your browser</h3>
        <SchemaPanel />
        <Playground key={lesson.id} lesson={lesson} />
        <div className="pbl-try"><b>Try this</b><ol>{lesson.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol></div>
      </section>
      <section className="pbl-sec">
        <h3><span>🏋️</span> Practice — {solvedHere} / {lesson.challenges.length} solved</h3>
        <p className="sql-dim">Write the query yourself. <b>Check answer</b> runs it and compares the result with the expected one — any correct query passes, not just the textbook one.</p>
        <div className="sql-chs">
          {lesson.challenges.map((c, i) => <Challenge key={`${lesson.id}-${i}`} ch={c} idx={i} lessonId={lesson.id} solved={chDone.includes(`${lesson.id}:${i}`)} onSolve={onSolve} />)}
        </div>
      </section>
      <section className="pbl-sec pbl-two">
        <div className="pbl-box watch" style={{ gridColumn: '1 / -1' }}><h4>⚠️ Common mistakes</h4><ul>{lesson.mistakes.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>
      {lesson.interview && <section className="pbl-sec">
        <h3><span>🎤</span> They will ask next</h3>
        <p className="sql-dim">Say your answer out loud first, then open it.</p>
        <div className="sql-asks">{lesson.interview.map((f) => <details key={f.q}><summary>{rich(f.q)}</summary><p>{rich(f.a)}</p></details>)}</div>
      </section>}
      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={lesson.id} lesson={lesson} passed={quizDone.includes(lesson.id)} onPass={onQuiz} />
      </section>
      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function SqlGuide() {
  const [id, setId] = useState(readTopic);
  const [quizDone, setQuizDone] = useState(QUIZ.get);
  const [chDone, setChDone] = useState(CHS.get);
  const total = useMemo(() => SQL_LESSONS.reduce((s, l) => s + l.challenges.length, 0), []);

  const go = useCallback((to) => {
    setId(to);
    replaceItem('sqlcourse', to);
    requestAnimationFrame(() => document.getElementById('sql-lesson-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);
  const onQuiz = useCallback((lid) => setQuizDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; QUIZ.set(n); return n; }), []);
  const onSolve = useCallback((k) => setChDone((d) => { if (d.includes(k)) return d; const n = [...d, k]; CHS.set(n); return n; }), []);
  const lesson = SQL_LESSONS.find((l) => l.id === id);
  const groups = useMemo(() => Object.values(SQL_CATS).map((c) => ({ ...c, items: SQL_LESSONS.filter((l) => l.cat === c.id) })), []);
  const lessonDone = (l) => quizDone.includes(l.id) && l.challenges.every((_, i) => chDone.includes(`${l.id}:${i}`));

  useEffect(() => { const t = getParam('t'); if (t) document.getElementById('sql-lesson-top')?.scrollIntoView(); }, []);

  return (
    <>
      <section id="sql" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🗃️ SQL Course</span>
          <PageTitle>Learn SQL by writing it — {SQL_LESSONS.length} interactive lessons</PageTitle>
          <p>From your first <code>SELECT</code> to joins, window functions, indexes and transactions. Every lesson runs <b>real SQLite in your browser</b>: edit the query, press Run, see the table. Then solve auto-checked practice challenges. No install, nothing to break.</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={chDone.length} aria-valuemin={0} aria-valuemax={total}>
          <i style={{ width: `${(chDone.length / total) * 100}%` }} />
          <span>{chDone.length} / {total} challenges solved · {quizDone.length} / {SQL_LESSONS.length} quizzes passed</span>
        </div>
        <LessonList count={SQL_LESSONS.length} noun="lessons">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>{g.items.map((l) => <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.title}{lessonDone(l) && <em>✓</em>}</button></li>)}</ul>
            </div>
          ))}
        </LessonList>
      </section>
      <section id="sql-lesson-top" className="section pb-layout">
        <aside className="pb-index" aria-label="SQL lessons">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{lessonDone(l) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <SqlLesson lesson={lesson} quizDone={quizDone} onQuiz={onQuiz} chDone={chDone} onSolve={onSolve} go={go} />
      </section>
    </>
  );
}
