import { C, Box, Wire, Packet, Pill, Note, Zone, Cross, curve } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const SV = {
  acc: { x: 450, y: 105, i: '👤', l: 'Accounts', c: C.blue },
  cat: { x: 620, y: 105, i: '📚', l: 'Catalogue', c: C.violet },
  play: { x: 450, y: 215, i: '▶️', l: 'Playback', c: C.green },
  rec: { x: 620, y: 215, i: '✨', l: 'Recommendations', c: C.pink },
};
const W_CG = [[155, 260], [195, 260]];
const toSv = (k) => curve([315, 260], [372, SV[k].y], [SV[k].x - 70, SV[k].y]);
const W_CO = curve([395, 465], [200, 470], [100, 296]);
const W_FO = [[795, 465], [565, 465]];
const W_PC = curve([525, 245], [500, 300], [525, 300]);

export default {
  steps: [
    { title: 'Press play', text: 'The request goes through an edge gateway into the cloud “control plane”: services that decide what happens. No video bytes travel this way.', dur: 7 },
    { title: 'Many small services, found by discovery', text: 'The gateway calls several services, each with one job. They find each other through a registry of live instances, and an in-memory cache answers repeat questions in microseconds.', dur: 9 },
    { title: 'Steering: where to stream from', text: 'The playback service checks your right to watch, then returns a ranked list of nearby servers, such as an appliance inside your own internet provider.', dur: 8 },
    { title: 'The data plane delivers the bytes', text: 'The video streams from a cache close to you, not from the cloud. Almost all the traffic stays inside the provider’s network.', dur: 8 },
    { title: 'Fill the caches at quiet hours', text: 'Popular titles are pushed to the appliances during an off-peak window, based on predictions. Evening viewers then find them already there.', dur: 8 },
    { title: 'A dependency fails: degrade gracefully', text: 'Recommendations stop responding. A timeout and circuit breaker trip, the page uses a fallback list, and playback is unaffected.', dur: 10 },
  ],

  draw({ s, p }) {
    const keys = Object.keys(SV);
    const recDead = s === 5 && p > 0.2;
    const use = (k) => (s === 0 ? k === 'play' : s === 1 ? k !== 'play' || p > 0.7 : s === 2 ? k === 'play' : s === 5 ? true : false);
    return (
      <g>
        <Wire pts={W_CG} color={C.blue} on={s === 0 || s === 1 || s === 2 || s === 5} />
        {keys.map((k) => <Wire key={k} pts={toSv(k)} color={SV[k].c} on={use(k) && !(k === 'rec' && recDead)} show={s <= 2 || s === 5} />)}
        <Wire pts={W_CO} color={C.cyan} on={s === 3} show={s >= 2 && s !== 5} />
        <Wire pts={W_FO} color={C.amber} on={s === 4} show={s >= 3 && s !== 5} />

        <Box x={90} y={260} w={130} h={66} icon="📺" label="Your TV" sub="the player" color={C.blue} dim={s === 4} hot={s === 0 && p < 0.2 || s === 3} />
        <Box x={255} y={260} w={120} h={66} icon="🚪" label="API gateway" sub="edge" color={C.orange} hot={s === 0 && p > 0.15 || s === 1} />

        <Zone x={340} y={40} w={375} h={320} color={C.cyan} label="CONTROL PLANE · in the cloud" on={s <= 2 || s === 5} />
        {keys.map((k) => (
          <Box key={k} x={SV[k].x} y={SV[k].y + (k === 'play' || k === 'rec' ? 10 : 0)} w={150} h={56} icon={recDead && k === 'rec' ? '💥' : SV[k].i} label={SV[k].l}
            sub={recDead && k === 'rec' ? 'not responding' : 'microservice'} color={SV[k].c} dead={recDead && k === 'rec'} dim={s >= 3 && s !== 5} hot={use(k) && p > 0.15 && !(k === 'rec' && recDead)} />
        ))}
        <Box x={535} y={315} w={190} h={52} db label="EVCache" sub="in-memory cache" color={C.amber} dim={s >= 3 && s !== 5} hot={s === 1 && p > 0.5} />
        <Wire pts={[[450, 258], [450, 290], [440, 305]]} color={C.amber} on={s === 1 && p > 0.5} show={s === 1} arrow={false} />

        <Zone x={340} y={385} w={640} h={160} color={C.green} label="DATA PLANE · video delivery network" show={s >= 2 && s !== 5} on={s === 3 || s === 4} />
        <Box x={480} y={470} w={170} h={64} icon="🗄️" label="Cache appliance" sub="inside your ISP" color={C.green} show={s >= 2 && s !== 5} hot={s === 3 || s === 4} />
        <Box x={880} y={470} w={170} h={64} icon="🎞️" label="Fill source" sub="encoded masters" color={C.amber} show={s >= 3 && s !== 5} hot={s === 4} />

        {s === 0 && (
          <>
            <Packet pts={W_CG} p={p} from={0.05} to={0.2} color={C.blue} label="play" />
            <Packet pts={toSv('play')} p={p} from={0.22} to={0.55} color={C.green} label="can this user play?" />
            <Pill x={560} y={405} text="control plane: decisions, not bytes" color={C.cyan} show={p > 0.6} />
          </>
        )}
        {s === 1 && (
          <>
            {['acc', 'cat', 'rec'].map((k, i) => <Packet key={k} pts={toSv(k)} p={p} from={0.1 + i * 0.1} to={0.4 + i * 0.1} color={SV[k].c} />)}
            <Pill x={535} y={385} text="registry: which instances are alive?" color={C.violet} show={p > 0.4} />
            <Pill x={535} y={248} text="cache hit: no database call" color={C.amber} show={p > 0.6} size={11} />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={rev(toSv('play'))} p={p} from={0.1} to={0.4} color={C.green} label="stream from:" />
            <Packet pts={rev(W_CG)} p={p} from={0.42} to={0.6} color={C.green} />
            <Pill x={560} y={450} text="1. in-ISP appliance 2. nearby site 3. regional" color={C.green} show={p > 0.5} size={11.5} />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_CO} p={p} from={0.05} to={0.45} color={C.cyan} label="segment" />
            <Packet pts={W_CO} p={p} from={0.35} to={0.75} color={C.cyan} label="segment" />
            <Pill x={820} y={405} text="bytes never touch the cloud" color={C.green} show={p > 0.5} />
          </>
        )}
        {s === 4 && (
          <>
            <Pill x={820} y={405} text="🌙 off-peak fill window" color={C.amber} show size={13} />
            <Packet pts={W_FO} p={p} from={0.1} to={0.45} color={C.amber} label="popular title" />
            <Packet pts={W_FO} p={p} from={0.4} to={0.75} color={C.amber} label="new episode" />
            <Note x={90} y={340} size={12} show anchor="middle">viewers asleep</Note>
          </>
        )}
        {s === 5 && (
          <>
            <Cross x={620} y={160} show={recDead} />
            <Pill x={780} y={215} text="timeout → breaker OPEN" color={C.red} show={p > 0.35} size={11.5} />
            <Packet pts={rev(toSv('rec'))} p={p} from={0.55} to={0.8} color={C.amber} label="popular titles" />
            <Pill x={560} y={440} text="page still loads with a fallback list" color={C.green} show={p > 0.7} size={13} />
            <Note x={560} y={475} size={12.5} show={p > 0.7}>Playback is a different service, so it keeps working</Note>
          </>
        )}
      </g>
    );
  },
};
