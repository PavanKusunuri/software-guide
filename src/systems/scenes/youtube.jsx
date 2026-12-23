import { C, Box, Wire, Packet, Pill, Note, Zone, curve, seg } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const RUNGS = [{ l: '1080p', y: 135, c: C.cyan }, { l: '720p', y: 210, c: C.green }, { l: '360p', y: 285, c: C.amber }];

const W_CU = [[155, 130], [200, 130]];
const W_UR = [[270, 165], [270, 275]];
const W_UQ = [[340, 130], [390, 130]];
const W_QW = [[490, 130], [525, 135]];
const W_RW = curve([340, 320], [460, 330], [525, 285]);
const W_WP = curve([725, 210], [790, 210], [805, 210]);
const W_PO = [[880, 245], [880, 437]];
const W_PM = [[880, 175], [880, 125]];

const W_VE = [[155, 470], [255, 470]];
const W_ES = [[405, 470], [520, 470]];
const W_SO = [[660, 470], [810, 470]];

const BW = [6, 6, 5.5, 5, 2.2, 1.2, 1, 1.5, 3, 5, 6, 6];
const rungOf = (b) => (b >= 4.5 ? 0 : b >= 2 ? 1 : 2);

function Abr({ p }) {
  const n = Math.min(BW.length, Math.floor(p * BW.length * 1.15) + 1);
  const x0 = 120; const w = 760; const y0 = 360; const h = 240; const bw = w / BW.length;
  const pts = BW.slice(0, n).map((b, i) => `${x0 + bw * (i + 0.5)},${y0 - (b / 7) * h}`).join(' ');
  return (
    <g>
      <rect x={x0 - 20} y={70} width={w + 40} height={320} rx={16} fill="#0c0f1d" stroke="rgba(255,255,255,.14)" />
      <Note x={x0 - 4} y={96} size={12} anchor="start" color="#9aa4b8">network speed (line) and the quality the player picked (bars)</Note>
      {BW.slice(0, n).map((b, i) => {
        const r = rungOf(b);
        const hh = [150, 100, 55][r];
        return (
          <g key={i}>
            <rect x={x0 + bw * i + 6} y={y0 - hh} width={bw - 12} height={hh} rx={6} fill={RUNGS[r].c} opacity=".85" />
            <text x={x0 + bw * (i + 0.5)} y={y0 + 16} textAnchor="middle" fontSize="10.5" fill="#9aa4b8">{i + 1}</text>
          </g>
        );
      })}
      <polyline points={pts} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
      {BW.slice(0, n).map((b, i) => <circle key={i} cx={x0 + bw * (i + 0.5)} cy={y0 - (b / 7) * h} r="4" fill="#fff" />)}
      <Note x={x0 + w / 2} y={y0 + 34} size={11.5} color="#7c879d">segment number (a few seconds each)</Note>
      {RUNGS.map((r, i) => (
        <g key={r.l}>
          <rect x={700 + i * 62} y={104} width={12} height={12} rx={3} fill={r.c} />
          <text x={716 + i * 62} y={114} fontSize="11.5" fill="#cdd3e1">{r.l}</text>
        </g>
      ))}
    </g>
  );
}

