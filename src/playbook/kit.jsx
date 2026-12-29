/* Lesson parts shared by many sections. Keep this file free of lesson content: every section loads it. */
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './playbook.css';

/* tiny inline formatter: **bold**, `code`, *italic* */
export function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{rich(p.slice(2, -2))}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('*') && p.length > 2) return <em key={i}>{rich(p.slice(1, -1))}</em>;
    return p;
  });
}

const shuffled = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/* Options are shown in random order, so the position of `answer` in the data gives nothing away.
   Optional `notes[i]` says why wrong option i is wrong. Give the component a `key` per question. */
export function Quiz({ lesson, onPass, passed }) {
  const [tried, setTried] = useState([]);
  const q = lesson.quiz;
  const [order] = useState(() => shuffled(q.options.length));
  const solved = tried.includes(q.answer);
  const last = tried[tried.length - 1];
  const choose = (i) => {
    if (solved || tried.includes(i)) return;
    setTried((t) => [...t, i]);
    if (i === q.answer) onPass(lesson.id);
  };
  return (
    <div className="pbl-quiz">
      <p className="pbl-q">{rich(q.q)}</p>
      <div className="pbl-opts">
        {order.map((i, pos) => {
          const state = tried.includes(i) ? (i === q.answer ? 'right' : 'wrong') : '';
          return <button key={i} className={`pbl-opt ${state}`} onClick={() => choose(i)} disabled={solved && i !== q.answer}><span>{'ABCD'[pos]}</span><i className="pbl-opt-t">{rich(q.options[i])}{q.notes?.[i] && (solved || tried.includes(i)) && <small>{rich(q.notes[i])}</small>}</i></button>;
        })}
      </div>
      <AnimatePresence mode="wait">
        {last != null && (
          <motion.p key={tried.length} className={`pbl-why ${solved ? 'ok' : 'bad'}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            {solved ? <>✅ <b>Correct.</b> {rich(q.why)}</> : '❌ Not quite — have another go.'}
          </motion.p>
        )}
      </AnimatePresence>
      {passed && last == null && <p className="pbl-why ok">✅ You answered this one before — feel free to try again.</p>}
    </div>
  );
}

export function Code({ code }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code.src); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ }
  };
  return (
    <div className="pbl-code">
      <div className="pbl-code-head"><span>{code.title}</span><em>{code.lang}</em><button onClick={copy}>{copied ? '✓ copied' : 'Copy'}</button></div>
      <pre><code>{code.src}</code></pre>
    </div>
  );
}
