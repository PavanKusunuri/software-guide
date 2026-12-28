// Case study: a live cricket final. Huge read traffic, every update shown once and in order.

function run(scenario, on) {
  const s = { wickets: 0, score: 180, dbQueries: 0, missed: 0 };
  const steps = [];
  const say = (from, to, text, kind = 'ok') => steps.push({ from, to, text, kind, state: { ...s } });
  let ok = true;

  if (scenario === 'duplicate') {
    say('scorer', 'log', 'Event #41: WICKET');
    s.wickets = 1; say('log', 'phone', 'Phone shows 1 wicket');
    say('scorer', 'log', 'Scorer got no reply and sends #41 again', 'warn');
    if (on.seq) say('phone', 'phone', 'Already applied #41: ignore', 'guard');
    else { s.wickets = 2; say('log', 'phone', 'Phone shows 2 wickets', 'bad'); }
    ok = s.wickets === 1;
  }

  if (scenario === 'order') {
    s.score = 186; say('log', 'phone', 'Update #43: score 186');
    say('log', 'phone', 'Update #42 (score 182) arrives late through another server', 'warn');
    if (on.seq) say('phone', 'phone', '#42 is older than #43: ignore', 'guard');
    else { s.score = 182; say('phone', 'phone', 'Score goes backwards', 'bad'); }
    ok = s.score === 186;
  }

  if (scenario === 'reconnect') {
    say('phone', 'push', 'Phone enters a tunnel, connection drops', 'warn');
    s.missed = 3; say('log', 'push', 'Events #44, #45, #46 happen');
    say('phone', 'push', on.replay ? 'Reconnects: “I have up to #43”' : 'Reconnects');
    if (on.replay) { s.missed = 0; s.score = 196; say('push', 'phone', 'Replays #44 to #46 from the log', 'guard'); }
    else say('push', 'phone', 'Only new events are sent. Three balls are lost.', 'bad');
    ok = s.missed === 0;
  }

  if (scenario === 'stampede') {
    say('cache', 'cache', 'The hottest key, the scorecard, expires', 'warn');
    say('phone', 'api', '10,000 requests arrive in the next 50 ms');
    if (on.single) {
      s.dbQueries = 1; say('api', 'db', 'One request refreshes; the rest wait or get the old copy', 'guard');
      say('db', 'cache', 'Cache refilled');
    } else {
      s.dbQueries = 10000; say('api', 'db', '10,000 misses run the same query', 'bad');
      say('db', 'phone', 'Database stalls, scores freeze for everyone', 'bad');
    }
    ok = s.dbQueries <= 1;
  }

  return { steps, ok };
}

const nodes = [
  { id: 'users', icon: '📱', label: 'Fans', x: 80, y: 200 },
  { id: 'cdn', icon: '🌍', label: 'CDN edge', x: 260, y: 80 },
  { id: 'push', icon: '📡', label: 'Push servers', x: 260, y: 320 },
  { id: 'api', icon: '🖥️', label: 'Score API', x: 460, y: 200 },
  { id: 'cache', icon: '⚡', label: 'Cache', x: 660, y: 100 },
  { id: 'db', icon: '🗄️', label: 'Match DB', x: 870, y: 100 },
  { id: 'log', icon: '📜', label: 'Event log', x: 660, y: 320 },
  { id: 'scorer', icon: '🏏', label: 'Scorer', x: 870, y: 320 },
];
const edges = [['users', 'cdn'], ['users', 'push'], ['users', 'api', ['cdn', 'push']], ['cdn', 'api'], ['api', 'cache'], ['cache', 'db'], ['api', 'db', ['cache']], ['scorer', 'log'], ['log', 'push'], ['scorer', 'api']];

