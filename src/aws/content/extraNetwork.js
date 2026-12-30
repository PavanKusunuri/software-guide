import { N, Z, docs } from './helpers.js';

/* Topics added to complete the "43 AWS concepts" list: fundamentals, networking, storage and load balancing.
   `after` = topic id it follows (null = first). `idea`, `code`, `interview` are the in-depth part. */
export const EXTRA_NETWORK = [
  {
    id: 'cloud-fundamentals', after: null, cat: 'foundations', icon: '☁️', name: 'Cloud fundamentals', full: 'Regions, zones and shared responsibility',
    modeLabels: ['🏢 Your own server room', '☁️ In the cloud'],
    tagline: 'Rent computing by the second instead of buying it by the rack.',
    why: 'Buying servers means guessing demand months ahead, paying up front, and being responsible for power, cooling and broken disks. The cloud turns that into an API call you can undo.',
    analogy: 'Electricity. You could run a generator in the garden, but plugging into the grid and paying the meter is easier, and the grid survives one broken power station.',
    without: {
      nodes: [N('you', 0, 1, '🧑‍💼', 'You', 'guess demand'), N('order', 1, 1, '📦', 'Buy servers', '8 weeks'), N('room', 2, 1, '🏢', 'Server room', 'one building'), N('u', 3, 0, '👥', 'Customers', ''), N('idle', 3, 2, '💸', 'Idle servers', 'already paid')],
      steps: [
        { say: 'You guess next year’s traffic and order hardware. It arrives in eight weeks.', go: [['you', 'order', 'pay first', 'warn', 0], ['order', 'room', 'install', 'info', 1]] },
        { say: 'On most days a small part of it is used. You paid for all of it.', go: [['room', 'idle', '85% unused', 'warn']], set: { idle: 'warn', room: 'ok' } },
        { say: 'On the big sale day it is not enough, and more cannot arrive in time.', go: [['u', 'room', 'too many', 'bad']], set: { room: { s: 'bad', sub: 'overloaded' } } },
        { say: 'Then the building loses power. Everything you own is in that one room.', go: [['u', 'room', '', 'block']], set: { room: { s: 'bad', sub: 'no power' }, u: 'bad' } },
      ],
    },
    with: {
      zones: [Z(1.7, 0, 3, 2, 'REGION · ap-south-1 (Mumbai)', 'vpc', { px: 76, top: 68, bottom: 56 }), Z(2, 0, 3, 0, 'Zone a', 'az', { bottom: 44, px: 70 }), Z(2, 2, 3, 2, 'Zone b', 'az', { px: 70 })],
      nodes: [N('you', 0, 0, '🧑‍💼', 'You', 'an API call'), N('u', 0, 2, '👥', 'Customers', ''), N('edge', 1, 1, '🌍', 'Edge location', 'near users'), N('a', 2, 0, '🖥️', 'Server', ''), N('a2', 3, 0, '🖥️', 'Extra server', 'sale day', { hidden: true }), N('b', 2, 2, '🖥️', 'Server', ''), N('b2', 3, 2, '🖥️', 'Extra server', 'sale day', { hidden: true })],
      steps: [
        { say: 'One API call starts servers in minutes. You pay while they run.', go: [['you', 'a', 'run', 'ok'], ['you', 'b', 'run', 'ok']], set: { a: 'ok', b: 'ok' } },
        { say: 'A Region is a city-sized area. Inside it, Availability Zones are separate data centres with their own power and network.', set: { a: 'hot', b: 'hot' } },
        { say: 'On sale day you add servers for a few hours, then remove them and stop paying.', show: ['a2', 'b2'], set: { a: 'ok', b: 'ok', a2: 'ok', b2: 'ok' } },
        { say: 'Zone a loses power. Zone b keeps serving customers.', go: [['u', 'edge', 'visit', 'info', 0], ['edge', 'b', 'still up', 'ok', 1]], set: { a: { s: 'bad', sub: 'no power' }, a2: { s: 'bad', sub: 'no power' }, b: 'ok' } },
        { say: 'Edge locations in hundreds of cities keep copies of content close to users.', go: [['edge', 'u', 'cached copy', 'ok']], set: { edge: 'ok' } },
      ],
    },
    idea: [
      '**The map.** A **Region** is a geographic area such as Mumbai or Ireland, fully independent of the others. It contains at least three **Availability Zones** (AZs): one or more data centres with separate power, cooling and network, kilometres apart but joined by links with latency of a few milliseconds or less. **Edge locations** are hundreds of smaller sites used by CloudFront and Route 53.',
      '**How to choose a Region.** First the law: some data may not leave a country. Then distance to users, then whether the services you need exist there, then price, which differs between Regions.',
      '**Service models.** *IaaS* (EC2) rents you a machine: you manage the operating system. *PaaS* (Elastic Beanstalk, RDS) runs the platform: you bring code or data. *SaaS* (Gmail) is a finished product. Moving up means less control and less work.',
      '**Shared responsibility.** AWS secures the cloud itself: buildings, hardware, hypervisor, managed service software. You secure what you put *in* it: permissions, data, network rules, your code, and on EC2 also the operating system. A public bucket or a leaked key is always on your side of the line.',
      '**Scope matters.** Some services are global (IAM, Route 53, CloudFront), most are regional (S3, Lambda, DynamoDB, SQS), and some live in one zone (EC2 instances, EBS volumes, subnets). The scope tells you what a failure can take away.',
    ],
    code: { title: 'See the map with the AWS CLI', lang: 'bash', src: `# who am I? always the first command when something is denied
aws sts get-caller-identity

# regions enabled for this account
aws ec2 describe-regions --query 'Regions[].RegionName' --output table

# the zones inside one region
aws ec2 describe-availability-zones --region ap-south-1 \\
  --query 'AvailabilityZones[].[ZoneName,ZoneId,State]' --output table

# zone NAMES can map to different buildings in different accounts,
# so compare ZoneId (aps1-az1), not ZoneName (ap-south-1a), across accounts` },
    parts: [
      { t: 'Region', d: 'An independent geographic area. Data stays there unless you copy it out.' },
      { t: 'Availability Zone', d: 'One or more data centres with separate power and network inside a Region.' },
      { t: 'Elasticity', d: 'Adding *and removing* capacity to follow demand. Scalability alone only means you can grow.' },
      { t: 'CapEx vs OpEx', d: 'Buying equipment up front, compared with paying for use as a running cost.' },
    ],
    use: ['Demand is hard to predict or changes during the day.', 'You want several data centres without building any.', 'Small teams that would rather write software than replace disks.'],
    skip: [{ when: 'A small, steady workload already runs well on machines you own', instead: 'Moving may cost more than it saves' }, { when: 'A law or contract says the data must stay in your own building', instead: 'Keep it there, or look at AWS Outposts' }],
    watch: ['One Region with one AZ is still a single point of failure.', 'Pay-as-you-go also means pay-if-you-forget. Create a budget alert on day one.', '"AWS is secure" does not make *your configuration* secure.'],
    interview: [
      { q: 'What is the difference between a Region and an Availability Zone?', a: 'A Region is a separate geographic area. An Availability Zone is an isolated group of data centres within a Region. Use several AZs for high availability, and several Regions for disaster recovery, data residency or global latency.' },
      { q: 'Explain the shared responsibility model with EC2 and Lambda.', a: 'With EC2 you patch the operating system and runtime, configure the firewall and secure your code. With Lambda AWS takes over the operating system and runtime patching, and you keep the code, its dependencies, permissions and data. In both cases AWS owns the hardware and buildings.' },
      { q: 'Which services are global?', a: 'IAM, Route 53, CloudFront and AWS Organizations are the usual examples. S3 bucket names have traditionally been globally unique, but the buckets and their data are regional.' },
    ],
    quiz: { q: 'On EC2, who installs security updates for the operating system?', options: ['You', 'AWS, because EC2 is a managed service', 'AWS, but only for Amazon Linux'], answer: 0, why: 'AWS is responsible for the hardware and hypervisor. The guest operating system is on your side of the line.', notes: ['', 'AWS manages the hardware. In services such as Lambda it also patches the system.', 'AWS publishes the updates, but you have to install them.'] },
    docs: docs('whitepapers/latest/aws-overview/introduction.html'),
  },

  {
    id: 'subnets-routing', after: 'vpc', cat: 'foundations', icon: '🛣️', name: 'Subnets & routing', full: 'Subnets, route tables, internet gateway, NAT gateway', lab: 'routes',
    modeLabels: ['😖 Everything in a public subnet', '✅ Public + private subnets'],
    tagline: 'What makes a subnet “public” is one line in a route table.',
    why: 'Beginners look for a "make private" switch. There is none. Whether a server can be reached depends on where its subnet’s route table sends traffic, and most "it cannot connect" problems are answered there.',
    analogy: 'Streets and signposts. A subnet is a street, the route table is the signpost at its corner, the internet gateway is the city gate, and the NAT gateway is a post office that sends letters for people who do not publish their address.',
    without: {
      zones: [Z(1.4, 0, 2.7, 2, 'PUBLIC SUBNET', 'public', { px: 76 })],
      nodes: [N('u', 0, 0, '🙂', 'Customer', ''), N('h', 0, 2, '🦹', 'Attacker', ''), N('app', 1.4, 0, '🖥️', 'App', 'public IP'), N('db', 2.7, 1, '🗄️', 'Database', 'public IP')],
      steps: [
        { say: 'Everything sits in the one subnet that works, and each server has a public IP address.', go: [['u', 'app', 'HTTPS', 'info']], set: { app: 'ok' } },
        { say: 'The route table sends 0.0.0.0/0 to the internet gateway, so it works in both directions, for every machine in the subnet.', go: [['h', 'db', 'port 5432', 'warn']], set: { db: 'hot' } },
        { say: 'One mistake in a firewall rule is now enough. No second wall stands behind it.', go: [['h', 'db', 'connected', 'bad']], set: { db: { s: 'bad', sub: 'exposed' } } },
      ],
    },
    with: {
      zones: [Z(1, 0, 1, 2, 'public subnet', 'public', { px: 76 }), Z(2.4, 0, 2.4, 2, 'private subnet', 'private', { px: 76 })],
      nodes: [N('u', 0, 0, '🙂', 'Customer', ''), N('igw', 0, 1, '🚪', 'Internet GW', 'two-way door'), N('net', 0, 2, '🌍', 'npm registry', ''), N('alb', 1, 0, '⚖️', 'Load balancer', ''), N('nat', 1, 2, '📤', 'NAT gateway', 'outbound only'), N('app', 2.4, 0, '🖥️', 'App', '10.0.11.7'), N('db', 2.4, 2, '🗄️', 'Database', '10.0.11.9')],
      steps: [
        { say: 'Public subnet: its route table says 0.0.0.0/0 → internet gateway. Only the load balancer and the NAT gateway live here.', go: [['u', 'igw', '', 'info', 0], ['igw', 'alb', 'HTTPS', 'info', 1]], set: { alb: 'ok' } },
        { say: 'Every route table also has a "local" route, so subnets in the VPC can always reach each other.', go: [['alb', 'app', '10.0.0.0/16 local', 'ok']], set: { app: 'ok' } },
        { say: 'The app must download a package. In the private subnet, 0.0.0.0/0 → NAT gateway.', go: [['app', 'nat', 'get package', 'info', 0], ['nat', 'igw', 'from my IP', 'info', 1], ['igw', 'net', '', 'info', 2]], set: { nat: 'ok' } },
        { say: 'The answer comes back, because the NAT gateway remembers who asked.', go: [['net', 'igw', '', 'ok', 0], ['igw', 'nat', 'reply', 'ok', 1], ['nat', 'app', '', 'ok', 2]] },
        { say: 'Nobody outside can start a connection inwards: the app has no public address, and NAT only passes replies.', go: [['net', 'nat', 'let me in', 'block']], set: { db: 'ok' } },
      ],
    },
    idea: [
      '**CIDR in one minute.** `10.0.0.0/16` means "the first 16 bits are fixed", which leaves 65,536 addresses for the VPC. You cut it into subnets such as `10.0.1.0/24` (256 addresses). AWS reserves **five** in every subnet, so a /24 gives you 251. A subnet lives in exactly **one** Availability Zone.',
      '**How a route is chosen.** For every packet the subnet’s route table is searched and the **most specific match wins**. A packet to `10.0.2.8` matches both `10.0.0.0/16 → local` and `0.0.0.0/0 → igw`; the /16 is more specific, so it stays inside.',
      '**Internet gateway or NAT gateway.** An internet gateway is a two-way door for resources that have a public IP. It is free, scales by itself and belongs to the VPC. A NAT gateway lets *private* resources start outbound connections and accepts only the replies. It is billed per hour and per gigabyte. It must itself sit in a public subnet with an Elastic IP.',
      '**The usual layout** has three tiers in at least two AZs: public subnets for load balancers and NAT, private subnets for applications, and isolated subnets for databases with *no* default route at all. With a zonal NAT gateway create one **per AZ**; otherwise one zone failure cuts off outbound traffic for all of them.',
      '**VPC endpoints** save money and exposure. A *gateway endpoint* for S3 or DynamoDB is free and keeps that traffic off the NAT gateway. *Interface endpoints* (PrivateLink) do the same for most other services, for an hourly price.',
    ],
    code: { title: 'Public and private subnets in Terraform', lang: 'hcl', src: `resource "aws_vpc" "main" { cidr_block = "10.0.0.0/16" }
resource "aws_internet_gateway" "igw" { vpc_id = aws_vpc.main.id }

resource "aws_subnet" "public"  {
  vpc_id = aws_vpc.main.id
  cidr_block = "10.0.1.0/24"
  availability_zone = "ap-south-1a"
}
resource "aws_subnet" "private" {
  vpc_id = aws_vpc.main.id
  cidr_block = "10.0.11.0/24"
  availability_zone = "ap-south-1a"
}

# this route is the ONLY thing that makes the subnet public
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.igw.id
  }
}
resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

resource "aws_eip" "nat" { domain = "vpc" }
resource "aws_nat_gateway" "nat" {
  subnet_id     = aws_subnet.public.id       # NAT itself is in the PUBLIC subnet
  allocation_id = aws_eip.nat.id
}
resource "aws_route_table" "private" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block     = "0.0.0.0/0"
    nat_gateway_id = aws_nat_gateway.nat.id
  }
}
resource "aws_route_table_association" "private" {
  subnet_id      = aws_subnet.private.id
  route_table_id = aws_route_table.private.id
}` },
    parts: [
      { t: 'Subnet', d: 'A range of addresses in one Availability Zone. Cannot span zones.' },
      { t: 'Route table', d: 'Destination → target rules. The most specific match wins.' },
      { t: 'Internet gateway', d: 'Two-way connection between the VPC and the internet, for resources with public IPs.' },
      { t: 'NAT gateway', d: 'Outbound-only internet for private resources, sharing one public IP.' },
    ],
    use: ['Every VPC with servers, containers or databases.', 'Private servers that must call external APIs or download updates.'],
    skip: [{ when: 'Your app is only Lambda, DynamoDB and S3', instead: 'You do not need your own subnets' }, { when: 'Private servers only need to reach S3 or DynamoDB', instead: 'Skip the NAT gateway and use a free gateway endpoint' }],
    watch: ['A public IP without a route to an internet gateway does nothing, and the reverse is true too. You need **both**.', 'Traffic to S3 through a NAT gateway is billed per GB. Add the free gateway endpoint.', 'A subnet that is not associated with a table uses the VPC’s *main* route table. Keep that one private.', 'Small subnets run out of addresses. Containers and Lambda in a VPC use many.'],
    interview: [
      { q: 'What makes a subnet public?', a: 'Its route table has a route for `0.0.0.0/0` (or `::/0`) to an internet gateway. The instance also needs a public IP and a security group that allows the traffic.' },
      { q: 'A private instance cannot download updates. What do you check?', a: 'The private route table has `0.0.0.0/0 → NAT gateway`; the NAT gateway is in a public subnet with an Elastic IP and that subnet routes to an internet gateway; the security group and NACL allow outbound traffic and the replies; DNS resolution works.' },
      { q: 'How can you reduce NAT gateway cost?', a: 'Use gateway endpoints for S3 and DynamoDB, interface endpoints for busy AWS APIs, keep traffic in the same AZ, and pull images through ECR endpoints or a cache.' },
    ],
    quiz: { q: 'What is the single difference that makes a subnet “public”?', options: ['A 0.0.0.0/0 route to an internet gateway', 'A 0.0.0.0/0 route to a NAT gateway', 'Instances in it that have public IP addresses'], answer: 0, why: 'Public and private are only descriptions of where the default route points.', notes: ['', 'That is a private subnet with outbound access only.', 'Without the route to an internet gateway, those addresses are not reachable.'] },
    docs: docs('vpc/latest/userguide/configure-subnets.html'),
  },

  {
    id: 'security-groups-nacl', after: 'subnets-routing', cat: 'foundations', icon: '🧱', name: 'Security groups & NACLs', full: 'The two firewalls of a VPC', lab: 'firewall',
    modeLabels: ['😖 Wide-open rules', '✅ Layered rules'],
    tagline: 'One guards the resource and remembers. The other guards the subnet and forgets.',
    why: 'Routes decide where traffic can go. Firewalls decide which traffic is welcome. AWS has two kinds that behave differently, and confusing them causes either open databases or connections that hang for no visible reason.',
    analogy: 'A security group is the guard at your flat who remembers that you went out and lets you back in. A network ACL is the guard at the street gate who checks a list both ways and remembers nobody.',
    without: {
      nodes: [N('u', 0, 0, '🙂', 'Customer', ''), N('h', 0, 2, '🦹', 'Attacker', ''), N('sg', 1.3, 1, '🚧', 'Rule', '0.0.0.0/0 all ports'), N('app', 2.8, 0, '🖥️', 'App', ':443'), N('db', 2.8, 2, '🗄️', 'Database', ':5432')],
      steps: [
        { say: 'Something did not connect, so somebody opened everything "for a moment".', go: [['u', 'sg', '443', 'info', 0], ['sg', 'app', '', 'ok', 1]], set: { sg: 'warn' } },
        { say: 'Scanners find new open ports within minutes.', go: [['h', 'sg', 'scan', 'warn', 0], ['sg', 'db', '5432 open', 'bad', 1]], set: { db: 'hot' } },
        { say: 'The database now receives password guesses from the entire internet.', go: [['h', 'sg', '', 'bad', 0], ['sg', 'db', 'guess', 'bad', 1]], set: { db: { s: 'bad', sub: 'under attack' } } },
      ],
    },
    with: {
      zones: [Z(1.55, 0, 2.95, 2, 'SUBNET', 'private', { px: 74 })],
      nodes: [N('u', 0, 0, '🙂', 'Customer', ''), N('h', 0, 2, '🦹', 'Attacker', '203.0.113.9'), N('nacl', 0.78, 1, '🚦', 'Network ACL', 'stateless'), N('app', 1.9, 0, '🖥️', 'App', 'sg-app: 443'), N('db', 2.9, 2, '🗄️', 'Database', 'sg-db: from sg-app')],
      steps: [
        { say: 'The network ACL stands at the edge of the subnet. Its rules are checked in number order, and the first match decides.', go: [['h', 'nacl', '#90 DENY', 'block']], set: { nacl: 'hot', h: 'dim' } },
        { say: 'A customer passes the ACL, and then sg-app allows port 443.', go: [['u', 'nacl', '443', 'info', 0], ['nacl', 'app', 'allow', 'ok', 1]], set: { app: 'ok', nacl: '' } },
        { say: 'The reply: the security group remembers the connection. The ACL does not, so it needs an outbound rule for ports 1024–65535.', go: [['app', 'nacl', 'SG: remembered', 'ok', 0], ['nacl', 'u', 'needs a rule', 'warn', 1]], set: { nacl: 'hot' } },
        { say: 'sg-db names sg-app as its source instead of an address. New app servers are allowed automatically.', go: [['app', 'db', '5432', 'ok']], set: { db: 'ok', nacl: '' } },
        { say: 'Everything else has no matching allow rule. A security group drops it silently, and the caller sees a timeout.', go: [['h', 'nacl', '5432', 'block']] },
      ],
    },
    idea: [
      '**Security group**: attached to a network interface (an instance, load balancer, database, Lambda in a VPC). It has *allow* rules only, and all of them are combined. It is **stateful**: if a request is allowed in, its reply is allowed out automatically.',
      '**Network ACL**: attached to a subnet. It has *allow and deny* rules with numbers; the lowest matching number decides. It is **stateless**: requests and replies are checked separately. Clients receive replies on a random high port (an *ephemeral port*), which is why the outbound rule must allow 1024–65535.',
      '**Reference groups, not addresses.** "Allow 5432 from `sg-app`" means *any interface that carries sg-app*. It survives scaling and replaced servers, and it reads like documentation: load balancer → app → database.',
      '**In practice** do almost everything with security groups. Leave NACLs at their default (allow all) unless you need an explicit deny: blocking an attacking address range or adding a second barrier for compliance.',
      '**Timeout or refused?** A timeout usually means a firewall or route dropped the packet. "Connection refused" means the packet arrived and nothing was listening on the port. That difference saves hours. VPC Flow Logs show `ACCEPT` or `REJECT` for each flow.',
    ],
    code: { title: 'Three tiers that reference each other', lang: 'hcl', src: `resource "aws_security_group" "alb" {
  vpc_id = aws_vpc.main.id
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]            # the only public rule in the system
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "app" { vpc_id = aws_vpc.main.id }
resource "aws_vpc_security_group_ingress_rule" "app_from_alb" {
  security_group_id            = aws_security_group.app.id
  referenced_security_group_id = aws_security_group.alb.id     # not an IP range
  from_port   = 3000
  to_port     = 3000
  ip_protocol = "tcp"
}

resource "aws_security_group" "db" { vpc_id = aws_vpc.main.id }
resource "aws_vpc_security_group_ingress_rule" "db_from_app" {
  security_group_id            = aws_security_group.db.id
  referenced_security_group_id = aws_security_group.app.id
  from_port   = 5432
  to_port     = 5432
  ip_protocol = "tcp"
}` },
    parts: [
      { t: 'Stateful', d: 'Remembers connections, so replies are allowed automatically. Security groups.' },
      { t: 'Stateless', d: 'Judges every packet alone. Replies need their own rule. Network ACLs.' },
      { t: 'Ephemeral port', d: 'The temporary high port on which a client receives the reply.' },
      { t: 'Flow Logs', d: 'Records of accepted and rejected traffic, for debugging and audits.' },
    ],
    use: ['Security groups: always, one per role (load balancer, app, database).', 'NACLs: when you must explicitly *deny* an address range.'],
    skip: [{ when: 'You only need to allow traffic', instead: 'Security groups are enough; leave network ACLs at their default' }, { when: 'You want to block requests because of what they contain', instead: 'Use WAF', to: 'waf' }],
    watch: ['You cannot write a deny rule in a security group.', 'A NACL without the ephemeral-port rule makes connections hang.', 'Do not open SSH to the world. Use Session Manager, which needs no open port.', 'A new custom NACL denies everything until you add rules; the default one allows everything.'],
    interview: [
      { q: 'Compare security groups and network ACLs.', a: 'A security group works at the resource level, is stateful, has allow rules only and evaluates all of them. A network ACL works at the subnet level, is stateless, has allow and deny rules, and evaluates them in number order until the first match.' },
      { q: 'You need to block one IP address. Which do you use?', a: 'A network ACL deny rule with a low number, or AWS WAF if the traffic is HTTP through an ALB, API Gateway or CloudFront. A security group cannot deny.' },
      { q: 'Your app cannot reach the database and times out. How do you debug it?', a: 'Check in order: does the database security group allow the port from the app’s group, do both subnets’ NACLs allow the traffic and the replies, is there a route (same VPC: yes), and is the hostname right? Flow Logs or Reachability Analyzer will confirm where it stops.' },
    ],
    quiz: { q: 'Inbound 443 is allowed in a custom NACL, but clients time out. What is the most likely cause?', options: ['The NACL has no outbound rule for ephemeral ports', 'The security group has no outbound rule for the reply', 'The NACL needs an outbound rule for port 443'], answer: 0, why: 'NACLs are stateless. The reply goes to a high port on the client and needs its own outbound rule.', notes: ['', 'Security groups are stateful, so replies are always allowed.', 'The reply goes to the client\'s high port, not to 443.'] },
    docs: docs('vpc/latest/userguide/infrastructure-security.html'),
  },

  {
    id: 'ebs', after: 'ec2', cat: 'foundations', icon: '💽', name: 'EBS', full: 'Elastic Block Store',
    tagline: 'A network disk that outlives the server it is attached to.',
    why: 'The disk inside a rented machine disappears with the machine. A database needs a disk that survives when the instance is stopped or replaced, and that can be copied for safety.',
    analogy: 'An external hard drive. Unplug it from a broken laptop, plug it into a new one, and your files are there. But it reaches only machines in the same room.',
    without: {
      nodes: [N('app', 0, 1, '🧑‍💻', 'You', ''), N('ec2', 1.4, 1, '🖥️', 'EC2', 'database here'), N('disk', 2.9, 1, '💾', 'Instance store', 'disk in the host')],
      steps: [
        { say: 'The database writes to the disk that is physically inside the host. It is very fast.', go: [['app', 'ec2', 'save', 'info', 0], ['ec2', 'disk', 'write', 'ok', 1]], set: { disk: 'ok' } },
        { say: 'You stop the instance in the evening, or the hardware fails. AWS starts it later on a different host.', set: { ec2: { s: 'warn', sub: 'stopped' } } },
        { say: 'The disk belonged to the old host. The data is gone for good.', go: [['ec2', 'disk', 'where?', 'bad']], set: { disk: { s: 'bad', sub: 'erased' }, ec2: { s: 'bad', sub: 'empty database' } } },
      ],
    },
    with: {
      zones: [Z(0.6, 0, 2, 2, 'ZONE a', 'az', { px: 78 })],
      nodes: [N('e1', 0.6, 0, '🖥️', 'EC2 (old)', ''), N('e2', 0.6, 2, '🖥️', 'EC2 (new)', '', { hidden: true }), N('vol', 2, 1, '💽', 'EBS volume', 'gp3 · 100 GB'), N('snap', 3.02, 0, '📸', 'Snapshot', '', { hidden: true }), N('z2', 3.02, 2, '💽', 'New volume', 'zone b', { hidden: true })],
      steps: [
        { say: 'The volume is a separate service, reached over the network. The database writes to it.', go: [['e1', 'vol', 'write', 'ok']], set: { vol: 'ok', e1: 'ok' } },
        { say: 'The instance dies. The volume is not affected.', set: { e1: { s: 'bad', sub: 'failed' }, vol: 'ok' } },
        { say: 'Attach the volume to a new instance in the SAME zone. All data is there.', show: ['e2'], go: [['e2', 'vol', 'attach', 'ok']], set: { e2: 'ok', e1: 'dim' } },
        { say: 'A snapshot copies the volume to S3-backed storage. After the first one, only changed blocks are stored.', show: ['snap'], go: [['vol', 'snap', 'backup', 'key']], set: { snap: 'ok' } },
        { say: 'A volume cannot move to another zone, but a snapshot can be restored in any zone of the Region.', show: ['z2'], go: [['snap', 'z2', 'restore', 'ok']], set: { z2: 'ok' } },
      ],
    },
    idea: [
      '**Block storage** gives the operating system a raw disk. You format it with a file system and use it like any drive, which databases need because they change small parts of large files. **S3** is *object* storage: whole files over HTTP. **EFS** is a *shared file system* that many servers mount at once.',
      '**Volume types.** `gp3` is the right default: it includes 3,000 IOPS and 125 MB/s at any size, and you can raise performance separately from capacity. `io2` is for demanding databases that need very high, consistent IOPS. `st1` is a cheap hard disk for large sequential reads such as logs, and `sc1` is for cold data. The hard-disk types cannot be boot volumes.',
      '**IOPS × size = throughput.** A database doing many 16 KB random reads is limited by IOPS. A backup reading 1 MB blocks is limited by throughput. The *instance* has its own EBS bandwidth limit too, so a fast volume on a small instance does not help.',
      '**Snapshots** are incremental, but each one can restore the full volume, and deleting an old one never damages a newer one. For a consistent copy, flush or pause the database first, or snapshot all its volumes together. Data Lifecycle Manager or AWS Backup automates the schedule.',
      '**It lives in one zone.** EBS replicates data inside its AZ, which protects from disk failure but not from losing the zone. For databases you usually get zone failover from RDS Multi-AZ or from replication, not from EBS.',
    ],
    code: { title: 'Create, attach, format, snapshot', lang: 'bash', src: `# the zone must match the instance's zone
aws ec2 create-volume --availability-zone ap-south-1a \\
  --volume-type gp3 --size 100 --iops 6000 --throughput 250 --encrypted
aws ec2 attach-volume --volume-id vol-0abc --instance-id i-0def --device /dev/sdf

# on the instance (Nitro instances show it as an nvme device)
lsblk
sudo file -s /dev/nvme1n1          # "data" = empty. ONLY then format it!
sudo mkfs -t xfs /dev/nvme1n1
sudo mkdir -p /data && sudo mount /dev/nvme1n1 /data

# grow later without downtime
aws ec2 modify-volume --volume-id vol-0abc --size 200
sudo xfs_growfs -d /data

# back it up, then restore it in another zone
aws ec2 create-snapshot --volume-id vol-0abc --description "nightly"
aws ec2 create-volume --snapshot-id snap-0123 --availability-zone ap-south-1b` },
    parts: [
      { t: 'Volume', d: 'A virtual disk in one Availability Zone, normally attached to one instance.' },
      { t: 'IOPS', d: 'Read and write operations per second. Limits small random access.' },
      { t: 'Snapshot', d: 'An incremental backup of a volume, stored regionally.' },
      { t: 'Instance store', d: 'A disk inside the host: fastest, but lost when the instance stops or fails.' },
    ],
    use: ['Boot disks, and databases you run yourself on EC2.', 'Any software that expects a normal local file system.'],
    skip: [{ when: 'Many servers need the same files', instead: 'Use EFS, a shared file system' }, { when: 'You are keeping uploads, images or backups', instead: 'Use S3', to: 's3' }],
    watch: ['Volumes keep costing money when detached or when the instance is stopped.', 'The root volume is deleted with the instance by default (`DeleteOnTermination`).', 'You can enlarge a volume but never shrink it.', 'A volume restored from a snapshot is slow on the first read of each block, because the data is loaded on demand.'],
    interview: [
      { q: 'EBS, EFS or S3?', a: 'EBS is a block disk for one server in one AZ: databases and boot volumes. EFS is a shared network file system for many Linux servers across AZs. S3 is object storage over HTTP with practically unlimited capacity: uploads, backups, static files, data lakes.' },
      { q: 'How do you move an EBS volume to another Availability Zone?', a: 'You cannot move it directly. Take a snapshot, create a new volume from it in the target zone, and attach that one. For another Region, copy the snapshot there first.' },
      { q: 'Can one EBS volume be attached to several instances?', a: 'Normally no. `io1` and `io2` volumes support Multi-Attach for Nitro instances in the same AZ, but the software must coordinate writes with a cluster-aware file system. If you want shared files, use EFS.' },
    ],
    quiz: { q: 'Your instance runs in zone a. In which zone can an EBS volume be attached to it?', options: ['Only zone a', 'Any zone in the same Region', 'Any zone, if the volume is encrypted'], answer: 0, why: 'A volume exists in one zone. Use a snapshot to create a copy elsewhere.', notes: ['', 'A volume belongs to one zone. S3 and EFS are the ones that cover a Region.', 'Encryption does not change where a volume can be attached.'] },
    docs: docs('ebs/latest/userguide/what-is-ebs.html'),
  },

  {
    id: 's3-lifecycle', after: 's3', cat: 'foundations', icon: '♻️', name: 'S3 lifecycle policies', full: 'Automatic tiering and expiry', lab: 'lifecycle',
    modeLabels: ['😖 Keep everything in Standard', '✅ With lifecycle rules'],
    tagline: 'Data cools down. Its price should too.',
    why: 'Logs, exports and backups are read for a few days and then kept for years. Nobody cleans them up by hand, so the bill grows every month for files nobody opens.',
    analogy: 'A kitchen. Daily things are on the counter, seasonal things are in the cellar, and expired food goes in the bin, on a schedule and not when somebody remembers.',
    without: {
      nodes: [N('app', 0, 1, '🖥️', 'App', 'writes logs'), N('s3', 1.5, 1, '🪣', 'S3 Standard', '1 TB'), N('bill', 3, 0, '💳', 'Monthly bill', ''), N('old', 3, 2, '🕸️', '3-year-old logs', 'never read')],
      steps: [
        { say: 'The app writes 1 TB of logs each month to S3 Standard, the class for frequently used data.', go: [['app', 's3', 'logs', 'info']], set: { s3: 'ok' } },
        { say: 'After three years there are 36 TB. Almost all of it is never opened.', go: [['s3', 'old', '95%', 'warn']], set: { s3: { s: 'warn', sub: '36 TB' }, old: 'warn' } },
        { say: 'You pay the highest storage price for all of it, and more every month.', go: [['s3', 'bill', 'grows forever', 'bad']], set: { bill: 'bad' } },
      ],
    },
    with: {
      nodes: [N('app', 0, 0, '🖥️', 'App', 'writes logs'), N('std', 1, 0, '🪣', 'Standard', 'day 0–30'), N('ia', 2, 0, '📦', 'Standard-IA', 'day 30–90'), N('gl', 3, 0, '🧊', 'Glacier Flexible', 'day 90–365'), N('del', 3, 2, '🗑️', 'Expired', 'after 1 year'), N('rule', 1, 2, '📜', 'Lifecycle rule', 'prefix: logs/')],
      steps: [
        { say: 'You write one rule for everything under logs/. S3 applies it daily, with no code to run.', go: [['rule', 'std', 'applies to', 'key']], set: { rule: 'ok' } },
        { say: 'New logs begin in Standard, where reading is instant and free of retrieval charges.', go: [['app', 'std', 'write', 'info']], set: { std: 'ok' } },
        { say: 'After 30 days they move to Infrequent Access: cheaper to store, with a fee for each GB you read.', go: [['std', 'ia', '30 days', 'ok']], set: { ia: 'ok', std: '' } },
        { say: 'After 90 days they move to Glacier: very cheap, but you wait minutes to hours to read them.', go: [['ia', 'gl', '90 days', 'ok']], set: { gl: 'ok', ia: '' } },
        { say: 'After a year they are deleted. The bill levels off instead of climbing.', go: [['gl', 'del', '365 days', 'warn']], set: { del: 'ok', gl: '' } },
      ],
    },
    idea: [
      '**Storage classes trade storage price against access price.** *Standard*: no retrieval fee. *Standard-IA* and *One Zone-IA*: roughly half the storage price or less, with a retrieval fee. *Glacier Instant Retrieval*: milliseconds, for data read about once a quarter. *Glacier Flexible Retrieval*: minutes to hours. *Glacier Deep Archive*: the cheapest, up to 12 hours or more.',
      '**Two kinds of action.** *Transition* moves an object to a cheaper class. *Expiration* deletes it. Filter rules by prefix, tag or object size. Movement goes only downwards: a lifecycle rule cannot bring an object back to Standard.',
      '**Hidden minimums.** IA has a minimum charge of 30 days and 128 KB per object; Glacier Instant and Flexible have 90 days, Deep Archive 180. Transitions also cost money *per object*. A million tiny files can cost more to move than they ever save, so combine them first.',
      '**Versioned buckets need three rules.** Expiring a current version only adds a *delete marker*; the old data stays and is billed. Add `NoncurrentVersionExpiration`, and clean up expired delete markers. Every bucket should also have `AbortIncompleteMultipartUpload`, because failed uploads are invisible in normal listings and are billed.',
      '**You do not know the access pattern?** Use *S3 Intelligent-Tiering*. It watches each object and moves it automatically, with no retrieval fee, for a small monitoring charge per object.',
    ],
    code: { title: 'A complete lifecycle configuration', lang: 'bash', src: `cat > lifecycle.json <<'EOF'
{
  "Rules": [
    {
      "ID": "logs-cool-down",
      "Status": "Enabled",
      "Filter": { "Prefix": "logs/" },
      "Transitions": [
        { "Days": 30, "StorageClass": "STANDARD_IA" },
        { "Days": 90, "StorageClass": "GLACIER" }
      ],
      "Expiration": { "Days": 365 }
    },
    {
      "ID": "housekeeping",
      "Status": "Enabled",
      "Filter": {},
      "NoncurrentVersionExpiration": { "NoncurrentDays": 30, "NewerNoncurrentVersions": 3 },
      "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
    }
  ]
}
EOF

aws s3api put-bucket-lifecycle-configuration \\
  --bucket my-logs --lifecycle-configuration file://lifecycle.json` },
    parts: [
      { t: 'Transition', d: 'Move objects to a cheaper storage class after a number of days.' },
      { t: 'Expiration', d: 'Delete objects, or add a delete marker in a versioned bucket.' },
      { t: 'Noncurrent version', d: 'An older copy kept by versioning. It needs its own expiry rule.' },
      { t: 'Intelligent-Tiering', d: 'A class that moves each object according to its real use.' },
    ],
    use: ['Logs, backups, exports, raw uploads, old reports.', 'Legal retention: archive for seven years, then delete.'],
    skip: [{ when: 'You cannot tell how often files will be read', instead: 'Use S3 Intelligent-Tiering' }, { when: 'Files are very small or short-lived', instead: 'Do not move them to a colder class; delete them when done' }],
    watch: ['Test on a prefix first. Expiration is permanent without versioning.', 'Rules run about once a day, so objects do not move at the exact hour.', 'Glacier objects must be *restored* before your app can read them (Instant Retrieval is the exception).', 'A lifecycle rule is not a backup. Use replication or Object Lock for protection.'],
    interview: [
      { q: 'How would you reduce the cost of a bucket with years of logs?', a: 'Look at the access pattern with Storage Lens or Storage Class Analysis, move data to IA and then Glacier as it ages, expire what is no longer required, delete noncurrent versions and incomplete multipart uploads, and compress or combine small files.' },
      { q: 'When is Standard-IA more expensive than Standard?', a: 'When objects are read often (retrieval fees), are smaller than 128 KB, or are deleted before 30 days, because of the minimum charges.' },
      { q: 'You expire objects in a versioned bucket, but the size does not shrink. Why?', a: 'Expiration only adds delete markers and the old versions remain. Add a noncurrent version expiration rule.' },
    ],
    quiz: { q: 'You cannot predict which objects will be read again. Which class fits best?', options: ['S3 Intelligent-Tiering', 'S3 Standard-IA', 'S3 Glacier Flexible Retrieval'], answer: 0, why: 'It moves each object based on observed access and has no retrieval fees.', notes: ['', 'It charges for every GB you read back, so frequent reads can cost more.', 'Restoring an object takes minutes to hours. That is bad if it is needed again.'] },
    docs: docs('AmazonS3/latest/userguide/object-lifecycle-mgmt.html'),
  },

  {
    id: 'nlb', after: 'alb', cat: 'traffic', icon: '🚄', neutral: true, name: 'ALB vs NLB', full: 'Application and Network Load Balancers',
    modeLabels: ['⚖️ ALB: reads the request', '🚄 NLB: forwards the connection'],
    tagline: 'One understands HTTP. The other understands speed.',
    why: 'Both spread traffic over healthy targets, but at different layers. Choosing the wrong one means missing features, or missing static IP addresses and raw protocols.',
    analogy: 'An ALB is a receptionist who reads your letter and sends it to the right department. An NLB is a railway switch: it does not look inside the wagon, it just directs it, extremely fast.',
    without: {
      nodes: [N('u', 0, 1, '👥', 'Browser', 'HTTPS'), N('alb', 1.4, 1, '⚖️', 'ALB', 'layer 7'), N('web', 3, 0, '🖥️', 'Web', '/'), N('api', 3, 1, '🔌', 'API', '/api/*'), N('game', 3, 2, '🎮', 'Game server', 'UDP')],
      steps: [
        { say: 'The ALB ends the TLS connection, reads the HTTP request, and opens its own connection to a target.', go: [['u', 'alb', 'GET /api/cart', 'info']], set: { alb: 'hot' } },
        { say: 'Because it understands HTTP, it can route by path, host name, header or cookie.', go: [['alb', 'api', 'path /api/*', 'key', 0], ['alb', 'web', 'path /', 'ok', 0]], set: { api: 'ok', web: 'ok', alb: 'ok' } },
        { say: 'It can also redirect to HTTPS, sign users in through OIDC, and work with AWS WAF.', go: [['alb', 'u', '301 → HTTPS', 'info']] },
        { say: 'But it speaks only HTTP, HTTPS and gRPC. A game using UDP cannot pass, and its IP addresses change over time.', go: [['alb', 'game', 'UDP?', 'block']], set: { game: 'dim', alb: 'warn' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 0, '🎮', 'Game client', 'UDP'), N('bank', 0, 2, '🏦', 'Bank partner', 'fixed IPs only'), N('nlb', 1.4, 1, '🚄', 'NLB', 'layer 4'), N('ip', 1.4, 2.05, '📌', '13.0.0.7', 'static IP per zone'), N('g', 3, 0, '🖥️', 'Game server', ''), N('t', 3, 2, '🖥️', 'TCP service', '')],
      steps: [
        { say: 'The NLB looks only at protocol, addresses and ports. It chooses a target per connection and forwards packets.', go: [['u', 'nlb', 'UDP 7777', 'info', 0], ['nlb', 'g', '', 'ok', 1]], set: { g: 'ok', nlb: 'ok' } },
        { say: 'It handles sudden spikes to millions of requests per second, with very low added latency.', go: [['u', 'nlb', '', 'ok'], ['nlb', 'g', '', 'ok']], set: { nlb: 'hot' } },
        { say: 'It has one static IP address per zone. A bank that only allows listed addresses can connect.', go: [['bank', 'nlb', 'allow-listed', 'ok', 0], ['nlb', 't', 'TCP', 'ok', 1]], set: { ip: 'hot', t: 'ok', nlb: 'ok' } },
        { say: 'It cannot see URLs or cookies. If you need both, put an ALB behind an NLB as its target.', set: { ip: '', nlb: 'warn' } },
      ],
    },
    idea: [
      '**Layer 7 or layer 4.** The ALB works with *requests*: it parses HTTP, so two requests on one connection can go to two services. The NLB works with *connections*: once a TCP connection is assigned to a target it stays there until it closes.',
      '**What each one gives you.** ALB: path, host and header routing, redirects, sticky cookies, OIDC login, WAF, Lambda targets, WebSocket and gRPC. NLB: TCP, UDP and TLS, static or Elastic IPs, the client’s source IP kept by default for instance targets, PrivateLink services, and extreme connection counts.',
      '**Health checks** decide who gets traffic. Point them to a cheap endpoint that proves *this* instance can work. If `/health` queries a shared database, one database problem marks every server unhealthy at once.',
      '**Deregistration delay** (connection draining, 300 seconds by default) lets running requests finish when a target leaves. Make your app handle `SIGTERM` within that time to deploy without errors.',
      '**Cross-zone load balancing** spreads traffic evenly over all targets in all zones. It is on for the ALB and off by default for the NLB, where one zone with fewer targets may otherwise overload them. A third type, the **Gateway Load Balancer**, sends traffic through firewall appliances.',
    ],
    code: { title: 'Path routing on an ALB, and a static-IP NLB', lang: 'bash', src: `# ALB rule: /api/* goes to the API target group
aws elbv2 create-rule --listener-arn "$HTTPS_LISTENER" --priority 10 \\
  --conditions Field=path-pattern,Values='/api/*' \\
  --actions Type=forward,TargetGroupArn="$API_TG"

# health check on a cheap endpoint; drain for 30 s
aws elbv2 modify-target-group --target-group-arn "$API_TG" \\
  --health-check-path /healthz --health-check-interval-seconds 10 \\
  --healthy-threshold-count 2 --unhealthy-threshold-count 3
aws elbv2 modify-target-group-attributes --target-group-arn "$API_TG" \\
  --attributes Key=deregistration_delay.timeout_seconds,Value=30

# NLB with one Elastic IP per zone
aws elbv2 create-load-balancer --name partner-nlb --type network \\
  --subnet-mappings SubnetId=subnet-a,AllocationId=eipalloc-1 \\
                    SubnetId=subnet-b,AllocationId=eipalloc-2` },
    parts: [
      { t: 'Layer 7', d: 'The application layer: URLs, headers, cookies. The ALB.' },
      { t: 'Layer 4', d: 'The transport layer: IP addresses, ports, TCP and UDP. The NLB.' },
      { t: 'Target group', d: 'A set of targets with one health check. Both types use it.' },
      { t: 'Connection draining', d: 'Letting current requests finish before a target is removed.' },
    ],
    use: ['ALB: websites, REST and gRPC APIs, microservices behind one domain.', 'NLB: games, IoT (MQTT), databases, partner allow-lists, PrivateLink.'],
    skip: [{ when: 'You need to route by URL path or host name', instead: 'Not an NLB: use an ALB', to: 'alb' }, { when: 'Your traffic is raw TCP or UDP', instead: 'Not an ALB: use an NLB' }],
    watch: ['Never hard-code an ALB’s IP address. Use its DNS name or a Route 53 alias.', 'With an ALB, the real client IP is in `X-Forwarded-For`.', 'If the target’s keep-alive timeout is shorter than the ALB’s idle timeout (60 s by default), you get random 502 errors. Set the app higher, for example 65 s.'],
    interview: [
      { q: 'When do you choose an NLB over an ALB?', a: 'For non-HTTP protocols (TCP, UDP), static IP addresses, PrivateLink, very high and spiky connection rates, or when TLS must pass through untouched to the target.' },
      { q: 'What does a 502 or a 504 from an ALB mean?', a: '502: the target closed the connection or sent an invalid response, often a crash or a keep-alive mismatch. 504: the target did not answer within the idle timeout. 503 usually means there is no healthy or registered target.' },
      { q: 'How do you deploy without dropping requests?', a: 'Start new targets, wait until health checks pass, deregister old ones with a draining period, and let the app finish its requests on `SIGTERM` before it exits.' },
    ],
    quiz: { q: 'A partner’s firewall allows only fixed IP addresses. What do you put in front of your service?', options: ['An NLB with Elastic IPs', 'An ALB with a DNS name', 'A NAT gateway with an Elastic IP'], answer: 0, why: 'An NLB has one static address per zone. ALB addresses change, and a NAT gateway handles only outbound traffic.', notes: ['', 'The IP addresses behind that name can change at any time.', 'It gives outbound traffic a fixed address. It does not accept incoming connections.'] },
    docs: docs('elasticloadbalancing/latest/network/introduction.html'),
  },
];
