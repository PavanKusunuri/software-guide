import { C, Box, Wire, Packet, Pill, Note, Zone, curve } from '../../arch/engine.jsx';

const bx = (k) => 60 + k * 50;
const HASH = ['#a1', '#b7', '#c3', '#d9'];
const NEW_HASH = '#e5';
const rev = (a) => [...a].reverse();

const W_META = curve([170, 150], [300, 115], [385, 115]);
const W_BLK = curve([200, 300], [300, 400], [395, 420]);
const W_MP = [[545, 420], [655, 420]];
const W_NOTE = curve([385, 135], [250, 330], [160, 445]);
const W_DL = curve([395, 440], [260, 500], [175, 490]);

export default {
  steps: [
    { title: 'Edit a file', text: 'A file on your laptop is already stored as a few blocks. You edit one part of it, so only one block’s content changes.' },
    { title: 'Name each block by its content', text: 'The client splits the file into blocks (up to 4 MB) and hashes each one. A changed block gets a new hash; unchanged blocks keep theirs.', dur: 7 },
    { title: 'Ask what the server already has', text: 'The client sends the list of hashes to the metadata service. The reply: “I only lack #e5.”', dur: 7 },
    { title: 'Upload only the difference', text: 'One block travels, not the whole file. If another user already stored identical content, even that upload can be skipped.', dur: 7 },
    { title: 'Immutable storage, cheaper over time', text: 'A block is never modified. New data is first kept as full copies; later it is re-encoded with erasure coding (data plus parity pieces) to use less disk.', dur: 9 },
    { title: 'Your other device catches up', text: 'The metadata now says the file is the list #a1 #b7 #e5 #d9. Laptop B is notified and downloads just the one block it lacks.', dur: 9 },
  ],

  draw({ s, p }) {
    const changed = s >= 1 ? NEW_HASH : HASH[2];
    const hashes = HASH.map((h, k) => (k === 2 ? changed : h));
    const edited = s >= 0;
    const ec = s >= 5 || (s === 4 && p > 0.55);
    const stored = s >= 4 || (s === 3 && p > 0.6);
    return (
      <g>
        <Wire pts={W_META} color={C.amber} on={s === 2 || (s === 5 && p > 0.2 && p < 0.4)} show={s >= 2} />
        <Wire pts={W_BLK} color={C.cyan} on={s === 3} show={s >= 3} />
        <Wire pts={W_MP} color={C.cyan} on={s === 4} show={s >= 3} />
        <Wire pts={W_NOTE} color={C.amber} on={s === 5 && p > 0.2 && p < 0.5} show={s >= 5} />
        <Wire pts={W_DL} color={C.green} on={s === 5 && p > 0.55} show={s >= 5} />

        <Box x={100} y={150} w={150} h={64} icon="💻" label="Laptop A" sub="you edit here" color={C.blue} hot={s === 0} />
        {hashes.map((h, k) => {
          const isNew = k === 2;
          const col = isNew && edited ? C.amber : C.cyan;
          const skipped = s >= 3 && !isNew;
          return (
            <g key={k} style={{ opacity: skipped ? 0.4 : 1, transition: 'opacity .4s' }}>
              <rect x={bx(k) - 20} y={282} width={40} height={36} rx={8} fill="#0f1324" stroke={col} strokeWidth="1.8" />
              <text x={bx(k)} y={305} textAnchor="middle" fontSize="12" fontWeight="800" fill="#f4f6fb">B{k + 1}</text>
              <text x={bx(k)} y={338} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={s >= 1 ? col : '#0000'} style={{ transition: 'fill .4s' }}>{h}</text>
            </g>
          );
        })}
        <Note x={125} y={265} size={11.5}>the file, as blocks</Note>

        <Box x={470} y={120} w={160} h={64} db label="Metadata" sub="file = list of hashes" color={C.amber} show={s >= 2} hot={s === 2 || (s === 5 && p > 0.1 && p < 0.4)} />
        <Box x={470} y={420} w={150} h={64} icon="🧱" label="Block servers" color={C.cyan} show={s >= 3} hot={s === 3 && p > 0.4} />
        <Zone x={655} y={240} w={310} h={290} color={C.green} label="MAGIC POCKET · immutable block store" show={s >= 3} on={s === 4} />
        <g style={{ opacity: s >= 3 ? 1 : 0, transition: 'opacity .4s' }}>
          <Note x={680} y={285} size={11.5} anchor="start" color="#9aa4b8">{ec ? 'later: erasure coded (illustration)' : 'first: full copies'}</Note>
          {[0, 1, 2].map((k) => (
            <g key={k} className="ax-t" style={{ transform: `translate(${705 + k * 70}px, 340px) scale(${stored && !ec ? 1 : 0})`, opacity: stored && !ec ? 1 : 0 }}>
              <rect x={-26} y={-20} width={52} height={40} rx={8} fill={C.amber} />
              <text y={5} textAnchor="middle" fontSize="12" fontWeight="800" fill="#07080f">#e5</text>
            </g>
          ))}
          {[0, 1, 2, 3].map((k) => (
            <g key={k} className="ax-t" style={{ transform: `translate(${705 + k * 52}px, 340px) scale(${ec ? 1 : 0})`, opacity: ec ? 1 : 0 }}>
              <rect x={-21} y={-20} width={42} height={40} rx={8} fill={C.green} />
              <text y={5} textAnchor="middle" fontSize="11" fontWeight="800" fill="#07120b">data</text>
            </g>
          ))}
          {[0, 1].map((k) => (
            <g key={k} className="ax-t" style={{ transform: `translate(${705 + (4 + k) * 52}px, 340px) scale(${ec ? 1 : 0})`, opacity: ec ? 1 : 0 }}>
              <rect x={-21} y={-20} width={42} height={40} rx={8} fill={C.violet} />
              <text y={5} textAnchor="middle" fontSize="10" fontWeight="800" fill="#0c0618">parity</text>
            </g>
          ))}
          <Note x={810} y={400} size={12} show={ec}>lose a piece? rebuild it from the others</Note>
          <Note x={810} y={430} size={11.5} color="#7c879d">grouped into large buckets, not per block</Note>
        </g>

        <Box x={100} y={480} w={150} h={64} icon="📱" label="Laptop B" sub={s === 5 ? 'notified' : 'other device'} color={C.green} show={s >= 5} hot={s === 5 && p > 0.5} />

        {s === 2 && (
          <>
            <Packet pts={W_META} p={p} from={0.05} to={0.4} color={C.amber} label="have #a1 #b7 #e5 #d9?" />
            <Packet pts={rev(W_META)} p={p} from={0.5} to={0.85} color={C.green} label="only #e5 missing" />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_BLK} p={p} from={0.08} to={0.5} color={C.amber} label="block #e5" />
            <Pill x={250} y={420} text="1 block, not the whole file" color={C.cyan} show={p > 0.55} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={W_MP} p={p} from={0.05} to={0.35} color={C.amber} label="#e5" />
            <Pill x={810} y={500} text="immutable: never edited in place" color={C.green} show={p > 0.2} />
          </>
        )}
        {s === 5 && (
          <>
            <Packet pts={W_NOTE} p={p} from={0.2} to={0.5} color={C.amber} label="file changed" />
            <Packet pts={rev(W_DL)} p={p} from={0.55} to={0.9} color={C.green} label="block #e5" />
          </>
        )}
      </g>
    );
  },
};
