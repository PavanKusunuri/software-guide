import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ARRAY_METHODS, STRING_METHODS } from './methods.js';
import { getParam, replaceItem } from '../nav/routes.js';
import './jsmethods.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';

const GROUPS = {
  array: { label: 'Array methods', icon: '🧺', intro: 'An array is an ordered list. Watch each method act on the boxes below.', list: ARRAY_METHODS },
  string: { label: 'String methods', icon: '🔤', intro: 'A string is a row of characters. Strings never change in place: every method hands back a new value.', list: STRING_METHODS },
};

function Row({ label, cells, indexes }) {
  return (
    <div className="jm-row">
      <span className="jm-rowlabel">{label}</span>
      <div className="jm-cells">
        <AnimatePresence mode="popLayout" initial={false}>
          {cells.map((c, i) => (
            <motion.div
              key={c.k}
              layout
              className={`jm-cell ${c.s}`}
              initial={{ opacity: 0, scale: 0.4, y: -12 }}
              animate={{ opacity: c.s === 'dim' ? 0.35 : 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.4 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            >
              <motion.span key={c.t} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="jm-t">{c.t}</motion.span>
              {indexes && <small>{i}</small>}
            </motion.div>
          ))}
        </AnimatePresence>
        {cells.length === 0 && <span className="jm-empty">empty</span>}
      </div>
    </div>
  );
}

function Stage({ method, kind }) {
  const frames = useMemo(() => method.frames(), [method]);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const last = frames.length - 1;

  useEffect(() => { setI(0); setPlaying(true); }, [method]);
  useEffect(() => {
    if (!playing) return undefined;
    if (i >= last) { setPlaying(false); return undefined; }
    const t = setTimeout(() => setI((x) => x + 1), 1300);
    return () => clearTimeout(t);
  }, [playing, i, last]);

  const f = frames[Math.min(i, last)];
  const replay = () => { setI(0); setPlaying(true); };

  return (
    <div className="jm-stage">
      <Row label={kind === 'string' ? 'string' : 'array'} cells={f.a} indexes />
      <div className="jm-arrow" aria-hidden>▼ <code>{method.sig}</code></div>
      <Row label={f.bLabel || 'result'} cells={f.b || []} />
      <p className="jm-note" aria-live="polite"><b>Step {i + 1}/{frames.length}</b> {f.note}</p>
      <div className="jm-ctrl">
        <button onClick={() => { setPlaying(false); setI(Math.max(0, i - 1)); }} disabled={i === 0} aria-label="Previous step">◀</button>
        {playing
          ? <button onClick={() => setPlaying(false)}>⏸ Pause</button>
          : <button className="primary" onClick={i >= last ? replay : () => setPlaying(true)}>{i >= last ? '↻ Replay' : '▶ Play'}</button>}
        <button onClick={() => { setPlaying(false); setI(Math.min(last, i + 1)); }} disabled={i >= last} aria-label="Next step">▶</button>
        <span className="jm-dots" aria-hidden>{frames.map((_, n) => <i key={n} className={n <= i ? 'on' : ''} />)}</span>
      </div>
    </div>
  );
}

export default function JsMethods() {
  // deep link: /jsmethods/array-map (or the old ?ep=jsmethods&t=string-split)
  const start = (() => {
    try {
      const [k, ...rest] = (getParam('t') || '').split('-');
      const list = GROUPS[k]?.list;
      return list ? { kind: k, id: list.find((m) => m.id === rest.join('-'))?.id || list[0].id } : { kind: 'array', id: ARRAY_METHODS[0].id };
    } catch { return { kind: 'array', id: ARRAY_METHODS[0].id }; }
  })();
  const [kind, setKind] = useState(start.kind);
  const [id, setId] = useState(start.id);
  const g = GROUPS[kind];
  const method = g.list.find((m) => m.id === id) || g.list[0];

  const pick = (k, m) => { setKind(k); setId(m); replaceItem('jsmethods', `${k}-${m}`); };
  const pickKind = (k) => pick(k, GROUPS[k].list[0].id);

  return (
    <section className="section jm">
      <div className="section-head">
        <PageTitle>JavaScript methods, animated</PageTitle>
        <p className="jm-sub">Pick a method, press play, and watch what it does to the data. No magic: just boxes moving.</p>
      </div>

      <div className="jm-tabs" role="tablist">
        {Object.entries(GROUPS).map(([k, v]) => (
          <button key={k} role="tab" aria-selected={kind === k} className={kind === k ? 'on' : ''} onClick={() => pickKind(k)}>{v.icon} {v.label}</button>
        ))}
      </div>
      <p className="jm-intro">{g.intro}</p>

      <div className="jm-chips">
        {g.list.map((m) => (
          <button key={m.id} className={m.id === method.id ? 'on' : ''} onClick={() => pick(kind, m.id)}>{m.name}</button>
        ))}
      </div>

      <motion.article key={`${kind}-${method.id}`} className="jm-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <header>
          <LessonTitle className="jm-sig"><code>{method.sig}</code></LessonTitle>
          <span className={`jm-badge ${method.mutates ? 'warn' : 'safe'}`}>
            {method.mutates ? '⚠ changes the original' : '✓ original stays safe'}
          </span>
        </header>
        <p className="jm-what">{method.what}</p>

        <div className="jm-grid">
          <Stage method={method} kind={kind} />
          <pre className="jm-code">{method.code}</pre>
        </div>

        <div className="jm-legend" aria-hidden>
          <span><i className="active" /> looking at</span>
          <span><i className="keep" /> kept / found</span>
          <span><i className="drop" /> removed / rejected</span>
          <span><i className="new" /> new</span>
        </div>
        <p className="jm-tip"><b>💡 Remember:</b> {method.tip}</p>
      </motion.article>
    </section>
  );
}
