import { C, Box, Wire, Packet, Pill, Note, Zone, Cross, curve } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const SVC = [
  { n: 'Catalog', i: '📚', y: 80 }, { n: 'Pricing', i: '🏷️', y: 180 }, { n: 'Reviews', i: '⭐', y: 280 },
  { n: 'Recommendations', i: '✨', y: 380 }, { n: 'Cart', i: '🛒', y: 480 },
];
const toSvc = (y) => curve([325, 280], [400, y], [395, y]);

const NODES = [{ id: 1, x: 640, y: 140 }, { id: 2, x: 880, y: 140 }, { id: 3, x: 880, y: 430 }, { id: 4, x: 640, y: 430 }];
const toNode = (n) => curve([345, 280], [(345 + n.x) / 2 + 40, n.y], [n.x - 75, n.y]);

const W_OI = curve([365, 270], [450, 120], [525, 120]);
const W_OP = [[365, 280], [525, 280]];
const W_OS = curve([365, 290], [450, 440], [525, 440]);

export default {
  steps: [
    { title: 'One page, many services', text: 'A product page is built by calling many small services, each owned by its own team: catalog, pricing, reviews, recommendations and the cart.', dur: 8 },
    { title: 'The cart must accept every write', text: 'Cart data is kept in a Dynamo-style store: each cart is copied to several nodes, and the write succeeds without waiting for every one.', dur: 8 },
    { title: 'A node fails: keep writing', text: 'Node 2 is unreachable. The write still succeeds. Another node holds it temporarily and hands it back when node 2 returns; any diverging versions are merged.', dur: 10 },
    { title: 'Checkout: a chain of steps', text: 'An order service coordinates separate services: reserve stock, charge payment, arrange shipping. This flow is a typical pattern, drawn here for teaching.', dur: 9 },
    { title: 'A step fails: undo what was done', text: 'Payment is declined, so the reserved stock is released. Each step has a compensating action (a “saga”), so there is no half-finished order.', dur: 9 },
  ],

  draw({ s, p }) {
    const checkout = s >= 3;
    const dead = s === 2 && p > 0.12 && p < 0.72;
    const back = s === 2 && p >= 0.72;
    const declined = s === 4 && p > 0.3;
    return (
      <g>
        <Box x={80} y={280} w={120} h={64} icon="🧑" label="Customer" color={C.blue} hot={s === 0 && p < 0.15} />

        {/* browse */}
        {s === 0 && (
          <>
            <Box x={250} y={280} w={150} h={64} icon="🧭" label="Page assembly" color={C.orange} hot />
            <Wire pts={[[140, 280], [175, 280]]} color={C.blue} on />
            {SVC.map((v) => <Wire key={v.n} pts={toSvc(v.y)} color={C.orange} on={p > 0.2} />)}
            {SVC.map((v, i) => (
              <Box key={v.n} x={470} y={v.y} w={150} h={54} icon={v.i} label={v.n} color={C.orange} hot={p > 0.25 + i * 0.1 && p < 0.7} />
            ))}
            {SVC.map((v, i) => <Packet key={v.n} pts={toSvc(v.y)} p={p} from={0.15 + i * 0.07} to={0.4 + i * 0.07} color={C.orange} />)}
            <Pill x={780} y={280} text="one page = many calls" color={C.orange} show={p > 0.55} size={14} />
            <Note x={780} y={310} size={12} show={p > 0.6}>each service has its own team and data</Note>
          </>
        )}

        {/* cart on a Dynamo-style store */}
        {(s === 1 || s === 2) && (
          <>
            <Wire pts={[[140, 280], [195, 280]]} color={C.blue} on={s === 1 && p < 0.2} />
            <Box x={270} y={280} w={150} h={64} icon="🛒" label="Cart service" sub="add to cart" color={C.orange} hot={(s === 1 && p < 0.35) || (s === 2 && p < 0.12)} />
            <Zone x={520} y={50} w={450} h={470} color={C.cyan} label="DYNAMO-STYLE STORE · replicated key-value" on />
            {NODES.map((n) => <Wire key={n.id} pts={toNode(n)} color={n.id === 4 && s === 1 ? C.grey : C.cyan} on={(s === 1 && n.id < 4 && p > 0.3) || (s === 2 && p > 0.12 && p < 0.55 && n.id !== 2)} show={!(s === 1 && n.id === 4)} />)}
            {NODES.map((n) => (
              <Box key={n.id} x={n.x} y={n.y} w={140} h={60} db label={`Node ${n.id}`} sub={n.id === 4 && s === 2 && dead ? 'holds hint for 2' : n.id === 2 && dead ? 'unreachable' : 'cart copy'} color={C.cyan} dead={n.id === 2 && dead} dim={n.id === 4 && s === 1} hot={(s === 1 && p > 0.5 && n.id < 4) || (n.id === 4 && s === 2 && dead && p > 0.35)} />
            ))}
            {s === 1 && (
              <>
                <Packet pts={[[140, 280], [195, 280]]} p={p} from={0.02} to={0.2} color={C.blue} label="add item" />
                {NODES.filter((n) => n.id < 4).map((n, i) => <Packet key={n.id} pts={toNode(n)} p={p} from={0.3 + i * 0.05} to={0.65 + i * 0.05} color={C.cyan} label="write" />)}
                <Pill x={270} y={400} text="success without waiting for all" color={C.green} show={p > 0.75} />
              </>
            )}
            {s === 2 && (
              <>
                <Cross x={880} y={95} show={dead} />
                {[1, 3].map((id, i) => <Packet key={id} pts={toNode(NODES[id - 1])} p={p} from={0.15 + i * 0.05} to={0.4 + i * 0.05} color={C.cyan} label="write" />)}
                <Packet pts={toNode(NODES[3])} p={p} from={0.25} to={0.5} color={C.amber} label="held for node 2" />
                <Pill x={270} y={400} text="write accepted ✓" color={C.green} show={p > 0.5} />
                <Packet pts={[[640, 400], [740, 285], [820, 175]]} p={p} from={0.74} to={0.95} color={C.amber} label="hand back" />
                <Note x={745} y={500} size={12} show={back}>Diverging copies are merged. A removed item can reappear.</Note>
              </>
            )}
          </>
        )}

        {/* checkout saga */}
        {checkout && (
          <>
            <Wire pts={[[140, 280], [195, 280]]} color={C.blue} on={s === 3 && p < 0.12} />
            <Box x={290} y={280} w={150} h={70} icon="🧾" label="Order service" sub="coordinates steps" color={C.orange} hot />
            <Wire pts={W_OI} color={C.amber} on={(s === 3 && p > 0.12 && p < 0.4) || (s === 4 && p > 0.7)} />
            <Wire pts={W_OP} color={C.green} on={(s === 3 && p > 0.4 && p < 0.65) || (s === 4 && p > 0.12 && p < 0.35)} />
            <Wire pts={W_OS} color={C.cyan} on={s === 3 && p > 0.65} show={s === 3} />
            <Box x={600} y={120} w={150} h={64} icon="📦" label="Inventory" sub={s === 4 && p > 0.7 ? 'stock released' : s === 3 && p > 0.25 || s === 4 ? 'stock reserved' : 'reserve stock'} color={C.amber} hot={(s === 3 && p > 0.12 && p < 0.4) || (s === 4 && p > 0.7)} />
            <Box x={600} y={280} w={150} h={64} icon="💳" label="Payment" sub={declined ? 'declined' : 'charge card'} color={C.green} dead={declined} hot={(s === 3 && p > 0.4 && p < 0.65) || (s === 4 && p > 0.12 && p < 0.3)} />
            <Box x={600} y={440} w={150} h={64} icon="🚚" label="Shipping" sub="arrange delivery" color={C.cyan} dim={s === 4} hot={s === 3 && p > 0.65} />
            {s === 3 && (
              <>
                <Packet pts={[[140, 280], [195, 280]]} p={p} from={0.02} to={0.12} color={C.blue} label="place order" />
                <Packet pts={W_OI} p={p} from={0.14} to={0.4} color={C.amber} label="reserve" />
                <Packet pts={W_OP} p={p} from={0.42} to={0.65} color={C.green} label="charge" />
                <Packet pts={W_OS} p={p} from={0.67} to={0.92} color={C.cyan} label="ship" />
                <Pill x={820} y={120} text="step 1 ✓" color={C.green} show={p > 0.4} />
                <Pill x={820} y={280} text="step 2 ✓" color={C.green} show={p > 0.65} />
              </>
            )}
            {s === 4 && (
              <>
                <Packet pts={W_OP} p={p} from={0.12} to={0.32} color={C.green} label="charge" />
                <Cross x={600} y={225} show={declined} />
                <Packet pts={rev(W_OP)} p={p} from={0.42} to={0.6} color={C.red} label="failed" />
                <Packet pts={W_OI} p={p} from={0.68} to={0.9} color={C.amber} label="release stock" />
                <Pill x={820} y={200} text="order cancelled cleanly" color={C.amber} show={p > 0.85} />
              </>
            )}
            <Pill x={290} y={520} text="illustrative flow, not Amazon’s actual system" color={C.grey} size={11.5} />
          </>
        )}
      </g>
    );
  },
};
