import { useState } from 'react';

/* tiny inline formatter: **bold**, `code`, *italic* */
export function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{rich(p.slice(2, -2))}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('*') && p.length > 2) return <em key={i}>{rich(p.slice(1, -1))}</em>;
    return p;
  });
}

export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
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

/* One attempt per question, options shuffled, every option explained. Passing needs all correct. */
const deal = (quiz) => quiz.map((q) => ({ ...q, options: shuffle(q.options.map(([text, why], i) => ({ text, why, ok: i === 0 }))) }));
export function Quiz({ lesson, passed, onPass }) {
  const [qs, setQs] = useState(() => deal(lesson.quiz));
  const [picked, setPicked] = useState({});
  const answered = Object.keys(picked).length;
  const right = qs.filter((q, i) => q.options[picked[i]]?.ok).length;
  const choose = (qi, oi) => {
    if (picked[qi] != null) return;
    const next = { ...picked, [qi]: oi };
    setPicked(next);
    if (qs.every((q, i) => q.options[next[i]]?.ok)) onPass(lesson.id);
  };
  return (
    <div className="pbl-quiz">
      {qs.map((q, qi) => {
        const done = picked[qi] != null;
        return (
          <div key={q.q} className="pbl-qi">
            <p className="pbl-q">{qs.length > 1 && `${qi + 1}. `}{rich(q.q)}</p>
            <div className="pbl-opts">
              {q.options.map((o, oi) => (
                <button key={o.text} className={`pbl-opt ${done ? (o.ok ? 'right' : picked[qi] === oi ? 'wrong' : 'seen') : ''}`} aria-disabled={done} onClick={() => choose(qi, oi)}>
                  <span>{done ? (o.ok ? '✓' : '✕') : 'ABCD'[oi]}</span><i className="pbl-opt-t">{rich(o.text)}{done && <small>{rich(o.why)}</small>}</i>
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <div className="pb-row spread" aria-live="polite">
        <p className="pbl-why ok">{answered === qs.length ? (right === qs.length ? '✅ Correct. Marked as done.' : `${right} of ${qs.length} correct. Read why, then try again.`) : passed ? '✅ You passed this before.' : ''}</p>
        {answered === qs.length && <button className="pb-btn" onClick={() => { setQs(deal(lesson.quiz)); setPicked({}); }}>Try again</button>}
      </div>
    </div>
  );
}
