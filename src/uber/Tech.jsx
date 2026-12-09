import Chapter from './Chapter.jsx';
import Flow from './Flow.jsx';
import HexLab from './HexLab.jsx';
import MatchLab from './MatchLab.jsx';
import { Badge, Sources } from './Badge.jsx';

const CHOICES = [
  { what: 'H3 hexagonal grid', instead: 'Geohash or a quadtree (the usual video answer)', why: 'Every neighbour of a hexagon is the same distance away, and 16 resolutions allow coarse or fine areas.', price: 'Small hexagons do not fit exactly inside big ones, and the grid needs 12 pentagons.', level: 'documented', src: 'h3' },
  { what: 'Own push platform', instead: 'Apps polling the API', why: '80% of gateway requests had been polling, and offers must arrive at once.', price: 'Millions of long-lived connections to keep healthy.', level: 'documented', src: 'push' },
  { what: 'Batched matching', instead: 'Nearest free driver, first come', why: 'Pairing several riders and drivers together lowers the average wait.', price: 'Each request waits a few seconds, and one rider can end up worse off.', level: 'documented', src: 'matching' },
  { what: 'Routing engine plus a model', instead: 'Shortest path alone', why: 'A model that predicts the engine’s error can learn from new signals without rebuilding the engine.', price: 'Two systems to run, with only milliseconds to answer.', level: 'documented', src: 'eta' },
  { what: 'Schemaless on MySQL', instead: 'Cassandra, Riak or MongoDB, which were evaluated', why: 'Needed to add capacity with servers, keep accepting writes and trust it in operation, on a deadline.', price: 'Uber had to build and run its own datastore.', level: 'documented', src: 'schemaless' },
  { what: 'Cloud Spanner for fulfillment', instead: 'CockroachDB, FoundationDB or sharded MySQL, which were benchmarked', why: 'Consistency first: transactions that still scale out, managed by the provider.', price: 'Cost (more again for multi-region) and a deeper cloud dependency.', level: 'documented', src: 'spanner' },
  { what: 'CacheFront', instead: 'More storage nodes, or each team running its own Redis', why: 'Over 40M reads a second, with far fewer cores.', price: 'Cached data is only consistent within seconds.', level: 'documented', src: 'cache' },
  { what: 'Domains over loose services', instead: 'Thousands of microservices that call anything', why: 'One entry point per domain and limits on who may depend on whom.', price: 'Gateways and rules that teams must maintain.', level: 'documented', src: 'doma' },
  { what: 'Kafka, Flink and Pinot', instead: 'Querying the trip database for analytics', why: 'Producers never wait, and many consumers read at their own pace.', price: 'Everything downstream is a little behind.', level: 'documented', src: 'kafka' },
];

export default function Tech() {
  return (
    <Chapter id="ub-choices" eyebrow="🧰 Chapter 4 · Tech choices" title="What was chosen, over what, and at what price"
      lead="Popular system-design videos teach a clean version of Uber. It is a good model. These are the places where Uber’s own writing shows what it did.">
      <div className="panel">
        <div className="ub-head"><h3 className="ub-h3">From a tap to a car</h3><Badge level="general" /></div>
        <Flow id="ub-pipe" width={820} height={230} label="Ride request pipeline: request, find the cell, gather candidates, estimate arrival, pair in a batch, push the offer, accept in a transaction, track the trip"
          nodes={[
            ['req', 80, 40, '🧍 Request', 'pickup + drop', 'user'], ['cell', 250, 40, '⬡ Which cell?', 'grid index', 'work'], ['near', 420, 40, '🚗 Candidates', 'ring by ring', 'work'], ['eta', 590, 40, '🗺️ ETA each', 'roads + model', 'work'],
            ['batch', 740, 105, '🤝 Pair', 'whole batch', 'hot'], ['offer', 590, 180, '📡 Offer', 'pushed, expires', 'new'], ['accept', 420, 180, '🔒 Accept', 'one transaction', 'data'], ['track', 250, 180, '📍 Track', 'live positions', 'new'], ['charge', 80, 180, '💳 Charge', 'queued, retried', 'data'],
          ]}
          edges={[['req', 'cell'], ['cell', 'near'], ['near', 'eta'], ['eta', 'batch'], ['batch', 'offer'], ['offer', 'accept'], ['accept', 'track'], ['track', 'charge', null, 'dashed']]} />
      </div>

      <div className="panel">
        <h3 className="ub-h3">Decisions</h3>
        <div className="ub-decisions">
          {CHOICES.map((c) => (
            <article key={c.what}>
              <b>{c.what}</b> <Badge level={c.level} />
              <dl>
                <dt>Instead of</dt><dd>{c.instead}</dd>
                <dt>Because</dt><dd>{c.why}</dd>
                <dt>The price</dt><dd>{c.price}</dd>
              </dl>
              <Sources keys={[c.src]} />
            </article>
          ))}
        </div>
      </div>

      <HexLab />
      <MatchLab />
    </Chapter>
  );
}
