import { C, Box, Wire, Packet, Pill, Note, Zone, curve } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const M = [
  { id: 'cf', y: 140, i: '👥', n: 'Collaborative filtering', sub: 'similar listeners', color: C.green },
  { id: 'nlp', y: 225, i: '📝', n: 'Text & context', sub: 'what is written about music', color: C.violet },
  { id: 'au', y: 310, i: '🎼', n: 'Audio analysis', sub: 'what it sounds like', color: C.pink },
];
const W_PE = [[165, 262], [250, 200]];
const toM = (y) => curve([410, 200], [450, y], [495, y]);
const fromM = (y) => curve([715, y], [770, y], [800, 225]);
const W_TOP = [[880, 190], [880, 28], [100, 28], [100, 245]];
const W_CACHE = [[100, 315], [100, 480], [515, 480]];
const W_AUDIO = [[685, 480], [770, 480]];

export default {
  steps: [
    { title: 'Everything you do is an event', text: 'Plays, skips, saves and playlist adds flow from the app into an event pipeline. This is the raw material for every recommendation.', dur: 7 },
    { title: 'Learn from similar listeners', text: 'Collaborative filtering looks for patterns: people who play what you play also play these other tracks. It is powerful but needs listening history.', dur: 8 },
    { title: 'Add text and audio', text: 'Text models relate artists and songs through what is written about them. Audio analysis listens to the track itself, which helps a brand-new song with zero plays (the “cold start”).', dur: 10 },
    { title: 'Blend, then precompute', text: 'The signals are combined into a ranked list per user. The heavy work runs ahead of time and the result is stored.', dur: 8 },
    { title: 'Serving is a simple read', text: 'Opening your playlist just reads the stored list, so it appears instantly, however heavy the computation was.', dur: 7 },
    { title: 'Streaming: audio from nearby caches', text: 'Pressing play fetches audio in small chunks. Popular chunks come from a nearby cache, so playback starts fast. Exact delivery details at Spotify are not shown here.', dur: 9 },
  ],

  draw({ s, p }) {
    const modelsOn = (id) => (s === 1 && id === 'cf') || (s === 2 && id !== 'cf') || (s === 3);
    return (
      <g>
        <Wire pts={W_PE} color={C.cyan} on={s === 0} />
        {M.map((m) => <Wire key={m.id} pts={toM(m.y)} color={m.color} on={modelsOn(m.id) && s !== 3} show={s >= 1} />)}
        {M.map((m) => <Wire key={`o${m.id}`} pts={fromM(m.y)} color={m.color} on={s === 3} show={s >= 3} />)}
        <Wire pts={W_TOP} color={C.green} on={s === 4} show={s >= 4} />
        <Wire pts={W_CACHE} color={C.cyan} on={s === 5} show={s >= 5} />
        <Wire pts={W_AUDIO} color={C.cyan} on={s === 5} show={s >= 5} />

        <Box x={100} y={280} w={130} h={68} icon="📱" label="Your app" sub="play · skip · save" color={C.blue} hot={s === 0 || s === 4 || s === 5} />
        <Box x={330} y={170} w={150} h={64} icon="🌊" label="Event pipeline" sub="logs every action" color={C.cyan} hot={s === 0} />
        <Zone x={480} y={60} w={250} h={330} color={C.orange} label="TASTE MODELS" on={s >= 1 && s <= 3} show={s >= 1} />
        {M.map((m) => (
          <Box key={m.id} x={605} y={m.y + 15} w={215} h={62} icon={m.i} label={m.n} sub={m.sub} color={m.color} show={s >= 1} hot={modelsOn(m.id) && p > 0.2} dim={s === 1 && m.id !== 'cf'} />
        ))}
        <Box x={880} y={225} w={140} h={70} db label="Playlist store" sub="one list per user" color={C.orange} show={s >= 3} hot={s === 3 && p > 0.5} />
        <Box x={600} y={480} w={170} h={62} icon="🗂️" label="Nearby cache" sub="popular chunks" color={C.cyan} show={s >= 5} hot={s === 5} />
        <Box x={880} y={480} w={140} h={62} icon="🎵" label="Audio store" sub="all tracks" color={C.green} show={s >= 5} hot={s === 5 && p > 0.7} />

        {s === 0 && ['play', 'skip', 'save'].map((e, i) => <Packet key={e} pts={W_PE} p={p} from={0.05 + i * 0.22} to={0.3 + i * 0.22} color={C.cyan} label={e} />)}
        {s === 1 && (
          <>
            <Packet pts={toM(M[0].y)} p={p} from={0.1} to={0.45} color={C.green} label="listening history" />
            <Pill x={605} y={430} text="people like you also played…" color={C.green} show={p > 0.55} />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={toM(M[1].y)} p={p} from={0.1} to={0.4} color={C.violet} label="text" />
            <Packet pts={toM(M[2].y)} p={p} from={0.1} to={0.4} color={C.pink} label="audio" />
            <Pill x={330} y={300} text="🆕 new track · 0 plays" color={C.pink} show={p > 0.45} />
            <Pill x={605} y={430} text="audio still places it near similar songs" color={C.pink} show={p > 0.65} />
          </>
        )}
        {s === 3 && (
          <>
            {M.map((m, i) => <Packet key={m.id} pts={fromM(m.y)} p={p} from={0.1 + i * 0.08} to={0.45 + i * 0.08} color={m.color} label="scores" />)}
            <Pill x={880} y={330} text="computed ahead of time" color={C.orange} show={p > 0.6} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={W_TOP} p={p} from={0.1} to={0.7} color={C.green} label="your playlist" />
            <Pill x={470} y={440} text="a read, not a computation" color={C.green} show={p > 0.7} />
          </>
        )}
        {s === 5 && (
          <>
            <Packet pts={W_CACHE} p={p} from={0.05} to={0.3} color={C.blue} label="play" />
            <Packet pts={rev(W_CACHE)} p={p} from={0.35} to={0.6} color={C.cyan} label="chunk 1" />
            <Packet pts={rev(W_CACHE)} p={p} from={0.5} to={0.75} color={C.cyan} label="chunk 2" />
            <Packet pts={W_AUDIO} p={p} from={0.65} to={0.9} color={C.green} label="cache miss" />
            <Note x={340} y={535} size={12} show={p > 0.4}>next chunks arrive while the first one plays</Note>
          </>
        )}
      </g>
    );
  },
};