export default {
  steps: [
    { title: 'Upload in resumable chunks', text: 'The creator’s file is sent in numbered chunks to an upload service and stored durably as the original. If the connection drops, only the missing chunks are re-sent.', dur: 8 },
    { title: 'Queue a processing job', text: 'The user is told “processing”. A job message goes onto a queue, which absorbs spikes so workers can pull jobs at their own pace.', dur: 7 },
    { title: 'Transcode into many qualities', text: 'Workers read the original and encode several renditions in parallel. If a worker dies, the job is retried by another.', dur: 8 },
    { title: 'Package into segments and publish', text: 'Each rendition is cut into short segments with a manifest, written to origin storage, and the video’s status flips to READY.', dur: 8 },
    { title: 'Play: the edge cache answers', text: 'The player fetches the manifest and segments from a nearby edge cache. A miss goes up through a shield to the origin and the segment is kept for the next viewer.', dur: 10 },
    { title: 'The player adapts to the network', text: 'It measures download speed and picks the best quality it can sustain for each next segment. When the network dips, quality drops instead of freezing.', dur: 10 },
  ],

  draw({ s, p }) {
    const up = s <= 3;
    const viewing = s === 4;
    return (
      <g>
        {up && (
          <>
            <Wire pts={W_CU} color={C.blue} on={s === 0} />
            <Wire pts={W_UR} color={C.cyan} on={s === 0 && p > 0.4} />
            <Wire pts={W_UQ} color={C.amber} on={s === 1} show={s >= 1} />
            <Wire pts={W_QW} color={C.amber} on={s === 1 && p > 0.5} show={s >= 1} />
            <Wire pts={W_RW} color={C.cyan} on={s === 2} show={s >= 2} />
            {RUNGS.map((r) => <Wire key={r.l} pts={[[725, r.y], [770, 210]]} color={r.c} on={s === 3} show={s >= 3} arrow={false} />)}
            <Wire pts={W_WP} color={C.violet} on={s === 3} show={s >= 3} />
            <Wire pts={W_PO} color={C.green} on={s === 3 && p > 0.4} show={s >= 3} />
            <Wire pts={W_PM} color={C.amber} on={s === 3 && p > 0.7} show={s >= 3} />

            <Box x={90} y={130} w={130} h={62} icon="🎥" label="Creator" sub="uploads a video" color={C.blue} hot={s === 0 && p < 0.3} />
            <Box x={270} y={130} w={140} h={62} icon="⬆️" label="Upload service" sub="resumable chunks" color={C.cyan} hot={s === 0} />
            <Box x={270} y={320} w={140} h={66} db label="Raw object store" sub="originals, durable" color={C.cyan} hot={s === 0 && p > 0.6} />
            <Box x={440} y={130} w={100} h={56} icon="📬" label="Queue" sub="encode jobs" color={C.amber} show={s >= 1} hot={s === 1} />
            <Zone x={500} y={62} w={250} h={290} color={C.violet} label="TRANSCODING WORKERS" show={s >= 1} on={s === 2} />
            {RUNGS.map((r, i) => (
              <Box key={r.l} x={625} y={r.y + 12} w={190} h={52} icon="⚙️" label={r.l} sub={s === 2 ? 'encoding…' : 'rendition'} color={r.c} show={s >= 1} dim={s === 1} hot={s === 2 && p > 0.2 + i * 0.1} />
            ))}
            <Box x={880} y={210} w={150} h={62} icon="🧩" label="Packager" sub="segments + manifest" color={C.violet} show={s >= 3} hot={s === 3} />
            <Box x={880} y={90} w={130} h={62} db label="Metadata" sub={s === 3 && p > 0.7 ? 'status: READY' : 'status: PROCESSING'} color={C.amber} show={s >= 3} hot={s === 3 && p > 0.7} />
            <Box x={880} y={470} w={140} h={66} db label="Origin storage" sub="all segments" color={C.green} show={s >= 3} hot={s === 3 && p > 0.5} />

            {s === 0 && [0, 1, 2].map((k) => <Packet key={k} pts={W_CU} p={p} from={0.05 + k * 0.12} to={0.18 + k * 0.12} color={C.blue} label={`chunk ${k + 1}`} />)}
            {s === 0 && <Packet pts={W_UR} p={p} from={0.5} to={0.8} color={C.cyan} label="save original" />}
            {s === 0 && <Pill x={430} y={400} text="lost connection? resume at chunk 3" color={C.amber} show={p > 0.6} />}
            {s === 1 && (
              <>
                <Packet pts={W_UQ} p={p} from={0.1} to={0.45} color={C.amber} label="job: video 7" />
                <Packet pts={W_QW} p={p} from={0.55} to={0.85} color={C.amber} />
                <Pill x={270} y={230} text="user sees “processing”" color={C.cyan} show={p > 0.4} />
              </>
            )}
            {s === 2 && RUNGS.map((r, i) => <Packet key={r.l} pts={curve([340, 320], [460, 330 - i * 40], [525, r.y + 12])} p={p} from={0.1 + i * 0.1} to={0.4 + i * 0.1} color={r.c} label="source" />)}
            {s === 2 && <Pill x={640} y={385} text="parallel · retried if a worker dies" color={C.violet} show={p > 0.6} />}
            {s === 3 && <Packet pts={W_WP} p={p} from={0.05} to={0.35} color={C.violet} label="segments" />}
            {s === 3 && <Packet pts={W_PO} p={p} from={0.4} to={0.7} color={C.green} label="publish" />}
          </>
        )}

        {s >= 4 && (
          <>
            <Wire pts={W_VE} color={C.blue} on={s === 4} />
            <Wire pts={W_ES} color={C.cyan} on={s === 4 && p > 0.25 && p < 0.7} />
            <Wire pts={W_SO} color={C.green} on={s === 4 && p > 0.3 && p < 0.65} />
            <Box x={90} y={470} w={130} h={62} icon="📱" label="Viewer" sub="player" color={C.blue} hot={s === 4 || s === 5} />
            <Box x={330} y={470} w={150} h={62} icon="🗂️" label="Edge cache" sub="near the viewer" color={C.cyan} hot={s === 4} />
            <Box x={590} y={470} w={140} h={62} icon="🛡️" label="Origin shield" sub="regional cache" color={C.violet} hot={s === 4 && p > 0.3 && p < 0.65} />
            <Box x={880} y={470} w={140} h={66} db label="Origin storage" sub="all segments" color={C.green} hot={s === 4 && p > 0.4 && p < 0.65} />
          </>
        )}
        {viewing && (
          <>
            <Packet pts={W_VE} p={p} from={0.02} to={0.2} color={C.blue} label="manifest?" />
            <Packet pts={[...W_ES, ...W_SO.slice(1)]} p={p} from={0.22} to={0.55} color={C.amber} label="miss: fetch" />
            <Packet pts={rev([...W_ES, ...W_SO.slice(1)])} p={p} from={0.58} to={0.8} color={C.green} label="segment 1" />
            <Packet pts={rev(W_VE)} p={p} from={0.8} to={0.97} color={C.green} />
            <Pill x={330} y={400} text="kept at the edge for the next viewer" color={C.cyan} show={p > 0.6} />
            <Note x={500} y={140} size={14} show>First viewer: miss. Next viewer nearby: hit, served from here.</Note>
            <Note x={500} y={170} size={12} color="#7c879d">Segments never change, so caches can keep them for a long time.</Note>
          </>
        )}
        {s === 5 && <Abr p={p} />}
      </g>
    );
  },
};
