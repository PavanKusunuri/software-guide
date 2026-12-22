import { useEffect, useState } from 'react';

/* inline formatter: **bold**, `code`, *italic* */
export function rich(text) {
  return String(text).split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).map((p, i) => {
    if (p.startsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
  });
}

/* Sidebar index: groups of buttons. groups = [{ id, label, color, items: [{ id, label, mark? }] }] */
export function Index({ groups, current, onPick, label }) {
  return (
    <aside className="pb-index cl-index" aria-label={label}>
      {groups.filter((g) => g.items.length).map((g) => (
        <div key={g.id} style={{ '--cc': g.color }}>
          <small>{g.label}</small>
          {g.items.map((it) => (
            <button key={it.id} className={it.id === current ? 'on' : ''} onClick={() => onPick(it.id)} title={it.title || it.label} aria-current={it.id === current}>
              <b>{it.label}</b>{it.mark && <em title={it.markTitle}>{it.mark}</em>}
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}

/* read / write a query-string key without reloading */
export function readParam(key, valid, fallback) {
  try {
    const v = new URLSearchParams(location.search).get(key);
    return valid(v) ? v : fallback;
  } catch { return fallback; }
}
export function useUrlState(ep, params) {
  useEffect(() => {
    try {
      const u = new URL(location.href);
      u.pathname = '/';
      u.searchParams.set('ep', ep);
      Object.entries(params).forEach(([k, v]) => (v == null ? u.searchParams.delete(k) : u.searchParams.set(k, v)));
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
  }, [ep, JSON.stringify(params)]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useReducedMotion() {
  const [r, setR] = useState(() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } });
  useEffect(() => {
    try {
      const m = matchMedia('(prefers-reduced-motion: reduce)');
      const f = () => setR(m.matches);
      m.addEventListener('change', f);
      return () => m.removeEventListener('change', f);
    } catch { return undefined; }
  }, []);
  return r;
}

export const scrollTop = (id) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
