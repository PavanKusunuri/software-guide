import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  team: { label: 'Dream11 engineers: how we built the Team Service (talk with transcript, 2021)', url: 'https://aerospike.com/resources/webinars/how-dream11-built-a-fantasy-sports-team-service-to-handle-futuristic-ipl-scale' },
  scaler: { label: 'AWS and Dream11: an in-house platform to scale resources', url: 'https://aws.amazon.com/blogs/gametech/how-dream11-uses-an-in-house-scaling-platform' },
  aurora: { label: 'AWS: Dream11 with 5 million daily users', url: 'https://aws.amazon.com/blogs/architecture/scaling-fantasy-sports-platform' },
  aero: { label: 'Aerospike: Dream11 customer story', url: 'https://aerospike.com/customers/dream11-aerospike-customer-story/' },
  join: { label: 'Akka: Dream11 scales to 30,000 joins per second', url: 'https://akka.io/customer-stories/dream11' },
  kafka: { label: 'Kai Waehner: how Dream11 uses Apache Kafka', url: 'https://www.kai-waehner.de/?p=7916' },
  law: { label: 'Storyboard18: Dream11 signs off from real-money gaming (August 2025)', url: 'https://storyboard18.com/gaming-news/see-you-in-second-innings-dream11-signs-off-from-real-money-gaming-79466.htm' },
};

const parts = {
  users: {
    icon: '🏏', title: 'Fans', real: '10.56 million online at once, at the peak in one customer story', level: 'reported', src: ['aero'],
    what: 'They choose 11 real players for an imaginary team, join a contest, and then watch their rank change during the match.', why: 'The match decides when they come. Nobody edits a team at four in the morning.', scale: 'Every match has a known start time, so you can prepare.', tradeoff: 'The size of the crowd depends on the teams, the weather and the news, and is hard to guess.',
  },
  edge: {
    icon: '🚪', title: 'Edge servers', real: 'about 245 million requests a minute in one example', level: 'documented', src: ['scaler'],
    what: 'Receive every request, check who is asking, and pass it to the right service.', why: 'One entrance is easier to protect, and services behind it can change freely.', scale: 'Stateless copies. Start them before the crowd arrives.', tradeoff: 'If the entrance is too small, a healthy system behind it does not help.',
  },
  join: {
    icon: '🎟️', title: 'Contest joining', real: 'more than 30,000 joins a second at 150 ms', level: 'reported', src: ['join'],
    what: 'Gives you a place in a contest, if one is left.', why: 'A contest has a fixed number of places. Before the rewrite, contests with too many people had to be cancelled and refunded.', scale: 'One owner for each contest counts its places. Different contests have different owners.', tradeoff: 'One enormous contest is still one owner, so that count must be very cheap.',
  },
  seats: {
    icon: '🧮', title: 'Contest places', real: 'a counter that must never go over the limit', level: 'reported', src: ['join'],
    what: 'Knows how many places are left in each contest.', why: 'Two people must not get the last place.', scale: 'Many contests spread easily. One contest does not.', tradeoff: 'Being exact costs time, exactly when everybody is in a hurry.',
  },
  store: {
    icon: '👕', title: 'Team store', real: 'Aerospike, with three copies of all data, across 14 or more machines', level: 'documented', src: ['team'],
    what: 'Keeps the teams that each user made for each match.', why: 'When the real line-ups are announced, everybody edits their team in the same few minutes.', scale: 'The database spreads the keys over 4,096 partitions, and moves them when you add machines.', tradeoff: 'Strong consistency means that a write must reach the copies before it counts.',
  },
  stream: {
    icon: '📨', title: 'Event stream', real: 'Kafka, with Dream11’s own reading library', level: 'documented', src: ['team', 'kafka'],
    what: 'Carries team changes and match events to every service that needs them.', why: 'The team store should not know who is interested in its changes.', scale: 'Split into partitions that are read side by side.', tradeoff: 'Readers can fall behind, so each must be able to handle the same message twice.',
  },
  ranks: {
    icon: '🔢', title: 'Points and ranks', real: 'every run or wicket changes points', level: 'documented', src: ['team'],
    what: 'After each event on the field, it adds up the points of every team and works out the new order.', why: 'One six by one popular player changes millions of teams.', scale: 'Split the teams into groups, calculate each group separately, then combine.', tradeoff: 'More often means more exciting, and also more expensive.',
  },
  board: {
    icon: '🏆', title: 'Leaderboard pages', real: 'the page that people refresh most during a match', level: 'general', src: [],
    what: 'Shows the top of the table and your own position.', why: 'After every wicket, everyone looks at once.', scale: 'The top of the table is the same for everyone, so calculate it once and share it.', tradeoff: 'A shared page is a few seconds old.',
  },
};

