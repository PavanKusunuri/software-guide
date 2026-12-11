import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GROUPS, LESSONS, BY_ID, ALL_CHALLENGES } from './lessons.js';
import { ready } from './engine.js';
import { ChallengeCard, Playground, Schema, insertIntoPlayground, loadIntoPlayground, rich } from './ui.jsx';
import { GroupVisual, JoinVisual, PipelineVisual } from './visuals.jsx';
import Builder from './Builder.jsx';
import './sql.css';

const KEY = 'sqllab.done.v1';
const readDone = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

function readLesson() {
  try { const l = new URLSearchParams(location.search).get('l'); return BY_ID[l] ? l : 'select'; } catch { return 'select'; }
}
function readTab() {
  try { const t = new URLSearchParams(location.search).get('t'); return ['learn', 'build', 'practice', 'sandbox'].includes(t) ? t : 'learn'; } catch { return 'learn'; }
}

function Syntax({ text }) {
  return <pre className="sq-syntax">{text}</pre>;
}

function Lesson({ lesson, done, onDone, go }) {
  const idx = LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = LESSONS[idx - 1];
  const next = LESSONS[idx + 1];
  const [i0, setI0] = useState(0);
  const v = lesson.visual;
  const open = (sql) => loadIntoPlayground(sql, true);
  const doneHere = lesson.challenges.filter((c) => done.includes(c.id)).length;
  return (
    <article className="sq-lesson">
      <header>
        <span className="sq-badge">{GROUPS.find((g) => g.id === lesson.group)?.icon} {GROUPS.find((g) => g.id === lesson.group)?.name} · Lesson {idx + 1} of {LESSONS.length}</span>
        <h2><span>{lesson.icon}</span> {lesson.title}</h2>
        <p className="sq-line">{lesson.line}</p>
      </header>

      <div className="sq-card sq-analogy"><h4>💡 Think of it like this</h4><p>{rich(lesson.analogy)}</p></div>

      <div className="sq-two">
        <div className="sq-card"><h4>Pattern</h4><Syntax text={lesson.syntax} /></div>
        <div className="sq-card"><h4>Key points</h4><ul>{lesson.points.map((p, i) => <li key={i}>{rich(p)}</li>)}</ul></div>
      </div>

      <div className="sq-card">
        <h4>Examples. Click one to run it below.</h4>
        <div className="sq-exlist">
          {lesson.examples.map((e, i) => (
            <button key={i} className={`sq-ex ${i0 === i ? 'on' : ''}`} onClick={() => { setI0(i); open(e.sql); }}>
              <b>{e.label}</b><small>{e.note}</small>
            </button>
          ))}
        </div>
      </div>

      {v?.startsWith('join') && <JoinVisual key={lesson.id} spec={v} onOpen={open} />}
      {v === 'group' && <GroupVisual key={lesson.id} withHaving={lesson.id === 'having'} onOpen={open} />}
      {v === 'pipeline' && <PipelineVisual onOpen={open} />}

      <Playground id={lesson.id} initial={lesson.try} />

      <section className="sq-challenges">
        <h3>🏆 Challenges <span className="sq-pill">{doneHere}/{lesson.challenges.length} done</span></h3>
        {lesson.challenges.map((c) => <ChallengeCard key={c.id} ch={c} done={done.includes(c.id)} onDone={onDone} />)}
      </section>

      <nav className="sq-pager">
        {prev ? <button onClick={() => go(prev.id)}>← {prev.title}</button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}>{next.title} →</button> : <span />}
      </nav>
    </article>
  );
}

