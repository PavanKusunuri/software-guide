import { N, Z, docs } from './helpers.js';

export const CONTAINERS = [
  {
    id: 'ecr', cat: 'containers', icon: '📚', name: 'ECR', full: 'Elastic Container Registry',
    tagline: 'A private library for your container images.',
    why: 'Servers need one trusted place to download your app from. ECR stores your images privately and lets AWS compute pull them.',
    analogy: 'An app store that only your company can publish to.',
    without: {
      nodes: [N('dev', 0, 1, '👩‍💻', 'Developer', 'builds image'), N('s1', 2.5, 0, '🖥️', 'Server 1', ''), N('s2', 2.5, 1, '🖥️', 'Server 2', ''), N('s3', 2.5, 2, '🖥️', 'Server 3', '')],
      steps: [
        { say: 'You build an image on your laptop and copy it to each server by hand.', go: [['dev', 's1', 'copy v2', 'warn']], set: { s1: { sub: 'runs v2' } } },
        { say: 'One copy is old, another is forgotten.', go: [['dev', 's2', 'copy v1?!', 'bad']], set: { s2: { s: 'warn', sub: 'runs v1' }, s3: { s: 'warn', sub: 'runs ???' } } },
        { say: 'Three servers, three versions. The bug appears "sometimes".', set: { s1: 'bad', s2: 'bad', s3: 'bad' } },
      ],
    },
    with: {
      nodes: [N('dev', 0, 0, '👩‍💻', 'Developer', 'builds image'), N('ci', 0, 2, '🏗️', 'Build system', ''), N('ecr', 1.4, 1, '📚', 'ECR repository', 'private'), N('s1', 3, 0, '📦', 'Container 1', ''), N('s2', 3, 1, '📦', 'Container 2', ''), N('s3', 3, 2, '📦', 'Container 3', '')],
      steps: [
        { say: 'You (or your build system) push the image to ECR with a version tag.', go: [['dev', 'ecr', 'push :v2', 'info'], ['ci', 'ecr', 'push', 'info']], set: { ecr: { sub: 'app:v2' } } },
        { say: 'ECR can scan pushed images for known vulnerabilities.', set: { ecr: { s: 'hot', sub: 'scanning 🔍' } } },
        { say: 'Every server or task pulls the same image from the same place, using IAM permissions.', go: [['ecr', 's1', 'pull :v2', 'ok'], ['ecr', 's2', 'pull :v2', 'ok'], ['ecr', 's3', 'pull :v2', 'ok']], set: { ecr: { s: 'ok', sub: 'app:v2 ✓' } } },
        { say: 'All identical. With immutable tags, "v2" can never be quietly overwritten.', set: { s1: { s: 'ok', sub: 'v2' }, s2: { s: 'ok', sub: 'v2' }, s3: { s: 'ok', sub: 'v2' } } },
      ],
    },
    parts: [
      { t: 'Image', d: 'Your app and everything it needs, packaged.' },
      { t: 'Repository', d: 'A place for the versions of one image.' },
      { t: 'Tag', d: 'A readable version name such as `v2`.' },
      { t: 'Lifecycle policy', d: 'Rules that delete old images automatically.' },
    ],
    use: ['Storing images for ECS, EKS or Lambda container functions.'],
    skip: [{ when: 'You do not use containers', instead: 'You do not need it' }, { when: 'You are publishing an image for anyone to download', instead: 'Use Amazon ECR Public or Docker Hub' }],
    watch: ['Tags are mutable by default; turn on tag immutability for releases.', 'Old images cost storage; add a lifecycle policy.', 'Whatever pulls the image needs permission to do so.'],
    quiz: { q: 'What is ECR for?', options: ['Storing container images', 'Running containers', 'Building images from source code'], answer: 0, why: 'ECR is the registry; ECS or EKS run what you store there.', notes: ['', 'ECS and EKS run them. They pull the image from ECR first.', 'CodeBuild or your CI does that, and then pushes the result to ECR.'] },
    docs: docs('AmazonECR/latest/userguide/what-is-ecr.html'),
  },
  {
    id: 'ecs', cat: 'containers', icon: '🚢', name: 'ECS', full: 'Elastic Container Service',
    tagline: 'AWS’s own orchestrator: keeps your containers running.',
    why: 'Starting containers by hand works until one crashes at night. ECS keeps the number you asked for, and rolls out new versions.',
    analogy: 'A shift manager: "I need three people on the floor." If one goes home sick, another is called in.',
    without: {
      nodes: [N('ops', 0, 1, '🧑‍🔧', 'You', 'docker run…'), N('c1', 2, 0, '📦', 'Container 1', 'running'), N('c2', 2, 1, '📦', 'Container 2', 'running'), N('c3', 2, 2, '📦', 'Container 3', 'running'), N('u', 3.05, 1, '👥', 'Users', '')],
      steps: [
        { say: 'You start three containers by hand on your servers.', go: [['ops', 'c1', 'run', 'info'], ['ops', 'c2', 'run', 'info'], ['ops', 'c3', 'run', 'info']] },
        { say: 'At night, one crashes. Nothing restarts it elsewhere.', set: { c2: { s: 'bad', sub: 'crashed' }, ops: { s: 'dim', sub: 'asleep 😴' } } },
        { say: 'Users hit errors until someone notices in the morning.', go: [['u', 'c2', 'error', 'block']], set: { u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('ecs', 0, 1, '🚢', 'ECS service', 'wants: 3'), N('c1', 2, 0, '📦', 'Task 1', 'running'), N('c2', 2, 1, '📦', 'Task 2', 'running'), N('c3', 2, 2, '📦', 'Task 3', 'running'), N('c4', 2, 1, '📦', 'New task', 'starting', { hidden: true })],
      steps: [
        { say: 'You describe the container in a task definition and ask the service for 3 copies.', go: [['ecs', 'c1', 'start', 'ok'], ['ecs', 'c2', 'start', 'ok'], ['ecs', 'c3', 'start', 'ok']], set: { c1: 'ok', c2: 'ok', c3: 'ok' } },
        { say: 'A task crashes.', set: { c2: { s: 'bad', sub: 'crashed' }, ecs: { s: 'hot', sub: 'sees 2 of 3' } } },
        { say: 'ECS sees 2 where it wants 3, and starts a replacement on its own.', go: [['ecs', 'c4', 'replace', 'ok']], show: ['c4'], hide: ['c2'], set: { c4: { s: 'ok', sub: 'running' } } },
        { say: 'Back to three. Nobody had to wake up.', set: { ecs: { s: 'ok', sub: '3 of 3 ✓' } } },
      ],
    },
    parts: [
      { t: 'Task definition', d: 'The blueprint: image, CPU, memory, ports, roles.' },
      { t: 'Task', d: 'One running copy of that blueprint.' },
      { t: 'Service', d: 'Keeps the desired number of tasks running and handles rollouts.' },
      { t: 'Cluster', d: 'The grouping where tasks run, on Fargate or on EC2 capacity.' },
    ],
    use: ['Containers on AWS without learning Kubernetes.', 'Web services and background workers.'],
    skip: [{ when: 'Your team already runs Kubernetes', instead: 'Use EKS', to: 'eks' }, { when: 'Short jobs that start when something happens', instead: 'Lambda is less to set up', to: 'lambda' }, { when: 'A website made only of static files', instead: 'Use S3 with CloudFront', to: 's3' }],
    watch: ['The task role is for your code; the execution role is for pulling images and writing logs.', 'Add health checks, or ECS cannot tell a hung app from a healthy one.'],
    quiz: { q: 'A service wants 3 tasks and one stops. What does ECS do?', options: ['Starts a replacement task', 'Waits for the next deployment', 'Sends its traffic to the other two and stays at 2'], answer: 0, why: 'The service scheduler keeps the running count at the desired count.', notes: ['', 'The service checks all the time and does not need a deployment.', 'Traffic does move, but ECS also restores the desired count of 3.'] },
    docs: docs('AmazonECS/latest/developerguide/Welcome.html'),
  },
  {
    id: 'fargate', cat: 'containers', icon: '🎈', name: 'Fargate', full: 'Serverless compute for containers',
    tagline: 'Run containers without managing any servers.',
    why: 'With your own hosts you patch machines and guess capacity. With Fargate you state CPU and memory per task and AWS runs it.',
    analogy: 'Taking a taxi: you say where to go, and never service the engine.',
    without: {
      zones: [Z(1.5, 0, 3, 0, 'EC2 host 1 (yours)', 'vpc', { bottom: 44 }), Z(1.5, 2, 3, 2, 'EC2 host 2 (yours)', 'vpc')],
      nodes: [N('ops', 0, 1, '🧑‍🔧', 'You', 'host admin'), N('c1', 1.5, 0, '📦', 'Task', ''), N('free1', 3, 0, '🕳️', 'Unused space', 'still paid'), N('c2', 1.5, 2, '📦', 'Task', ''), N('free2', 3, 2, '🕳️', 'Unused space', 'still paid')],
      steps: [
        { say: 'Your containers run on EC2 hosts that you size, patch and secure.', go: [['ops', 'c1', 'patch', 'warn'], ['ops', 'c2', 'patch', 'warn']] },
        { say: 'Guess too big, and you pay for empty space.', set: { free1: 'warn', free2: 'warn' } },
        { say: 'Guess too small, and new tasks have nowhere to run.', set: { free1: { s: 'bad', icon: '📦', label: 'New task', sub: 'no room' }, free2: { s: 'bad', icon: '🧱', label: 'Host full', sub: 'add servers' }, ops: { s: 'hot', sub: 'capacity planning' } } },
      ],
    },
    with: {
      zones: [Z(1.5, 0, 3, 2, 'AWS Fargate: hosts are AWS’s job', 'private')],
      nodes: [N('ops', 0, 1, '👩‍💻', 'You', 'just the task'), N('c1', 1.5, 0, '📦', 'Task A', '0.5 vCPU, 1 GB'), N('c2', 1.5, 2, '📦', 'Task B', '2 vCPU, 4 GB', { hidden: true }), N('bill', 3, 1, '💳', 'Bill', 'per task, per sec')],
      steps: [
        { say: 'You say what the task needs. Fargate finds the compute and starts it. There is no host to log in to.', go: [['ops', 'c1', 'run task', 'ok']], set: { c1: 'ok' } },
        { say: 'Need a bigger one? Just ask. Each task runs in its own isolated environment.', go: [['ops', 'c2', 'run task', 'ok']], show: ['c2'], set: { c2: 'ok' } },
        { say: 'You pay for the vCPU and memory each task asks for, per second with a one-minute minimum.', go: [['c1', 'bill', '', 'warn'], ['c2', 'bill', '', 'warn']], set: { bill: 'hot' } },
        { say: 'When a task stops, its charges stop. No idle server left behind.', set: { c2: { s: 'off', sub: 'stopped' }, bill: { s: 'ok', sub: 'lower' } } },
      ],
    },
    parts: [
      { t: 'Task size', d: 'The vCPU and memory you choose for a task.' },
      { t: 'Launch type', d: 'Fargate is how the task runs; ECS or EKS is what orchestrates it.' },
      { t: 'Isolation', d: 'A task does not share its kernel, CPU, memory or network interface with other tasks.' },
      { t: 'Fargate Spot', d: 'Cheaper spare capacity for work that can be interrupted.' },
    ],
    use: ['Teams that do not want to manage container hosts.', 'Variable or bursty container workloads.'],
    skip: [{ when: 'You need GPUs or privileged access to the machine', instead: 'Run your containers on EC2 servers', to: 'ec2' }, { when: 'A large, steady workload that fills servers well', instead: 'EC2 servers can cost less', to: 'ec2' }],
    watch: ['You cannot access or customise the underlying host.', 'Steady, tightly packed workloads can be cheaper on EC2.', 'Large images make tasks start slowly.'],
    quiz: { q: 'What do you stop managing when you use Fargate?', options: ['The servers that run the containers', 'The container image and its updates', 'CPU and memory settings for each task'], answer: 0, why: 'AWS runs the hosts; you still own the image, code and permissions.', notes: ['', 'The image is yours, including security patches inside it.', 'You still choose them, and you pay for what you choose.'] },
    docs: docs('AmazonECS/latest/developerguide/AWS_Fargate.html'),
  },
  {
    id: 'eks', cat: 'containers', icon: '☸️', name: 'EKS', full: 'Elastic Kubernetes Service',
    tagline: 'Managed Kubernetes: AWS runs the control plane.',
    why: 'Kubernetes is powerful, but keeping its control plane healthy is hard work. EKS runs that part across multiple zones for you.',
    analogy: 'You direct the orchestra; someone else guarantees the conductor’s podium never collapses.',
    without: {
      nodes: [N('you', 0, 1, '🧑‍🔧', 'You', 'run it all'), N('cp', 1.4, 1, '🧠', 'Control plane', 'self-managed'), N('n1', 3, 0, '🖥️', 'Node 1', 'pods'), N('n2', 3, 2, '🖥️', 'Node 2', 'pods')],
      steps: [
        { say: 'You install Kubernetes yourself: API server, scheduler and the etcd database, plus upgrades and certificates.', go: [['you', 'cp', 'maintain', 'warn'], ['cp', 'n1', 'schedule', 'info'], ['cp', 'n2', 'schedule', 'info']] },
        { say: 'The control plane machine fails.', set: { cp: { s: 'bad', sub: 'down' } } },
        { say: 'No deploys, no rescheduling, no scaling until you repair it.', go: [['cp', 'n1', '', 'block'], ['cp', 'n2', 'no orders', 'block']], set: { you: { s: 'hot', sub: 'firefighting' }, n1: 'warn', n2: 'warn' } },
      ],
    },
    with: {
      zones: [Z(1.4, 0, 1.4, 2, 'run by EKS', 'private', { px: 82 })],
      nodes: [N('you', 0, 1, '👩‍💻', 'You', 'kubectl apply'), N('a', 1.4, 0, '🧠', 'Control plane', 'zone A'), N('b', 1.4, 2, '🧠', 'Control plane', 'zone B'), N('n1', 3, 0, '🖥️', 'Node 1', '2 pods'), N('n2', 3, 2, '🖥️', 'Node 2', '1 pod')],
      steps: [
        { say: 'EKS runs the control plane across several Availability Zones. You use normal Kubernetes tools.', go: [['you', 'a', 'apply', 'info']], set: { a: 'ok', b: 'ok' } },
        { say: 'It schedules your pods onto your nodes.', go: [['a', 'n1', 'run pods', 'ok'], ['b', 'n2', 'run pods', 'ok']], set: { n1: 'ok', n2: 'ok' } },
        { say: 'One control plane instance fails. Another is already serving, and EKS replaces the bad one.', set: { a: { s: 'bad', sub: 'being replaced' } } },
        { say: 'Your cluster keeps working. A failed node’s pods are rescheduled onto healthy nodes.', go: [['you', 'b', 'still works', 'ok']], set: { n1: { s: 'bad', sub: 'failed' }, n2: { s: 'hot', sub: '3 pods' } } },
      ],
    },
    parts: [
      { t: 'Control plane', d: 'The brain of Kubernetes. EKS manages it.' },
      { t: 'Node', d: 'A machine that runs pods: managed node groups, EKS Auto Mode or your own. Pods can also run on Fargate.' },
      { t: 'Pod', d: 'The smallest unit you deploy: one or more containers.' },
      { t: 'Deployment', d: 'Says how many pod copies to keep running.' },
    ],
    use: ['Your team already knows Kubernetes or needs its ecosystem.', 'The same tooling across clouds and data centres.'],
    skip: [{ when: 'Nothing requires Kubernetes', instead: 'Use ECS; it is simpler', to: 'ecs' }, { when: 'A small team with one or two services', instead: 'Use ECS on Fargate', to: 'fargate' }],
    watch: ['Each cluster has its own hourly fee, on top of compute.', 'You must keep Kubernetes versions up to date.', 'If you do not need Kubernetes, ECS is simpler.'],
    quiz: { q: 'What does EKS manage for you?', options: ['The Kubernetes control plane', 'Your deployments and pod settings', 'Both the control plane and your app’s scaling rules'], answer: 0, why: 'AWS operates and scales the control plane; your workloads remain yours.', notes: ['', 'You still write and maintain these yourself.', 'The control plane is managed. Scaling rules for your app are up to you.'] },
    docs: docs('eks/latest/userguide/what-is-eks.html'),
  },
];
