/* Follow-up questions for lessons 132-137: [question, short answer]. */
export const FU7 = {
  'latency-throughput': [
    ['Why does latency explode near full capacity?', 'Requests arrive unevenly. Below capacity there are gaps to catch up in; near 100% there are none, so the queue from each burst stays.'],
    ['How can you raise throughput without new machines?', 'Make each request shorter, do slow work in the background, batch writes, or cache results.'],
    ['Which percentile would you promise?', 'p95 or p99 for user-facing calls, with a time window. The average says little about the unhappy users.'],
  ],
  'ip-addresses': [
    ['Why has IPv6 not replaced IPv4?', 'The two cannot talk to each other directly, so both must run for a long time, and NAT made the shortage bearable.'],
    ['Public or private subnet for a database?', 'Private: no route from the internet. Applications reach it inside the network.'],
    ['What does NAT break?', 'Outside machines cannot start a connection to a private one, so calls, games and peer-to-peer need relays or tricks such as STUN.'],
  ],
  'containers-vms': [
    ['When would you still choose a virtual machine?', 'For another operating system or kernel, strong separation between untrusted tenants, or software that expects a whole machine.'],
    ['Where does the data of a container go?', 'To volumes or external stores. The container’s own disk disappears with it.'],
    ['What causes a cold start and how to reduce it?', 'Starting a sandbox, loading code and connecting. Keep packages small, keep some instances warm, open connections lazily.'],
  ],
  'failure-detection': [
    ['Push heartbeats or pull checks?', 'Push scales well and works behind firewalls; pull can test real function. Load balancers usually pull.'],
    ['How can two leaders be prevented?', 'Require a majority to elect, give leases with an expiry, and have storage reject lower fencing numbers.'],
    ['What is a gray failure?', 'A part that answers checks but does its work badly, such as a disk that is very slow. Measure real requests, not only pings.'],
  ],
  'materialized-views': [
    ['Materialised view or cache?', 'A view lives in the database, can be queried and indexed, and is defined by a query. A cache holds answers to particular requests and may expire at any time.'],
    ['How do you update a view incrementally?', 'Consume the changes (change data capture) and adjust the affected rows, with care for duplicates and deletions.'],
    ['What if the view is wrong after a bug?', 'Rebuild it from the source into a new table and switch over. That is why it must never be the only copy.'],
  ],
  'distributed-training': [
    ['Synchronous or asynchronous updates?', 'Synchronous is standard for dense models: simple to reason about. Asynchronous avoids waiting but uses old gradients.'],
    ['What limits the number of GPUs that help?', 'Communication time, the batch size that still trains well, and data loading.'],
    ['What happens when one machine dies?', 'The group usually stops; it restarts from the last checkpoint, on a spare machine.'],
  ],
};
