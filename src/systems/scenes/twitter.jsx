import { C, Box, Wire, Packet, Pill, Note, Zone, curve, seg } from '../../arch/engine.jsx';

const ROWS = [{ n: 'Ana', y: 150 }, { n: 'Ben', y: 225 }, { n: 'You', y: 300 }];
const cellX = (k) => 735 + k * 38;
const rev = (a) => [...a].reverse();

const W_AT = [[155, 120], [205, 120]];
const W_TS = [[280, 150], [280, 265]];
const W_TF = [[355, 120], [415, 120]];
const W_FG = [[490, 150], [490, 265]];
const fan = (y) => curve([565, 120], [610, y], [712, y]);
const W_R = [[175, 480], [255, 480]];
const W_RC = curve([405, 470], [560, 400], [712, 300]);
const W_H = [[330, 445], [300, 338]];

export default {
  steps: [
    { title: 'A tweet is posted', text: 'The tweet service stores the tweet once in the tweet store. Nothing has reached any follower’s timeline yet.' },
    { title: 'Fan-out on write', text: 'A fan-out service asks the follow graph “who follows this author?” and adds the tweet’s ID to each follower’s precomputed timeline list.', dur: 8 },
    { title: 'Reading is one cheap lookup', text: 'When you open the app, the timeline service reads your ready-made list from the cache, then fetches the tweet bodies for those IDs. No search across everyone you follow.', dur: 8 },
    { title: 'The celebrity problem', text: 'If the author has a huge audience, one tweet means a huge number of list writes. Pushing to every follower becomes the bottleneck.', dur: 7 },
    { title: 'Hybrid: merge at read time', text: 'For such accounts the tweet is not pushed. It is stored once, and fetched and merged into your timeline when you read it.', dur: 8 },
    { title: 'The trade-off', text: 'Each cached list is capped, so the oldest IDs fall off. Reads are very fast; writes do more work. That is the deal.', dur: 6 },
  ],

  draw({ s, p }) {
    const celeb = s >= 3;
    const cnt = (i) => {
      if (s === 0) return 2;
      if (s === 1) return 2 + (p > 0.62 + i * 0.07 ? 1 : 0);
      if (s === 2) return 3;
      if (s === 3) return 3 + (p > 0.35 ? 1 : 0) + (p > 0.65 ? 1 : 0);
      if (s === 4) return 3;
      return 5;
    };
    return (
      <g>
        <Wire pts={W_AT} color={C.cyan} on={s === 0 || s === 3 || s === 4} />
        <Wire pts={W_TS} color={C.cyan} on={s === 0 || s === 3 || s === 4 || (s === 2 && p > 0.6)} />
        <Wire pts={W_TF} color={C.violet} on={s === 1 || s === 3} show={s !== 4} />
        <Wire pts={W_FG} color={C.amber} on={s === 1} show={s !== 4} />
        {ROWS.map((r) => <Wire key={r.n} pts={fan(r.y)} color={celeb && s === 3 ? C.red : C.violet} on={s === 1 || s === 3} show={s !== 4} />)}
        <Wire pts={W_R} color={C.green} on={s === 2 || s === 4} />
        <Wire pts={W_RC} color={C.green} on={s === 2 || s === 4} />
        <Wire pts={W_H} color={C.cyan} on={(s === 2 && p > 0.6) || (s === 4 && p > 0.35)} />

        <Zone x={640} y={60} w={340} h={320} color={C.orange} label="TIMELINE CACHE · lists of tweet IDs" on={s === 1 || s === 3} />
        {ROWS.map((r, i) => {
          const n = cnt(i);
          return (
            <g key={r.n}>
              <Note x={668} y={r.y + 5} size={13} anchor="start" bold color="#e8ecf6">{r.n}</Note>
              {Array.from({ length: 5 }, (_, k) => {
                const on = k < n;
                const fill = k < 2 ? '#56607a' : k === 2 ? C.cyan : C.red;
                const dropped = s === 5 && k === 0;
                return (
                  <g key={k}>
                    <rect x={cellX(k)} y={r.y - 19} width={34} height={38} rx={7} fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.16)" />
                    <g className="ax-t" style={{ transform: `translate(${cellX(k) + 17}px, ${r.y}px) scale(${on ? 1 : 0})`, opacity: on ? (dropped && p > 0.4 ? 0.25 : 1) : 0 }}>
                      <rect x={-14} y={-16} width={28} height={32} rx={6} fill={fill} />
                      <text y={5} textAnchor="middle" fontSize="11" fontWeight="800" fill="#07080f">{dropped && p > 0.4 ? '✕' : 'id'}</text>
                    </g>
                  </g>
                );
              })}
            </g>
          );
        })}

        <Box x={90} y={120} w={130} h={62} icon={celeb ? '⭐' : '✍️'} label={celeb ? 'Celebrity' : 'Author'} sub={celeb ? 'huge audience' : 'posts a tweet'} color={celeb ? C.amber : C.cyan} hot={s === 0 && p < 0.3} />
        <Box x={280} y={120} w={150} h={62} icon="🐦" label="Tweet service" color={C.cyan} hot={s === 0 && p > 0.3} />
        <Box x={280} y={300} w={140} h={70} db label="Tweet store" sub="full tweets" color={C.cyan} hot={s === 0 && p > 0.65} />
        <Box x={490} y={120} w={150} h={62} icon="📣" label="Fan-out" sub={s === 3 ? 'overloaded' : 'push to lists'} color={s === 3 ? C.red : C.violet} show={s !== 4} hot={s === 1 || s === 3} />
        <Box x={490} y={300} w={140} h={70} db label="Follow graph" sub="who follows whom" color={C.amber} show={s !== 4} hot={s === 1 && p > 0.2 && p < 0.55} />
        <Box x={110} y={480} w={130} h={62} icon="📱" label="You" sub="open the app" color={C.green} hot={s === 2 && p < 0.2} />
        <Box x={330} y={480} w={150} h={62} icon="🗞️" label="Timeline service" color={C.green} hot={(s === 2 && p > 0.2) || s === 4} />

        {s === 0 && (
          <>
            <Packet pts={W_AT} p={p} from={0.05} to={0.3} color={C.cyan} label="tweet" />
            <Packet pts={W_TS} p={p} from={0.35} to={0.65} color={C.cyan} label="save" />
            <Pill x={430} y={395} text="stored once ✓" color={C.cyan} show={p > 0.7} />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={W_TF} p={p} from={0} to={0.15} color={C.violet} label="new tweet" />
            <Packet pts={W_FG} p={p} from={0.15} to={0.32} color={C.amber} label="followers?" />
            <Packet pts={rev(W_FG)} p={p} from={0.33} to={0.5} color={C.amber} label="Ana, Ben, You" />
            {ROWS.map((r, i) => <Packet key={r.n} pts={fan(r.y)} p={p} from={0.52 + i * 0.07} to={0.68 + i * 0.07} color={C.violet} label="id" />)}
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={W_R} p={p} from={0} to={0.15} color={C.green} label="open app" />
            <Packet pts={W_RC} p={p} from={0.15} to={0.4} color={C.green} label="read my list" />
            <Packet pts={rev(W_RC)} p={p} from={0.42} to={0.62} color={C.orange} label="ids" />
            <Packet pts={W_H} p={p} from={0.64} to={0.84} color={C.cyan} label="hydrate" />
            <Pill x={560} y={520} text="1 list read, no follow query" color={C.green} show={p > 0.5} />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_AT} p={p} from={0} to={0.15} color={C.amber} label="tweet" />
            {ROWS.map((r, i) => <Packet key={`a${r.n}`} pts={fan(r.y)} p={p} from={0.15 + i * 0.05} to={0.35 + i * 0.05} color={C.red} r={5} />)}
            {ROWS.map((r, i) => <Packet key={`b${r.n}`} pts={fan(r.y)} p={p} from={0.45 + i * 0.05} to={0.65 + i * 0.05} color={C.red} r={5} />)}
            <Pill x={810} y={430} text="1 tweet → millions of list writes" color={C.red} show={p > 0.3} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={W_RC} p={p} from={0.1} to={0.35} color={C.green} label="my list" />
            <Packet pts={W_H} p={p} from={0.4} to={0.65} color={C.amber} label="star’s tweets" />
            <Pill x={330} y={548} text="merge at read time ✓" color={C.green} show={p > 0.65} />
            <Note x={810} y={420} size={12.5} show={p > 0.1}>Celebrity tweet is not copied into lists</Note>
          </>
        )}
        {s === 5 && (
          <>
            <Pill x={810} y={430} text="list is capped: oldest IDs drop off" color={C.orange} show={p > 0.3} />
            <Pill x={330} y={548} text="fast reads · costlier writes" color={C.cyan} show={p > 0.55} />
          </>
        )}
      </g>
    );
  },
};
