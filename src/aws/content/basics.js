import { N, Z } from './helpers.js';

/* Words the service topics take for granted. `to` is the topic where you meet the word. */
export const WORDS = [
  { icon: '🖥️', word: 'Server', plain: 'A computer that waits for requests and answers them.', like: 'A shop counter: someone is there to serve whoever walks up.', to: 'ec2' },
  { icon: '🗺️', word: 'Region', plain: 'A part of the world where AWS has data centres, such as N. Virginia, London or Mumbai. You pick one for most of what you build, usually close to your users.', like: 'The city where you open a branch of your business.', to: 'cloud-fundamentals' },
  { icon: '🏢', word: 'Availability Zone', plain: 'One or more data centres inside a Region, with their own power and network. A Region has several, so one can fail while the others keep working.', like: 'Separate buildings in the same city.', to: 'cloud-fundamentals' },
  { icon: '📦', word: 'Container', plain: 'Your app packed together with everything it needs, so it runs the same way on any machine. The stored package is the “image”; a running copy is the “container”.', like: 'A shipping container: any ship or truck can carry it.', to: 'docker-on-aws' },
  { icon: '☸️', word: 'Kubernetes', plain: 'Free, open-source software that runs containers across many machines: it starts them, restarts failed ones and adds more when needed.', like: 'A harbour master deciding which ship carries which container.', to: 'eks' },
  { icon: '👻', word: 'Serverless', plain: 'There are still servers, but AWS runs them. You do not choose, patch or log in to them.', like: 'Taking a taxi instead of owning a car.', to: 'lambda' },
  { icon: '🔌', word: 'API', plain: 'The set of requests one program may send to another, and what comes back. Example: “give me the list of products”.', like: 'A restaurant menu: you order from it without entering the kitchen.', to: 'api-gateway' },
  { icon: '🔁', word: 'Idempotent', plain: 'Doing it twice has the same result as doing it once. “Mark order 42 as paid” is safe to repeat; “charge the card” is not, unless you guard it.', like: 'Pressing a lift button again does not call a second lift.', to: 'sqs' },
];

/* Why Regions have more than one zone. */
export const ZONE_STORY = {
  without: {
    zones: [Z(2.5, 0, 2.5, 2, 'Zone A', 'az', { px: 82 })],
    nodes: [N('u', 0, 1, '👥', 'Users', ''), N('a', 2.5, 0, '🖥️', 'Server 1', 'running'), N('b', 2.5, 2, '🖥️', 'Server 2', 'running')],
    steps: [
      { say: 'Both of your servers are in the same Availability Zone. Everything works.', go: [['u', 'a', '', 'info'], ['u', 'b', '', 'info']] },
      { say: 'That zone loses power. Both servers stop together.', set: { a: { s: 'bad', sub: 'no power' }, b: { s: 'bad', sub: 'no power' } } },
      { say: 'Your site is down, even though you had two servers.', go: [['u', 'a', '', 'block'], ['u', 'b', 'down', 'block']], set: { u: 'bad' } },
    ],
  },
  with: {
    zones: [Z(3, 0, 3, 0, 'Zone A', 'az', { bottom: 44 }), Z(3, 2, 3, 2, 'Zone B', 'az')],
    nodes: [N('u', 0, 1, '👥', 'Users', ''), N('lb', 1.4, 1, '⚖️', 'Load balancer', 'one address'), N('a', 3, 0, '🖥️', 'Server 1', 'running'), N('b', 3, 2, '🖥️', 'Server 2', 'running')],
    steps: [
      { say: 'Put one server in each zone, with a load balancer in front.', go: [['u', 'lb', '', 'info', 0], ['lb', 'a', '', 'ok', 1], ['lb', 'b', '', 'ok', 1]], set: { a: 'ok', b: 'ok' } },
      { say: 'Zone A loses power.', set: { a: { s: 'bad', sub: 'no power' } } },
      { say: 'Requests go to the server in Zone B. Your site stays up.', go: [['u', 'lb', 'requests', 'info', 0], ['lb', 'b', 'still up ✓', 'ok', 1]], set: { lb: 'ok', u: 'ok' } },
    ],
  },
};

export const BASICS_QUIZ = {
  id: 'basics',
  quiz: { q: 'What keeps your app running if one data centre loses power?', options: ['A bigger server', 'Copies running in two Availability Zones', 'A longer password', 'A second domain name'], answer: 1, why: 'Zones have their own power and network, so a failure in one need not affect the other.',
    notes: ['A bigger server still sits in one building and stops with it.', '', 'Passwords protect access; they do not keep servers powered.', 'A domain name only points users somewhere; it does not run your app.'] },
};
