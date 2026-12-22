import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from './ui.jsx';

const txt = (it) => (Array.isArray(it) ? `${it[0]}\u0001${it[1]}` : String(it));
const COLLECTION = new Set(['arr', 'tuple', 'str', 'map', 'set']);
const EMPTY = { arr: '[ ]', tuple: '( )', str: '""', map: '{ }', set: 'set()' };

/* Match items between the "before" and "after" states so kept items glide, new ones pop in, removed ones fade. */
function plan(pre, post) {
  const used = new Set();
  const postKeys = []; const moved = new Set(); const fresh = new Set();
  post.forEach((it, j) => {
    const t = txt(it);
    let m = -1;
    for (let i = 0; i < pre.length; i++) if (!used.has(i) && txt(pre[i]) === t) { m = i; break; }
    if (m >= 0) { used.add(m); postKeys.push(`k${m}`); if (m !== j) moved.add(`k${m}`); } else { postKeys.push(`n${j}`); fresh.add(`n${j}`); }
  });
  const preKeys = pre.map((_, i) => `k${i}`);
  const gone = new Set(pre.map((_, i) => i).filter((i) => !used.has(i)).map((i) => `k${i}`));
  return { preKeys, postKeys, moved, fresh, gone };
}

function Strip({ kind, items, keys, marks, more, tone }) {
  const pair = kind === 'map';
  const idx = kind === 'arr' || kind === 'tuple' || kind === 'str';
  return (
    <div className={`cl-strip k-${kind} ${tone || ''}`}>
      {(kind === 'tuple') && <span className="cl-brace" title="tuple: cannot be changed">(</span>}
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((it, i) => (
          <motion.div
            layout key={keys[i]} className={`cl-box ${marks[keys[i]] || ''} ${pair ? 'pair' : ''}`}
            initial={{ opacity: 0, scale: 0.4, y: -12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.4, y: 12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          >
            {pair ? <><b>{it[0]}</b><span>{it[1]}</span></> : <span>{it}</span>}
            {idx && <i>{i}</i>}
          </motion.div>
        ))}
      </AnimatePresence>
      {more && <span className="cl-more">…</span>}
      {!items.length && <span className="cl-none">{EMPTY[kind]} empty</span>}
      {(kind === 'tuple') && <span className="cl-brace">)</span>}
    </div>
  );
}

function Result({ res, show }) {
  if (!show) return <div className="cl-wait">…</div>;
  if (COLLECTION.has(res.k)) {
    const keys = res.items.map((_, i) => `r${i}`);
    return <Strip kind={res.k} items={res.items} keys={keys} marks={{}} more={res.more} tone="result" />;
  }
  return (
    <motion.div className="cl-pill" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 26 }}>
      {res.text}
    </motion.div>
  );
}

const KIND_WORD = { arr: 'list', tuple: 'tuple', str: 'string', map: 'mapping', set: 'set' };

export default function Viz({ viz, call, recv, mut, lang, resetKey }) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const { pre, post, res } = viz;

  useEffect(() => { setStep(0); setPlaying(!reduced); }, [resetKey, reduced]);
  useEffect(() => {
    if (!playing) return undefined;
    const t = setTimeout(() => setStep((s) => (s >= 2 ? 0 : s + 1)), step === 2 ? 3000 : step === 0 ? 1500 : 1700);
    return () => clearTimeout(t);
  }, [playing, step]);

  const p = useMemo(() => (pre && post ? plan(pre.items || [], post.items || []) : null), [pre, post]);
  const collection = pre && COLLECTION.has(pre.k);
  const showPre = step < 2;
  const cur = showPre ? pre : post;
  const nothingMoved = p && !p.gone.size && !p.fresh.size && !p.moved.size;

  const marks = {};
  if (p && collection) {
    if (step === 1) {
      if (nothingMoved) p.preKeys.forEach((k) => { marks[k] = 'look'; });
      p.gone.forEach((k) => { marks[k] = 'gone'; });
    }
    if (step === 2) { p.fresh.forEach((k) => { marks[k] = 'fresh'; }); p.moved.forEach((k) => { marks[k] = 'moved'; }); }
  }

  const words = pre ? KIND_WORD[pre.k] : null;
  const caption = [
    pre ? (collection ? `We start with ${recv}: a ${words} of ${pre.items.length} ${pre.k === 'str' ? 'character' : 'item'}${pre.items.length === 1 ? '' : 's'}.` : `We start with ${recv} = ${pre.text}.`) : 'No starting value needed: this builds a result from what you give it.',
    `Now we run ${call}`,
    res ? `It returned ${res.text.length > 60 ? 'a value' : res.text}. ${pre ? (mut ? `${recv} was changed.` : `${recv} is unchanged.`) : ''}` : (pre ? (mut ? `${recv} has been changed.` : `${recv} is unchanged.`) : ''),
  ][step];

  return (
    <div className="cl-viz" aria-label="Animated before and after picture">
      <div className="cl-vizhead">
        <span className={`cl-badge ${mut ? 'warn' : 'ok'}`}>{mut ? '⚠ changes the original' : '✓ original stays the same'}</span>
        <span className="cl-step">Step {step + 1}/3</span>
      </div>

      {pre && (
        <div className="cl-lane">
          <label>{recv}</label>
          {collection ? (
            <Strip kind={cur.k} items={cur.items} keys={showPre ? p.preKeys : p.postKeys} marks={marks} more={cur.more} />
          ) : (
            <motion.div key={cur.text} className="cl-pill dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{cur.text}</motion.div>
          )}
        </div>
      )}

      {res && (
        <div className="cl-lane">
          <label>result</label>
          <Result res={res} show={step === 2} />
        </div>
      )}

      <div className="cl-call"><code>{call}</code></div>
      <p className="cl-caption" aria-live="polite">{caption}</p>

      <div className="cl-ctl">
        <button onClick={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); }} aria-label="Previous step" disabled={step === 0}>◀</button>
        <button onClick={() => setPlaying((v) => !v)} className="play" aria-label={playing ? 'Pause' : 'Play'}>{playing ? '⏸ Pause' : '▶ Play'}</button>
        <button onClick={() => { setPlaying(false); setStep((s) => Math.min(2, s + 1)); }} aria-label="Next step" disabled={step === 2}>▶</button>
        <button onClick={() => { setStep(0); setPlaying(true); }} aria-label="Replay">↻</button>
        <span className="cl-legend">
          <i className="look" /> looking at <i className="gone" /> removed <i className="fresh" /> new <i className="moved" /> moved
        </span>
      </div>
    </div>
  );
}