const sim = {
  title: 'Survive the toss', lead: 'Line-ups are announced, and millions of people have minutes to change their teams.', first: 'store', latencyLimit: 320, baseCost: 25, statusSub: 'What a fan sees',
  status: { smooth: ['Teams saved, ranks moving', '🏏'], degraded: ['The app is slow', '⏳'], down: ['Teams cannot be saved', '⚠'] },
  load: { icon: '🏏', label: 'Fans online', min: 1e5, max: 1.6e7, start: 1e6, chips: [1e6, 3e6, 5.5e6, 1.05e7] },
  parts: {
    edge: { icon: '🚪', label: 'Edge servers', cap: 60e3, unit: 'req/s', cost: 0.6, min: 1, max: 260, start: 4, hot: 'The entrance is full. Requests are refused before they reach any service.' },
    join: { icon: '🎟️', label: 'Join service', cap: 2500, unit: 'joins/s', cost: 2, min: 1, max: 80, start: 1, hot: 'More people want to join than the service can handle.' },
    store: { icon: '👕', label: 'Team store', cap: 30e3, unit: 'ops/s', cost: 4, min: 5, max: 160, start: 5, hot: 'The team store is overloaded, just when everybody wants to edit.' },
    ranks: { icon: '🔢', label: 'Rank workers', more: 'Add workers', cap: 100e3, unit: 'teams/s', cost: 1, min: 1, max: 220, start: 2, hot: 'Ranks cannot be calculated as fast as the match goes on.' },
    board: { icon: '🏆', label: 'Leaderboard', cap: 40e3, unit: 'views/s', cost: 1.5, min: 1, max: 220, start: 4, levers: ['share'], hot: 'Everybody refreshes the leaderboard. Calculate the page once and share it.' },
  },
  nodes: {
    users: { x: 82, y: 245, w: 136, h: 84, icon: '🏏', label: 'Fans' }, edge: { x: 315, y: 245, w: 180, h: 104 }, join: { x: 590, y: 82, w: 184, h: 104 }, seats: { x: 880, y: 82, w: 164, h: 76, icon: '🧮', label: 'Contest places' },
    store: { x: 590, y: 245, w: 184, h: 104 }, stream: { x: 880, y: 245, w: 160, h: 76, icon: '📨', label: 'Event stream' }, board: { x: 590, y: 408, w: 184, h: 104 }, ranks: { x: 880, y: 408, w: 188, h: 104 },
  },
  edges: [
    { from: 'users', to: 'edge', color: '#4cc9f0' }, { from: 'edge', to: 'join', color: '#ff9e3d', label: 'join', dx: -26 }, { from: 'join', to: 'seats', color: '#ff9e3d' }, { from: 'edge', to: 'store', color: '#2ecc71', label: 'my team' },
    { from: 'store', to: 'stream', color: '#b57bff', label: 'changes' }, { from: 'stream', to: 'ranks', color: '#b57bff' }, { from: 'ranks', to: 'board', color: '#f5c542' }, { from: 'edge', to: 'board', color: '#f5c542', label: 'ranks', dx: -28 },
  ],
  toggles: [
    { key: 'owner', label: 'One owner counts each contest', hint: 'No fighting over the same database row' }, { key: 'share', label: 'Share one leaderboard page', hint: 'Calculate the top once, not for each fan' }, { key: 'copies', label: 'Three copies of every team', hint: 'A lost machine loses nothing; every write works harder' },
  ],
  events: [
    { key: 'lineup', icon: '📋', label: 'Line-ups are announced', text: 'A star is not playing. Eight times more edits, six times more joins.' }, { key: 'wicket', icon: '🎯', label: 'A big wicket falls', text: 'Everyone opens the leaderboard at the same moment.' }, { key: 'shard', icon: '💥', label: 'One database shard hangs', text: 'As in a real IPL semi-final: one of five shards stops answering.' },
  ],
  missions: [
    { id: 'dr1', title: 'A wicket falls', load: 3e6, event: 'wicket', budget: 80, text: '3M fans refresh together, under $80/hr.', win: 'Three million people looked at one page.' },
    { id: 'dr2', title: 'The star is injured', load: 5.5e6, event: 'lineup', budget: 390, text: '5.5M fans edit and join, under $390/hr.', win: 'Everybody has a team that will really play.' },
    { id: 'dr3', title: 'The semi-final', load: 5.5e6, event: 'shard', budget: 400, text: 'A shard dies with 5.5M online. Nobody may notice, under $400/hr.', win: 'You passed the test that led Dream11 to a new database.' },
  ],
  flow(c, ev) {
    const line = ev === 'lineup';
    const wicket = ev === 'wicket';
    const joins = c.load * 0.0006 * (line ? 6 : 1);
    const teamOps = c.load * 0.02 * (line ? 8 : 1);
    const views = c.load * 0.03 * (wicket ? 5 : 1);
    const all = c.load * 0.05 + joins + teamOps + views;
    const edge = tier(all, c.edge, 60e3);
    const e = edge.pass;
    // Without one owner, joins to the biggest contest wait for a lock on the same row.
    const plain = tier(joins * e, c.join, 2500);
    const LOCK = 6000;
    const locked = !c.owner && joins * e > LOCK && plain.u < (joins * e) / LOCK;
    const join = locked ? { ...plain, u: (joins * e) / LOCK, pass: LOCK / (joins * e), unscalable: true, levers: ['owner'], why: 'Everybody is waiting to change the same “places left” row. More servers only make the line longer. Give each contest one owner that counts in memory.' } : plain;
    const work = teamOps * e * (c.copies ? 1.25 : 1); // edits are written three times, reads once
    const dead = ev === 'shard';
    const calm = tier(work, c.store, 30e3 * (dead ? 0.8 : 1));
    // One of five shards is gone. Its users cannot do anything, and callers that wait for it slow the rest.
    const store = dead && !c.copies ? { ...calm, u: Math.max(calm.u, 1.45), pass: calm.pass * 0.69, unscalable: true, levers: ['copies'], why: 'One shard does not answer, and it has the only copy of a fifth of all teams. Requests that wait for it also slow everybody else. More machines do not bring the data back. Copies do.' } : calm;
    const ranks = tier((c.load * 3) / 30, c.ranks, 100e3); // 3 teams each, ranked every 30 seconds
    const board = tier(views * e * (c.share ? 0.2 : 1), c.board, 40e3);
    const save = e * store.pass;
    const late = ranks.pass < 0.99;
    const latency = lat(12, edge.u) + Math.max(lat(15, store.u), lat(30, join.u), lat(20, board.u));
    return {
      tiers: { edge, join, store, ranks, board }, ok: Math.min(save, e * join.pass, 0.4 + 0.6 * e * board.pass), latency, degraded: late || board.pass < 0.99,
      note: late ? `Ranks are refreshed only every ${Math.round(30 / ranks.pass)} seconds. The match has moved on.` : dead && c.copies ? 'A shard is gone, but another machine has the same teams. Nobody noticed.' : undefined,
      edges: { 'users-edge': [all, 1 - e], 'edge-join': [joins * 10 * e, 1 - join.pass], 'join-seats': [joins * 10 * e * join.pass], 'edge-store': [teamOps * e, 1 - store.pass], 'store-stream': [teamOps * save * 0.3], 'stream-ranks': [ranks.load / 10, 1 - ranks.pass], 'ranks-board': [ranks.served / 20], 'edge-board': [views * e, 1 - board.pass] },
      detail: { users: `${fmt(c.load)} online`, seats: c.owner ? 'counted in memory' : 'one shared row', stream: 'every change' },
      stats: [
        { label: 'Teams saved', value: pct(save), color: tone(1 - save, 0.01, 0.1) }, { label: 'Joins accepted', value: pct(e * join.pass), color: tone(1 - e * join.pass, 0.01, 0.1) }, { label: 'Response time', value: ms(latency), color: tone(latency, 150, 320) },
        { label: 'Team reads and writes', value: `${fmt(teamOps)}/s` }, { label: 'Joins', value: `${fmt(joins)}/s` }, { label: 'Ranks refreshed', value: `every ${Math.round(30 / ranks.pass)} s`, color: tone(1 - ranks.pass, 0.01, 0.3) },
      ],
    };
  },
};

