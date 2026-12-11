import { C, Box, Wire, Packet, Pill, Note, Zone, curve } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const ROWS = [{ n: 'Ana', y: 250 }, { n: 'You', y: 335 }];
const cx = (k) => 650 + k * 38;

const W_PA = [[150, 110], [190, 110]];
const W_AM = [[250, 145], [250, 255]];
const W_AD = [[310, 110], [365, 110]];
const W_DQ = [[495, 110], [520, 110]];
const W_QF = [[620, 110], [660, 110]];
const W_FG = [[780, 110], [820, 110]];
const fan = (y) => curve([720, 145], [700, y - 20], [620, y]);
const W_VF = [[155, 470], [230, 470]];
const W_FC = curve([360, 450], [500, 420], [600, 345]);
const W_FD = curve([300, 440], [360, 300], [430, 145]);
const W_FR = [[370, 470], [470, 470]];
const W_RF = [[470, 490], [370, 490]];

export default {
  steps: [
    { title: 'Upload the photo', text: 'The app uploads the image to object storage. Workers create several resized versions (thumbnail, feed size, full size) that a CDN will serve.', dur: 8 },
    { title: 'Save the post, announce it', text: 'The post (author, caption, media keys) goes into the post database, and a “post created” event is published to a queue.', dur: 7 },
    { title: 'Fan-out on write', text: 'A worker looks up the author’s followers in the follow graph and adds the new post’s ID to each active follower’s feed list in the cache.', dur: 9 },
    { title: 'Open the app', text: 'The feed service reads your list of candidate post IDs from the cache. It also pulls recent posts from very large accounts, which were not pushed.', dur: 9 },
    { title: 'Rank, then hydrate', text: 'A ranking model scores the candidates and keeps the best. The feed service then fetches each post’s details, and returns a page with a cursor for the next one.', dur: 10 },
    { title: 'Scroll: the cursor and the CDN', text: 'Scrolling asks for “items after this cursor”, so nothing repeats. Images load from nearby CDN caches while the next page is prefetched.', dur: 8 },
  ],

  draw({ s, p }) {
    const cnt = (i) => (s < 2 ? 2 : s === 2 ? 2 + (p > 0.55 + i * 0.12 ? 1 : 0) : 3);
    return (
      <g>
        <Wire pts={W_PA} color={C.pink} on={s === 0} />
        <Wire pts={W_AM} color={C.cyan} on={s === 0 && p > 0.4} />
        <Wire pts={W_AD} color={C.amber} on={s === 1} show={s >= 1} />
        <Wire pts={W_DQ} color={C.violet} on={s === 1 && p > 0.5} show={s >= 1} />
        <Wire pts={W_QF} color={C.violet} on={s === 2} show={s >= 2} />
        <Wire pts={W_FG} color={C.amber} on={s === 2 && p > 0.15 && p < 0.5} show={s >= 2} />
        {ROWS.map((r) => <Wire key={r.n} pts={fan(r.y)} color={C.violet} on={s === 2 && p > 0.5} show={s >= 2} />)}
        <Wire pts={W_VF} color={C.green} on={s >= 3 && s <= 5} show={s >= 3} />
        <Wire pts={W_FC} color={C.orange} on={s === 3} show={s >= 3} />
        <Wire pts={W_FD} color={C.amber} on={s === 4} show={s >= 3} />
        <Wire pts={W_FR} color={C.pink} on={s === 4 && p < 0.5} show={s >= 4} />
        <Wire pts={W_RF} color={C.pink} on={s === 4 && p > 0.5} show={s >= 4} />

        <Box x={90} y={110} w={120} h={62} icon="📷" label="Poster" sub="shares a photo" color={C.pink} hot={s === 0 && p < 0.3} />
        <Box x={250} y={110} w={120} h={62} icon="🌐" label="Upload API" color={C.cyan} hot={s === 0 && p > 0.2 || s === 1 && p < 0.3} />
        <Box x={250} y={290} w={140} h={70} db label="Image store + CDN" sub="resized versions" color={C.cyan} hot={s === 0 && p > 0.6} />
        <Box x={430} y={110} w={130} h={66} db label="Post DB" sub="the posts" color={C.amber} show={s >= 1} hot={s === 1 && p > 0.2} />
        <Box x={570} y={110} w={100} h={56} icon="📬" label="Queue" sub="new post" color={C.violet} show={s >= 1} hot={s === 1 && p > 0.5} />
        <Box x={720} y={110} w={130} h={62} icon="📣" label="Fan-out" sub="push to lists" color={C.violet} show={s >= 2} hot={s === 2} />
        <Box x={900} y={110} w={110} h={66} db label="Follow graph" sub="who follows" color={C.amber} show={s >= 2} hot={s === 2 && p > 0.15 && p < 0.5} />

        <Zone x={520} y={200} w={460} h={190} color={C.orange} label="FEED CACHE · post IDs per user" show={s >= 2} on={s === 2 || s === 3} />
        {ROWS.map((r, i) => (
          <g key={r.n} style={{ opacity: s >= 2 ? 1 : 0, transition: 'opacity .4s' }}>
            <Note x={548} y={r.y + 5} size={13} anchor="start" bold color="#e8ecf6">{r.n}</Note>
            {Array.from({ length: 4 }, (_, k) => {
              const on = k < cnt(i);
              const fill = k < 2 ? '#56607a' : C.pink;
              return (
                <g key={k}>
                  <rect x={cx(k)} y={r.y - 19} width={34} height={38} rx={7} fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.16)" />
                  <g className="ax-t" style={{ transform: `translate(${cx(k) + 17}px, ${r.y}px) scale(${on ? 1 : 0})`, opacity: on ? 1 : 0 }}>
                    <rect x={-14} y={-16} width={28} height={32} rx={6} fill={fill} />
                    <text y={5} textAnchor="middle" fontSize="11" fontWeight="800" fill="#07080f">id</text>
                  </g>
                </g>
              );
            })}
          </g>
        ))}

        <Box x={90} y={470} w={130} h={62} icon="📱" label="You" sub={s === 5 ? 'scrolling' : 'open the app'} color={C.green} show={s >= 3} hot={s === 3 && p < 0.25 || s === 5} />
        <Box x={300} y={470} w={140} h={62} icon="📰" label="Feed service" sub="builds a page" color={C.green} show={s >= 3} hot={s >= 3 && s <= 5} />
        <Box x={540} y={470} w={170} h={62} icon="🧠" label="Ranking model" sub="scores candidates" color={C.pink} show={s >= 4} hot={s === 4} />

        {s === 0 && (
          <>
            <Packet pts={W_PA} p={p} from={0.05} to={0.3} color={C.pink} label="photo" />
            <Packet pts={W_AM} p={p} from={0.4} to={0.7} color={C.cyan} label="original" />
            <Pill x={420} y={330} text="thumbnail · feed size · full size" color={C.cyan} show={p > 0.7} />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={W_AD} p={p} from={0.1} to={0.4} color={C.amber} label="save post" />
            <Packet pts={W_DQ} p={p} from={0.5} to={0.8} color={C.violet} label="event" />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={W_QF} p={p} from={0.02} to={0.14} color={C.violet} />
            <Packet pts={W_FG} p={p} from={0.15} to={0.3} color={C.amber} label="followers?" />
            <Packet pts={rev(W_FG)} p={p} from={0.32} to={0.48} color={C.amber} label="Ana, You" />
            {ROWS.map((r, i) => <Packet key={r.n} pts={fan(r.y)} p={p} from={0.5 + i * 0.1} to={0.68 + i * 0.1} color={C.violet} label="id" />)}
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_VF} p={p} from={0.05} to={0.22} color={C.green} label="open" />
            <Packet pts={W_FC} p={p} from={0.25} to={0.55} color={C.green} label="my list" />
            <Packet pts={rev(W_FC)} p={p} from={0.57} to={0.85} color={C.orange} label="candidate IDs" />
            <Pill x={780} y={430} text="+ posts from huge accounts (pulled)" color={C.amber} show={p > 0.5} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={W_FR} p={p} from={0.05} to={0.28} color={C.pink} label="candidates" />
            <Packet pts={W_RF} p={p} from={0.3} to={0.5} color={C.pink} label="best 20" />
            <Packet pts={W_FD} p={p} from={0.55} to={0.85} color={C.amber} label="hydrate" />
            <Pill x={780} y={430} text="IDs → author, image URL, counts" color={C.amber} show={p > 0.6} />
          </>
        )}
        {s === 5 && (
          <>
            <Packet pts={rev(W_VF)} p={p} from={0.1} to={0.35} color={C.green} label="page 1 + cursor" />
            <Packet pts={W_VF} p={p} from={0.45} to={0.65} color={C.green} label="after cursor" />
            <Pill x={560} y={400} text="no “page 3” drift: the cursor is stable" color={C.green} show={p > 0.3} />
            <Pill x={560} y={545} text="images arrive from the CDN" color={C.cyan} show={p > 0.6} />
          </>
        )}
      </g>
    );
  },
};
