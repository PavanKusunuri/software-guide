import { C, Box, Wire, Packet, Pill, Note, curve } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const W_AA = [[175, 130], [265, 255]];
const W_BA = [[175, 430], [265, 305]];
const W_AM = curve([405, 262], [520, 150], [630, 130]);
const W_AS = curve([405, 298], [520, 430], [630, 440]);

export default {
  steps: [
    { title: 'Store the bytes durably', text: 'An upload is kept in a replicated, distributed file store so one failed disk loses nothing. (Google has not published Drive’s internals; this is the common pattern.)', dur: 8 },
    { title: 'Metadata lives apart', text: 'Who owns the file, which folder it is in, its versions and who may open it are kept in a separate metadata layer, not inside the file store.', dur: 7 },
    { title: 'Sharing is a permission, not a copy', text: 'Sharing adds an entry saying Ben may edit file #42. Both people open the same file, so there is one source of truth.', dur: 8 },
    { title: 'Two people edit at once', text: 'Each edit is sent as a small operation. Ana inserts “X” after A; at the same moment Ben deletes the letter C. Both were written against “ABC”.', dur: 8 },
    { title: 'Transform so everyone converges', text: 'Applied naively, Ben’s “delete position 2” would remove the wrong letter because Ana’s insert shifted everything. Operational transformation shifts it to position 3.', dur: 11 },
    { title: 'Edits can be replayed', text: 'Recording edits as operations also makes it possible to rebuild earlier versions of a document.', dur: 6 },
  ],

  draw({ s, p }) {
    const collab = s >= 3;
    const shared = s >= 2;
    return (
      <g>
        <Wire pts={W_AA} color={C.blue} on={s === 0 || (s === 2 && p > 0.5)} />
        <Wire pts={W_BA} color={C.green} on={s === 2 && p > 0.5 || s === 3} show={shared} />
        <Wire pts={W_AM} color={C.amber} on={s === 1 || s === 2} show={s >= 1} />
        <Wire pts={W_AS} color={C.cyan} on={s === 0 || (s === 2 && p > 0.7)} />

        <Box x={100} y={130} w={150} h={62} icon="👩" label="Ana" sub="owner" color={C.blue} hot={s === 0 || s === 3} />
        <Box x={100} y={430} w={150} h={62} icon="👨" label="Ben" sub={shared ? 'can edit' : 'no access yet'} color={C.green} dim={!shared} hot={s === 2 && p > 0.5} />
        <Box x={335} y={280} w={140} h={72} icon={collab ? '🔀' : '🖥️'} label={collab ? 'Collab server' : 'Drive servers'} sub={collab ? 'orders & transforms' : 'API'} color={C.violet} hot />
        <Box x={700} y={130} w={170} h={70} db label="Metadata" sub={s >= 2 ? 'file #42 · Ben: edit' : s >= 1 ? 'file #42 · owner Ana' : 'owners, ACLs, versions'} color={C.amber} show={s >= 1} hot={s === 1 || (s === 2 && p < 0.5)} />
        <Box x={700} y={440} w={180} h={70} icon="🗄️" label="Distributed file store" sub="replicated copies" color={C.cyan} hot={s === 0} />

        {s === 0 && (
          <>
            <Packet pts={W_AA} p={p} from={0.05} to={0.35} color={C.blue} label="upload" />
            <Packet pts={W_AS} p={p} from={0.4} to={0.75} color={C.cyan} label="chunks" />
            <Pill x={700} y={510} text="stored as replicated copies" color={C.cyan} show={p > 0.75} />
          </>
        )}
        {s === 1 && <Packet pts={W_AM} p={p} from={0.1} to={0.55} color={C.amber} label="file #42 · owner Ana" />}
        {s === 2 && (
          <>
            <Packet pts={W_AM} p={p} from={0.05} to={0.35} color={C.amber} label="grant Ben: edit" />
            <Packet pts={W_BA} p={p} from={0.5} to={0.7} color={C.green} label="open #42" />
            <Packet pts={rev(W_AS)} p={p} from={0.72} to={0.95} color={C.cyan} label="same bytes" />
          </>
        )}
        {collab && (
          <g>
            <rect x={590} y={215} width={380} height={170} rx={16} fill="#0f1324" stroke="rgba(255,255,255,.18)" />
            <Note x={610} y={242} size={12} anchor="start" color="#9aa4b8">document, written against “ABC”</Note>
            {['A', 'B', 'C'].map((ch, i) => (
              <g key={ch}>
                <rect x={620 + i * 44} y={258} width={36} height={36} rx={7} fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.25)" />
                <text x={638 + i * 44} y={283} textAnchor="middle" fontSize="18" fontWeight="800" fill="#f4f6fb">{ch}</text>
              </g>
            ))}
            {s === 3 && (
              <>
                <Note x={610} y={330} size={13} anchor="start" color={C.blue} show={p > 0.3} bold>Ana: insert “X” at 1</Note>
                <Note x={610} y={356} size={13} anchor="start" color={C.green} show={p > 0.45} bold>Ben: delete position 2 (the C)</Note>
              </>
            )}
            {s === 4 && (
              <>
                <Note x={610} y={324} size={13} anchor="start" color={C.red} show={p > 0.15} bold>naive: AXBC → delete 2 → AXC ✗ (lost B)</Note>
                <Note x={610} y={354} size={13} anchor="start" color={C.green} show={p > 0.5} bold>transformed: delete 3 → AXB ✓ (lost C)</Note>
                <Pill x={780} y={192} text="both screens end as AXB" color={C.green} show={p > 0.78} />
              </>
            )}
            {s === 5 && (
              <>
                <Note x={610} y={324} size={13} anchor="start" color="#e8ecf6" show={p > 0.1}>op 1: insert X at 1</Note>
                <Note x={610} y={350} size={13} anchor="start" color="#e8ecf6" show={p > 0.35}>op 2: delete at 3</Note>
                <Pill x={780} y={192} text="replay ops → rebuild a version" color={C.violet} show={p > 0.6} />
              </>
            )}
          </g>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_AA} p={p} from={0.3} to={0.6} color={C.blue} label="insert X @1" />
            <Packet pts={W_BA} p={p} from={0.45} to={0.75} color={C.green} label="delete @2" />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={rev(W_AA)} p={p} from={0.65} to={0.9} color={C.green} label="AXB" />
            <Packet pts={rev(W_BA)} p={p} from={0.65} to={0.9} color={C.green} label="AXB" />
          </>
        )}
      </g>
    );
  },
};