function Practice({ done, onDone, onReset }) {
  const [open, setOpen] = useState(null);
  const total = ALL_CHALLENGES.length;
  const n = ALL_CHALLENGES.filter((c) => done.includes(c.id)).length;
  return (
    <section className="sq-practice">
      <div className="sq-b-head">
        <h2>Practice: write the SQL yourself</h2>
        <p>{total} questions across every topic. Nothing is pre-filled. Use the table list and hints if you get stuck.</p>
        <div className="sq-progress"><div style={{ width: `${(n / total) * 100}%` }} /></div>
        <p className="sq-note"><b>{n}</b> of {total} solved {n > 0 && <button className="sq-mini" onClick={onReset}>Reset progress</button>}</p>
      </div>
      <details className="sq-card" open><summary>📚 Tables you can query</summary><Schema /></details>
      {GROUPS.map((g) => {
        const ls = LESSONS.filter((l) => l.group === g.id);
        return (
          <div key={g.id} className="sq-pgroup">
            <h3>{g.icon} {g.name}</h3>
            {ls.map((l) => (
              <div key={l.id} className="sq-pl">
                <button className="sq-pl-head" onClick={() => setOpen(open === l.id ? null : l.id)} aria-expanded={open === l.id}>
                  <span>{l.icon} {l.title}</span>
                  <span className="sq-pill">{l.challenges.filter((c) => done.includes(c.id)).length}/{l.challenges.length}</span>
                </button>
                {open === l.id && l.challenges.map((c) => <ChallengeCard key={c.id} ch={c} done={done.includes(c.id)} onDone={onDone} label={l.title} />)}
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}

const TABS = [['learn', '📖', 'Learn'], ['build', '🧱', 'Build it'], ['practice', '🏆', 'Practice'], ['sandbox', '🧪', 'Sandbox']];

export default function SqlLab() {
  const [tab, setTab] = useState(readTab);
  const [lid, setLid] = useState(readLesson);
  const [done, setDone] = useState(readDone);
  const [boot, setBoot] = useState('loading');
  const [sandboxSql, setSandboxSql] = useState('SELECT * FROM employees;');
  const [sandboxKey, setSandboxKey] = useState(0);
  const root = useRef(null);

  // the site's own menu is sticky: measure it so our tabs/sidebar sit just below it
  useEffect(() => {
    const menu = document.querySelector('.menu');
    if (!menu || !root.current) return undefined;
    const sync = () => root.current?.style.setProperty('--sq-menu', `${menu.offsetHeight}px`);
    sync();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(menu);
    window.addEventListener('resize', sync);
    return () => { ro?.disconnect(); window.removeEventListener('resize', sync); };
  }, []);

  useEffect(() => { ready().then(() => setBoot('ok')).catch(() => setBoot('fail')); }, []);

  const url = useCallback((t, l) => { try { history.replaceState(null, '', `?ep=sql&t=${t}${t === 'learn' ? `&l=${l}` : ''}`); } catch { /* ignore */ } }, []);
  const pickTab = (t) => { setTab(t); url(t, lid); };
  const pickLesson = (id) => { setLid(id); setTab('learn'); url('learn', id); document.querySelector('.sq-tabs')?.scrollIntoView({ behavior: 'smooth' }); };
  const markDone = useCallback((id) => setDone((d) => {
    if (d.includes(id)) return d;
    const n = [...d, id];
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
    return n;
  }), []);
  const resetProgress = () => { setDone([]); try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
  const toSandbox = (sql) => { setSandboxSql(sql); setSandboxKey((k) => k + 1); pickTab('sandbox'); };

  const lesson = BY_ID[lid];
  const pct = useMemo(() => Math.round((done.length / ALL_CHALLENGES.length) * 100), [done]);

  return (
    <div className="sql" id="sql-top" ref={root}>
      <section className="sq-hero">
        <span className="sq-eyebrow">SQL Lab · runs real SQL in your browser</span>
        <h1>Learn SQL by <em>seeing</em> it work</h1>
        <p>Watch WHERE filter rows one by one, watch joins match tables, then build commands by clicking and finally write them yourself. Nothing to install. Nothing you do can break anything.</p>
        <div className="sq-hero-stats"><span><b>{LESSONS.length}</b> lessons</span><span><b>{ALL_CHALLENGES.length}</b> challenges</span><span><b>{pct}%</b> done</span></div>
      </section>

      <nav className="sq-tabs" aria-label="SQL Lab sections">
        {TABS.map(([k, ic, n]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => pickTab(k)} aria-current={tab === k}>{ic} {n}</button>)}
      </nav>

      {boot === 'loading' && <div className="sq-boot">Starting the SQL engine…</div>}
      {boot === 'fail' && <div className="sq-error sq-boot">The SQL engine could not start in this browser (it needs WebAssembly). Try a recent Chrome, Edge, Firefox or Safari.</div>}

      {boot === 'ok' && tab === 'learn' && (
        <div className="sq-layout">
          <aside className="sq-side" aria-label="Lessons">
            {GROUPS.map((g) => (
              <div key={g.id} className="sq-sgroup">
                <h5>{g.icon} {g.name}</h5>
                {LESSONS.filter((l) => l.group === g.id).map((l) => {
                  const all = l.challenges.length > 0 && l.challenges.every((c) => done.includes(c.id));
                  return <button key={l.id} className={`${lid === l.id ? 'on' : ''} ${all ? 'ok' : ''}`} onClick={() => pickLesson(l.id)}><span>{l.icon}</span>{l.title}{all && <i>✔</i>}</button>;
                })}
              </div>
            ))}
            <details className="sq-sgroup" open><summary><h5 style={{ display: 'inline' }}>📚 Tables</h5></summary><Schema onPick={(n, isT) => (isT ? loadIntoPlayground(`SELECT * FROM ${n};`, true) : insertIntoPlayground(n))} /></details>
          </aside>
          <main className="sq-main"><Lesson key={lesson.id} lesson={lesson} done={done} onDone={markDone} go={pickLesson} /></main>
        </div>
      )}

      {boot === 'ok' && tab === 'build' && <div className="sq-wrap"><Builder onSandbox={toSandbox} /></div>}
      {boot === 'ok' && tab === 'practice' && <div className="sq-wrap"><Practice done={done} onDone={markDone} onReset={resetProgress} /></div>}
      {boot === 'ok' && tab === 'sandbox' && (
        <div className="sq-wrap">
          <div className="sq-b-head"><h2>Sandbox</h2><p>Free play. Write anything. Click keywords, tables and columns above the editor to insert them.</p></div>
          <div className="sq-two sq-sandbox">
            <Playground key={sandboxKey} id={`sb${sandboxKey}`} initial={sandboxSql} heading="Write your query" />
            <div className="sq-card"><h4>📚 Tables · click a table to preview it, a column to insert it</h4><Schema onPick={(n, isT) => (isT ? loadIntoPlayground(`SELECT * FROM ${n};`, true) : insertIntoPlayground(n))} /></div>
          </div>
        </div>
      )}
    </div>
  );
}
