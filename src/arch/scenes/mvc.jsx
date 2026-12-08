import { C, Box, Wire, Packet, Pill, Note, curve } from '../engine.jsx';

const USER_TO_C = curve([128, 250], [200, 90], [418, 90]);
const C_TO_M = curve([582, 95], [790, 105], [800, 340]);
const M_TO_V = curve([720, 420], [570, 500], [440, 420]);
const V_TO_USER = curve([260, 420], [120, 420], [90, 320]);
const C_TO_V = curve([470, 131], [370, 220], [352, 352]);

/* little rendered screen, so you can see the View change */
function Screen({ x, y, title, likes, hot, show = true, kind }) {
  const w = kind === 'phone' ? 104 : 170;
  return (
    <g className="ax-t" style={{ transform: `translate(${x}px, ${y}px) scale(${show ? (hot ? 1.07 : 1) : 0.5})`, opacity: show ? 1 : 0 }}>
      <rect x={-w / 2} y={-62} width={w} height={124} rx={kind === 'phone' ? 18 : 10} fill="#0f1324" stroke={C.cyan} strokeWidth="1.8" style={{ filter: `drop-shadow(0 0 ${hot ? 16 : 4}px ${C.cyan}88)` }} />
      <rect x={-w / 2 + 8} y={-54} width={w - 16} height={18} rx={6} fill="rgba(255,255,255,.08)" />
      <text y={-41} textAnchor="middle" fontSize="11" fontWeight="700" fill={C.cyan}>{title}</text>
      {kind === 'json' ? (
        <text textAnchor="middle" fontSize="12.5" fontFamily="ui-monospace, Menlo, monospace" fill="#ffd9a8">
          <tspan x="0" y="-8">{'{'}</tspan>
          <tspan x="0" y="14">{`"likes": ${likes}`}</tspan>
          <tspan x="0" y="36">{'}'}</tspan>
        </text>
      ) : (
        <>
          <text y={2} textAnchor="middle" fontSize="28">❤️</text>
          <text y={34} textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff">{likes}</text>
          <text y={50} textAnchor="middle" fontSize="10.5" fill="#9aa4b8">likes</text>
        </>
      )}
    </g>
  );
}

export default {
  steps: [
    { title: 'Three roles', text: 'Model holds data and rules. View draws it. Controller translates user actions into calls on the model. None of them does another’s job.' },
    { title: 'Input goes to the Controller', text: 'The user taps “like”. The view does not change any data itself: the action is routed to the controller, which decides what it means.' },
    { title: 'Controller updates the Model', text: 'The controller calls the model. The model applies the rules (“one like per user”) and changes its state: 41 becomes 42.' },
    { title: 'The View reflects the Model', text: 'The view is notified (or the controller selects it, in server frameworks), reads the new state and re-renders. The user sees 42.' },
    { title: 'Many views, one truth', text: 'Because the model knows nothing about screens, you can add a mobile view or a JSON API on top without touching a single business rule.', dur: 8 },
    { title: 'Teams work side by side', text: 'A designer can redesign the view while a developer changes the model’s rules. The seam between them keeps the changes from colliding.' },
  ],

  draw({ s, p }) {
    const likes = s < 2 || (s === 2 && p < 0.75) ? 41 : 42;
    const multi = s === 4;
    return (
      <g>
        <Wire pts={USER_TO_C} color={C.pink} on={s === 1} />
        <Wire pts={C_TO_M} color={C.violet} on={s === 2} />
        <Wire pts={M_TO_V} color={C.green} on={s === 3 || multi} />
        <Wire pts={V_TO_USER} color={C.cyan} on={s === 3} show={!multi} />
        <Wire pts={C_TO_V} color={C.violet} dashed show={s === 0 || s === 3} />

        <Box x={90} y={280} w={104} h={70} label="🧑 User" sub="taps & reads" color={C.pink} hot={s === 1 && p < 0.25} />
        <Box x={500} y={95} w={168} h={72} icon="🎮" label="Controller" sub="handles input" color={C.violet} hot={(s === 1 && p > 0.55) || (s === 2 && p < 0.3)} />
        <Box x={800} y={390} w={170} h={92} db icon="🧠" label="Model" sub={`likes = ${likes}`} color={C.green} hot={(s === 2 && p > 0.65) || (multi && p < 0.25) || (s === 5 && p > 0.5)} />

        <Screen x={multi ? 175 : 350} y={420} title="Web view" likes={likes} hot={(s === 3 && p > 0.5) || (multi && p > 0.5) || (s === 5 && p < 0.5)} />
        <Screen x={multi ? 345 : 350} y={420} title="Mobile" kind="phone" likes={42} show={multi && p > 0.08} hot={multi && p > 0.65} />
        <Screen x={multi ? 505 : 350} y={420} title="REST API" kind="json" likes={42} show={multi && p > 0.2} hot={multi && p > 0.8} />

        <Note x={350} y={510} color={C.cyan} bold show={!multi}>VIEW</Note>

        {s === 1 && <Packet pts={USER_TO_C} p={p} from={0.12} to={0.7} color={C.pink} label="tap ❤️" />}
        {s === 2 && <Packet pts={C_TO_M} p={p} from={0.1} to={0.7} color={C.violet} label="post.like(user)" />}
        {s === 3 && (
          <>
            <Packet pts={M_TO_V} p={p} from={0.05} to={0.45} color={C.green} label="changed!" />
            <Packet pts={V_TO_USER} p={p} from={0.55} to={0.9} color={C.cyan} label="42" />
          </>
        )}
        {multi && [
          [[720, 420], [600, 540], [230, 505]],
          [[720, 400], [600, 300], [385, 355]],
          [[720, 410], [650, 390], [592, 420]],
        ].map((q, i) => <Packet key={i} pts={curve(...q)} p={p} from={0.2 + i * 0.12} to={0.55 + i * 0.12} color={C.green} />)}

        <Pill x={500} y={170} text="decides what the action means" color={C.violet} show={s === 1 && p > 0.72} />
        <Pill x={800} y={475} text="rule: one like per user ✓" color={C.green} show={s === 2 && p > 0.75} />
        <Pill x={350} y={330} text="re-render" color={C.cyan} show={s === 3 && p > 0.48} />
        <Pill x={350} y={310} text="🎨 designer edits here" color={C.pink} show={s === 5 && p > 0.15} />
        <Pill x={800} y={290} text="👩‍💻 developer edits here" color={C.green} show={s === 5 && p > 0.45} />
        <Note x={500} y={265} size={15} color="#cdd3e1" bold show={s === 0 && p > 0.45}>data ≠ presentation ≠ input</Note>
      </g>
    );
  },
};
