/* Longer answers for lessons 132-137: q matches the three follow-ups, t the three terms. */
export default {
  'latency-throughput': {
    q: [
      'Example: one worker needs 10 ms, so it can do 100 per second. At 50 per second it is idle half the time and nobody waits long. At 99 per second a short burst of 10 extra requests takes many seconds to clear, because only 1 spare request per second is available.',
      'Example: sending the receipt email inside the request costs 400 ms. Put it on a queue: the request takes 60 ms, and the same servers now handle several times more requests. Always measure first, so that you shorten the part that really takes the time.',
      'Write it as “99% of requests under 500 ms over 30 days”. Then it can be measured, and everyone knows when it is broken. Promise less than you usually reach, so that a normal bad day does not already break the promise.',
    ],
    t: [
      'With 20 workers and 100 ms per request the capacity is 200 per second. It is a ceiling, not a target: above it the queue only grows.',
      'Above about 70 to 80% the waiting time rises steeply, so spare room is not waste. It is what absorbs bursts and the loss of a machine.',
      'It needs no assumption about how requests arrive, only that the system is not growing without limit. Use it to size thread pools and connection pools.',
    ],
  },
  'ip-addresses': {
    q: [
      'Many networks run both at once, which is called dual stack. Mobile networks moved early to IPv6 and translate for old IPv4 servers. New cloud designs can often be IPv6 inside, but must still be reachable for IPv4 visitors.',
      'Example: the database sits in 10.0.3.0/24 with no route to the internet, and a firewall rule allows port 5432 only from the application subnet. An engineer reaches it through a bastion host or a VPN, not directly.',
      'Two phones behind different NATs cannot call each other directly at first. A small public server helps them learn their outside addresses (STUN), and when that is not enough it relays the whole call (TURN).',
    ],
    t: [
      'CIDR replaced the fixed address classes of the early internet, so ranges can be any power of two. A smaller number after the slash means a bigger range.',
      'The router keeps a table: private address and port ↔ public port. Replies are matched by that table, and an entry disappears after a quiet time.',
      'Mail servers check it: a sender whose address has no matching name is often treated as suspicious. It is also useful when reading logs.',
    ],
  },
  'containers-vms': {
    q: [
      'Example: you run code uploaded by strangers. A container alone is a thin wall, so use a micro VM or a sandbox such as gVisor around it.',
      'Example: a database in a container needs a volume that survives. For most teams a managed database is easier than running it themselves, because backups, updates and failover are then somebody else’s job.',
      'Example: a function that loads a 200 MB library and opens a database connection can take seconds on its first call and milliseconds afterwards. Measure how often calls are cold before spending money to prevent it.',
    ],
    t: [
      'Images are built in layers. Unchanged layers are reused, so put steps that rarely change, such as installing libraries, before copying your own code.',
      'Some run directly on the hardware, as KVM, Hyper-V and Xen do in data centres; others run as a program on a normal desktop system.',
      'It matters most for rare calls and for slow-starting runtimes. Keeping one instance warm removes it for steady, light traffic, at a small price.',
    ],
  },
  'failure-detection': {
    q: [
      'Example: a load balancer calls `/health` every 5 seconds and removes an instance after three failures. A batch worker instead writes a heartbeat row, because nobody calls it, and a monitor raises an alert when the row gets old.',
      'Example: leader 7 pauses, leader 8 is elected. Leader 7 wakes and writes with number 7; the storage has already seen 8 and refuses. The protection is in the storage, because the old leader cannot know it was replaced.',
      'Example: one disk takes 3 seconds per write. Pings are perfect, but users wait. Watching the latency and error rate of real writes finds it, and the machine can then be drained like a dead one.',
    ],
    t: [
      'It should be cheap, because it is sent very often by very many members. It often carries a little extra, such as load or a version number.',
      'They cannot be removed completely in a network where messages may be delayed without limit. You can only choose how often to accept them, and how much harm each one does.',
      'Both sides accept writes, and the data then differs. Merging it later is hard or even impossible, so systems prefer to stop the minority side.',
    ],
  },
  'materialized-views': {
    q: [
      'Example: “top sellers this week” as a view can be filtered and joined with other tables; the same list in a cache is one fixed answer under one key. Many systems use both: the view saves the database, the cache saves the trip to it.',
      'Example: an order of 40 is inserted: add 40 to today’s row. If it is cancelled, subtract 40. Remember which change ids were applied so a repeat does not count twice.',
      'Build `daily_sales_new`, compare it with the old one, then rename. Readers never see a half-built table. Keep the job that can do this tested, because you will need it on a bad day.',
    ],
    t: [
      'State it as a number, such as “at most 10 minutes”, show it on the screen, and alert when the refresh falls behind that promise.',
      'It is much cheaper than a full rebuild when only a few rows change, but harder to get right, above all with deletions and late events.',
      'Usually these are the normalised tables, or an event log. Everything derived from them may be thrown away and built again without losing information.',
    ],
  },
  'distributed-training': {
    q: [
      'Asynchronous updates were common with parameter servers for huge sparse models such as recommenders; large language models are mostly trained synchronously, with all machines waiting for each other at every step.',
      'Example: if compute takes 100 ms and communication 25 ms on 8 GPUs, a fifth of the time is spent talking. Doubling the machines halves the compute but not the talking, so the share of talking grows further.',
      'Some systems can continue with fewer machines, but most restart the whole group. Save every few minutes to every few hours, depending on how much lost work you can afford and how long saving takes.',
    ],
    t: [
      'A ring or tree pattern lets every machine send only a part, so no single link carries everything. GPU libraries such as NCCL provide it, so you rarely write it yourself.',
      'It still fits very large tables that are touched only in small parts per batch, such as the embedding tables of recommendation models.',
      'A speed-up of 6 on 8 GPUs is 75% efficiency. The missing quarter goes into communication, waiting for the slowest worker and loading data.',
    ],
  },
};
