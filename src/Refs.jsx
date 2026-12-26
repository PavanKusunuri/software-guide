import { useEffect, useState } from 'react';
import './refs.css';

/* The titles of all sections are loaded only when links are shown */
let loaded = null;
function useRefs() {
  const [m, setM] = useState(loaded);
  useEffect(() => { let on = true; if (!loaded) import('./refs.js').then((x) => { loaded = x; if (on) setM(x); }); return () => { on = false; }; }, []);
  return m;
}

export function Refs({ list }) {
  const m = useRefs();
  if (!m) return <div className="rf" style={{ minHeight: 34 }} />;
  return (
    <div className="rf">
      {list.map((r) => m.resolve(r)).filter(Boolean).map((r) => <button key={r.ref} onClick={() => m.openRef(r.params)}><small>{r.what}</small>{r.icon} {r.label}</button>)}
    </div>
  );
}

export function UsedIn({ of }) {
  const m = useRefs(); const list = m ? m.usedIn(of) : [];
  if (!list.length) return null;
  return (
    <section className="pbl-sec">
      <h3><span>🎯</span> Practise it</h3>
      <Refs list={list} />
    </section>
  );
}
