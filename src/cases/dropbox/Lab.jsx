import { useState } from 'react';
import { Badge, Chapter, Sources } from '../../casekit/ui.jsx';

const SIZE = 8; // characters per block; stands in for 4 MB
const MB = 4;
const TEXT = 'Meeting notes: ship the new sync engine, test it on slow networks, then tell the team on Friday.';
const EDITS = [
  { id: 'middle', label: '✏️ Edit one word', run: (t) => t.replace('slow', 'poor'), diff: 4 },
  { id: 'append', label: '➕ Add to the end', run: (t) => `${t} Bring cake`, diff: 11 },
  { id: 'insert', label: '⏮️ Insert at the start', run: (t) => `My ${t}`, diff: 3 },
  { id: 'rename', label: '🏷️ Rename the file', run: (t) => t, diff: 0 },
];

const cut = (t) => Array.from({ length: Math.ceil(t.length / SIZE) }, (_, i) => t.slice(i * SIZE, (i + 1) * SIZE));
/** A small stand-in for SHA-256: same content, same fingerprint. */
const hash = (s) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 4);
};

export default function Lab() {
  const [pick, setPick] = useState(0);
  const [rsync, setRsync] = useState(false);
  const edit = EDITS[pick];
  const known = new Set(cut(TEXT).map(hash));
  const next = edit.run(TEXT);
  const blocks = cut(next).map((text) => ({ text, id: hash(text) }));
  const missing = blocks.filter((b) => !known.has(b.id));
  const whole = (next.length / SIZE) * MB;
  const byBlock = missing.reduce((sum, b) => sum + (b.text.length / SIZE) * MB, 0);
  const sent = rsync && missing.length ? (edit.diff / SIZE) * MB : byBlock;
  const share = sent / whole;
  const show = (x) => (x === 0 ? '0' : x < 10 ? x.toFixed(1) : Math.round(x));
  return (
    <Chapter id="lab" eyebrow="🧩 Blocks lab" title="What really travels when you press Save" lead="The server already has the first version of this file. Make a change, and see which blocks have a fingerprint it does not know.">
      <div className="panel">
        <div className="ck-lab-row" role="group" aria-label="Your change">
          {EDITS.map((e, i) => <button key={e.id} className={`chip ${i === pick ? 'on' : ''}`} aria-pressed={i === pick} onClick={() => setPick(i)}>{e.label}</button>)}
        </div>
        <div className="ck-blocks" role="img" aria-label={`${missing.length} of ${blocks.length} blocks must be sent`}>
          {blocks.map((b, i) => <i key={i} className={missing.includes(b) ? 'sent' : ''} title={b.text}>{b.id}</i>)}
        </div>
        <div className="ck-key"><span><i style={{ background: '#f5c542' }} />new to the server, must be sent</span><span><i style={{ background: 'rgba(255,255,255,.15)' }} />already stored</span></div>
        <div className="ck-lab-row" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`chip ${rsync ? 'on' : ''}`} aria-pressed={rsync} onClick={() => setRsync(!rsync)}>{rsync ? '✓ ' : ''}Send only the differences inside blocks (rsync)</button>
        </div>
        <div className="ck-stats">
          <div><span>File size</span><b>{show(whole)} MB</b></div><div><span>Blocks to send</span><b>{missing.length} of {blocks.length}</b></div>
          <div><span>Upload</span><b style={{ color: share > 0.5 ? '#ff6b73' : share > 0.15 ? '#f5c542' : '#2ecc71' }}>{show(sent)} MB</b></div><div><span>Saved</span><b>{Math.round((1 - share) * 100)}%</b></div>
        </div>
        <Badge level="model" /><Sources keys={['sync']} />
      </div>
      <p className={`ck-verdict ${share > 0.5 ? 'bad' : 'good'}`} aria-live="polite">
        {edit.id === 'rename' ? <><b>Nothing to upload.</b> A name is metadata. The content has the same fingerprints, so only one tiny journal entry is written.</>
          : edit.id === 'insert' ? (rsync ? <><b>Saved by rsync.</b> It finds the old content at its new position and sends just the few new bytes.</> : <><b>Three small letters, and everything changes.</b> All content moved along a little, so every block now holds different data. This is the weak spot of fixed-size blocks.</>)
            : <><b>Only the changed part travels.</b> Every other fingerprint is already known to the server.</>}
      </p>
    </Chapter>
  );
}
