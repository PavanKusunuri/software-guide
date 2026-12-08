import { C, Box, Wire, Packet, Pill, Note, Cross, seg, ease, lerp } from '../engine.jsx';

const CX = 500;
const CY = 285;
const PLUGS = [
  { id: 'git', icon: '🌿', label: 'Git', color: C.orange, x: 215, y: 120, from: [-120, 60], sock: [420, 230] },
  { id: 'py', icon: '🐍', label: 'Python', color: C.green, x: 785, y: 120, from: [1120, 60], sock: [580, 230] },
  { id: 'lint', icon: '🧹', label: 'Linter', color: C.cyan, x: 215, y: 450, from: [-120, 520], sock: [420, 340] },
  { id: 'theme', icon: '🎨', label: 'Theme', color: C.pink, x: 785, y: 450, from: [1120, 520], sock: [580, 340] },
];
const AI = { id: 'ai', icon: '🤖', label: 'AI helper', color: C.violet, x: 500, y: 80, from: [500, -80], sock: [500, 215] };

export default {
  steps: [
    { title: 'A deliberately small core', text: 'The core does only what every use needs, such as opening files and managing plug-ins. It also publishes extension points: the sockets.' },
    { title: 'Features plug in', text: 'Each feature is a separate module that registers itself against an extension point. Install only what you need.', dur: 7 },
    { title: 'The core routes the work', text: 'You save a Python file. The core looks up its registry and calls whichever plug-ins signed up for “on save”.', dur: 8 },
    { title: 'Add features without surgery', text: 'A new plug-in appears, even one written by a stranger. The core is not modified, rebuilt or re-released.' },
    { title: 'A bad plug-in stays outside', text: 'Run plug-ins in a separate process and a crash does not take the core with it. The core restarts the plug-in.', dur: 7 },
    { title: 'The core contract is precious', text: 'Thousands of plug-ins depend on the extension API. Change it carelessly and they all break, so version it and keep it small.' },
  ],

  draw({ s, p }) {
    const crashed = s === 4 && p > 0.15 && p < 0.65;
    const list = [...PLUGS, AI];
    const installed = (i) => (s === 0 ? 0 : s === 1 ? ease(seg(p, i * 0.18, i * 0.18 + 0.3)) : 1);
    const aiT = s < 3 ? 0 : s === 3 ? ease(seg(p, 0.15, 0.55)) : 1;

    return (
      <g>
        {/* wires core <-> plugin */}
        {list.map((q, i) => {
          const t = q.id === 'ai' ? aiT : installed(i);
          const on = (s === 2 && (q.id === 'lint' || q.id === 'git' || q.id === 'py')) || (s === 3 && q.id === 'ai') || (s === 5);
          const bad = s === 4 && q.id === 'lint' && p > 0.15 && p < 0.65;
          return <Wire key={q.id} pts={[q.sock, [q.x, q.y]]} color={bad ? C.red : s === 5 ? C.amber : q.color} show={t > 0.95} on={on} arrow={false} width={3} />;
        })}

        {/* core */}
        <circle cx={CX} cy={CY} r={132} fill="none" stroke={C.amber} strokeDasharray="5 9" strokeOpacity={s === 5 || s === 0 ? 0.9 : 0.3} className="ax-spin" style={{ transformOrigin: `${CX}px ${CY}px` }} />
        <circle cx={CX} cy={CY} r={104} fill="#10152a" stroke={C.blue} strokeWidth="3" style={{ filter: `drop-shadow(0 0 ${s === 2 || s === 4 ? 24 : 12}px ${C.blue}aa)` }} />
        <circle cx={CX} cy={CY} r={104} fill={C.blue} opacity=".1" />
        <Note x={CX} y={CY - 34} size={28} color="#fff">⚙️</Note>
        <Note x={CX} y={CY - 2} size={18} color="#fff" bold>CORE</Note>
        <Note x={CX} y={CY + 20} size={12} color="#cdd3e1">files · windows · events</Note>
        <Note x={CX} y={CY + 38} size={12} color="#cdd3e1">plug-in registry</Note>

        {/* sockets */}
        {list.map((q, i) => (
          <g key={q.id} transform={`translate(${q.sock[0]},${q.sock[1]})`} opacity={q.id === 'ai' && s < 3 ? 0.55 : 1}>
            <rect x={-10} y={-10} width={20} height={20} rx={6} fill="#07080f" stroke={C.amber} strokeWidth="2.5" />
            <circle r="3.5" fill={C.amber} className={s === 0 ? 'ax-blink' : undefined} style={{ animationDelay: `${i * 0.15}s` }} />
          </g>
        ))}

        {list.map((q, i) => {
          const t = q.id === 'ai' ? aiT : installed(i);
          const x = lerp(q.from[0], q.x, t);
          const y = lerp(q.from[1], q.y, t);
          const dead = q.id === 'lint' && crashed;
          const hot = (s === 2 && ((q.id === 'py' && p > 0.35 && p < 0.55) || (q.id === 'lint' && p > 0.55 && p < 0.78) || (q.id === 'git' && p > 0.78)))
            || (s === 3 && q.id === 'ai' && p > 0.55) || (s === 4 && q.id === 'lint' && p >= 0.65);
          return <Box key={q.id} x={x} y={y} w={160} h={68} icon={q.icon} label={q.label} sub={dead ? 'crashed' : s === 4 && q.id === 'lint' && p >= 0.65 ? 'restarted ✓' : 'plug-in'} color={q.color} show={t > 0.01} hot={hot} dead={dead} />;
        })}

        <Pill x={500} y={500} text="🟨 = extension point" color={C.amber} show={s === 0} size={13} />

        {s === 2 && (
          <>
            <Packet pts={[[40, 285], [396, 285]]} p={p} from={0.02} to={0.22} color={C.blue} label="💾 save app.py" />
            <Packet pts={[[580, 230], [785, 120]]} p={p} from={0.25} to={0.42} color={C.green} label="format()" />
            <Packet pts={[[420, 340], [215, 450]]} p={p} from={0.48} to={0.65} color={C.cyan} label="check()" />
            <Packet pts={[[420, 230], [215, 120]]} p={p} from={0.7} to={0.86} color={C.orange} label="status()" />
          </>
        )}
        {s === 3 && <Pill x={500} y={500} text="core release needed: none ✓" color={C.green} show={p > 0.6} size={14} />}
        {s === 4 && (
          <>
            <Cross x={318} y={395} show={crashed} />
            <Packet pts={[[40, 285], [396, 285]]} p={p} from={0.3} to={0.5} color={C.green} label="keep typing" />
            <Pill x={500} y={500} text="core still responsive ✓" color={C.green} show={p > 0.35} size={14} />
            <Packet pts={[[420, 340], [215, 450]]} p={p} from={0.52} to={0.66} color={C.blue} label="restart" />
          </>
        )}
        {s === 5 && list.map((q, i) => <Packet key={q.id} pts={[q.sock, [q.x, q.y]]} p={p} from={0.1 + i * 0.08} to={0.5 + i * 0.08} color={C.amber} r={5} />)}
        <Pill x={500} y={500} text="extension API v1 · don’t break it" color={C.amber} show={s === 5 && p > 0.3} size={14} />
      </g>
    );
  },
};
