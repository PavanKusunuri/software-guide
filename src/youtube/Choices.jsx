import { motion } from 'framer-motion';
import Flow from './Flow.jsx';
import TranscodeLab from './TranscodeLab.jsx';
import AbrLab from './AbrLab.jsx';
import { Badge, Sources } from './Badge.jsx';

const CHOICES = [
  { what: 'Python for the web tier', instead: 'A faster compiled language everywhere', why: 'Speed of change mattered most, and pages mostly waited on other systems anyway. Hot paths were moved to C.', price: 'Less throughput per machine.', level: 'reported', src: 'hs2008' },
  { what: 'Resumable uploads', instead: 'One long POST', why: 'Large files and flaky connections: resume from the last byte received.', price: 'The server tracks sessions and expires them.', level: 'documented', src: 'upload' },
  { what: 'Many renditions + adaptive bitrate', instead: 'One file per video', why: 'Fits every screen and network without stalling.', price: 'Several times the encoding and storage.', level: 'documented', src: 'abr' },
  { what: 'H.264, then VP9, then AV1', instead: 'Stay on one codec', why: 'Each step sends fewer bytes. H.264 still plays almost everywhere.', price: 'VP9 costs about 5× more to encode; AV1 more again.', level: 'documented', src: 'vcuBlog' },
  { what: 'Chunked, parallel transcoding', instead: 'One machine per video', why: 'Faster publishing, and a failure only redoes one chunk.', price: 'Chunks must be cut and stitched correctly.', level: 'documented', src: 'argos' },
  { what: 'Custom video chips (VCU)', instead: 'More CPUs or off-the-shelf GPUs', why: '20–33× better compute efficiency than the previous software system.', price: 'Years of hardware engineering; only worth it at huge volume.', level: 'documented', src: 'argos' },
  { what: 'Two-stage recommendations', instead: 'Score every video, or a database query', why: 'Cheap narrowing first, expensive ranking on a small set.', price: 'Two models and a separate fleet to run.', level: 'documented', src: 'recs' },
  { what: 'Procella for statistics', instead: 'Several specialised systems', why: 'One SQL engine for dashboards, numbers on pages, monitoring and analysis.', price: 'A large system of its own to build.', level: 'documented', src: 'procella' },
  { what: 'Verified, delayed view counts', instead: 'Increment on every click', why: 'Counts drive money and ranking, so fake activity must be filtered.', price: 'Numbers can freeze or change for days.', level: 'documented', src: 'views' },
];

export default function Choices() {
  return (
    <section id="yt-choices" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🧰 Chapter 4 · Tech choices</span>
        <h2>What was chosen, over what, and at what price</h2>
        <p>The two halves of the system have opposite personalities: <b>upload</b> is slow, heavy and may wait; <b>watch</b> is instant and must never wait.</p>
      </motion.div>

      <div className="panel">
        <h3 className="yt-h3">The upload pipeline <Badge level="general" /></h3>
        <Flow id="yt-pipe" width={860} height={230} label="Upload pipeline: resumable upload, store original, split into chunks, transcode in parallel, assemble, check, publish"
          nodes={[
            ['up', 80, 40, '⬆️ Upload', 'resumable', 'user'], ['raw', 250, 40, '🗃️ Original', 'keep forever', 'data'], ['plan', 420, 40, '📨 Task graph', 'work queue', 'work'], ['split', 590, 40, '✂️ Split', 'chunks', 'work'],
            ['c1', 770, 110, '🎬 Transcode', 'in parallel', 'work'], ['join', 590, 180, '🧵 Assemble', 'renditions', 'work'], ['check', 420, 180, '🛡️ Checks', 'length, rights', 'hot'], ['pub', 250, 180, '✅ Publish', 'metadata row', 'new'], ['edge', 80, 180, '📡 Edge', 'filled on demand', 'new'],
          ]}
          edges={[['up', 'raw'], ['raw', 'plan'], ['plan', 'split'], ['split', 'c1'], ['c1', 'join'], ['join', 'check'], ['check', 'pub'], ['pub', 'edge', null, 'dashed']]} />
      </div>

      <div className="panel">
        <h3 className="yt-h3">Decisions</h3>
        <div className="yt-decisions">
          {CHOICES.map((c) => (
            <article key={c.what}>
              <b>{c.what}</b> <Badge level={c.level} />
              <dl>
                <dt>Instead of</dt><dd>{c.instead}</dd>
                <dt>Because</dt><dd>{c.why}</dd>
                <dt>The price</dt><dd>{c.price}</dd>
              </dl>
              <Sources keys={[c.src]} />
            </article>
          ))}
        </div>
      </div>

      <TranscodeLab />
      <AbrLab />
    </section>
  );
}
