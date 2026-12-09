import { useEffect, useState } from 'react';
import { Badge, Sources } from './Badge.jsx';
import { CHUNKS, createJob, tick, toggleWorker, needFor, quarantined, finished } from './transcode.js';

const OUTPUTS = ['1080p', '720p', '480p', '360p', '240p', '144p'];
const DEFAULTS = { workers: 4, chunked: true, mot: true, golden: true, faulty: false };

export default function TranscodeLab() {
  const [opts, setOpts] = useState(DEFAULTS);
  const [job, setJob] = useState(() => createJob(DEFAULTS));
  const [running, setRunning] = useState(false);
  const done = finished(job);

  useEffect(() => {
    if (!running || done) return undefined;
    const id = setInterval(() => setJob((j) => tick(j)), 220);
    return () => clearInterval(id);
  }, [running, done]);

  const change = (patch) => {
    const next = { ...opts, ...patch };
    setOpts(next);
    setJob(createJob(next));
    setRunning(false);
  };
  const start = () => {
    if (done) setJob(createJob(opts));
    setRunning(true);
  };

  const good = job.chunks.filter((c) => c === 'done').length;
  const bad = job.chunks.filter((c) => c === 'corrupt').length;
  const decodes = job.chunks.length * (opts.mot ? 1 : OUTPUTS.length);
  const chip = (on, text, patch) => <button className={`chip wide ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => change(patch)}>{text}</button>;

  return (
    <div className="panel yt-lab" id="yt-transcode">
      <h3 className="yt-h3">🎬 Lab: transcode one video, and kill a worker halfway <Badge level="documented" /></h3>
      <p className="yt-blurb">Google describes splitting each upload into independently decodable chunks, encoding them in parallel and retrying failures elsewhere. Press start, then <b>click a worker to kill it</b>.</p>

      <div className="yt-opts">
        {chip(opts.chunked, 'Chunked', { chunked: true })}
        {chip(!opts.chunked, 'Whole file', { chunked: false })}
        <span className="yt-gap" />
        {chip(opts.mot, 'One decode, all outputs', { mot: true })}
        {chip(!opts.mot, 'One task per output', { mot: false })}
        <span className="yt-gap" />
        {chip(opts.faulty, '🐛 Worker 1 is faulty', { faulty: !opts.faulty })}
        {chip(opts.golden, '🥇 Golden test first', { golden: !opts.golden })}
      </div>

      <div className="yt-chunks" aria-label={`${good} of ${job.chunks.length} chunks done`}>
        {job.chunks.map((c, i) => <i key={i} className={c}>{opts.chunked ? i + 1 : 'whole video'}</i>)}
      </div>

      <div className="yt-workers">
        {job.workers.map((w) => {
          const out = quarantined(job, w);
          return (
            <button key={w.id} className={`yt-worker ${!w.alive ? 'down' : out ? 'out' : w.faulty ? 'faulty' : ''}`} onClick={() => setJob((j) => toggleWorker(j, w.id))} aria-pressed={!w.alive}
              aria-label={`Worker ${w.id + 1}: ${w.alive ? 'click to kill' : 'click to restart'}`}>
              <b>{!w.alive ? '✕' : out ? '🚫' : w.faulty ? '🐛' : '🎬'} Worker {w.id + 1}</b>
              <span className="yt-bar"><i style={{ width: `${w.job != null ? (w.progress / needFor(job, w)) * 100 : 0}%` }} /></span>
              <small>{!w.alive ? 'dead' : out ? 'failed golden test, refused' : w.job != null ? (opts.chunked ? `chunk ${w.job + 1}` : 'the whole file') : 'idle'} · {w.made} made</small>
            </button>
          );
        })}
      </div>

      <div className="yt-actions">
        <button className="btn primary" onClick={start} disabled={running && !done}>▶ {done ? 'Encode again' : job.clock ? 'Resume' : 'Start encoding'}</button>
        {running && !done && <button className="btn" onClick={() => setRunning(false)}>⏸ Pause</button>}
        <button className="btn" onClick={() => change({})}>↺ Reset</button>
        <button className="btn" onClick={() => change({ workers: opts.workers >= 8 ? 2 : opts.workers * 2 })}>👷 {opts.workers} workers</button>
      </div>

      <div className="yt-sums">
        <div><b>{(job.clock * 0.5).toFixed(1)} s</b><span>time taken (model)</span></div>
        <div><b>{good}/{job.chunks.length}</b><span>chunks good</span></div>
        <div><b className={bad ? 'red' : ''}>{bad}</b><span>corrupt chunks published</span></div>
        <div><b>{job.retries}</b><span>retries after a death</span></div>
        <div><b>{Math.round(job.wasted * 0.5)} s</b><span>work thrown away</span></div>
        <div><b>{decodes}</b><span>source decodes ({opts.mot ? 'one' : 'six'} per {opts.chunked ? 'chunk' : 'file'})</span></div>
      </div>

      <p className="yt-verdict" aria-live="polite">
        {done && bad > 0 ? '❌ The video “finished”, with damaged parts. The faulty machine was fast, so it grabbed more than its share: Google calls this black-holing, and golden tests are one of its defences.'
          : done && job.retries > 0 ? `✅ Finished despite the failure. ${opts.chunked ? 'Only the dead worker’s current chunk had to be redone.' : 'Without chunks, all of the dead worker’s progress was lost and started over.'}`
          : done ? `✅ Done. ${opts.chunked ? `Now reset, switch to “Whole file” and compare: ${CHUNKS} chunks let every worker help.` : 'Only one worker could work; the others sat idle.'}`
          : running ? 'Encoding… kill a worker now and watch what gets redone.'
          : 'Try: chunked vs whole file, then a faulty worker with the golden test off.'}
      </p>
      <p className="yt-fine">The paper reports one-decode-many-outputs giving 1.2 to 1.3 times the throughput of one task per output on its accelerator; this lab uses 1.25. All timings are invented.</p>
      <Sources keys={['argos']} />
    </div>
  );
}
