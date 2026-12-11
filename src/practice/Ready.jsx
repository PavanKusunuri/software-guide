import { useMemo } from 'react';
import { getBank, SECTIONS } from './bank.js';
import { load } from './store.js';
import { useNav } from '../nav/NavContext.jsx';

const doneOf = (ep) => { try { return JSON.parse(localStorage.getItem(`scalelab.${ep}.done`) || '[]'); } catch { return []; } };
const NO_PROGRESS = new Set(['jsprep']); // sections without per-lesson completion tracking

export default function Ready() {
  const nav = useNav();
  const bank = getBank();
  const data = useMemo(() => {
    const s = load();
    const rows = Object.entries(SECTIONS).map(([ep, meta]) => {
      const ids = bank.byEp[ep] || [];
      const done = NO_PROGRESS.has(ep) ? null : doneOf(ep).filter((d) => ids.includes(d)).length;
      const st = s.stats[ep];
      const acc = st && st.seen >= 3 ? st.correct / st.seen : null;
      const comp = done === null ? null : done / Math.max(1, ids.length);
      const score = Math.round(100 * (comp === null ? (acc ?? 0) : 0.5 * comp + 0.5 * (acc ?? 0)));
      const next = ids.find((id) => !doneOf(ep).includes(id)) || ids[0];
      return { ep, meta, total: ids.length, done, acc, comp, score, next, seen: st?.seen || 0 };
    });
    const weight = rows.reduce((a, r) => a + r.total, 0);
    const overall = Math.round(rows.reduce((a, r) => a + r.score * r.total, 0) / weight);
    const weakLessons = Object.entries(s.stats).filter(([k, v]) => k.includes(':') && v.seen >= 1 && v.correct / v.seen < 0.6).map(([k]) => k).slice(0, 6);
    const mocks = s.mocks.slice(-5);
    return { rows, overall, weakLessons, mocks, answered: Object.entries(s.stats).filter(([k]) => !k.includes(':')).reduce((a, [, v]) => a + v.seen, 0) };
  }, [bank]);
  const study = [...data.rows].filter((r) => r.total).sort((a, b) => a.score - b.score).slice(0, 3);

  return (
    <div className="px-card">
      <h3>Readiness</h3>
      <p className="px-big">{data.overall}%</p>
      <p className="ln-note">Half lesson completion, half drill accuracy, weighted by section size. {data.answered === 0 ? 'Answer some drill questions to unlock accuracy.' : `${data.answered} drill answers so far.`} Stored in this browser only.</p>
      <div className="px-ready">
        {data.rows.map((r) => (
          <div key={r.ep} className="px-row">
            <span>{r.meta.icon} {r.meta.label}</span>
            <div className="px-bar"><i style={{ width: `${r.score}%` }} /></div>
            <b>{r.score}%</b>
            <small>{r.done === null ? 'no completion tracking' : `${r.done}/${r.total} lessons`}{r.acc !== null ? ` · ${Math.round(r.acc * 100)}% accuracy` : ''}</small>
          </div>
        ))}
      </div>
      <h4>Study next</h4>
      <ul className="px-missed">{study.map((r) => <li key={r.ep}><button className="link" onClick={() => nav.go(r.ep, r.next)}>{r.meta.icon} {r.meta.label}: {bank.titles[`${r.ep}:${r.next}`]}</button> <small>({r.score}% ready)</small></li>)}</ul>
      {data.weakLessons.length > 0 && (<><h4>Weak spots from your drills</h4><ul className="px-missed">{data.weakLessons.map((k) => { const [ep, id] = k.split(':'); return <li key={k}><button className="link" onClick={() => nav.go(ep, id)}>{bank.titles[k] || id}</button></li>; })}</ul></>)}
      {data.mocks.length > 0 && <p className="ln-note">Recent mock scores: {data.mocks.map((m) => `${m.title} ${m.score}%`).join(' · ')}</p>}
    </div>
  );
}
