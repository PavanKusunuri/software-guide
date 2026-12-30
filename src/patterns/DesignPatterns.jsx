import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { PATTERNS, BY_ID, PCATS, PRINCIPLES, FINDER, ANTI } from './index.js';
import Player from '../aws/Scene.jsx';
import { SCENES, codeLines } from './scenes/index.js';
import { SIMS } from './sims/index.js';
import { EVERYDAY } from './everyday.js';
import CodeTabs from '../components/CodeTabs.jsx';
import '../playbook/playbook.css';
import '../aws/aws.css';
import './patterns.css';
import { getParam, replaceItem } from '../nav/routes.js';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import PlainWords from '../basics/PlainWords.jsx';
import PLAIN from '../basics/plain/patterns.js';

/* inline formatter: **bold**, `code`, *italic* */
function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
  });
}

const pad = (n) => String(n).padStart(2, '0');

function readPattern() {
  try {
    const p = getParam('p');
    return BY_ID[p] ? p : PATTERNS[0].id;
  } catch { return PATTERNS[0].id; }
}

/* The lines of the lesson's snippet that the current storyboard step is running. */
function StepCode({ code, step }) {
  const hit = step.code && codeLines(code.src, step.code);
  if (!hit) return null;
  return (
    <div className="dp-now" aria-label="Code running in this step">
      <small>⌨️ running now · line {hit.from}</small>
      <motion.pre key={hit.from} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>{hit.text.join('\n')}</motion.pre>
    </div>
  );
}

/* A tiny live map of the pattern, drawn from the last step of its storyboard. */
function Thumb({ id }) {
  const { nodes, steps } = SCENES[id].with;
  const at = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const wires = [...new Map(steps.flatMap((s) => s.go || []).map(([a, b]) => [[a, b].sort().join(), [at[a], at[b]]])).values()];
  return (
    <svg className="dp-thumb" viewBox="0 0 790 372" aria-hidden="true">
      {wires.map(([a, b], i) => (
        <g key={i}>
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
          <circle r="13" style={{ offsetPath: `path("M${a.x},${a.y}L${b.x},${b.y}")`, animationDelay: `${(i % 4) * 0.35}s` }} />
        </g>
      ))}
      {nodes.map((n) => <g key={n.id}><circle className="n" cx={n.x} cy={n.y} r="46" /><text x={n.x} y={n.y + 18} textAnchor="middle">{n.icon}</text></g>)}
    </svg>
  );
}

