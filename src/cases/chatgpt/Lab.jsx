import { useState } from 'react';
import { Badge, Chapter, Sources } from '../../casekit/ui.jsx';

const SEATS = 4;
const COLORS = ['#10c997', '#4cc9f0', '#f5c542', '#b57bff', '#ff9e3d', '#ff7ab8', '#8b95ff', '#9adf5b'];
const MIXES = [
  { label: 'One long answer', len: [40, 6, 8, 5, 7, 9, 6, 8] },
  { label: 'A normal mix', len: [18, 6, 30, 10, 24, 5, 14, 9] },
  { label: 'All the same', len: [16, 16, 16, 16, 16, 16, 16, 16] },
];

/** Place each answer on one of the GPU's seats. All eight questions arrive at time 0. */
function schedule(len, continuous) {
  const free = Array(SEATS).fill(0);
  return len.map((n, i) => {
    if (!continuous && i > 0 && i % SEATS === 0) free.fill(Math.max(...free)); // the whole group must finish first
    const seat = free.indexOf(Math.min(...free));
    const start = free[seat];
    free[seat] = start + n;
    return { i, seat, start, end: start + n, n };
  });
}

const stats = (jobs) => {
  const end = Math.max(...jobs.map((j) => j.end));
  const used = jobs.reduce((a, j) => a + j.n, 0);
  return { end, idle: 1 - used / (end * SEATS), wait: jobs.reduce((a, j) => a + j.end, 0) / jobs.length };
};

function Gantt({ jobs, scale, label }) {
  return (
    <svg className="ck-chart" viewBox="0 0 640 176" role="img" aria-label={label}>
      {Array.from({ length: SEATS }, (_, s) => (
        <g key={s}>
          <text x="0" y={30 + s * 40} fill="#9aa3b8" fontSize="15">Seat {s + 1}</text>
          <rect x="64" y={8 + s * 40} width="570" height="32" rx="7" fill="rgba(255,255,255,.05)" />
        </g>
      ))}
      {jobs.map((j) => {
        const x = 64 + (j.start / scale) * 570;
        const w = (j.n / scale) * 570 - 2;
        return (
          <g key={j.i}>
            <rect x={x} y={8 + j.seat * 40} width={w} height="32" rx="7" fill={COLORS[j.i]} />
            <text x={x + w / 2} y={29 + j.seat * 40} fill="#0a0c16" fontSize="15" fontWeight="800" textAnchor="middle">{String.fromCharCode(65 + j.i)}</text>
          </g>
        );
      })}
      <text x="634" y="174" fill="#9aa3b8" fontSize="13" textAnchor="end">time →</text>
    </svg>
  );
}

export default function Lab() {
  const [mix, setMix] = useState(1);
  const { len } = MIXES[mix];
  const fixed = schedule(len, false);
  const cont = schedule(len, true);
  const a = stats(fixed);
  const b = stats(cont);
  const faster = a.end / b.end;
  const View = ({ title, jobs, s, note }) => (
    <div className="panel">
      <h3 className="ck-h3">{title}</h3>
      <Gantt jobs={jobs} scale={a.end} label={`${title}: finished after ${s.end} steps, ${Math.round(s.idle * 100)}% idle`} />
      <p className="ctl-hint">{note}</p>
      <div className="ck-stats">
        <div><span>All done after</span><b>{s.end} steps</b></div><div><span>Seats empty</span><b>{Math.round(s.idle * 100)}%</b></div><div><span>Average wait</span><b>{Math.round(s.wait)} steps</b></div>
      </div>
    </div>
  );
  return (
    <Chapter id="lab" eyebrow="🚌 Batching lab" title="A bus, or a revolving door?" lead="One GPU has four seats, and eight questions arrive together. Each step writes one token for every seat. Bar length is the length of an answer.">
      <div className="ck-lab-row" role="group" aria-label="Answer lengths" style={{ justifyContent: 'center' }}>
        {MIXES.map((m, i) => <button key={m.label} className={`chip ${i === mix ? 'on' : ''}`} aria-pressed={i === mix} onClick={() => setMix(i)}>{m.label}</button>)}
      </div>
      <div className="ck-two">
        {View({ title: 'Fixed batches: the bus', jobs: fixed, s: a, note: 'Four people get on. Nobody new may board until the last one gets off.' })}
        {View({ title: 'Continuous batching: the door', jobs: cont, s: b, note: 'As soon as one answer ends, the next question takes the seat.' })}
      </div>
      <p className={`ck-verdict ${faster > 1.02 ? 'good' : 'warn'}`} aria-live="polite">
        {faster > 1.02 ? <><b>Same GPU, {Math.round((1 - 1 / faster) * 100)}% less time.</b> The model is not any faster. The seats are simply empty less often.</> : <><b>No difference here.</b> When all answers are equally long, nobody waits for anybody. Real answers are never that tidy.</>}
      </p>
      <Badge level="model" /><Sources keys={['orca']} />
    </Chapter>
  );
}