export default {
  id: 'livematch', icon: '🏏', name: 'Live Match', accent: '#b57bff',
  tag: '30 million watching one score',
  headline: 'One wicket. 30 million phones. Under two seconds.',
  story: 'A cricket final. A handful of writes per minute, an ocean of reads, and a traffic spike on every wicket. The score must never show twice, go backwards or freeze.',
  facts: [['Concurrent fans', '30 million'], ['Writes', 'a few per minute'], ['Freshness', 'under 2 s']],
  nodes, edges,
  grow: {
    start: ['users', 'api', 'db', 'scorer'],
    stages: [
      { hot: 'db', traffic: '5k fans', title: 'Every phone queries the database', symptom: 'Phones poll each second; the database runs the same query thousands of times.',
        add: ['cache'], options: [
          { name: 'Cache the scorecard', right: true, why: 'One answer, computed once, reused by everyone. The classic case for a cache.' },
          { name: 'Read replicas', why: 'Works, but you would buy many machines to repeat one identical query.' },
          { name: 'Shard the database', why: 'There is one match. All reads go to one shard.' },
        ] },
      { hot: 'api', traffic: '200k fans', title: 'API servers saturated by identical replies', symptom: 'The cache is fine; the servers in front of it are not.',
        add: ['cdn'], options: [
          { name: 'CDN with a 1-second TTL', right: true, why: 'Even one second of edge caching turns hundreds of thousands of requests into one per edge location.' },
          { name: 'Ten times more API servers', why: 'It works and costs far more, to send the same bytes.' },
          { name: 'Poll every 30 seconds', why: 'That breaks the two-second promise.' },
        ] },
      { hot: 'api', traffic: '2M fans', title: 'Wickets appear late, batteries drain', symptom: 'Most polls return “nothing changed”.',
        add: ['push'], options: [
          { name: 'Push servers (SSE / WebSocket)', right: true, why: 'Send only when something happens. You now manage millions of open connections, so plan for reconnects.' },
          { name: 'Poll every 100 ms', why: 'Ten times the traffic for the same news.' },
          { name: 'A queue between phone and API', why: 'Queues buffer work; they do not deliver to phones.' },
        ] },
      { hot: 'push', traffic: '10M fans', title: 'Reconnecting phones miss balls', symptom: 'Push servers restart and clients see gaps and repeats.',
        add: ['log'], options: [
          { name: 'Ordered event log with sequence numbers', right: true, why: 'Every update has a number. A phone asks for “everything after 43” and ignores what it has seen.' },
          { name: 'Keep events in push-server memory', why: 'It vanishes with the server that restarted.' },
          { name: 'Let the phone reload the page', why: 'Millions of reloads at once is its own outage.' },
        ] },
    ],
  },
  once: {
    actors: [['scorer', '🏏 Scorer'], ['log', '📜 Log'], ['push', '📡 Push'], ['phone', '📱 Phone'], ['api', '🖥️ API'], ['cache', '⚡ Cache'], ['db', '🗄️ DB']],
    scenarios: [['duplicate', 'Sent twice'], ['order', 'Out of order'], ['reconnect', 'Tunnel reconnect'], ['stampede', 'Cache stampede']],
    guards: [
      ['seq', 'Sequence numbers', 'Ignore old and repeated events'],
      ['replay', 'Replay from offset', 'Catch up after reconnect'],
      ['single', 'Single-flight refresh', 'One miss does the work'],
    ],
    counters: [['wickets', 'Wickets shown'], ['score', 'Score shown'], ['missed', 'Balls missed'], ['dbQueries', 'DB queries']],
    target: null,
    lesson: 'Number your events. A receiver that knows the last number it saw can drop repeats, reject stale data and ask for what it missed.',
    run,
  },
  surge: {
    unit: 'requests/s', max: 1000000, start: 20000, sloMs: 300,
    flows: [
      { id: 'poll', label: 'polls', share: 0.6, path: ['cdn', 'api', 'cache', 'db'] },
      { id: 'live', label: 'live updates', share: 0.4, path: ['push', 'api', 'cache', 'db'] },
    ],
    nodes: [
      { id: 'cdn', cap: 500000, cost: 10, ms: 4, max: 3, absorb: { poll: 0.98 } },
      { id: 'push', cap: 100000, cost: 5, ms: 6, max: 6, absorb: { live: 0.99 } },
      { id: 'api', cap: 5000, cost: 2, ms: 20, required: true, max: 40 },
      { id: 'cache', cap: 100000, cost: 3, ms: 2, max: 6, absorb: { poll: 0.99, live: 0.99 } },
      { id: 'db', cap: 3000, cost: 12, ms: 15, required: true, max: 4 },
    ],
  },
  decide: [
    ['Cache', 'Many people ask the same question.', 'Each answer is unique to one user.', 'A popular key expires with no single-flight.'],
    ['CDN', 'The answer is public and may be a second old.', 'The response is private.', 'The TTL is longer than your freshness promise.'],
    ['Push (SSE / WebSocket)', 'Updates are unpredictable and must arrive fast.', 'A refresh every minute is good enough.', 'Everyone reconnects at once after a restart.'],
    ['Event log', 'Consumers need order and the ability to replay.', 'You only ever need the latest value.', 'Events carry no sequence number.'],
    ['Replicas', 'Reads vary too much to cache well.', 'Reads are identical: cache them.', 'You need read-your-own-write.'],
  ],
};
