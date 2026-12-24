import { useMemo, useState } from 'react';
import { getBank, shuffle, SECTIONS } from './bank.js';
import { recordAnswer } from './store.js';
import { useNav } from '../nav/NavContext.jsx';
import { rich } from '../learn/parts.jsx';

function Run({ qs, onDone }) {
  const nav = useNav();
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [log, setLog] = useState([]);
  const q = qs[i];
  const order = useMemo(() => shuffle(q.options.map((o, idx) => idx)), [q]);
  const choose = (idx) => {
    if (pick !== null) return;
    setPick(idx);
    const ok = idx === q.answer;
    recordAnswer(q.ep, q.id, ok);
    setLog((l) => [...l, { q, ok }]);
  };
  const next = () => { if (i + 1 >= qs.length) onDone(log); else { setI(i + 1); setPick(null); } };
  return (
    <div className="px-card">
      <div className="px-top"><span>Question {i + 1} of {qs.length}</span><span className="ln-chip">{SECTIONS[q.ep].icon} {q.title}</span></div>
      <h3 className="px-q">{rich(q.q)}</h3>
      <div className="px-opts">
        {order.map((idx) => (
          <button key={idx} disabled={pick !== null} onClick={() => choose(idx)}
            className={pick === null ? '' : idx === q.answer ? 'good' : idx === pick ? 'bad' : 'dim'}>{rich(q.options[idx])}</button>
        ))}
      </div>
      {pick !== null && (
        <div className={`px-why ${pick === q.answer ? 'ok' : 'no'}`} aria-live="polite">
          <b>{pick === q.answer ? '✅ Correct' : '❌ Not quite'}</b> {pick !== q.answer && q.notes?.[pick] && <>{rich(q.notes[pick])} <b>The answer:</b> </>}{rich(q.why)}
          <div className="px-actions">
            <button className="btn" onClick={() => nav.go(q.ep, q.id)}>Review the lesson</button>
            <button className="btn primary" onClick={next}>{i + 1 >= qs.length ? 'Finish' : 'Next →'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Drill() {
  const nav = useNav();
  const bank = getBank();
  const [sec, setSec] = useState('all');
  const [n, setN] = useState(10);
  const [qs, setQs] = useState(null);
  const [res, setRes] = useState(null);
  const counts = useMemo(() => bank.mcq.reduce((a, m) => ({ ...a, [m.ep]: (a[m.ep] || 0) + 1 }), {}), [bank]);
  const start = () => { const pool = bank.mcq.filter((m) => sec === 'all' || m.ep === sec); setRes(null); setQs(shuffle(pool).slice(0, n)); };

  if (qs && !res) return <Run qs={qs} onDone={(log) => setRes(log)} />;
  if (res) {
    const right = res.filter((r) => r.ok).length;
    const wrong = res.filter((r) => !r.ok);
    return (
      <div className="px-card">
        <h3>{right} / {res.length} correct</h3>
        <p className="ln-note">{right === res.length ? 'Perfect. Try a bigger set or another section.' : 'Review the lessons you missed, then drill again.'}</p>
        {wrong.length > 0 && <ul className="px-missed">{wrong.map(({ q }) => <li key={q.key}><button className="link" onClick={() => nav.go(q.ep, q.id)}>{SECTIONS[q.ep].icon} {q.title}</button></li>)}</ul>}
        <div className="px-actions"><button className="btn primary" onClick={start}>Drill again</button><button className="btn" onClick={() => { setQs(null); setRes(null); }}>Change settings</button></div>
      </div>
    );
  }
  return (
    <div className="px-card">
      <h3>Question drill</h3>
      <p className="ln-note">{bank.mcq.length} multiple-choice questions drawn from every lesson. Each answer updates your readiness score.</p>
      <label className="ln-field"><b>Section</b>
        <select value={sec} onChange={(e) => setSec(e.target.value)}>
          <option value="all">All sections ({bank.mcq.length})</option>
          {Object.entries(SECTIONS).filter(([k]) => counts[k]).map(([k, s]) => <option key={k} value={k}>{s.icon} {s.label} ({counts[k]})</option>)}
        </select></label>
      <div className="ln-pills" role="radiogroup" aria-label="Number of questions">{[5, 10, 20, 40].map((c) => <button key={c} className={n === c ? 'on' : ''} onClick={() => setN(c)}>{c} questions</button>)}</div>
      <button className="btn primary" onClick={start}>Start drill</button>
    </div>
  );
}
