import { useEffect, useRef, useState } from 'react';
import { TERMS, findTerms } from './glossary.js';
import { TOC_BY_ID } from './toc.js';
import { useNav } from '../nav/NavContext.jsx';
import './basics.css';

// Words in controls, code and headings are left alone, so tapping them still does what it did.
const SKIP = 'button, a, pre, code, nav, h1, h2, svg, input, select, textarea, label, .hero, .footer, .sp-back, .theme-toggle, .no-gloss';
const canHighlight = () => typeof CSS !== 'undefined' && !!CSS.highlights && typeof Highlight !== 'undefined';

/* Drawing underlines is costly while diagrams animate, so only draw the ones near the screen. */
function paint(ranges) {
  if (!canHighlight()) return;
  const near = ranges.filter(({ range }) => {
    const box = range.getBoundingClientRect();
    return box.bottom > -200 && box.top < window.innerHeight + 200;
  });
  CSS.highlights.set('gloss', new Highlight(...near.map((r) => r.range)));
}

/** Underline jargon without touching React's DOM, using the CSS Custom Highlight API. */
function scan(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const ranges = [];
  const found = new Set();
  const seen = new Map(); // one underline per word per section, so pages stay readable
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || node.nodeValue.length < 2 || parent.closest(SKIP)) continue;
    const block = parent.closest('aside, section, article, .panel') || root;
    for (const hit of findTerms(node.nodeValue)) {
      found.add(hit.i);
      if (!seen.has(block)) seen.set(block, new Set());
      if (seen.get(block).has(hit.i)) continue;
      seen.get(block).add(hit.i);
      const range = new Range();
      range.setStart(node, hit.start);
      range.setEnd(node, hit.end);
      ranges.push({ range, i: hit.i });
    }
  }
  paint(ranges);
  return { ranges, found: [...found] };
}

const hasTerm = (text) => !!text && findTerms(text).length > 0;

/* Simulators tick numbers constantly. Only rescan when a change adds or removes a glossary word. */
function matters(m) {
  const el = m.target.nodeType === 3 ? m.target.parentElement : m.target;
  if (!el || el.closest(SKIP)) return false;
  if (m.type === 'characterData') return hasTerm(m.target.nodeValue) || hasTerm(m.oldValue);
  return [...m.addedNodes, ...m.removedNodes].some((n) => hasTerm(n.textContent));
}

const hitAt = (ranges, target, x, y) => ranges.find(({ range }) => target.contains(range.startContainer)
  && [...range.getClientRects()].some((r) => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 3 && y <= r.bottom + 3));

function Learn({ term, onGo }) {
  const { go } = useNav();
  const lesson = TOC_BY_ID[term.basics];
  if (!lesson) return null;
  const open = () => { onGo(); go('basics', lesson.id); try { history.replaceState({ fromTopic: true }, ''); } catch { /* ignore */ } };
  return <button className="gl-learn" onClick={open}>Learn more: {lesson.short} →</button>;
}

/* `button={false}` leaves tapping a dotted word working but drops the floating Words button and its panel. */
export default function GlossaryLayer({ button = true }) {
  const ranges = useRef([]);
  const [found, setFound] = useState([]);
  const [pop, setPop] = useState(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => { if (!button) setOpen(false); }, [button]);

  useEffect(() => {
    const root = document.getElementById('root');
    let timer = null;
    const run = () => {
      timer = null;
      const r = scan(root);
      ranges.current = r.ranges;
      setFound((old) => (old.join() === r.found.join() ? old : r.found));
    };
    const schedule = (records) => {
      if (!timer && (!records || records.some(matters))) timer = setTimeout(run, 300);
    };
    const watch = new MutationObserver(schedule);
    watch.observe(root, { childList: true, subtree: true, characterData: true, characterDataOldValue: true });
    schedule();
    return () => { watch.disconnect(); clearTimeout(timer); CSS.highlights?.delete('gloss'); };
  }, []);

  useEffect(() => {
    let startY = 0;
    const click = (e) => {
      if (e.target.closest('.gl-pop')) return;
      if (e.target.closest(SKIP) || window.getSelection()?.toString()) { setPop(null); return; }
      const hit = hitAt(ranges.current, e.target, e.clientX, e.clientY);
      startY = window.scrollY;
      setPop(hit ? { i: hit.i, x: e.clientX, y: e.clientY } : null);
    };
    const move = (e) => {
      const over = e.pointerType === 'mouse' && !e.target.closest(SKIP) && hitAt(ranges.current, e.target, e.clientX, e.clientY);
      document.body.classList.toggle('gl-hover', !!over);
    };
    let repaint = null;
    const scroll = () => {
      if (Math.abs(window.scrollY - startY) > 40) setPop(null);
      if (!repaint) repaint = setTimeout(() => { repaint = null; paint(ranges.current); }, 100);
    };
    const key = (e) => { if (e.key === 'Escape') { setPop(null); setOpen(false); } };
    document.addEventListener('click', click);
    document.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('click', click);
      document.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
      clearTimeout(repaint);
      document.removeEventListener('keydown', key);
    };
  }, []);

  const needle = q.trim().toLowerCase();
  const list = needle
    ? TERMS.filter((t) => t.forms.some((f) => f.toLowerCase().includes(needle)) || t.def.toLowerCase().includes(needle))
    : found.map((i) => TERMS[i]);
  const term = pop && TERMS[pop.i];
  const width = Math.min(320, window.innerWidth - 24);

  return (
    <div className="no-gloss">
      {term && (
        <div className="gl-pop" role="dialog" aria-label={`Meaning of ${term.name}`}
          style={{ width, left: Math.max(12, Math.min(pop.x - width / 2, window.innerWidth - width - 12)), ...(pop.y > window.innerHeight / 2 ? { bottom: window.innerHeight - pop.y + 18 } : { top: pop.y + 18 }) }}>
          <b>{term.name}</b>
          <button className="gl-x" onClick={() => setPop(null)} aria-label="Close">×</button>
          <p>{term.def}</p>
          <Learn term={term} onGo={() => setPop(null)} />
        </div>
      )}
      {button && <button className="gl-fab" onClick={() => { setOpen(!open); setPop(null); }} aria-expanded={open}>📖 Words{found.length > 0 && <span>{found.length}</span>}</button>}
      {button && open && (
        <div className="gl-panel" role="dialog" aria-label="Word meanings">
          <header>
            <b>{needle ? 'All matching words' : 'Words on this page'}</b>
            <button className="gl-x" onClick={() => setOpen(false)} aria-label="Close">×</button>
          </header>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Look up any word…" aria-label="Search the glossary" />
          <dl>
            {list.map((t) => (
              <div key={t.name}>
                <dt>{t.name}</dt>
                <dd>{t.def}<Learn term={t} onGo={() => setOpen(false)} /></dd>
              </div>
            ))}
          </dl>
          {!list.length && <p className="gl-none">No matching word.</p>}
        </div>
      )}
    </div>
  );
}
