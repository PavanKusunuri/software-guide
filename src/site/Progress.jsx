import { useMemo, useState } from 'react';
import './site.css';
import { PageTitle } from '../components/Heading.jsx';
import PageList from '../components/PageList.jsx';
import { SECTIONS } from '../nav/routes.js';
import { toggleBookmark, clearRecent, doneCounts } from '../nav/store.js';
import { usePageLabels, useSaved } from '../nav/useStore.js';
import { COUNTS } from 'virtual:site-summary';
import { doneRows } from './doneRows.js';

const PREFIX = 'scalelab.';
const MAX = 1_500_000;

const readAll = () => {
  const out = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PREFIX)) out[k] = localStorage.getItem(k); } } catch { /* ignore */ }
  return out;
};
const toCode = (data) => {
  const json = JSON.stringify({ v: 1, t: new Date().toISOString(), data });
  const bytes = new TextEncoder().encode(json);
  let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return `SL1.${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
};
const fromCode = (code) => {
  const c = code.trim();
  if (!c.startsWith('SL1.')) throw new Error('That is not a ScaleLab sync code (it should start with SL1.).');
  const b64 = c.slice(4).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const json = new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
  const obj = JSON.parse(json);
  if (!obj || obj.v !== 1 || typeof obj.data !== 'object') throw new Error('Unsupported or damaged sync code.');
  return obj;
};
const union = (a, b) => { try { const x = JSON.parse(a), y = JSON.parse(b); if (Array.isArray(x) && Array.isArray(y)) return JSON.stringify([...new Set([...x, ...y])]); } catch { /* fall through */ } return null; };

export default function Progress() {
  const [tick, setTick] = useState(0);
  const [code, setCode] = useState('');
  const [mode, setMode] = useState('merge');
  const [msg, setMsg] = useState(null);
  const data = useMemo(readAll, [tick]);
  const keys = Object.keys(data);
  const { bookmarks, recent } = useSaved();
  const label = usePageLabels(bookmarks.length + recent.length > 0);
  const done = doneRows(doneCounts(), SECTIONS, COUNTS);
  const mine = useMemo(() => toCode(data), [data]);

  const copy = async () => { try { await navigator.clipboard.writeText(mine); setMsg({ ok: true, t: 'Sync code copied. Paste it on your other device.' }); } catch { setMsg({ ok: false, t: 'Could not copy automatically. Select the code and copy it.' }); } };
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([mine], { type: 'text/plain' })); a.download = 'scalelab-progress.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const onFile = async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > MAX) { setMsg({ ok: false, t: 'That file is too large to be a ScaleLab backup.' }); return; } setCode(await f.text()); };
  const doImport = () => {
    try {
      if (code.length > MAX) throw new Error('Code is too large.');
      const { data: inc } = fromCode(code);
      let n = 0;
      for (const [k, v] of Object.entries(inc)) {
        if (!k.startsWith(PREFIX) || typeof v !== 'string' || v.length > MAX) continue;
        const cur = localStorage.getItem(k);
        if (mode === 'replace' || cur === null) { localStorage.setItem(k, v); n++; continue; }
        const u = union(cur, v);
        if (u !== null) { localStorage.setItem(k, u); n++; }
        // otherwise keep the local value in merge mode
      }
      setTick((t) => t + 1); setCode('');
      setMsg({ ok: true, t: `Imported ${n} item${n === 1 ? '' : 's'}. Reload other tabs to see them.` });
    } catch (e) { setMsg({ ok: false, t: e.message || 'Import failed.' }); }
  };
  const reset = () => {
    if (!window.confirm('Delete all ScaleLab progress stored in this browser? This cannot be undone. Export a sync code first if unsure.')) return;
    keys.forEach((k) => localStorage.removeItem(k)); setTick((t) => t + 1); setMsg({ ok: true, t: 'Progress cleared.' });
  };

  return (
    <div className="st">
      <PageTitle>🔄 Progress &amp; sync</PageTitle>
      <p>ScaleLab has no accounts. Your progress (completed lessons, flashcard schedule, drill stats, story bank, mock history) is saved <b>only in this browser</b>. To move it to another device, or to keep a backup, export a sync code and import it elsewhere.</p>

      <div className="st-card">
        <h2>Saved pages</h2>
        {bookmarks.length
          ? <PageList keys={bookmarks} label={label} onRemove={toggleBookmark} />
          : <p className="st-note">Nothing saved yet. Use <b>☆ Save</b> at the top of any lesson to keep it here.</p>}
      </div>

      {recent.length > 0 && (
        <div className="st-card">
          <h2>Recently viewed</h2>
          <PageList keys={recent} label={label} />
          <button type="button" className="btn small" onClick={clearRecent}>Clear this list</button>
        </div>
      )}

      <div className="st-card">
        <h2>Completed</h2>
        {keys.length === 0 ? <p className="st-note">Nothing saved yet. Complete a lesson or answer a drill question and it appears here.</p> : (
          <table className="st-table"><thead><tr><th>Section</th><th>Completed</th></tr></thead><tbody>
            {done.map((r) => <tr key={r.key}><td>{r.name}</td><td>{r.total ? `${r.n} of ${r.total}` : r.n}</td></tr>)}
            <tr><td>All saved items</td><td>{keys.length}</td></tr>
          </tbody></table>
        )}
      </div>

      <div className="st-card">
        <h2>Export</h2>
        <textarea className="st-area" readOnly value={mine} aria-label="Your sync code" onFocus={(e) => e.target.select()} />
        <div className="st-row"><button className="st-btn pri" onClick={copy}>Copy sync code</button><button className="st-btn" onClick={download}>Download as file</button></div>
      </div>

      <div className="st-card">
        <h2>Import</h2>
        <textarea className="st-area" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste a sync code that starts with SL1." aria-label="Sync code to import" />
        <div className="st-row">
          <label className="st-note"><input type="radio" name="m" checked={mode === 'merge'} onChange={() => setMode('merge')} /> Merge (keep both: completed lessons are combined; other local data wins)</label>
          <label className="st-note"><input type="radio" name="m" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Replace this browser's data</label>
        </div>
        <div className="st-row"><button className="st-btn pri" onClick={doImport} disabled={!code.trim()}>Import</button><input type="file" accept=".txt,text/plain" onChange={onFile} aria-label="Choose a backup file" className="st-input" /></div>
      </div>

      {msg && <p role="status" className={`st-note ${msg.ok ? 'st-ok' : 'st-err'}`}>{msg.t}</p>}
      <div className="st-row"><button className="st-btn danger" onClick={reset}>Clear all progress in this browser</button></div>
    </div>
  );
}
