import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import GitLab from './GitLab.jsx';
import { PipelineSim, Lifecycle, YamlWalk, GatesSim, Pyramid, DeploySim, PromoteSim } from './ci.jsx';
import { IRebase, Bisect, PRFlow, Strategies, Snapshots } from './widgets.jsx';
import { GIT } from './lessonsGit.js';
import { CI } from './lessonsCI.js';
import '../playbook/playbook.css';
import './gitcicd.css';

const TRACKS = [
  { id: 'git', label: 'Git', icon: '🌿', color: '#3ddc84', blurb: 'Every everyday command, animated on a live commit graph.', lessons: GIT },
  { id: 'ci', label: 'CI/CD', icon: '♾️', color: '#4cc9f0', blurb: 'Pipelines, gates, deployments and rollbacks you can break on purpose.', lessons: CI },
];
const ALL = [...GIT.map((l) => ({ ...l, track: 'git' })), ...CI.map((l) => ({ ...l, track: 'ci' }))].map((l, i) => ({ ...l, n: i + 1 }));
const BY = Object.fromEntries(ALL.map((l) => [l.id, l]));
const pad = (n) => String(n).padStart(2, '0');

function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
  });
}
const loadDone = () => { try { return new Set(JSON.parse(localStorage.getItem('gc-done') || '[]')); } catch { return new Set(); } };
const readId = () => { try { const p = new URLSearchParams(location.search).get('l'); return BY[p] ? p : ALL[0].id; } catch { return ALL[0].id; } };

function Quiz({ items, onPass }) {
  const [ans, setAns] = useState({});
  useEffect(() => { setAns({}); }, [items]);
  const right = items.filter((q, i) => ans[i] === q.a).length;
  useEffect(() => { if (right === items.length) onPass?.(); }, [right]); // eslint-disable-line
  return (
    <div className="pbl-quiz-wrap">
      {items.map((q, qi) => (
        <div key={q.q} className="pbl-quiz">
          <p className="pbl-q">{q.q}</p>
          <div className="pbl-opts">
            {q.o.map((o, i) => {
              const picked = ans[qi] !== undefined;
              return <button key={o} type="button" className={`pbl-opt ${picked && i === q.a ? 'right' : ''} ${picked && ans[qi] === i && i !== q.a ? 'wrong' : ''}`} disabled={picked} onClick={() => setAns({ ...ans, [qi]: i })}><span>{'ABCD'[i]}</span>{o}</button>;
            })}
          </div>
          {ans[qi] !== undefined && <p className={`pbl-why ${ans[qi] === q.a ? 'ok' : ''}`}>{ans[qi] === q.a ? '✅ ' : '❌ '}{q.why}</p>}
        </div>
      ))}
    </div>
  );
}

function Code({ code }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(code.src); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ } };
  return (<div className="pbl-code"><div className="pbl-code-head"><span>{code.title}</span><em>{code.lang}</em><button type="button" onClick={copy}>{copied ? '✓ copied' : 'Copy'}</button></div><pre><code>{code.src}</code></pre></div>);
}

const Dora = () => (
  <div className="ci-card"><div className="gc-dora">
    {[['🚢', 'Deployment frequency', 'On demand, many per day', 'Low: monthly or less'], ['⏱️', 'Lead time for changes', 'Under a day', 'Low: 1–6 months'], ['💥', 'Change failure rate', '0–15%', 'Low: 46–60%'], ['🩹', 'Time to restore', 'Under an hour', 'Low: 1 week+']].map(([i, t, e, l]) => (
      <motion.div key={t} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}><span>{i}</span><b>{t}</b><em>🏆 Elite: {e}</em><small>🐢 {l}</small></motion.div>
    ))}
  </div></div>
);

const WIDGETS = {
  snapshots: () => <Snapshots />, irebase: () => <IRebase />, prflow: () => <PRFlow />, strategies: () => <Strategies />, bisect: () => <Bisect />,
  lifecycle: () => <Lifecycle />, pipeline: () => <PipelineSim preset="basic" />, yaml: () => <YamlWalk />, pyramid: () => <Pyramid />, gates: () => <GatesSim />,
  deploy: () => <DeploySim />, promote: () => <PromoteSim />, e2e: () => <PipelineSim preset="e2e" />, dora: () => <Dora />,
};