export default {
  id: 'dream11', name: 'Dream11', accent: '#e0383e', lab: '🏆 Leaderboard lab', src, parts, sim,
  problem: {
    eyebrow: '🏏 Fantasy sports', title: 'A deadline that nobody can move', lead: 'The first ball is at 7:30. Real line-ups are known only a short time before. In those minutes millions of people edit teams, and a system that is down until 7:31 might as well be down all day.',
    needs: ['Save every team edit until the first ball, and none after it.', 'Fill each contest exactly, with no extra person.', 'Update points and ranks after every ball.', 'Do it for more than 100 matches a day, small and very large.'],
    hard: ['The peak is sharp: traffic could triple within 30 seconds.', 'It is mostly writes, and a cache cannot absorb writes.', 'Many people want the same contest, so they all touch one counter.', 'One event on the field changes millions of scores.'],
  },
  numbers: [
    { value: '10.56M', label: 'fans online at once, up from 5.5M in 2021', level: 'reported', src: ['aero'] }, { value: '245M/min', label: 'requests at the edge in one published example', level: 'documented', src: ['scaler'] },
    { value: '3× in 30 s', label: 'how fast traffic could rise, with 1M online', level: 'documented', src: ['aurora'] }, { value: '30,000/s', label: 'contest joins, at 150 ms', level: 'reported', src: ['join'] },
    { value: '15 ms', label: 'limit for 99.9% of team requests, at 1M a second', level: 'documented', src: ['team'] }, { value: '212K / 22.5K', label: 'team reads and writes a second in one 2021 IPL match', level: 'documented', src: ['team'] },
    { value: '100+', label: 'sports events a day that need their own capacity plan', level: 'documented', src: ['scaler'] }, { value: '280M+', label: 'registered users by August 2025', level: 'reported', src: ['law'] },
  ],
  evolution: {
    title: 'Every season breaks last season’s design', lead: 'The IPL comes back each year with a bigger crowd.',
    steps: [
      { when: '2008', title: 'Fantasy cricket in India', text: 'Dream11 is founded, in the same year as the first IPL season. Fans choose teams and compare points.', lesson: 'Your growth may depend on somebody else’s calendar.', level: 'documented', src: ['team'] },
      { when: 'About 2018', title: 'Contests that overfill', text: 'The old join system fails under load, and contests with too many people are cancelled and refunded. A new one is written with one small owner, called an actor, for each piece of state.', lesson: 'If everybody wants to change one number, let one owner change it.', level: 'reported', src: ['join'] },
      { when: '2019–2020', title: 'Five databases and a formula', text: 'Teams are stored in five Aurora databases. The remainder of the user ID divided by five chooses the database, with Redis in front for reads.', lesson: 'Sharding by hand works, until you need shard number six.', level: 'documented', src: ['team'] },
      { when: '2021', title: 'One store that spreads itself', text: 'After a shard fails in a semi-final, teams move to Aerospike with three copies, plus a second cluster that waits as a reserve.', lesson: 'Choose your next database by listing what went wrong with the last one.', level: 'documented', src: ['team'] },
      { when: '2023', title: 'Capacity from a forecast', text: 'A tool called Scaler predicts the crowd about five days before a match and again two hours before. It starts adding servers an hour before the first ball.', lesson: 'Normal autoscaling reacts. A deadline needs a plan.', level: 'documented', src: ['scaler'] },
      { when: 'August 2025', title: 'The rules change', text: 'Parliament passes a law that bans online games played for money. Dream11 stops all paid contests and becomes free to play. Paid contests had been over 90% of its parent’s income.', lesson: 'Law is also a dependency. Being able to switch off a feature in one morning is a design quality.', level: 'reported', src: ['law'] },
    ],
  },
  choices: [
    { q: 'How do you stop a contest from overfilling?', picked: 'One owner for each contest decides who gets in.', instead: 'Many servers updating the same row.', why: 'One owner needs no locks, and it cannot disagree with itself.', cost: 'The owner must be moved safely if its machine dies.', level: 'reported', src: ['join'] },
    { q: 'How do you spread the teams?', picked: 'A database that divides and moves the data by itself.', instead: 'Choosing a shard by formula in your own code.', why: 'Add a machine, and the load spreads out again.', cost: 'You give up some SQL features and depend on one vendor’s product.', level: 'documented', src: ['team'] },
    { q: 'When do you add servers?', picked: 'Before the match, from a forecast.', instead: 'When the servers are already busy.', why: 'New machines need minutes to start. The crowd needs seconds.', cost: 'If the forecast is too high you pay for empty machines, and if it is too low you have an outage.', level: 'documented', src: ['scaler'] },
    { q: 'Fast, or always correct?', picked: 'Always correct for teams: every device sees the newest version.', instead: 'Letting copies be a little old.', why: 'If you save on your phone and see the old team on your laptop, you no longer trust the app.', cost: 'Each write and each read has to check with more machines.', level: 'documented', src: ['team'] },
  ],
  data: {
    title: 'Small records, terrible timing', lead: 'A team is only a list of 11 players. The difficulty is that millions of these lists change in the same few minutes.',
    rows: [
      { what: 'Teams', store: 'Aerospike', key: 'user_id, round', stale: 'Never', level: 'documented' }, { what: 'Places in a contest', store: 'Memory of its owner, then saved', key: 'contest_id', stale: 'Never above the limit', level: 'reported' },
      { what: 'Changes', store: 'Kafka', key: 'user_id', stale: 'Seconds', level: 'documented' }, { what: 'All teams of a match', store: 'Files in S3, written by Spark', key: 'match_id', stale: 'Fixed after the first ball', level: 'documented' }, { what: 'Leaderboard', store: 'Memory, sorted', key: 'contest_id, points', stale: 'Seconds', level: 'general' },
    ],
    codeTitle: 'Take a place, exactly once', codeLevel: 'general',
    code: '-- Safe in any SQL database. Slow if everyone wants contest 7.\nUPDATE contests\n   SET taken = taken + 1\n WHERE id = 7\n   AND taken < size;      -- 0 rows changed = it is full\n\n-- And nobody joins twice with the same team:\nCREATE UNIQUE INDEX one_entry\n    ON entries (contest_id, user_id, team_no);',
    notes: ['The check and the change are one step, so two people cannot both take the last place.', 'The database lets only one change at a time touch that row. At thousands a second, this becomes the queue.', 'One owner in memory has the same rule, but its step takes microseconds.'], src: ['team', 'join', 'kafka'],
  },
  failures: {
    title: 'Bad moments to fail', lead: 'The same fault can be harmless in the morning and a disaster at 7:20 in the evening.',
    items: [
      { when: 'An IPL semi-final', title: 'Shard number four', level: 'documented', src: ['team'], chain: ['Line-ups are announced, and everyone starts to edit.', 'One of five database shards has a memory problem and stops answering.', '20% of users cannot create, edit or even see their teams.', 'Requests that wait for this shard use up connections, so another 20–30% see errors.', 'Players who could not edit get their money back.'], lesson: 'A dead part hurts its own users. A slow part hurts everybody. Use short timeouts and keep copies.' },
      { when: 'Before the new join service', title: 'The contest with too many people', level: 'reported', src: ['join'], chain: ['Tens of thousands try to join each second.', 'Some are thrown out halfway.', 'Some contests accept more people than they have places for.', 'The whole contest is cancelled and everyone is refunded.'], lesson: 'If a limit is a promise, check it and change it in one step.' },
      { when: 'Design case', title: 'The forecast is wrong', level: 'documented', src: ['scaler'], chain: ['Five days before, the model expects half the crowd.', 'Two hours before, it says ten million.', 'The plan is calculated again for every service.', 'Capacity is added from 6:30, and people are warned if reality is different.'], lesson: 'Forecast early to plan, and forecast again late to be right.' },
    ],
  },
  estimate: {
    lead: 'What do the last minutes before the deadline cost? Try changing how much time people have.',
    inputs: [
      { key: 'u', label: 'Fans online', min: 1e5, max: 1.6e7, step: 1e5, start: 5.5e6, show: fmt }, { key: 'e', label: 'Share who edit a team', min: 5, max: 100, step: 5, start: 60, show: (x) => `${x}%` },
      { key: 'm', label: 'Minutes from line-up to first ball', min: 1, max: 60, step: 1, start: 25, show: (x) => `${x} min` }, { key: 'k', label: 'Reads for each edit', min: 1, max: 20, step: 1, start: 9, show: (x) => `${x}` },
    ],
    rows: (v) => {
      const avg = (v.u * v.e) / 100 / (v.m * 60);
      return [
        { label: 'Edits, if they were spread evenly', how: 'fans × share ÷ seconds', value: `${fmt(avg)}/s` }, { label: 'Edits in the worst minute', how: '× 4, because most people act at once', value: `${fmt(avg * 4)}/s` },
        { label: 'Reads and writes together', how: '× (1 + reads for each edit)', value: `${fmt(avg * 4 * (1 + v.k))}/s` }, { label: 'Writes, with three copies', how: 'worst minute × 3', value: `${fmt(avg * 12)}/s` },
      ];
    },
    takeaway: 'Halve the time and you double the rate. Deadlines create load just as users do.',
  },
  traces: [
    { label: '✏️ Swap a player', steps: [
      { title: 'He is not playing!', node: 'users', level: 'documented', text: 'The line-up is out and your captain is not in it. You have a few minutes.' }, { title: 'Through the entrance', node: 'edge', level: 'documented', text: 'The edge checks who you are and that the match has not started.' }, { title: 'Save it three times', node: 'store', level: 'documented', text: 'The new team replaces the old one on all three copies. Only then do you see “saved”.' },
      { title: 'Tell the others', node: 'stream', level: 'documented', text: 'The change goes into Kafka. The reserve cluster and other services read it from there.' },
    ] },
    { label: '🎯 A wicket falls', steps: [
      { title: 'Points change', node: 'stream', level: 'general', text: 'The scoring feed says who took the wicket.' }, { title: 'Add up every team', node: 'ranks', level: 'documented', text: 'Teams with that bowler gain points. The captain’s points count double.' }, { title: 'Publish the top', node: 'board', level: 'general', text: 'The top of the table is written once. Your own rank is looked up separately.' }, { title: 'Everybody looks', node: 'users', level: 'documented', text: 'Exciting moments bring people back to the app, so views jump with each event.' },
    ] },
  ],
  glossary: [
    ['📋', 'Line-up', 'The list of players who will really play, announced shortly before the match.'], ['🎭', 'Actor', 'A small program that owns one piece of state and handles messages one at a time, so it needs no locks.'], ['🧮', 'Modulo sharding', 'Choosing a shard by the remainder of a division. Changing the number of shards moves almost everything.'],
    ['🔒', 'Row lock', 'The database lets only one transaction change a row at a time. The others wait.'], ['🧭', 'Strong consistency', 'Every read sees the newest saved write.'], ['🪫', 'Active and passive', 'One cluster does the work. Another has the same data and waits.'],
  ],
  quiz: [
    { q: 'You have five shards and choose one with user ID modulo 5. You add a sixth. What happens?', options: ['Nothing changes', 'About one in six users moves', 'About five in six users move', 'Only new users are affected'], answer: 2, why: 'The remainder changes for most IDs. Consistent hashing, or many small partitions, moves far less.' },
    { q: 'One of five shards becomes very slow, but not dead. Why do users of other shards see errors?', options: ['They share the same data', 'Waiting requests use up shared threads and connections', 'The network is full', 'Their passwords expire'], answer: 1, why: 'Short timeouts and a circuit breaker would let the service give up on the slow shard quickly.' },
    { q: 'Ten people try to take the last place in a contest. Which method is safe?', options: ['Read the count, then add one', 'One UPDATE with “AND taken < size”', 'Ask the app to check', 'Add more servers'], answer: 1, why: 'Checking and changing in one step means that exactly one of them succeeds.' },
    { q: 'Why is normal autoscaling not enough here?', options: ['It costs too much', 'New servers take minutes and the crowd takes seconds', 'It works only at night', 'It cannot add databases'], answer: 1, why: 'By the time the servers are ready, the deadline may have passed. So capacity follows a forecast.' },
  ],
  notPublic: ['How ranks are calculated for the largest contests.', 'The number of servers and their cost.', 'How the traffic changed after paid contests ended in 2025.'],
  assumptions: ['Every capacity and price.', 'Three teams for each fan, ranked every 30 seconds.', 'At the line-up: 8 times the edits and 6 times the joins. At a wicket: 5 times the leaderboard views.', 'One shared row accepts 6,000 changes a second. Real databases often manage fewer.'],
};
