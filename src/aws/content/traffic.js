import { N, Z, docs } from './helpers.js';

export const TRAFFIC = [
  {
    id: 'route53', cat: 'traffic', icon: '🧭', name: 'Route 53', full: 'DNS service',
    tagline: 'Turns your domain name into an address, and steers users to healthy places.',
    why: 'People remember names, not IP addresses, and addresses change. Route 53 answers "where is shop.com?" and can point elsewhere when a site fails.',
    analogy: 'A phone contacts list that updates itself: you tap a name, it dials the right number.',
    without: {
      nodes: [N('user', 0, 1, '🙂', 'User', ''), N('srv', 2.5, 0, '🖥️', 'Your server', '203.0.113.10'), N('new', 2.5, 2, '🖥️', 'New server', '203.0.113.99', { hidden: true })],
      steps: [
        { say: 'Without DNS, users must type your IP address. Nobody remembers 203.0.113.10.', go: [['user', 'srv', '203.0.113.10', 'warn']] },
        { say: 'You move to a new server with a new address.', show: ['new'], set: { srv: { s: 'off', sub: 'retired' } } },
        { say: 'Everyone is still calling the old address. Your site looks dead.', go: [['user', 'srv', 'old address', 'block']], set: { user: 'bad' } },
      ],
    },
    with: {
      nodes: [N('user', 0, 1, '🙂', 'User', 'types shop.com'), N('r53', 1.2, 0, '🧭', 'Route 53', 'DNS + checks'), N('a', 2.8, 0, '🖥️', 'Primary site', 'Region A'), N('b', 2.8, 2, '🖥️', 'Backup site', 'Region B')],
      steps: [
        { say: 'The user asks for shop.com. Route 53 answers with the address of your primary site.', go: [['user', 'r53', 'shop.com?', 'info', 0], ['r53', 'user', 'go to A', 'ok', 1]] },
        { say: 'The browser then connects to that address directly. Route 53 only gives directions.', go: [['user', 'a', 'HTTPS', 'ok']], set: { a: 'ok' } },
        { say: 'Route 53 health checks keep testing the primary. Now it stops answering.', go: [['r53', 'a', 'healthy?', 'warn']], set: { a: { s: 'bad', sub: 'down' } } },
        { say: 'With failover routing, new lookups get the backup address instead.', go: [['user', 'r53', 'shop.com?', 'info', 0], ['r53', 'user', 'go to B', 'warn', 1]], set: { r53: 'hot' } },
        { say: 'Users land on the backup site. The name they type never changed.', go: [['user', 'b', 'HTTPS', 'ok']], set: { b: 'ok', r53: '' } },
      ],
    },
    parts: [
      { t: 'Hosted zone', d: 'The container for all DNS records of one domain.' },
      { t: 'Record', d: 'A name mapped to a value, for example an address.' },
      { t: 'Alias record', d: 'Points a name, even the bare domain, at an AWS resource such as a load balancer or CloudFront.' },
      { t: 'Routing policy', d: 'How to answer: simple, weighted, latency, failover, geolocation and more.' },
    ],
    use: ['Hosting DNS for your domains; you can also register domains.', 'Failover or latency-based routing across Regions.'],
    watch: ['DNS answers are cached for the TTL, so changes are not instant.', 'Failover only works when health checks are set up.'],
    quiz: [{ q: 'What does Route 53 do when a browser looks up your domain?', options: [
      ['Answers with the address to connect to', 'Correct. DNS only answers the question; the browser then connects to the returned address itself.'],
      ['Forwards the request to the nearest server', 'DNS never sees the request. It can return a nearby address, and the browser connects.'],
      ['Terminates TLS and passes the request on', 'A load balancer or CloudFront does that.'],
    ] }],
    docs: docs('Route53/latest/DeveloperGuide/Welcome.html'),
  },
  {
    id: 'cloudfront', cat: 'traffic', icon: '🌍', name: 'CloudFront', full: 'Content delivery network (CDN)',
    tagline: 'Keeps copies of your content close to your users.',
    why: 'Far-away users wait for every round trip to your server. CloudFront serves cached copies from an edge location near them.',
    analogy: 'A local shop that stocks popular items, so you do not order each one from the factory.',
    without: {
      nodes: [N('syd', 0, 0, '🧍', 'User in Sydney', ''), N('lon', 0, 1, '🧍', 'User in London', ''), N('tok', 0, 2, '🧍', 'User in Tokyo', ''), N('origin', 3, 1, '🖥️', 'Your server', 'in Virginia')],
      steps: [
        { say: 'Your server is in Virginia. A user in Sydney asks for a picture, and it travels around the world.', go: [['syd', 'origin', 'long trip…', 'warn']], set: { syd: { sub: 'slow' } } },
        { say: 'Everyone else makes the same long trip for the same file.', go: [['lon', 'origin', 'same file', 'warn'], ['tok', 'origin', 'same file', 'warn']], set: { origin: 'hot' } },
        { say: 'At peak the server drowns in identical requests. Slow for users, costly for you.', go: [['syd', 'origin', 'again', 'bad'], ['lon', 'origin', 'again', 'bad'], ['tok', 'origin', 'again', 'bad']], set: { origin: { s: 'bad', sub: 'overloaded' } } },
      ],
    },
    with: {
      nodes: [N('syd', 0, 0, '🧍', 'User 1', 'Sydney'), N('syd2', 0, 1, '🧍', 'User 2', 'Sydney'), N('lon', 0, 2, '🧍', 'User 3', 'London'), N('edge', 1.4, 0.5, '📍', 'Sydney edge', 'empty cache'), N('edge2', 1.4, 2, '📍', 'London edge', 'empty cache'), N('origin', 3, 1, '🖥️', 'Origin', 'S3 or server')],
      steps: [
        { say: 'The first Sydney request misses the edge cache, so the edge fetches the file from your origin once.', go: [['syd', 'edge', 'GET', 'info', 0], ['edge', 'origin', 'miss', 'warn', 1], ['origin', 'edge', 'file', 'ok', 2]], set: { edge: { sub: 'has the file' } } },
        { say: 'The edge keeps a copy and answers the user.', go: [['edge', 'syd', 'file', 'ok']], set: { edge: 'ok' } },
        { say: 'The next Sydney user is served straight from the edge. The origin is not touched.', go: [['syd2', 'edge', 'GET', 'info', 0], ['edge', 'syd2', 'fast hit ⚡', 'ok', 1]], set: { origin: 'dim' } },
        { say: 'London has its own edge. It fetches once, then serves everyone nearby.', go: [['lon', 'edge2', 'GET', 'info', 0], ['edge2', 'origin', 'miss', 'warn', 1], ['origin', 'edge2', 'file', 'ok', 2]], set: { origin: '', edge2: { s: 'ok', sub: 'has the file' } } },
      ],
    },
    parts: [
      { t: 'Distribution', d: 'Your CloudFront setup: domain, origins and caching rules.' },
      { t: 'Origin', d: 'Where the real content lives: an S3 bucket, a load balancer or any web server.' },
      { t: 'TTL', d: 'How long an edge keeps a copy before checking again.' },
      { t: 'Invalidation', d: 'Removes cached files before their TTL ends.' },
    ],
    use: ['Images, video, scripts and websites with a wide audience.', 'A front layer in front of your origin, with HTTPS and WAF.'],
    watch: ['Users may see old files; version your file names or invalidate.', 'Use origin access control so an S3 bucket stays private.', 'A custom-domain certificate for CloudFront must be in ACM in `us-east-1`.'],
    quiz: [{ q: 'The second visitor in a city requests the same image. What usually happens?', options: [
      ['A nearby edge location serves its copy', 'Correct. While the copy is still fresh, the edge answers without going back to the origin.'],
      ['The edge asks the origin for the image again', 'Only when the copy has expired or was never cached there.'],
      ['The first visitor’s browser cache is reused', 'A browser cache belongs to one person. The edge cache is shared.'],
    ] }],
    docs: docs('AmazonCloudFront/latest/DeveloperGuide/Introduction.html'),
  },
  {
    id: 'acm', cat: 'traffic', icon: '📜', name: 'ACM', full: 'AWS Certificate Manager',
    tagline: 'Provides and renews the certificates behind HTTPS.',
    why: 'Without a certificate, traffic can be read on the way; with a manual one, someone forgets to renew. ACM issues it and renews it for you.',
    analogy: 'A passport office that renews your passport before it expires.',
    without: {
      nodes: [N('user', 0, 1, '🙂', 'User', 'types password'), N('spy', 1.5, 0, '🕵️', 'Eavesdropper', 'same Wi-Fi'), N('srv', 3, 1, '🖥️', 'Your site', 'plain HTTP'), N('cal', 3, 2, '📅', 'Manual cert', 'renew by hand', { hidden: true })],
      steps: [
        { say: 'Over plain HTTP, the password travels as readable text.', go: [['user', 'srv', 'pass=1234', 'warn']] },
        { say: 'Anyone on the path can read it.', go: [['user', 'spy', 'pass=1234', 'bad']], set: { spy: { s: 'hot', sub: 'got the password' } } },
        { say: 'You install a certificate by hand. Months later, everyone forgets the renewal date.', show: ['cal'], set: { spy: 'dim', srv: { sub: 'HTTPS' }, cal: { s: 'warn', sub: 'forgotten…' } } },
        { say: 'It expires. Browsers show a scary warning and users leave.', go: [['user', 'srv', 'NOT SECURE', 'block']], set: { cal: { s: 'bad', sub: 'expired' }, srv: 'bad', user: 'bad' } },
      ],
    },
    with: {
      nodes: [N('user', 0, 1, '🙂', 'User', ''), N('spy', 1, 0, '🕵️', 'Eavesdropper', 'same Wi-Fi'), N('lb', 1.8, 1, '⚖️', 'ALB / CloudFront', 'serves HTTPS'), N('acm', 3, 0, '📜', 'ACM', 'public cert'), N('r53', 3, 2, '🧭', 'DNS record', 'proves ownership')],
      steps: [
        { say: 'You request a certificate for shop.com. A DNS record proves you control the domain.', go: [['acm', 'r53', 'validate', 'key']], set: { r53: 'ok', acm: 'ok' } },
        { say: 'Attach the certificate to your load balancer or CloudFront. No files to copy onto servers.', go: [['acm', 'lb', 'certificate', 'key']], set: { lb: { badge: '🔒' } } },
        { say: 'Traffic is now encrypted. The eavesdropper only sees scrambled bytes.', go: [['user', 'lb', '🔒 x9#kQ2', 'ok'], ['user', 'spy', '??????', 'block']], set: { spy: 'dim', lb: 'ok' } },
        { say: 'Before it expires, ACM renews a DNS-validated certificate by itself. Nothing to remember.', go: [['acm', 'r53', 'still there?', 'key', 0], ['acm', 'lb', 'renewed ✓', 'ok', 1]], set: { acm: { s: 'hot', sub: 'auto-renews' } } },
      ],
    },
    parts: [
      { t: 'TLS certificate', d: 'Proves your site is who it says it is, and enables encryption.' },
      { t: 'DNS validation', d: 'A record you add once to prove domain control; it also allows automatic renewal.' },
      { t: 'Managed renewal', d: 'Public ACM certificates are valid for 198 days and are renewed before expiry.' },
      { t: 'Integrated services', d: 'Load balancers, CloudFront and API Gateway use the certificate directly.' },
    ],
    use: ['HTTPS on a load balancer, CloudFront or API Gateway.', 'Private certificates for internal services (with AWS Private CA).'],
    watch: ['Keep the validation DNS record, or renewal stops.', 'Email-validated certificates need a person to approve renewal.', 'The certificate must be in the right Region: `us-east-1` for CloudFront, the load balancer’s Region for an ALB.', 'Exportable public certificates, for use elsewhere, cost extra.'],
    quiz: [{ q: 'Which choice lets ACM renew a certificate with no manual work?', options: [
      ['DNS validation, leaving the record in place', 'Correct. ACM can re-check the DNS record on its own and issue the renewal.'],
      ['Email validation, using an admin address', 'Someone must click a link in an email for each renewal.'],
      ['Importing a certificate from another provider', 'ACM does not renew imported certificates.'],
    ] }],
    docs: docs('acm/latest/userguide/acm-overview.html'),
  },
  {
    id: 'alb', cat: 'traffic', icon: '⚖️', name: 'ALB', full: 'Application Load Balancer',
    tagline: 'Shares web requests across healthy servers.',
    why: 'One server is both a bottleneck and a single point of failure. An ALB spreads requests, skips broken servers and routes by URL.',
    analogy: 'A host at a restaurant who seats guests at tables that have a free waiter.',
    without: {
      nodes: [N('u1', 0, 0, '🙂', 'User', ''), N('u2', 0, 1, '🙂', 'User', ''), N('u3', 0, 2, '🙂', 'User', ''), N('a', 2.5, 1, '🖥️', 'Only server', ''), N('b', 2.5, 2, '🖥️', 'Spare server', 'nobody knows it')],
      steps: [
        { say: 'Every user connects to the same server. A spare one sits unused.', go: [['u1', 'a', '', 'info'], ['u2', 'a', '', 'info'], ['u3', 'a', '', 'info']], set: { b: 'dim' } },
        { say: 'Traffic grows and the server slows down.', go: [['u1', 'a', 'slow…', 'warn'], ['u2', 'a', '', 'warn'], ['u3', 'a', 'slow…', 'warn']], set: { a: { s: 'hot', sub: 'CPU 100%' } } },
        { say: 'It crashes. The whole site is down, even though a spare exists.', go: [['u1', 'a', '', 'block'], ['u2', 'a', 'error', 'block'], ['u3', 'a', '', 'block']], set: { a: { s: 'bad', sub: 'crashed' } } },
      ],
    },
    with: {
      zones: [Z(3, 0, 3, 0, 'Zone A', 'az', { bottom: 44 }), Z(3, 1, 3, 2, 'Zone B', 'az')],
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('alb', 1.3, 1, '⚖️', 'ALB', 'one address'), N('a', 3, 0, '🖥️', 'Web server 1', '/'), N('b', 3, 1, '🖥️', 'Web server 2', '/'), N('api', 3, 2, '🔌', 'API server', '/api/*')],
      steps: [
        { say: 'Users hit one address: the ALB. It shares requests between servers in different Availability Zones.', go: [['u', 'alb', 'requests', 'info', 0], ['alb', 'a', '#1', 'ok', 1], ['alb', 'b', '#2', 'ok', 1]], set: { a: 'ok', b: 'ok' } },
        { say: 'It reads the URL too: /api requests go to the API servers.', go: [['u', 'alb', '/api/cart', 'key', 0], ['alb', 'api', 'by path', 'key', 1]], set: { api: 'ok' } },
        { say: 'Health checks notice that web server 1 stopped responding.', go: [['alb', 'a', 'health?', 'warn']], set: { a: { s: 'bad', sub: 'unhealthy' } } },
        { say: 'The ALB stops sending traffic there. Users do not notice the failure.', go: [['u', 'alb', 'requests', 'info', 0], ['alb', 'b', 'healthy only', 'ok', 1]], set: { alb: 'ok' } },
      ],
    },
    parts: [
      { t: 'Listener', d: 'The port and protocol the ALB accepts, such as HTTPS on 443.' },
      { t: 'Rule', d: 'Chooses a destination by path, host name, headers and more.' },
      { t: 'Target group', d: 'A set of servers, containers, IP addresses or a Lambda function.' },
      { t: 'Health check', d: 'A periodic test; unhealthy targets stop receiving requests.' },
    ],
    use: ['HTTP and HTTPS applications with more than one target.', 'Sending different paths or domains to different services.'],
    watch: ['An ALB needs subnets in at least two Availability Zones.', 'For raw TCP or UDP use a Network Load Balancer instead.', 'It is billed while it exists, even with little traffic.'],
    quiz: [{ q: 'One server behind an ALB fails its health check. What happens?', options: [
      ['Requests go only to the healthy targets', 'Correct. Health checks take bad targets out of rotation until they pass again.'],
      ['The ALB restarts the failed server', 'It only stops sending traffic. An Auto Scaling group can replace the server.'],
      ['Requests to that server are queued until it recovers', 'They are sent to other targets, not held.'],
    ] }],
    docs: docs('elasticloadbalancing/latest/application/introduction.html'),
  },
  {
    id: 'auto-scaling', cat: 'traffic', icon: '📈', name: 'Auto Scaling', full: 'Amazon EC2 Auto Scaling', added: true,
    tagline: 'Adds and removes servers as demand changes.',
    why: 'A fixed number of servers is too few at peak and too many at night. Auto Scaling keeps the right number running and replaces failed ones.',
    analogy: 'A supermarket opening more checkouts when the queue grows.',
    without: {
      nodes: [N('u', 0, 1, '👥', 'Traffic', 'normal'), N('a', 2, 0, '🖥️', 'Server 1', ''), N('b', 2, 1, '🖥️', 'Server 2', ''), N('cost', 3, 2, '💳', 'Cost', 'fixed')],
      steps: [
        { say: 'You run exactly two servers, all day, every day.', go: [['u', 'a', '', 'info'], ['u', 'b', '', 'info']] },
        { say: 'A sale starts. Two servers are not enough.', go: [['u', 'a', 'flood', 'bad'], ['u', 'b', 'flood', 'bad']], set: { u: { s: 'hot', sub: '10× spike' }, a: { s: 'bad', sub: 'CPU 100%' }, b: { s: 'bad', sub: 'CPU 100%' } } },
        { say: 'At night the same two servers sit idle, and you still pay for them.', set: { u: { s: 'dim', sub: 'asleep' }, a: { s: 'dim', sub: 'idle' }, b: { s: 'dim', sub: 'idle' }, cost: { s: 'warn', sub: 'wasted' } } },
      ],
    },
    with: {
      zones: [Z(2, 0, 2, 2, 'Group: min 2, max 4', 'vpc', { px: 82 })],
      nodes: [N('u', 0, 1, '👥', 'Traffic', 'normal'), N('asg', 3.05, 1, '📈', 'Scaling policy', 'keep CPU ~50%'), N('a', 2, 0, '🖥️', 'Server 1', 'running'), N('b', 2, 1, '🖥️', 'Server 2', 'running'), N('c', 2, 2, '🖥️', 'Server 3', 'new', { hidden: true })],
      steps: [
        { say: 'You set a minimum, a maximum and a target. Two servers are running.', go: [['u', 'a', '', 'info'], ['u', 'b', '', 'info']], set: { a: 'ok', b: 'ok' } },
        { say: 'Traffic spikes and average CPU rises above the target.', go: [['u', 'a', 'spike', 'warn'], ['u', 'b', 'spike', 'warn']], set: { u: { s: 'hot', sub: 'spike' }, a: 'warn', b: 'warn' } },
        { say: 'Auto Scaling launches another server, and the load spreads out.', go: [['asg', 'c', 'launch', 'ok', 0], ['u', 'c', '', 'info', 1]], show: ['c'], set: { a: 'ok', b: 'ok', c: 'ok' } },
        { say: 'A server fails a health check. It is terminated and replaced automatically.', go: [['asg', 'b', 'replace', 'warn']], set: { b: { s: 'bad', sub: 'unhealthy' } } },
        { say: 'Night falls: the group shrinks back to the minimum, and so does the bill.', set: { u: { s: '', sub: 'quiet' }, b: { s: 'ok', sub: 'replacement' }, c: { s: 'off', sub: 'removed' } } },
      ],
    },
    parts: [
      { t: 'Launch template', d: 'The recipe for each new server.' },
      { t: 'Min / desired / max', d: 'The floor, the current goal and the ceiling for the number of instances.' },
      { t: 'Target tracking', d: 'You name a metric and a value; the group adds or removes servers to hold it.' },
      { t: 'Health replacement', d: 'Unhealthy instances are swapped for new ones.' },
    ],
    use: ['Traffic that varies by hour or season.', 'Self-healing, even for a fixed number of servers.'],
    watch: ['New servers take time to boot; scale before you are full.', 'Servers should be stateless: keep sessions and files elsewhere.', 'Set a sensible maximum so a spike cannot create a surprise bill.'],
    quiz: [{ q: 'What should be true of servers in an Auto Scaling group?', options: [
      ['Any of them can be removed without losing data', 'Correct. The group freely creates and destroys instances, so state must live outside them.'],
      ['They all run in one Availability Zone', 'Spread them across zones, so losing one does not take everything down.'],
      ['Each keeps its users’ sessions in memory', 'Those users would be logged out each time the group scales in.'],
    ] }],
    docs: docs('autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html'),
  },
];
