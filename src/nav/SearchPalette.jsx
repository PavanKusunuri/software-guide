import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { SECTIONS, GROUPS, groupOf } from './routes.js';
import { track } from '../analytics.js';
import { COUNT_LABEL } from 'virtual:site-summary';
import { search, byKey } from './searchIndex.js';
import { useNav } from './NavContext.jsx';

const POPULAR = ['playbook:load-balancer', 'playbook:redis-cache', 'playbook:transactions', 'patterns:strategy', 'security:sql-injection', 'node:callstack', 'aws:lambda', 'arch:microservices'];
/* Result filters: the menu groups, apart from "More". */
const FILTERS = [['all', 'All'], ...GROUPS.filter((g) => g.id !== 'more').map((g) => [g.id, g.label])];
const SECTION_ROWS = GROUPS.flatMap((g) => g.columns.flatMap((c) => c.items)).filter((id) => !['netflix', 'whatsapp', 'phonepe', 'booking', 'uber', 'youtube', 'instagram', 'hotstar', 'amazon', 'spotify', 'discord', 'dropbox', 'chatgpt', 'swiggy', 'zerodha', 'dream11', 'aadhaar', 'urlshort', 'incidents', 'defense'].includes(id))
  .map((id) => ({ key: `section:${id}`, ep: id, item: null, title: SECTIONS[id].name, sub: SECTIONS[id].blurb, icon: SECTIONS[id].icon, badge: COUNT_LABEL[id] || 'Section' }));

export default function SearchPalette({ open, onClose }) {
  const { go } = useNav();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [filter, setFilter] = useState('all');
  const input = useRef(null);
  const list = useRef(null);

  const groups = useMemo(() => {
    const inFilter = (r) => filter === 'all' || groupOf(r.ep)?.id === filter;
    /* Filter before cutting the list short, or a narrow filter would look empty. */
    if (q.trim()) return [{ label: 'Results', rows: search(q, Infinity).filter(inFilter).slice(0, 40) }];
    return [{ label: 'Jump to a section', rows: SECTION_ROWS.filter(inFilter) }, { label: 'Popular topics', rows: POPULAR.map((k) => byKey[k]).filter(Boolean).filter(inFilter) }];
  }, [q, filter]);
  const flat = groups.flatMap((g) => g.rows);

  useEffect(() => { if (open) { setQ(''); setSel(0); setFilter('all'); setTimeout(() => input.current?.focus(), 30); } }, [open]);
  useEffect(() => { setSel(0); }, [q, filter]);
  /* One event per visit, without the words typed. */
  useEffect(() => { if (q.trim().length > 1) track('search_used', undefined, { once: true }); }, [q]);
  useEffect(() => { list.current?.querySelector('[data-sel="true"]')?.scrollIntoView({ block: 'nearest' }); }, [sel, q]);
  useEffect(() => {
    if (!open) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  const choose = (r) => { if (!r) return; onClose(); go(r.ep, r.item); };
  const onKey = (e) => {
    if (e.key === 'Enter' && e.target.closest('.sp-filters')) return; /* let the filter button act */
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, flat.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(flat[sel]); }
  };

  let idx = -1;
  return (
    <div className="sp-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div className="sp" role="dialog" aria-modal="true" aria-label="Search topics" initial={{ opacity: 0, y: -12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.15 }} onKeyDown={onKey}>
        <div className="sp-input">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input ref={input} autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search lessons, patterns, AWS services, attacks…" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="sp-list" aria-activedescendant={flat[sel] ? `sp-${sel}` : undefined} autoComplete="off" spellCheck="false" />
          <button onClick={onClose} aria-label="Close search"><kbd>esc</kbd></button>
        </div>
        <div className="sp-filters" role="group" aria-label="Filter results">
          {FILTERS.map(([id, name]) => <button key={id} type="button" aria-pressed={filter === id} className={filter === id ? 'on' : ''} onClick={() => { setFilter(id); input.current?.focus(); }}>{name}</button>)}
        </div>
        <div className="sp-list" id="sp-list" role="listbox" ref={list}>
          {q.trim() && !flat.length && <p className="sp-empty">No topics match “{q}”{filter !== 'all' && ' with this filter'}. Try a broader word like <b>cache</b>, <b>lock</b> or <b>jwt</b>{filter !== 'all' && <>, or choose <b>All</b></>}.</p>}
          {groups.map((g) => g.rows.length > 0 && (
            <div key={g.label}>
              <h5>{g.label}{q.trim() ? ` · ${g.rows.length}` : ''}</h5>
              {g.rows.map((r) => {
                idx += 1; const i = idx;
                return (
                  <button key={r.key} id={`sp-${i}`} role="option" aria-selected={sel === i} data-sel={sel === i} className={`sp-row ${sel === i ? 'on' : ''}`} onMouseMove={() => setSel(i)} onClick={() => choose(r)}>
                    <span className="sp-ico" aria-hidden="true">{r.icon}</span>
                    <span className="sp-txt"><b>{r.title}</b><small>{r.sub}</small></span>
                    <em>{r.badge}</em>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="sp-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>
      </motion.div>
    </div>
  );
}
