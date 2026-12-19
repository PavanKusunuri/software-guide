import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { PATTERNS, BY_ID, PCATS, PRINCIPLES, FINDER, ANTI } from './index.js';
import '../playbook/playbook.css';
import './patterns.css';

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
    const p = new URLSearchParams(location.search).get('p');
    return BY_ID[p] ? p : PATTERNS[0].id;
  } catch { return PATTERNS[0].id; }
}

function readLang() {
  try { return localStorage.getItem('dp-lang') === 'py' ? 'py' : 'js'; } catch { return 'js'; }
}

function Code({ code }) {
  const [copied, setCopied] = useState(false);
  const [pref, setPref] = useState(readLang);
  const lang = code.py ? pref : 'js';
  const src = lang === 'py' ? code.py : code.src;
  const pick = (l) => {
    setPref(l);
    try { localStorage.setItem('dp-lang', l); } catch { /* ignore */ }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(src); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ }
  };
  return (
    <div className="pbl-code">
      <div className="pbl-code-head">
        <span>{code.title}</span>
        {code.py ? (
          <div className="dp-lang" role="tablist" aria-label="Language">
            <button role="tab" aria-selected={lang === 'js'} className={lang === 'js' ? 'on' : ''} onClick={() => pick('js')}>JavaScript</button>
            <button role="tab" aria-selected={lang === 'py'} className={lang === 'py' ? 'on' : ''} onClick={() => pick('py')}>Python</button>
          </div>
        ) : <em>{code.lang}</em>}
        <button className="dp-copy" onClick={copy}>{copied ? '✓ copied' : 'Copy'}</button>
      </div>
      <pre><code>{src}</code></pre>
    </div>
  );
}

function Pattern({ p, go }) {
  const idx = PATTERNS.findIndex((x) => x.id === p.id);
  const prev = PATTERNS[idx - 1]; const next = PATTERNS[idx + 1];
  const cat = PCATS[p.cat];
  return (
    <motion.article key={p.id} className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(p.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <h2>{p.icon} {p.title}</h2>
          <p className="pbl-tag">{p.tagline}</p>
        </div>
      </header>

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
        <Code code={p.code} />
        <p className="pbl-real"><b>🌎 In the real world.</b> {rich(p.real)}</p>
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
      const u = new URL(location.href); u.searchParams.set('ep', 'patterns'); u.searchParams.set('p', to);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('pattern-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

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
          <h2>{PATTERNS.length} proven solutions to problems you will meet again</h2>
          <p>Every pattern has the same shape: <b>when you need it</b>, the <b>problem</b>, an <b>everyday analogy</b>, the <b>idea</b>, runnable <b>code in JavaScript and Python</b>, how to tell it apart from look-alikes, and honest advice on <b>when not to use it</b>. Covers all 23 classic Gang-of-Four patterns plus the modern ones used daily in real code.</p>
        </motion.div>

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

        <h3 className="dp-h">📚 All patterns</h3>
        <div className="dp-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patterns… (try “cache”, “undo”, “tree”)" aria-label="Search patterns" /></div>
        <div className="pb-overview">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((l) => (
                  <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.title}</button></li>
                ))}
                {!g.items.length && <li className="dp-none">No match</li>}
              </ul>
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
