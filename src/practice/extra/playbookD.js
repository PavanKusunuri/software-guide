/* Extra questions for content/gaps2.js: id -> [[question, options, index of the answer, why]]. */
export default {
  'latency-throughput': [
    ['A service handles 300 requests per second and each takes 100 ms. How many are in progress on average?', ['3', '30', '300', '3,000'], 1, 'Little’s law: 300 × 0.1 s = 30.'],
    ['Workers are 95% busy and latency is high. What is the most direct help?', ['More capacity or shorter requests', 'A longer client timeout', 'More logging', 'A bigger queue'], 0, 'The waiting comes from having almost no spare capacity. A bigger queue only holds more waiting requests.'],
  ],
  'ip-addresses': [
    ['Which of these is a private IPv4 address?', ['8.8.8.8', '172.20.4.1', '172.40.1.1', '193.168.0.5'], 1, '172.16.0.0 to 172.31.255.255 is private; 172.40 is outside it.'],
    ['What lets many private machines reach the internet through one public address?', ['DNS', 'NAT', 'ARP', 'TLS'], 1, 'NAT rewrites the source and remembers where replies belong.'],
  ],
  'containers-vms': [
    ['You must run Windows software on a Linux server. What do you need?', ['A Linux container', 'A virtual machine', 'A serverless function', 'A bigger image'], 1, 'Containers share the host kernel; a different operating system needs its own.'],
    ['What limits how much memory a container can use?', ['Namespaces', 'cgroups', 'The image size', 'The port mapping'], 1, 'Namespaces give the separate view; cgroups set the limits.'],
  ],
  'failure-detection': [
    ['A standby takes over while the old primary is only paused. What protects the data when it wakes up?', ['A faster network', 'A fencing number that storage checks', 'A second heartbeat', 'Restarting the standby'], 1, 'Writes with an older number are refused.'],
    ['Why do some systems ask other members to probe a silent node before declaring it dead?', ['To save bandwidth', 'The problem may be only on the path between two machines', 'To elect a new leader faster', 'To encrypt heartbeats'], 1, 'An indirect check avoids accusing a node because of one bad link.'],
  ],
  'materialized-views': [
    ['What is the difference between a view and a materialised view?', ['None', 'The materialised one stores the result and can be out of date', 'A view can have indexes and the other cannot', 'A view stores data twice'], 1, 'A plain view runs its query each time.'],
    ['Why must a materialised view be rebuildable from the source data?', ['To use less disk', 'It is a derived copy; after a bug or change it has to be made again', 'Because it cannot be read', 'To avoid indexes'], 1, 'Derived data is never the only record.'],
  ],
  'distributed-training': [
    ['In data parallelism, what is exchanged after each step?', ['The training data', 'The gradients (or weight updates)', 'The source code', 'Nothing'], 1, 'Averaging gradients keeps all copies of the model equal.'],
    ['Why does doubling the GPUs rarely halve the training time?', ['GPUs get slower', 'Communication and waiting take a growing share', 'The data doubles', 'The model grows'], 1, 'Only the compute part is divided.'],
  ],
};