function Everyday({ id }) {
  return (
    <div className="dp-every">
      {EVERYDAY[id].map((e, i) => (
        <motion.div key={e.app} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
          <span className="ico">{e.icon}</span>
          <h4>{e.app}</h4>
          <p>{e.what}</p>
          <dl>{e.map.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </motion.div>
      ))}
    </div>
  );
}

function Pattern({ p, go }) {
  const idx = PATTERNS.findIndex((x) => x.id === p.id);
  const prev = PATTERNS[idx - 1]; const next = PATTERNS[idx + 1];
  const cat = PCATS[p.cat];
  const { Sim, title, tryIt } = SIMS[p.id];
  const modes = useMemo(() => [
    { id: 'without', label: `😖 Without ${p.title}`, scene: SCENES[p.id].without },
    { id: 'with', label: `✨ With ${p.title}`, scene: SCENES[p.id].with },
  ], [p]);
  return (
    <motion.article key={p.id} className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(p.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <LessonTitle>{p.icon} {p.title}</LessonTitle>
          <p className="pbl-tag">{p.tagline}</p>
        </div>
      </header>

      <PlainWords entry={PLAIN[p.id]} />

      <section className="pbl-callout">
        <b>👃 You need it when…</b>
        <p>{rich(p.smell)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>😖</span> The problem</h3>
        <div className="pbl-prose"><p>{rich(p.problem)}</p></div>
        <p className="dp-analogy"><b>🧸 Everyday analogy.</b> {rich(p.analogy)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🎬</span> Watch it happen</h3>
        <Player modes={modes} label={`${p.title} animation`} aside={(step) => <StepCode code={p.code} step={step} />} />
      </section>

      <section className="pbl-sec">
        <h3><span>🎮</span> Your turn: {title.charAt(0).toLowerCase() + title.slice(1)}</h3>
        <div className="pbl-demo"><Sim /></div>
        <div className="pbl-try"><b>Try this</b><ol>{tryIt.map((t) => <li key={t}>{t}</li>)}</ol></div>
      </section>

      <section className="pbl-sec">
        <h3><span>📱</span> You already use it</h3>
        <Everyday id={p.id} />
        <p className="px-hint">These match what you can see from outside. The real code behind each app may be built differently.</p>
      </section>

      <section className="pbl-sec">
        <h3><span>💡</span> The idea</h3>
        <div className="pbl-prose">{p.idea.map((t, i) => <p key={i}>{rich(t)}</p>)}</div>
      </section>

      <section className="pbl-sec">
        <h3><span>🧱</span> The moving parts</h3>
        <div className="pbl-terms">
          {p.parts.map((t) => <div key={t.t}><b>{t.t}</b><p>{rich(t.d)}</p></div>)}
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>⌨️</span> Example</h3>
        <CodeTabs code={p.code} />
        <p className="pbl-real"><b>🌎 In real codebases.</b> {rich(p.real)}</p>
      </section>

      {p.vs && (
        <section className="pbl-sec">
          <h3><span>⚖️</span> Don't confuse it with…</h3>
          <div className="pbl-terms">
            {p.vs.map((v) => BY_ID[v.with] && (
              <div key={v.with}><b><button className="dp-inline" onClick={() => go(v.with)}>{BY_ID[v.with].icon} {BY_ID[v.with].title}</button></b><p>{rich(v.d)}</p></div>
            ))}
          </div>
        </section>
      )}

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Use it when</h4><ul>{p.use.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⛔ Skip it / watch out when</h4><ul>{p.avoid.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      {(p.mistake || p.py) && (
        <section className="pbl-sec dp-notes">
          {p.mistake && <p className="dp-mistake"><b>🪤 The classic mistake.</b> {rich(p.mistake)}</p>}
          {p.py && <p className="dp-pynote"><b>🐍 In Python.</b> {rich(p.py)}</p>}
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>🔗</span> Related patterns</h3>
        <div className="dp-related">
          {p.related.map((r) => BY_ID[r] && <button key={r} onClick={() => go(r)}>{BY_ID[r].icon} {BY_ID[r].title}</button>)}
        </div>
      </section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function DesignPatterns() {
  const [id, setId] = useState(readPattern);
  const [q, setQ] = useState('');

  const go = useCallback((to) => {
    setId(to);
    try {
      replaceItem('patterns', to);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('pattern-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  // A shared link to one pattern should open on that pattern.
  useEffect(() => { if (BY_ID[getParam('p')]) document.getElementById('pattern-top')?.scrollIntoView({ behavior: 'instant' }); }, []);

  const groups = useMemo(() => {
    const t = q.trim().toLowerCase();
    return Object.values(PCATS).map((c) => ({
      ...c,
      items: PATTERNS.filter((p) => p.cat === c.id && (!t || (`${p.title} ${p.tagline} ${p.smell}`).toLowerCase().includes(t))),
    }));
  }, [q]);
  const p = BY_ID[id];

  return (
    <>
      <section id="patterns" className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🧩 Design Patterns</span>
          <PageTitle>{PATTERNS.length} proven solutions to problems you will meet again</PageTitle>
          <p><b>Watch</b> each pattern as an animation, first without it and then with it, while the matching code lights up. <b>Play</b> with a live simulation you can break. Then spot it in <b>apps you use every day</b>. All 23 classic Gang-of-Four patterns, plus the modern ones, with <b>code in JavaScript and Python</b> and honest advice on <b>when not to use them</b>.</p>
        </motion.div>

        <h3 className="dp-h first">📚 Pick a pattern</h3>
        <div className="dp-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patterns… (try “cache”, “undo”, “tree”)" aria-label="Search patterns" /></div>
        {groups.map((g) => g.items.length > 0 && (
          <div key={g.id} className="dp-group" style={{ '--cc': g.color }}>
            <h4>{g.icon} {g.label}<small>{g.blurb}</small></h4>
            <div className="dp-gallery">
              {g.items.map((l) => (
                <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}>
                  <Thumb id={l.id} />
                  <b><span>{pad(l.n)}</span>{l.title}</b>
                  <small>{l.tagline}</small>
                </button>
              ))}
            </div>
          </div>
        ))}
        {groups.every((g) => !g.items.length) && <p className="dp-none">No pattern matches “{q}”.</p>}

        <div className="dp-intro">
          <div className="dp-card">
            <h3>🧭 What is a design pattern?</h3>
            <p>A <b>named, reusable solution</b> to a problem that keeps showing up in software design. It is not a library or copy-paste code. It is a <i>shape</i> you adapt. Patterns give a team a shared vocabulary: saying "wrap it in a decorator" conveys a whole design in four words.</p>
            <p>The golden rule: <b>start from the problem, not the pattern.</b> Write the simple thing first; reach for a pattern when you feel a specific pain (duplication, rigid code, untestable classes).</p>
          </div>
          <div className="dp-card">
            <h3>🗂️ The three classic families</h3>
            <ul>
              <li><b style={{ color: PCATS.creational.color }}>Creational</b> — how objects are <i>made</i>.</li>
              <li><b style={{ color: PCATS.structural.color }}>Structural</b> — how objects are <i>assembled</i>.</li>
              <li><b style={{ color: PCATS.behavioral.color }}>Behavioral</b> — how objects <i>cooperate</i>.</li>
              <li><b style={{ color: PCATS.modern.color }}>Modern & architectural</b> — DI, Repository, Pub/Sub, MVC and friends.</li>
            </ul>
          </div>
        </div>

        <h3 className="dp-h">🧱 Principles patterns are built on</h3>
        <div className="dp-principles">
          {PRINCIPLES.map((x) => <div key={x.t}><span>{x.s}</span><div><b>{x.t}</b><p>{x.d}</p></div></div>)}
        </div>

        <h3 className="dp-h">🔎 Which pattern should I use?</h3>
        <p className="dp-sub">Find your situation, then jump straight to the candidates.</p>
        <div className="dp-finder">
          {FINDER.map((f) => (
            <div key={f.q} className="dp-find">
              <p>{f.q}</p>
              <div>{f.a.map((a) => BY_ID[a] && <button key={a} onClick={() => go(a)} style={{ '--cc': PCATS[BY_ID[a].cat].color }}>{BY_ID[a].icon} {BY_ID[a].title}</button>)}</div>
            </div>
          ))}
        </div>

      </section>

      <section id="pattern-top" className="section pb-layout">
        <aside className="pb-index" aria-label="Patterns">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b></button>)}
            </div>
          ))}
        </aside>
        <Pattern p={p} go={go} />
      </section>

      <section className="section">
        <h3 className="dp-h">⚠️ Common mistakes with patterns</h3>
        <div className="dp-anti">
          {ANTI.map((a) => <div key={a.t}><b>{a.t}</b><p>{a.d}</p></div>)}
        </div>
      </section>
    </>
  );
}
