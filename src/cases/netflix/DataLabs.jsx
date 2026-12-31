import { useState } from 'react';
import { Badge, Chapter, Slider, Sources } from '../../casekit/ui.jsx';
import Flow from './Flow.jsx';
import { freshReplicas, write, read, repair, history, RECENT, RATIO } from './models.js';

const LEVEL_NAMES = ['ONE', 'QUORUM', 'ALL'];
const minute = (v) => `minute ${v * 7}`;

function ReplicaLab() {
  const [replicas, setReplicas] = useState(freshReplicas);
  const [w, setW] = useState('QUORUM');
  const [r, setR] = useState('QUORUM');
  const [latest, setLatest] = useState(1);
  const [log, setLog] = useState({ tone: '', text: 'Your resume position is saved on three copies, one per availability zone. Save a new position, then read it back.' });

  const doWrite = () => {
    const res = write(replicas, w, latest + 1);
    if (!res.ok) return setLog({ tone: 'bad', text: `❌ Save refused: ${w} needs more copies than are reachable.` });
    setReplicas(res.replicas);
    setLatest(latest + 1);
    return setLog({ tone: 'good', text: `✅ Saved “${minute(latest + 1)}”. Acknowledged after ${w}; some copies may not have it yet.` });
  };
  const doRead = () => {
    const res = read(replicas, r);
    if (!res.ok) return setLog({ tone: 'bad', text: `❌ Read failed: ${r} needs more copies than are reachable.` });
    const zones = res.asked.map((z) => z.toUpperCase()).join(' + ');
    return setLog(res.version === latest
      ? { tone: 'good', text: `✅ Asked zone ${zones}: you resume at “${minute(res.version)}”, the newest value.` }
      : { tone: 'warn', text: `🐢 Asked zone ${zones}: you resume at “${minute(res.version)}” but you were at “${minute(latest)}”. Stale!` });
  };
  const levels = (label, value, set) => (
    <div className="ck-lab-row" role="group" aria-label={label}>
      <span className="nfx-muted">{label}</span>
      {LEVEL_NAMES.map((l) => <button key={l} className={`chip ${value === l ? 'on' : ''}`} aria-pressed={value === l} onClick={() => set(l)}>{l}</button>)}
    </div>
  );

  return (
    <div className="panel">
      <h3 className="ck-h3">🧪 How many copies must answer? <Badge level="general" /></h3>
      <div className="ck-nodes nfx-replicas">
        {replicas.map((rep) => (
          <button key={rep.zone} className={`ck-node ${rep.up ? (rep.version === latest ? '' : 'warn') : 'off'}`} aria-pressed={!rep.up}
            onClick={() => setReplicas(replicas.map((x) => (x.zone === rep.zone ? { ...x, up: !x.up } : x)))}>
            <b>Zone {rep.zone.toUpperCase()}: {rep.up ? minute(rep.version) : 'unreachable'}</b>
            <small>{rep.up ? 'click to cut off' : 'click to restore'}</small>
          </button>
        ))}
      </div>
      {levels('Write needs', w, setW)}
      {levels('Read needs', r, setR)}
      <div className="ck-lab-row">
        <button className="btn primary" onClick={doWrite}>💾 Save new position</button>
        <button className="btn" onClick={doRead}>📖 Read position</button>
        <button className="btn ghost" onClick={() => { setReplicas(repair(replicas)); setLog({ tone: '', text: '🔧 Reachable copies caught up.' }); }}>Catch up copies</button>
        <button className="btn ghost" onClick={() => { setReplicas(freshReplicas()); setLatest(1); setLog({ tone: '', text: 'Reset.' }); }}>↺ Reset</button>
      </div>
      <p className={`ck-verdict ${log.tone}`} aria-live="polite">{log.text}</p>
      <p className="nfx-fine">Try ONE/ONE (fast, can be stale), then QUORUM/QUORUM with one zone cut off (still correct), then ALL with one zone cut off (unavailable). When writes plus reads exceed three copies, they always overlap. This is how Cassandra-style consistency levels work; which level Netflix uses for each kind of data is not stated here.</p>
      <Sources keys={['polyglot', 'activeActive']} />
    </div>
  );
}

