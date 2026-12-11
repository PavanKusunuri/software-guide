import { useMemo, useState } from 'react';
import { getBank, shuffle, SECTIONS } from './bank.js';
import { load, gradeCard, isDue, GAPS } from './store.js';
import { useNav } from '../nav/NavContext.jsx';
import { rich } from '../learn/parts.jsx';

export default function Cards() {
  const nav = useNav();
  const bank = getBank();
  const [sec, setSec] = useState('all');
  const [kind, setKind] = useState('all');
  const [tick, setTick] = useState(0);
  const [show, setShow] = useState(false);
  const [queue, setQueue] = useState(null);
  const state = useMemo(() => load(), [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const pool = useMemo(() => bank.cards.filter((c) => (sec === 'all' || c.ep === sec) && (kind === 'all' || c.kind === kind)), [bank, sec, kind]);
  const due = useMemo(() => pool.filter((c) => isDue(state, c.key)), [pool, state]);
  const mastered = pool.filter((c) => (state.cards[c.key]?.box || 0) >= GAPS.length - 1).length;
  const start = () => { setQueue(shuffle(due).slice(0, 20)); setShow(false); };
  const card = queue?.[0];
  const grade = (knew) => { gradeCard(card.key, knew); setQueue((q) => q.slice(1)); setShow(false); setTick((t) => t + 1); };

  if (queue && card) {
    return (
      <div className="px-card px-flash">
        <div className="px-top"><span>{queue.length} left this round</span><span className="ln-chip">{SECTIONS[card.ep].icon} {card.title} · {card.kind}</span></div>
        <h3 className="px-q">{rich(card.front)}</h3>
        {show ? <div className="px-why ok">{rich(card.back)}
          <div className="px-actions"><button className="btn" onClick={() => grade(false)}>✗ Missed it (see again soon)</button><button className="btn primary" onClick={() => grade(true)}>✓ Knew it</button></div>
          <button className="link" onClick={() => nav.go(card.ep, card.id)}>Open the lesson</button></div>
          : <button className="btn primary" onClick={() => setShow(true)}>Show answer</button>}
        <p className="ln-note">Say your answer aloud first. Honest grading is what makes spaced repetition work.</p>
      </div>
    );
  }
  return (
    <div className="px-card">
      <h3>Flashcards with spaced repetition</h3>
      <p className="ln-note">{bank.cards.length} cards built from lesson vocabulary and interview questions. Cards you know come back after 1, 3, 7 and 21 days; missed cards return soon.</p>
      {queue && !card && <p className="px-why ok"><b>Round complete.</b> Come back tomorrow for the cards that are due.</p>}
      <div className="px-grid2">
        <label className="ln-field"><b>Section</b><select value={sec} onChange={(e) => setSec(e.target.value)}><option value="all">All sections</option>{Object.entries(SECTIONS).map(([k, s]) => <option key={k} value={k}>{s.icon} {s.label}</option>)}</select></label>
        <label className="ln-field"><b>Type</b><select value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">Terms and questions</option><option value="Term">Vocabulary</option><option value="Interview question">Interview questions</option></select></label>
      </div>
      <div className="px-stats"><div><b>{pool.length}</b><span>cards in deck</span></div><div><b>{due.length}</b><span>due now</span></div><div><b>{mastered}</b><span>mastered</span></div></div>
      <button className="btn primary" disabled={!due.length} onClick={start}>{due.length ? `Review ${Math.min(20, due.length)} cards` : 'Nothing due. Nice work.'}</button>
    </div>
  );
}
