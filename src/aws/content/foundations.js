import { N, Z, docs } from './helpers.js';

export const FOUNDATIONS = [
  {
    id: 'iam', cat: 'foundations', icon: '🪪', name: 'IAM', full: 'Identity and Access Management',
    tagline: 'Decides who can do what in your AWS account.',
    why: 'Without it, anyone holding one shared key can do everything. IAM gives each person and each app only the permissions it needs.',
    analogy: 'Office badges. Your badge opens the doors your job needs, not the server room and the vault.',
    without: {
      nodes: [N('dev', 0, 0, '👩‍💻', 'Developer', 'admin key'), N('app', 0, 1, '🖥️', 'App', 'same admin key'), N('hacker', 1, 2, '🦹', 'Attacker', 'waiting'), N('key', 1, 0.5, '🗝️', 'One shared key', 'can do ANYTHING'), N('s3', 2.5, 0, '🪣', 'Files', 'S3'), N('db', 2.5, 1, '🗄️', 'Database', 'RDS'), N('bill', 2.5, 2, '💳', 'Your bill', 'normal')],
      steps: [
        { say: 'Everyone and everything uses one all-powerful access key. It works, so nobody worries.', go: [['dev', 'key', 'uses', 'warn'], ['app', 'key', 'uses', 'warn']] },
        { say: 'The key gets committed to a public code repository. An attacker finds it.', go: [['key', 'hacker', 'leaked!', 'bad']], set: { hacker: { s: 'hot', sub: 'has the key' }, key: 'bad' } },
        { say: 'The key has no limits, so the attacker deletes the database and copies your files.', go: [['hacker', 's3', 'copy all', 'bad'], ['hacker', 'db', 'delete', 'bad']], set: { s3: { s: 'bad', sub: 'stolen' }, db: { s: 'bad', sub: 'deleted' } } },
        { say: 'Then they start expensive servers on your account. One leak lost everything.', go: [['hacker', 'bill', 'mine crypto', 'bad']], set: { bill: { s: 'bad', sub: 'exploding' } } },
      ],
    },
    with: {
      nodes: [N('dev', 0, 0, '👩‍💻', 'Developer', 'signs in + MFA'), N('app', 0, 1, '🖥️', 'App on EC2', 'has a role'), N('hacker', 0, 2, '🦹', 'Attacker', 'no credentials'), N('iam', 1, 1, '🪪', 'IAM', 'checks every call'), N('s3', 2.5, 0, '🪣', 'Files', 'S3'), N('db', 2.5, 1, '🗄️', 'Database', 'RDS'), N('bill', 2.5, 2, '💳', 'Your bill', 'normal')],
      steps: [
        { say: 'The app gets a ROLE: temporary credentials that AWS rotates for it. No key is written in the code.', go: [['app', 'iam', 'assume role', 'key']], set: { app: { s: 'ok', badge: '🎫' } } },
        { say: 'Its policy says "may read files". IAM checks the request and allows it.', go: [['app', 'iam', 'read file', 'info', 0], ['iam', 's3', 'allowed ✓', 'ok', 1]], set: { s3: 'ok' } },
        { say: 'The same app tries to delete the database. Nothing allows it, so the answer is no. Denied is the default.', go: [['app', 'iam', 'delete DB', 'block']], set: { iam: 'hot', db: 'ok' } },
        { say: 'Developers sign in with their own identity and MFA, and get only what their job needs.', go: [['dev', 'iam', 'sign in', 'ok']], set: { dev: 'ok', iam: '' } },
        { say: 'The attacker has no valid credentials, so every call is refused. Your data and bill are safe.', go: [['hacker', 'iam', 'delete all', 'block']], set: { hacker: 'dim', iam: 'ok' } },
      ],
    },
    parts: [
      { t: 'User / Group', d: 'A long-term identity, and a set of users that share permissions.' },
      { t: 'Role', d: 'An identity that is assumed for a short time and hands out temporary credentials. Use it for apps and services.' },
      { t: 'Policy', d: 'A JSON document: which actions are allowed or denied on which resources.' },
      { t: 'Explicit deny', d: 'A "Deny" statement beats any "Allow". With no "Allow" at all, the request is refused.' },
    ],
    use: ['Every AWS account. IAM sits in front of every API call.', 'Give EC2, Lambda and containers a role instead of access keys.'],
    watch: ['Do not use the root user for daily work; protect it with MFA.', 'Avoid `*` permissions. Start small and add what is missing.', 'Long-lived access keys leak. Prefer temporary credentials.'],
    quiz: [{ q: 'An app on EC2 needs to read from S3. What is the safe way?', options: [
      ['An IAM role that can read that bucket', 'Correct. A role gives temporary credentials limited to exactly what the policy allows.'],
      ['An IAM user’s access key in an environment variable', 'It works, but the key is long-lived and must be stored and rotated.'],
      ['A bucket policy that allows the server’s public IP', 'IPs change, and anyone behind the same address gets access.'],
    ] }],
    docs: docs('IAM/latest/UserGuide/introduction.html'),
  },
  {
    id: 'vpc', cat: 'foundations', icon: '🏰', name: 'VPC', full: 'Virtual Private Cloud',
    tagline: 'Your own private network inside AWS.',
    why: 'Without network boundaries your database could be reachable by anyone. A VPC lets you decide what faces the internet and what stays hidden.',
    analogy: 'A gated building. Visitors reach the reception desk; the records room has no street door.',
    without: {
      nodes: [N('user', 0, 0, '🙂', 'Customer', 'wants your app'), N('hacker', 0, 2, '🦹', 'Attacker', 'scanning'), N('net', 1, 1, '🌍', 'Open internet', 'no walls'), N('app', 2.5, 0, '🖥️', 'Web server', 'public address'), N('db', 2.5, 2, '🗄️', 'Database', 'public address')],
      steps: [
        { say: 'Everything has a public address. Customers can reach the web server. Good so far.', go: [['user', 'net', 'visit', 'info', 0], ['net', 'app', 'hello', 'ok', 1]] },
        { say: 'But the database is on the open internet too. An attacker scanning addresses finds it.', go: [['hacker', 'net', 'scan', 'warn', 0], ['net', 'db', 'port open?', 'bad', 1]], set: { db: 'hot' } },
        { say: 'Now they can try passwords all day. One weak password and the data is gone.', go: [['hacker', 'db', 'guess guess', 'bad']], set: { db: { s: 'bad', sub: 'breached' } } },
      ],
    },
    with: {
      zones: [Z(1, 0, 2.5, 2, 'YOUR VPC', 'vpc', { px: 84, top: 68, bottom: 56 }), Z(1, 0, 1, 2, 'public subnet', 'public'), Z(2.5, 0, 2.5, 2, 'private subnet', 'private')],
      nodes: [N('user', 0, 0, '🙂', 'Customer', ''), N('hacker', 0, 2, '🦹', 'Attacker', ''), N('igw', 0, 1, '🚪', 'Internet GW', 'the front door'), N('alb', 1, 0, '⚖️', 'Load balancer', 'public'), N('nat', 1, 2, '📤', 'NAT gateway', 'outbound only'), N('app', 2.5, 0, '🖥️', 'App server', 'no public IP'), N('db', 2.5, 2, '🗄️', 'Database', 'no public IP')],
      steps: [
        { say: 'A VPC is your walled network. Only the public subnet has a route to the internet gateway.', set: { igw: 'ok' } },
        { say: 'Customers come through the front door to the load balancer, which forwards to the private app server.', go: [['user', 'igw', 'HTTPS', 'info', 0], ['igw', 'alb', '', 'info', 1], ['alb', 'app', 'forward', 'ok', 2]], set: { app: 'ok' } },
        { say: 'The app talks to the database inside the VPC. A security group lets in only the app, on the database port.', go: [['app', 'db', 'query ✓', 'ok']], set: { db: { s: 'ok', badge: '🛡️' } } },
        { say: 'The attacker cannot reach the database: it has no public address and no route in from the internet.', go: [['hacker', 'igw', 'find DB', 'block']], set: { hacker: 'dim' } },
        { say: 'When the app needs updates from the internet, it goes OUT through the NAT gateway. Nothing can start a connection IN.', go: [['app', 'nat', 'download', 'info', 0], ['nat', 'igw', '', 'info', 1]], set: { nat: 'ok' } },
      ],
    },
    parts: [
      { t: 'Subnet', d: 'A slice of the VPC that lives in one Availability Zone.' },
      { t: 'Route table', d: 'Says where traffic goes. A route to an internet gateway makes a subnet "public".' },
      { t: 'Security group', d: 'A firewall around a resource. Allow rules only, and replies are let back automatically (stateful).' },
      { t: 'Network ACL', d: 'A firewall around a subnet. Allow and deny rules; replies need their own rule (stateless).' },
    ],
    use: ['Any workload with servers, containers or databases.', 'Separating public entry points from private data.'],
    watch: ['NAT gateways are billed per hour and per GB.', 'Opening SSH or database ports to `0.0.0.0/0` undoes the protection.', 'Plan IP ranges early so VPCs you connect later do not overlap.'],
    quiz: [{ q: 'Where should the database usually live?', options: [
      ['In a private subnet', 'Correct. A private subnet has no direct route from the internet; only your app can reach the database.'],
      ['In a public subnet, protected by a security group', 'One wrong rule exposes it. Without a public route, that mistake does less harm.'],
      ['In a public subnet, with a strong password', 'It can still be scanned and attacked from anywhere.'],
    ] }],
    docs: docs('vpc/latest/userguide/what-is-amazon-vpc.html'),
  },
  {
    id: 'ec2', cat: 'foundations', icon: '🖥️', name: 'EC2', full: 'Elastic Compute Cloud',
    tagline: 'Rent a virtual server in minutes.',
    why: 'Buying hardware is slow and fixed in size. EC2 gives you a server when you need it, in the size you need, and lets you give it back.',
    analogy: 'Renting a car instead of building a factory to make one.',
    without: {
      nodes: [N('team', 0, 1, '👩‍💻', 'Your team', 'has an idea'), N('buy', 1, 1, '🧾', 'Buy hardware', 'order + approve'), N('truck', 2, 1, '🚚', 'Delivery', 'waiting…'), N('srv', 3, 1, '🗄️', 'Physical server', 'one fixed size'), N('users', 3, 0, '👥', 'Users', '')],
      steps: [
        { say: 'You need a server. First you pick hardware, get a budget approved and place an order.', go: [['team', 'buy', 'request', 'warn']] },
        { say: 'Then you wait for delivery, rack it, cable it and install it. The idea waits too.', go: [['buy', 'truck', 'order', 'warn', 0], ['truck', 'srv', 'weeks', 'warn', 1]], set: { truck: 'hot' } },
        { say: 'Launch day brings more users than expected. The server cannot grow.', go: [['users', 'srv', 'too many!', 'bad']], set: { srv: { s: 'bad', sub: 'overloaded' } } },
        { say: 'A quiet month later it sits mostly idle, and you already paid for all of it.', set: { srv: { s: 'dim', sub: 'idle, still paid' }, users: 'dim' } },
      ],
    },
    with: {
      nodes: [N('team', 0, 1, '👩‍💻', 'Your team', 'has an idea'), N('ami', 1, 0, '💿', 'AMI', 'server image'), N('ec2', 2, 1, '🖥️', 'EC2 instance', 'running', { hidden: true }), N('ebs', 2, 2, '💾', 'EBS volume', 'its disk', { hidden: true }), N('api', 1, 1, '🎛️', 'EC2 API', 'console / CLI'), N('users', 3, 1, '👥', 'Users', '')],
      steps: [
        { say: 'Choose an image (AMI) with the operating system, and an instance type for CPU and memory.', go: [['team', 'api', 'launch', 'info'], ['ami', 'api', 'image', 'key']], set: { ami: 'ok' } },
        { say: 'Within minutes a virtual server is running, with its disk attached. No hardware to buy.', go: [['api', 'ec2', 'create', 'ok']], show: ['ec2', 'ebs'], set: { ec2: 'ok' } },
        { say: 'Users arrive. You can move to a bigger instance type, or add more instances.', go: [['users', 'ec2', 'requests', 'info']], set: { ec2: { s: 'hot', sub: 'bigger size' } } },
        { say: 'Done for now? Stop or terminate it, and compute charges stop. Disks you keep are still billed.', go: [['team', 'api', 'stop', 'warn']], set: { ec2: { s: 'dim', sub: 'stopped' }, ebs: { s: '', sub: 'still billed' }, users: 'dim' } },
      ],
    },
    parts: [
      { t: 'AMI', d: 'The template for the server: operating system and software.' },
      { t: 'Instance type', d: 'The size and shape: CPU, memory, network, and sometimes GPUs.' },
      { t: 'EBS volume', d: 'A network disk that can persist after the instance stops.' },
      { t: 'Buying options', d: 'On-Demand, Savings Plans or Reserved for steady use, Spot for cheap spare capacity.' },
    ],
    use: ['You need control of the operating system.', 'Long-running or special software that does not fit serverless or containers.'],
    watch: ['You patch and secure the operating system yourself.', 'Spot Instances can be reclaimed with a two-minute warning.', 'Forgotten instances keep billing.'],
    quiz: [{ q: 'Which option suits a batch job that can be interrupted, at the lowest price?', options: [
      ['Spot Instances', 'Correct. Spot uses spare capacity at a discount; AWS can take it back after a two-minute notice.'],
      ['On-Demand Instances', 'No interruptions, but you pay the full price.'],
      ['Reserved Instances', 'Cheaper for steady use over 1 to 3 years, not for occasional batch jobs.'],
    ] }],
    docs: docs('AWSEC2/latest/UserGuide/concepts.html'),
  },
  {
    id: 's3', cat: 'foundations', icon: '🪣', name: 'S3', full: 'Simple Storage Service', added: true,
    tagline: 'Store any number of files, safely, from anywhere.',
    why: 'Files saved on one server vanish with it and are invisible to other servers. S3 keeps them outside your servers, built for very high durability.',
    analogy: 'A giant, safe warehouse with a labelled shelf for every file.',
    without: {
      nodes: [N('user', 0, 1, '🙂', 'User', 'uploads photo'), N('a', 1.5, 0, '🖥️', 'Server A', 'local disk'), N('b', 1.5, 2, '🖥️', 'Server B', 'local disk'), N('file', 3, 0, '🖼️', 'photo.jpg', 'only on A', { hidden: true })],
      steps: [
        { say: 'A user uploads a photo. Server A saves it on its own disk.', go: [['user', 'a', 'upload', 'info', 0], ['a', 'file', 'save', 'ok', 1]], show: ['file'] },
        { say: 'The next request lands on Server B, which has never seen that photo.', go: [['user', 'b', 'show photo', 'info', 0], ['b', 'user', '404', 'bad', 1]], set: { b: 'bad' } },
        { say: 'Server A is replaced. Its local disk goes with it, and so does the photo.', set: { a: { s: 'bad', sub: 'gone' }, file: { s: 'bad', sub: 'lost forever' }, b: '' } },
      ],
    },
    with: {
      nodes: [N('user', 0, 1, '🙂', 'User', 'uploads photo'), N('a', 1.5, 0, '🖥️', 'Server A', ''), N('b', 1.5, 2, '🖥️', 'Server B', ''), N('s3', 3, 1, '🪣', 'S3 bucket', 'private by default')],
      steps: [
        { say: 'Server A stores the photo in an S3 bucket instead of on its own disk.', go: [['user', 'a', 'upload', 'info', 0], ['a', 's3', 'PUT', 'ok', 1]], set: { s3: { s: 'ok', badge: '🖼️' } } },
        { say: 'Server B reads the same object. Every server sees the same files.', go: [['user', 'b', 'show photo', 'info', 0], ['b', 's3', 'GET', 'info', 1], ['s3', 'b', 'photo', 'ok', 2]], set: { b: 'ok' } },
        { say: 'Server A can die or be replaced. The photo is not affected.', set: { a: { s: 'off', sub: 'gone' }, s3: 'ok' } },
        { say: 'S3 is designed for 99.999999999% durability, and new buckets block public access by default.', set: { s3: { s: 'hot', sub: '11 nines durable' } } },
      ],
    },
    parts: [
      { t: 'Bucket', d: 'A container for objects.' },
      { t: 'Object and key', d: 'A file plus its metadata, found by its name (the key). One object can be up to 50 TB.' },
      { t: 'Storage class', d: 'Pick a cheaper class for data you rarely read.' },
      { t: 'Versioning', d: 'Keeps old versions so you can recover from an overwrite or delete.' },
    ],
    use: ['Uploads, images, videos, backups, logs, data lakes.', 'Hosting static website files behind CloudFront.'],
    watch: ['It stores objects. It is not a database or a normal disk.', 'Do not open buckets to the public; share with presigned URLs or CloudFront.', 'Add lifecycle rules so old data does not pile up in costly storage.'],
    quiz: [{ q: 'Why keep user uploads in S3 and not on the web server?', options: [
      ['Files survive server replacement and all servers can reach them', 'Correct. Storage is separated from compute, so servers become replaceable.'],
      ['Uploads are faster than writing to a local disk', 'A local disk is faster. The gains are durability and sharing.'],
      ['S3 lets you edit part of a file in place', 'S3 replaces whole objects. Block or file storage is better for edits.'],
    ] }],
    docs: docs('AmazonS3/latest/userguide/Welcome.html'),
  },
];
