// A tiny scheduler for the transcoding lab: one video, a few workers, chunks in a queue.
export const CHUNKS = 24;
const CHUNK_UNITS = 6; // ticks a healthy worker needs for one chunk (all outputs, one decode)
const SOT_PENALTY = 1.25; // decoding again for every output costs throughput

export function createJob({ workers = 4, chunked = true, mot = true, golden = true, faulty = false } = {}) {
  const parts = chunked ? CHUNKS : 1;
  return {
    opts: { chunked, mot, golden },
    clock: 0,
    chunks: Array.from({ length: parts }, () => 'queued'),
    workers: Array.from({ length: workers }, (_, i) => ({ id: i, alive: true, faulty: faulty && i === 0, job: null, progress: 0, made: 0 })),
    retries: 0,
    wasted: 0,
  };
}

export const needFor = (job, worker) => {
  const base = (job.opts.chunked ? CHUNK_UNITS : CHUNK_UNITS * CHUNKS) * (job.opts.mot ? 1 : SOT_PENALTY);
  return worker.faulty ? base / 3 : base; // a broken machine often finishes suspiciously fast
};

// a "golden" task: a known input whose correct output is already known
export const quarantined = (job, w) => w.faulty && job.opts.golden;
export const finished = (job) => job.chunks.every((c) => c === 'done' || c === 'corrupt');

export function toggleWorker(job, id) {
  const w = job.workers[id];
  const chunks = [...job.chunks];
  let { retries, wasted } = job;
  if (w.alive && w.job != null) {
    chunks[w.job] = 'queued';
    retries += 1;
    wasted += w.progress;
  }
  const workers = job.workers.map((x) => (x.id === id ? { ...x, alive: !x.alive, job: null, progress: 0 } : x));
  return { ...job, chunks, workers, retries, wasted };
}

export function tick(job) {
  if (finished(job)) return job;
  const chunks = [...job.chunks];
  const workers = job.workers.map((w) => ({ ...w }));
  for (const w of workers) {
    if (!w.alive || quarantined(job, w)) continue;
    if (w.job == null) {
      const next = chunks.indexOf('queued');
      if (next < 0) continue;
      chunks[next] = 'busy';
      w.job = next;
      w.progress = 0;
    }
    w.progress += 1;
    if (w.progress >= needFor(job, w)) {
      chunks[w.job] = w.faulty ? 'corrupt' : 'done';
      w.made += 1;
      w.job = null;
      w.progress = 0;
    }
  }
  const anyone = workers.some((w) => w.alive && !quarantined(job, w));
  return { ...job, chunks, workers, clock: job.clock + (anyone ? 1 : 0) };
}
