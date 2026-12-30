import { useMemo, useState } from 'react';
import { getBank, SECTIONS as BANK_SECTIONS } from '../practice/bank.js';
import './site.css';
import { PageTitle } from '../components/Heading.jsx';

export default function CheatSheet() {
  const bank = getBank();
  const [ep, setEp] = useState('playbook');
  const [kind, setKind] = useState('Term');
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = bank.cards.filter((c) => c.ep === ep && c.kind === kind && (!needle || `${c.front} ${c.back}`.toLowerCase().includes(needle)));
    const m = new Map();
    for (const c of rows) { if (!m.has(c.title)) m.set(c.title, []); m.get(c.title).push(c); }
    return [...m.entries()];
  }, [bank, ep, kind, q]);
  const total = groups.reduce((a, [, v]) => a + v.length, 0);
  const strip = (t) => t.replace(/^What is "(.*)"\?$/, '$1');

  return (
    <div className="st" style={{ maxWidth: 1040 }}>
      <PageTitle>🖨️ Cheat sheets</PageTitle>
      <p className="no-print">Every key term and likely interview question, grouped by lesson. Pick a section and press <b>Print / save as PDF</b> for a revision sheet.</p>
      <div className="st-row no-print">
        <select className="st-input" value={ep} onChange={(e) => setEp(e.target.value)} aria-label="Section">
          {Object.entries(BANK_SECTIONS).map(([id, s]) => <option key={id} value={id}>{s.name || s.label || id}</option>)}
        </select>
        <select className="st-input" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type">
          <option value="Term">Key terms</option><option value="Interview question">Interview questions with hints</option>
        </select>
        <input className="st-input" placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter" />
        <button className="st-btn pri" onClick={() => window.print()}>Print / save as PDF</button>
      </div>
      <p className="st-note">{total} item{total === 1 ? '' : 's'} · {BANK_SECTIONS[ep]?.name || ep}</p>
      <div className="cs-cols">
        {groups.map(([title, cs]) => (
          <div className="cs-group" key={title}>
            <h3>{title}</h3>
            {cs.map((c) => <div className="cs-item" key={c.key}><b>{kind === 'Term' ? strip(c.front) : c.front}</b><span>{c.back}</span></div>)}
          </div>
        ))}
        {groups.length === 0 && <p>No items match.</p>}
      </div>
    </div>
  );
}
