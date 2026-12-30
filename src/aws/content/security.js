import { N, Z, docs } from './helpers.js';

export const SECURITY = [
  {
    id: 'cognito', cat: 'security', icon: '👤', name: 'Cognito', full: 'Sign-up and sign-in for your app',
    tagline: 'User accounts and login without building them yourself.',
    why: 'Home-made login means storing passwords and building resets and MFA correctly. Cognito does that and gives your app signed tokens.',
    analogy: 'A ticket office: it checks who you are once, then hands you a wristband that gets you in.',
    without: {
      nodes: [N('u', 0, 1, '🙂', 'User', ''), N('app', 1.3, 1, '🖥️', 'Your app', 'own login code'), N('db', 3, 1, '🗄️', 'Password table', 'weak hashing'), N('bad', 3, 2, '🦹', 'Attacker', '')],
      steps: [
        { say: 'You write sign-up, login, password reset and MFA yourself, and store the passwords.', go: [['u', 'app', 'password', 'info', 0], ['app', 'db', 'store', 'warn', 1]], set: { app: { sub: 'months of work' } } },
        { say: 'One mistake in that code, and the password table leaks.', go: [['db', 'bad', 'leak', 'bad']], set: { db: 'bad', bad: 'hot' } },
        { say: 'The attacker reuses those passwords on other sites. Your users pay the price.', go: [['bad', 'app', 'log in as you', 'bad']], set: { u: 'bad', app: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 1, '🙂', 'User', ''), N('cog', 1.5, 0, '👤', 'Cognito', 'user pool'), N('api', 1.5, 2, '🚪', 'Your API', 'checks token'), N('data', 3, 2, '🗄️', 'Your data', ''), N('bad', 3, 0, '🦹', 'Attacker', 'no token')],
      steps: [
        { say: 'The user signs in with Cognito, with a password, MFA, or a social or company account.', go: [['u', 'cog', 'sign in', 'info']], set: { cog: 'hot' } },
        { say: 'Cognito returns signed tokens. Your app never stores the password.', go: [['cog', 'u', 'token 🎫', 'ok']], set: { cog: 'ok', u: { badge: '🎫' } } },
        { say: 'The app sends the token with each request. The API verifies the signature.', go: [['u', 'api', 'token 🎫', 'info', 0], ['api', 'data', 'allowed ✓', 'ok', 1]], set: { api: 'ok', data: 'ok' } },
        { say: 'No valid token, no access.', go: [['bad', 'api', 'fake token', 'block']], set: { bad: 'dim', api: 'hot' } },
      ],
    },
    parts: [
      { t: 'User pool', d: 'A user directory that signs people in and issues JSON Web Tokens.' },
      { t: 'Identity pool', d: 'Exchanges a trusted token for temporary AWS credentials.' },
      { t: 'Token', d: 'A signed proof of identity: ID, access and refresh tokens.' },
      { t: 'Federation', d: 'Sign in with Google, Apple, SAML or other providers.' },
    ],
    use: ['Customer login for web and mobile apps.', 'Protecting API Gateway or load balancer routes.'],
    skip: [{ when: 'Your staff need to sign in to AWS accounts', instead: 'Use IAM Identity Center' }, { when: 'One AWS service needs permission to call another', instead: 'Use an IAM role', to: 'iam' }],
    watch: ['For your staff’s access to AWS accounts, use IAM Identity Center instead.', 'Plan attributes and sign-in options early; some cannot be changed later.', 'Signing in is not the same as permission: your app still decides what each user may do.'],
    quiz: { q: 'Which part of Cognito signs users in and issues tokens?', options: ['User pool', 'Identity pool', 'IAM user group'], answer: 0, why: 'User pools handle authentication; identity pools hand out AWS credentials.', notes: ['', 'It exchanges a login for temporary AWS credentials. It does not sign users in.', 'It manages access for your staff and systems, not for your app’s customers.'] },
    docs: docs('cognito/latest/developerguide/what-is-amazon-cognito.html'),
  },
  {
    id: 'secrets-manager', cat: 'security', icon: '🤫', name: 'Secrets Manager', full: 'Store and rotate secrets',
    tagline: 'Keeps passwords and API keys out of your code.',
    why: 'A password in code is copied into every clone and is painful to change. Apps fetch it at run time instead, and it can rotate on schedule.',
    analogy: 'A hotel safe that changes its own combination, and only tells approved staff.',
    without: {
      nodes: [N('code', 0, 1, '📄', 'Source code', 'DB_PASS=abc123'), N('git', 1.5, 1, '🐙', 'Git repo', 'many copies'), N('bad', 3, 0, '🦹', 'Ex-contractor', ''), N('db', 3, 2, '🗄️', 'Database', '')],
      steps: [
        { say: 'The database password is written in the code.', go: [['code', 'db', 'abc123', 'warn']] },
        { say: 'The code is pushed. Now everyone with the repo, past or present, has the password.', go: [['code', 'git', 'git push', 'warn', 0], ['git', 'bad', 'abc123', 'bad', 1]], set: { git: 'warn', bad: 'hot' } },
        { say: 'They connect to your database.', go: [['bad', 'db', 'connect', 'bad']], set: { db: { s: 'bad', sub: 'accessed' } } },
        { say: 'Changing it means editing code and redeploying everything, so it rarely happens.', set: { code: { s: 'bad', sub: 'redeploy all' } } },
      ],
    },
    with: {
      nodes: [N('app', 0, 1, '🖥️', 'App', 'IAM role'), N('sm', 1.5, 0, '🤫', 'Secrets Manager', 'encrypted'), N('db', 3, 1, '🗄️', 'Database', ''), N('bad', 1.5, 2, '🦹', 'No permission', ''), N('rot', 3, 0, '🔄', 'Rotation', 'on a schedule')],
      steps: [
        { say: 'The code holds only the secret’s name. At run time the app asks for the value, and IAM checks it.', go: [['app', 'sm', 'get db-pass', 'info', 0], ['sm', 'app', 'value 🔑', 'key', 1]], set: { sm: 'ok' } },
        { say: 'The app connects to the database. Nothing secret is in the repository.', go: [['app', 'db', 'connect 🔑', 'ok']], set: { db: 'ok', app: 'ok' } },
        { say: 'Anyone without permission gets nothing.', go: [['bad', 'sm', 'get db-pass', 'block']], set: { bad: 'dim', sm: 'hot' } },
        { say: 'Rotation creates a new password and updates the database automatically.', go: [['rot', 'db', 'new password', 'key', 0], ['rot', 'sm', 'save', 'key', 1]], set: { rot: 'hot', sm: 'ok' } },
        { say: 'The app fetches the new value and keeps working. No redeploy.', go: [['app', 'sm', 'refresh', 'info', 0], ['sm', 'app', 'new 🔑', 'key', 1]], set: { rot: 'ok' } },
      ],
    },
    parts: [
      { t: 'Secret', d: 'The protected value, encrypted with a KMS key.' },
      { t: 'Version', d: 'Rotation adds a new version and keeps the previous one as a fallback.' },
      { t: 'Rotation', d: 'A scheduled change of the value, run by AWS or by a Lambda function.' },
      { t: 'GetSecretValue', d: 'The API call your app uses to read it.' },
    ],
    use: ['Database passwords, API keys, tokens.', 'Anything you want rotated and audited.'],
    skip: [{ when: 'A setting is not secret, such as a page size', instead: 'Use Systems Manager Parameter Store', to: 'parameter-store' }, { when: 'Your code only calls other AWS services', instead: 'Use an IAM role; then there is no password at all', to: 'iam' }],
    watch: ['You pay per secret and per API call, so cache values in the app.', 'Apps must re-read the secret after rotation.', 'For simple configuration values, Systems Manager Parameter Store may be enough.'],
    quiz: { q: 'Where should an app get its database password?', options: ['From Secrets Manager at run time, using its IAM role', 'From an encrypted file in the repository', 'From a variable built into the container image'], answer: 0, why: 'Fetching at run time keeps it out of code and lets it rotate.', notes: ['', 'Better than plain text, but the key must be kept somewhere, and rotation needs a commit.', 'Anyone who can pull the image can read it.'] },
    docs: docs('secretsmanager/latest/userguide/intro.html'),
  },
  {
    id: 'kms', cat: 'security', icon: '🔑', name: 'KMS', full: 'Key Management Service',
    tagline: 'Guards the keys that encrypt your data.',
    why: 'Encryption is only as safe as the key. KMS keeps the key in protected hardware, controls who may use it and records each use.',
    analogy: 'A bank vault for master keys: you can ask for something to be unlocked, but the master key never leaves.',
    without: {
      nodes: [N('app', 0, 1, '🖥️', 'App', ''), N('disk', 2, 1, '💾', 'Stored data', 'plain text'), N('key', 2, 0, '🗝️', 'Key file', 'next to data', { hidden: true }), N('bad', 3.05, 1, '🦹', 'Thief', '')],
      steps: [
        { say: 'Customer data is stored as plain text.', go: [['app', 'disk', 'save card', 'warn']] },
        { say: 'Someone adds encryption, but keeps the key in a file right beside the data.', show: ['key'], set: { disk: { sub: 'encrypted' }, key: 'warn' } },
        { say: 'A thief copies both. The lock and its key travel together.', go: [['disk', 'bad', 'data', 'bad'], ['key', 'bad', 'key', 'bad']], set: { bad: 'hot' } },
        { say: 'Everything is readable. There is no record of who used the key.', set: { disk: { s: 'bad', sub: 'read by thief' }, key: 'bad' } },
      ],
    },
    with: {
      nodes: [N('app', 0, 1, '🖥️', 'App', 'IAM role'), N('kms', 1.5, 0, '🔑', 'KMS', 'key stays inside'), N('disk', 1.5, 2, '💾', 'Stored data', ''), N('log', 3, 0, '🧾', 'CloudTrail', 'every key use'), N('bad', 3, 2, '🦹', 'Thief', '')],
      steps: [
        { say: 'The app asks KMS for a data key. It gets a plain copy to use now, and an encrypted copy to keep.', go: [['app', 'kms', 'data key?', 'info', 0], ['kms', 'app', '2 copies', 'key', 1]], set: { kms: 'ok' } },
        { say: 'It encrypts the data, stores the encrypted key with it, and forgets the plain key.', go: [['app', 'disk', '🔒 + locked key', 'ok']], set: { disk: { s: 'ok', sub: 'encrypted' } } },
        { say: 'Each request to KMS is recorded, so you can see who used which key and when.', go: [['kms', 'log', 'record', 'info']], set: { log: 'ok' } },
        { say: 'A thief copies the disk. The data key inside is locked, and only KMS can unlock it.', go: [['disk', 'bad', 'gibberish', 'warn']], set: { bad: 'warn' } },
        { say: 'Their request is refused by the key policy and IAM. The data stays unreadable.', go: [['bad', 'kms', 'decrypt?', 'block']], set: { bad: 'dim', kms: 'hot' } },
      ],
    },
    parts: [
      { t: 'KMS key', d: 'The master key. It never leaves the hardware security modules unencrypted.' },
      { t: 'Envelope encryption', d: 'A data key encrypts the data; the KMS key encrypts the data key.' },
      { t: 'Key policy', d: 'Says who may manage and who may use the key.' },
      { t: 'Rotation', d: 'Optional automatic rotation, every 365 days by default (90 to 2,560).' },
    ],
    use: ['Encrypting S3, EBS, RDS, DynamoDB, secrets and your own data.', 'When you need control and an audit trail of key use.'],
    skip: [{ when: 'You want to store a password or an API key', instead: 'Use Secrets Manager', to: 'secrets-manager' }, { when: 'All you need is HTTPS for your website', instead: 'Use ACM', to: 'acm' }],
    watch: ['The `Encrypt` call takes at most 4 KB; use data keys for anything bigger.', 'Deleting a key makes its data unreadable for good.', 'Keys you create and requests you make are billed.'],
    quiz: { q: 'In envelope encryption, what does the KMS key encrypt?', options: ['The data key', 'The data itself', 'The connection between the app and KMS'], answer: 0, why: 'The small data key does the bulk work locally; KMS only protects that key.', notes: ['', 'Direct KMS encryption is limited to 4 KB, so large data uses a data key.', 'TLS protects that. Envelope encryption is about stored data.'] },
    docs: docs('kms/latest/developerguide/overview.html'),
  },
  {
    id: 'waf', cat: 'security', icon: '🛡️', name: 'WAF', full: 'Web Application Firewall',
    tagline: 'Inspects web requests and blocks the harmful ones.',
    why: 'A normal firewall allows port 443, including attacks sent over it. WAF reads the HTTP request itself and blocks bad patterns.',
    analogy: 'Airport security: the road to the airport is open, but every bag is checked.',
    without: {
      nodes: [N('u', 0, 0, '🙂', 'Real user', ''), N('sql', 0, 1, '🦹', 'SQL injection', ''), N('bot', 0, 2, '🤖', 'Bot flood', ''), N('app', 2.5, 1, '🖥️', 'Your app', 'port 443 open')],
      steps: [
        { say: 'Real users and attackers look the same to the network: all use HTTPS.', go: [['u', 'app', 'GET /', 'ok']] },
        { say: 'An attacker sneaks database commands into a form field.', go: [['sql', 'app', "' OR 1=1 --", 'bad']], set: { app: 'warn', sql: 'hot' } },
        { say: 'A botnet piles on thousands of requests, and the app falls over.', go: [['bot', 'app', 'x10,000', 'bad'], ['sql', 'app', '', 'bad']], set: { app: { s: 'bad', sub: 'overwhelmed' }, bot: 'hot', u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 0, '🙂', 'Real user', ''), N('sql', 0, 1, '🦹', 'SQL injection', ''), N('bot', 0, 2, '🤖', 'Bot flood', ''), N('waf', 1.4, 1, '🛡️', 'WAF', 'rules'), N('app', 3, 1, '🖥️', 'ALB + app', 'protected')],
      steps: [
        { say: 'WAF sits in front and checks every request against your rules. Good ones pass.', go: [['u', 'waf', 'GET /', 'info', 0], ['waf', 'app', 'allow ✓', 'ok', 1]], set: { app: 'ok' } },
        { say: 'A managed rule group recognises the injection pattern and blocks it.', go: [['sql', 'waf', "' OR 1=1 --", 'block']], set: { waf: 'hot', sql: 'dim' } },
        { say: 'A rate-based rule counts requests per source and blocks the ones that exceed the limit.', go: [['bot', 'waf', 'x10,000', 'block']], set: { bot: 'dim' } },
        { say: 'Your app only sees traffic that passed, and real users stay happy.', go: [['u', 'waf', 'GET /', 'info', 0], ['waf', 'app', 'allow ✓', 'ok', 1]], set: { waf: 'ok', u: 'ok' } },
      ],
    },
    parts: [
      { t: 'Web ACL', d: 'The set of rules you attach to a resource (also called a protection pack).' },
      { t: 'Rule', d: 'A condition with an action: allow, block, count or challenge.' },
      { t: 'Managed rule groups', d: 'Ready-made rules from AWS or Marketplace sellers.' },
      { t: 'Rate-based rule', d: 'Limits how many requests a source may send in a time window.' },
    ],
    use: ['Public websites and APIs.', 'Attach to CloudFront, ALB, API Gateway REST APIs, AppSync, Cognito user pools and more.'],
    skip: [{ when: 'You want to close ports or limit network access', instead: 'Use security groups', to: 'vpc' }, { when: 'You need protection from huge network-level floods', instead: 'That is AWS Shield’s job' }, { when: 'Your traffic is not web (HTTP) traffic', instead: 'WAF cannot inspect it' }],
    watch: ['Try new rules in Count mode first to avoid blocking real users.', 'It does not replace secure code.', 'Network-level DDoS protection is AWS Shield’s job.'],
    quiz: { q: 'What can WAF do that a security group cannot?', options: ['Block a request because of its HTTP content', 'Allow only HTTPS traffic', 'Block traffic to a port'], answer: 0, why: 'Security groups filter by address and port; WAF reads the web request itself.', notes: ['', 'A security group does this by opening only port 443.', 'That is exactly what a security group does.'] },
    docs: docs('waf/latest/developerguide/waf-intro.html'),
  },
];