function Lesson({ l, go, done, markDone }) {
  const idx = ALL.findIndex((x) => x.id === l.id); const prev = ALL[idx - 1]; const next = ALL[idx + 1];
  const tr = TRACKS.find((t) => t.id === l.track);
  const [inject, setInject] = useState(null);
  const tryIt = (cmd) => { setInject({ cmd, n: Date.now() }); document.getElementById('gc-lab-0')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  return (
    <motion.article key={l.id} className="pbl" style={{ '--cc': tr.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(l.n)}</span>
        <div><span className="pbl-cat">{tr.icon} {tr.label} · lesson {l.track === 'git' ? l.n : l.n - GIT.length} of {tr.lessons.length}</span><h2>{l.icon} {l.title}</h2><p className="pbl-tag">{l.tagline}</p></div>
      </header>
      <section className="pbl-callout"><b>👃 You need this when…</b><p>{rich(l.why)}</p></section>
      <section className="pbl-sec"><h3><span>🧸</span> The everyday picture</h3><p className="dp-analogy" style={{ marginTop: 0 }}>{rich(l.analogy)}</p></section>
      <section className="pbl-sec"><h3><span>💡</span> The big ideas</h3><div className="pbl-prose">{l.idea.map((t, i) => <p key={i}>{rich(t)}</p>)}</div></section>
      {l.parts && <section className="pbl-sec"><h3><span>🧱</span> Vocabulary</h3><div className="pbl-terms">{l.parts.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}</div></section>}

      {(l.widgets || l.labs) && (
        <section className="pbl-sec">
          <h3><span>🎮</span> Play with it</h3>
          {(l.widgets || []).map((w) => <div key={w} className="gc-widget">{WIDGETS[w]()}</div>)}
          {(l.labs || []).map((lab, i) => <div key={lab.title} id={`gc-lab-${i}`} className="gc-widget"><GitLab key={`${l.id}-${i}`} lab={lab} inject={i === 0 ? inject : null} /></div>)}
          {l.labs && <p className="gc-sim-note">ℹ️ This is a simulator that runs in your browser: safe to break. It models files as whole-file snapshots, so merges conflict per file (real Git is finer-grained, per line).</p>}
        </section>
      )}

      {l.code && <section className="pbl-sec"><h3><span>⌨️</span> Look closer</h3><Code code={l.code} /></section>}
      {l.table && <section className="pbl-sec"><h3><span>🧭</span> “I want to…” cheat table</h3><div className="gc-table">{l.table.map(([a, b]) => <div key={a}><span>{a}</span><code>{b}</code></div>)}</div></section>}
      {l.checklist && <section className="pbl-sec"><h3><span>✅</span> Production-ready pipeline checklist</h3><ul className="gc-check">{l.checklist.map((c) => <li key={c}><label><input type="checkbox" /> {c}</label></li>)}</ul></section>}

      {l.cmds && (
        <section className="pbl-sec">
          <h3><span>{l.track === 'git' ? '📖' : '📚'}</span> {l.refTitle || 'Command reference'}</h3>
          <div className="gc-cmds">
            {l.cmds.map((c) => (
              <div key={c.c} className="gc-cmd"><code>{c.c}</code><p>{rich(c.d)}</p>{c.try && l.labs && <button type="button" onClick={() => tryIt(c.try)}>Try it ▶</button>}</div>
            ))}
          </div>
        </section>
      )}
      {l.tips && <section className="pbl-sec pbl-two">{l.tips.map((t) => <div key={t.t} className="pbl-box watch"><h4>⚠️ {t.t}</h4><p style={{ fontSize: 14.5, color: '#cdd3e1' }}>{rich(t.d)}</p></div>)}</section>}

      <section className="pbl-sec"><h3><span>🧠</span> Quick check</h3><Quiz items={l.quiz} onPass={() => markDone(l.id)} /></section>
      <div className="gc-donebar">{done.has(l.id) ? <span className="ok">✓ Lesson complete</span> : <button type="button" className="gl-btn" onClick={() => markDone(l.id)}>Mark lesson as done</button>}</div>

      <nav className="pbl-nav">
        {prev ? <button type="button" onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button type="button" className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function GitCICD() {
  const [id, setId] = useState(readId);
  const [done, setDone] = useState(loadDone);
  const go = useCallback((to) => {
    setId(to);
    try { const u = new URL(location.href); u.searchParams.set('ep', 'gitcicd'); u.searchParams.set('l', to); history.replaceState(null, '', u); } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('gc-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);
  const markDone = useCallback((lid) => setDone((d) => { if (d.has(lid)) return d; const n = new Set(d); n.add(lid); try { localStorage.setItem('gc-done', JSON.stringify([...n])); } catch { /* ignore */ } return n; }), []);
  const l = BY[id];
  const pct = Math.round((done.size / ALL.length) * 100);
  const nCmds = useMemo(() => GIT.reduce((a, x) => a + (x.cmds?.length || 0), 0), []);

  return (
    <>
      <section id="gitcicd" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🌿 Git & CI/CD</span>
          <h2>See every Git command happen, then watch code ship itself</h2>
          <p>{ALL.length} hands-on lessons. Type real Git commands into a safe sandbox and watch <b>commits, branches, merges and rebases animate</b> on a live graph. Then break pipelines on purpose and see how <b>CI/CD</b> catches the damage. {nCmds}+ commands explained in plain words.</p>
        </motion.div>
        <div className="pb-progress"><i style={{ width: `${pct}%` }} /><span>{done.size}/{ALL.length} lessons complete</span></div>
        <div className="pb-overview">
          {TRACKS.map((t) => (
            <div key={t.id} className="pb-cat" style={{ '--cc': t.color }}>
              <h3>{t.icon} {t.label}</h3><p>{t.blurb}</p>
              <ul>{ALL.filter((x) => x.track === t.id).map((x) => <li key={x.id}><button type="button" className={x.id === id ? 'on' : ''} onClick={() => go(x.id)}><span>{pad(x.n)}</span>{x.icon} {x.title}{done.has(x.id) && <em>✓</em>}</button></li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section id="gc-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Lessons">
          {TRACKS.map((t) => (
            <div key={t.id} style={{ '--cc': t.color }}>
              <small>{t.icon} {t.label}</small>
              {ALL.filter((x) => x.track === t.id).map((x) => <button type="button" key={x.id} className={x.id === id ? 'on' : ''} onClick={() => go(x.id)} title={x.title}><span>{pad(x.n)}</span><b>{x.title}</b>{done.has(x.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <Lesson key={l.id} l={l} go={go} done={done} markDone={markDone} />
      </section>
    </>
  );
}