function HistoryLab() {
  const [titles, setTitles] = useState(1000);
  const h = history(titles);
  return (
    <div className="panel">
      <h3 className="ck-h3">🧪 One member’s ever-growing history <Badge level="model" /></h3>
      <Slider label="Titles this member has watched" min={50} max={5000} step={50} value={titles} text={titles.toLocaleString('en-US')} onChange={setTitles} />
      <div className="ck-bars">
        <div className="ck-bar"><span>One wide row</span><i><b style={{ width: '100%', background: '#ff4d57' }} /></i><em>{Math.round(h.wideKB)} KB</em></div>
        <div className="ck-bar"><span>Live + packed</span><i><b style={{ width: `${(h.splitKB / h.wideKB) * 100}%`, background: '#2ecc71' }} /></i><em>{Math.round(h.splitKB)} KB</em></div>
      </div>
      <p className="nfx-blurb">A 2018 talk describes Netflix first storing each watched title as another column in one row per member. Heavy watchers got very wide rows, which hurt memory and slow-case latency. The fix was two column families: a <b>live</b> one for recent entries ({h.live}) and a <b>compressed</b> one for the rest ({h.old}). Reading takes two reads, and roll-up happens along the read path.</p>
      <p className="nfx-fine">The limit of {RECENT} recent entries, {RATIO}× compression and the entry size are invented.</p>
      <Sources keys={['polyglot']} />
    </div>
  );
}

export default function DataLabs() {
  return (
    <Chapter id="state" eyebrow="🗄️ Data labs" title="Remember everything, without making anyone wait" lead="Saving where you stopped must never hold up playback, and losing a zone must not lose your place.">
      <div className="nfx">
        <div className="panel">
          <h3 className="ck-h3">The write path for “you watched this” <Badge level="documented" /></h3>
          <Flow id="nfx-write" width={860} height={200} label="Viewing events go from the player to the playback API, into a Kafka queue, are processed, and stored in Cassandra with EVCache"
            nodes={[
              ['tv', 80, 100, '📺 Player', 'progress events', 'user'], ['api', 250, 100, '⚙️ Playback API', 'ack at once'], ['q', 430, 100, '📨 Kafka', 'durable queue', 'work'], ['p', 600, 100, '🔧 Processors', 'consume', 'work'],
              ['db', 780, 45, '🗄️ Cassandra', 'history', 'data'], ['c', 780, 160, '⚡ EVCache', 'quick lookups', 'new'],
            ]}
            edges={[['tv', 'api'], ['api', 'q'], ['q', 'p'], ['p', 'db'], ['p', 'c']]} />
          <p className="nfx-blurb">Before this change the API wrote synchronously, and a slow database node pushed back all the way to the player. A 2022 article gives about a million events a second.</p>
          <Sources keys={['viewing']} />
        </div>

        <ReplicaLab />
        <HistoryLab />

        <div className="panel">
          <h3 className="ck-h3">⚡ How a cache write reaches another region <Badge level="reported" /></h3>
          <Flow id="nfx-evc" width={860} height={200} label="A write in one region sends metadata through Kafka; a reader fetches the value locally and calls a writer in the other region"
            nodes={[
              ['app', 80, 45, '⚙️ Service', 'region A'], ['a', 80, 160, '⚡ EVCache', 'region A', 'new'], ['k', 310, 45, '📨 Kafka', 'key + metadata', 'work'], ['rd', 310, 160, '📖 Reader', 'fetch value', 'work'],
              ['wr', 560, 100, '✍️ Writer', 'region B', 'work'], ['b', 780, 100, '⚡ EVCache', 'region B', 'new'],
            ]}
            edges={[['app', 'a', 'write'], ['app', 'k'], ['k', 'rd'], ['a', 'rd', 'value'], ['rd', 'wr', 'across regions'], ['wr', 'b']]} />
          <p className="nfx-blurb">The queue carries only the key and metadata; the reader picks up the current value locally before sending it on. Failed changes are retried.</p>
          <Sources keys={['evcache']} />
        </div>
      </div>
    </Chapter>
  );
}
