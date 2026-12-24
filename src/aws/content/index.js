import { FOUNDATIONS } from './foundations.js';
import { TRAFFIC } from './traffic.js';
import { DATA } from './data.js';
import { CONTAINERS } from './containers.js';
import { SERVERLESS } from './serverless.js';
import { SECURITY } from './security.js';
import { OPERATE } from './operate.js';
import { EXTRA_NETWORK } from './extraNetwork.js';
import { EXTRA_DESIGN } from './extraDesign.js';
import { DEEP } from './deep.js';
import { PARTS_MORE } from './deepParts.js';
import { ANSWERS_MORE } from './deepAnswers.js';
import { N } from './helpers.js';

export const AWS_CATS = [
  { id: 'foundations', label: 'Foundations', icon: '🧱', color: '#ff9f43', blurb: 'Start here: permissions, network, servers and storage.' },
  { id: 'traffic', label: 'Get traffic in', icon: '🌐', color: '#4cc9f0', blurb: 'How users find you, securely and quickly, without overload.' },
  { id: 'data', label: 'Store data', icon: '🗄️', color: '#3ddc84', blurb: 'SQL, NoSQL and caching.' },
  { id: 'containers', label: 'Containers', icon: '📦', color: '#6ab4ff', blurb: 'Package your app, then run it at scale.' },
  { id: 'serverless', label: 'Serverless & events', icon: '⚡', color: '#b57bff', blurb: 'Run code on demand and connect services loosely.' },
  { id: 'security', label: 'Security', icon: '🔐', color: '#ff6b81', blurb: 'Users, secrets, encryption and attack filtering.' },
  { id: 'operate', label: 'Ship & operate', icon: '🚀', color: '#f5c542', blurb: 'Automate releases, then watch and audit them.' },
  { id: 'design', label: 'Design well', icon: '🏛️', color: '#2dd4bf', blurb: 'Combine the services into systems that scale, survive failure and stay affordable.' },
];

/* Listed in learning order: each topic builds on the ones before it.
   Extra topics name the topic they follow (`after`; null = first). */
const ordered = () => {
  const out = [...FOUNDATIONS, ...TRAFFIC, ...DATA, ...CONTAINERS, ...SERVERLESS, ...SECURITY, ...OPERATE];
  for (const t of [...EXTRA_NETWORK, ...EXTRA_DESIGN]) {
    const at = t.after === null ? -1 : out.findIndex((x) => x.id === t.after);
    if (at < 0 && t.after !== null) throw new Error(`AWS topic ${t.id}: unknown "after" ${t.after}`);
    out.splice(at + 1, 0, t);
  }
  return out;
};
/* `more` = the fuller explanation shown under each short definition and interview answer. */
const deepen = (list, more) => list.map((x, i) => ({ ...x, more: more?.[i] }));
export const TOPICS = ordered().map((t, i) => {
  const topic = { ...t, ...DEEP[t.id], n: i + 1 };
  return { ...topic, parts: deepen(topic.parts, PARTS_MORE[t.id]), interview: deepen(topic.interview, ANSWERS_MORE[t.id]) };
});

/* One shop request travelling through the services. Node ids are topic ids so they can be clicked. */
export const BIG_PICTURE = {
  nodes: [
    N('user', 0, 1, '🙂', 'Shopper', 'opens shop.com'),
    N('route53', 0, 0, '🧭', 'Route 53', 'finds you'),
    N('cloudfront', 1, 1, '🌍', 'CloudFront', 'with WAF + TLS'),
    N('s3', 1, 0, '🪣', 'S3', 'images, files'),
    N('alb', 2, 1, '⚖️', 'ALB', 'shares load'),
    N('ecs', 3, 1, '🚢', 'ECS on Fargate', 'your app'),
    N('elasticache', 3, 0, '🚀', 'ElastiCache', 'hot data'),
    N('rds', 3, 2, '🗄️', 'RDS', 'orders'),
    N('sqs', 2, 2, '📮', 'SQS', 'jobs wait here'),
    N('lambda', 1, 2, 'λ', 'Lambda', 'does the job'),
    N('sns', 0, 2, '📣', 'SNS', 'tells the shopper'),
  ],
  steps: [
    { say: 'The browser asks Route 53 where shop.com is.', go: [['user', 'route53', 'shop.com?', 'info', 0], ['route53', 'user', 'here', 'ok', 1]] },
    { say: 'It connects to CloudFront over HTTPS. WAF filters the request, and images come from the edge cache or S3.', go: [['user', 'cloudfront', 'HTTPS', 'info', 0], ['cloudfront', 's3', 'images', 'ok', 1]], set: { cloudfront: 'ok' } },
    { say: 'Dynamic requests go on to the load balancer, which picks a healthy container.', go: [['cloudfront', 'alb', '/api', 'info', 0], ['alb', 'ecs', 'pick one', 'ok', 1]], set: { ecs: 'ok' } },
    { say: 'The app reads popular data from the cache and saves the order in the database.', go: [['ecs', 'elasticache', 'products', 'info'], ['ecs', 'rds', 'order', 'ok']], set: { elasticache: 'ok', rds: 'ok' } },
    { say: 'Slow work, like the receipt, is queued so the shopper does not wait.', go: [['ecs', 'sqs', 'job', 'key']], set: { sqs: 'hot' } },
    { say: 'A Lambda function takes the job and publishes a notification that reaches the shopper.', go: [['sqs', 'lambda', 'job', 'key', 0], ['lambda', 'sns', 'publish', 'key', 1], ['sns', 'user', 'receipt ✓', 'ok', 2]], set: { sqs: '', lambda: 'ok', sns: 'ok' } },
  ],
};
