const s = (t, d) => ({ t, d });

export const DISTRIBUTED = [
  {
    id: 'consistency-models', n: 57, cat: 'distributed', icon: '🪟', title: 'Consistency models & PACELC',
    tagline: 'What a read is allowed to show you when data has several copies.',
    problem: "You post a comment, reload, and it is gone. Reload again: it is back. Your friend sees the answer to a question before the question itself. Nothing is broken. This is what your database promised, if you had read the promise.",
    idea: [
      "With several copies, a write needs time to reach all of them. A **consistency model** is the contract that says what a read may return in the meantime. **Strong** (linearizable): every read sees the latest confirmed write, as if there were one copy. **Eventual**: if writing stops, all copies agree *at some point*; until then, anything goes.",
      "Between them are the models people really need. **Read your own writes**: you always see your own changes. **Monotonic reads**: time never runs backwards for you. **Causal**: if B was a reaction to A, nobody sees B without A.",
      "CAP (lesson 23) only talks about network failures. **PACELC** adds the everyday case: if there is a **P**artition, choose **A**vailability or **C**onsistency; **E**lse, choose **L**atency or **C**onsistency. Even on a perfect day, strong consistency means waiting for other machines. Choose per feature: strong for a balance, causal for comments, eventual for a like counter.",
    ],
    steps: [
      s('Ask who notices', 'Which stale read would upset a user or cost money?'),
      s('Pick the weakest model that is safe', 'Weaker is faster and survives more failures.'),
      s('Implement it', 'Read from the leader, use a session token, or stay on one replica.'),
      s('Hide the rest', 'Show the user’s own change immediately in the interface.'),
    ],
    tryIt: ['Eventual: post a comment and read at once. It is often missing.', 'Read several times in a row: the comment can appear and disappear again.', 'Switch to “Read your writes”: your comment is always there.', 'Switch to Strong and compare the read time.'],
    terms: [s('Linearizable', 'Behaves like one single copy. The strongest model for single objects.'), s('Causal', 'Causes are always seen before their effects.'), s('PACELC', 'Partition: A or C. Else: Latency or C.')],
    use: ['Strong: money, unique user names, locks, stock.', 'Read your writes: profiles, posts, settings.', 'Eventual: likes, views, recommendations, DNS.'],
    watch: ['The “C” in ACID and the “C” in CAP mean different things.', 'A sticky session breaks its promise when the replica dies.', 'Defaults differ: check your database’s documentation, not its reputation.'],
    code: { title: 'Read-your-writes with a version token', lang: 'js', src: `// After a write, remember how far the log had got
const { lsn } = await primary.one('SELECT pg_current_wal_lsn() AS lsn');
res.cookie('min_lsn', lsn, { maxAge: 10_000 });

// On a read: use a replica only if it has caught up
async function pickDb(req) {
  const need = req.cookies.min_lsn;
  if (!need) return replica;
  const { ok } = await replica.one(
    'SELECT pg_last_wal_replay_lsn() >= $1::pg_lsn AS ok', [need]);
  return ok ? replica : primary;
}` },
    real: 'Azure Cosmos DB lets you choose between five levels, from strong to eventual. DynamoDB reads are eventually consistent by default, and a strongly consistent read costs twice as much capacity.',
    quiz: { q: 'A user changes their name and must see the new name at once. Other users may see it a few seconds later. What is enough?', options: ['Strong consistency for everybody', 'Read your own writes', 'Pure eventual consistency', 'A distributed lock'], answer: 1, why: 'Only the author needs to see it immediately. That is much cheaper than strong consistency for all readers.' },
  },
  {
    id: 'quorum', n: 58, cat: 'distributed', icon: '🗳️', title: 'Quorum: N, W and R',
    tagline: 'How many copies must answer before you believe them?',
    problem: "You keep 3 copies of each item. If a write must reach all three, one dead machine stops all writing. If it only needs one, a read from another copy may miss it. How many is right?",
    idea: [
      "Call the number of copies **N**, the confirmations needed for a write **W**, and the copies asked by a read **R**. If **W + R > N**, the two groups must **overlap** in at least one machine, so a read always meets the newest write. The classic choice is N = 3, W = 2, R = 2: one machine may be down and everything still works.",
      "You can shift the balance. W = 1 gives very fast writes but may read old data. W = N with R = 1 gives fast reads, but a single dead machine blocks all writes.",
      "Copies that missed a write must catch up. **Read repair**: when a read finds an old copy, it fixes it. **Hinted handoff**: another machine keeps the write for a dead one and delivers it later. **Anti-entropy**: copies compare themselves in the background with Merkle trees (lesson 66). Some systems also accept a **sloppy quorum**, in which substitutes count. That is more available, but the overlap guarantee is gone.",
    ],
    steps: [
      s('Write', 'Send it to all N copies and wait for the first W confirmations.'),
      s('Read', 'Ask R copies. Each answer carries a version.'),
      s('Take the newest', 'Return the highest version.'),
      s('Repair', 'Send the new value to the copies that were behind.'),
    ],
    tryIt: ['N = 3, W = 2, R = 2: write, then read. You always get the newest version.', 'Set W = 1 and R = 1, write and read a few times: sometimes the value is old.', 'Break one machine: with W = 2 it still works; with W = 3 writing stops.', 'Turn the machine back on, read with R = 3, and see read repair fix it.'],
    terms: [s('Quorum', 'The minimum number of copies that must agree.'), s('Read repair', 'Fixing old copies while reading.'), s('Hinted handoff', 'Holding a write for a machine that is down.')],
    use: ['Databases without a leader: Cassandra, Riak, Dynamo-style stores.', 'Choosing consistency per query (`ONE`, `QUORUM`, `ALL`).', 'Majority voting in Raft and ZooKeeper.'],
    watch: ['Two clients writing at the same moment still conflict. You need versions or “last write wins”.', 'W + R > N alone does not give perfect linearizability.', 'Use an odd N: 4 copies tolerate no more failures than 3 with majorities.'],
    code: { title: 'Consistency per query in Cassandra', lang: 'sql', src: `CREATE KEYSPACE shop WITH replication =
  {'class': 'NetworkTopologyStrategy', 'eu': 3, 'us': 3};

CONSISTENCY LOCAL_QUORUM;      -- 2 of 3, in the nearest region only
INSERT INTO shop.carts (user_id, items) VALUES (42, ['A1']);

CONSISTENCY LOCAL_QUORUM;      -- 2 + 2 > 3, so this read sees the write
SELECT items FROM shop.carts WHERE user_id = 42;

CONSISTENCY ONE;               -- faster, may be old: fine for "last seen"
SELECT last_seen FROM shop.users WHERE id = 42;` },
    real: 'Amazon’s Dynamo paper (2007) used N = 3, R = 2, W = 2 as a common configuration, and introduced many engineers to sloppy quorums and hinted handoff.',
    quiz: { q: 'With N = 5, which setting guarantees that a read sees the latest confirmed write?', options: ['W = 2, R = 2', 'W = 1, R = 4', 'W = 3, R = 3', 'W = 2, R = 3'], answer: 2, why: 'You need W + R > N. 3 + 3 = 6 > 5. The other options add up to 5 or less, so the groups may miss each other.' },
  },
  {
    id: 'logical-clocks', n: 59, cat: 'distributed', icon: '⏰', title: 'Lamport & vector clocks',
    tagline: 'Order events when no two machines agree on the time.',
    problem: "Server A’s clock is 3 seconds ahead. A user edits on A, then on B. By timestamp the older edit is “newer”, so last-write-wins throws away the real latest change. Silently.",
    idea: [
      "Clocks on different machines **always** differ a little and sometimes jump. So do not ask “what time was it?” Ask “**could this event have known about that one?**” That relationship is called **happened-before**: same machine and earlier, or connected by a message.",
      "A **Lamport clock** is one counter per machine. Add 1 for every event, send the counter with each message, and on receiving take the **maximum + 1**. If A happened before B, A’s number is smaller. But not the reverse: a smaller number does **not** prove that it came first.",
      "A **vector clock** keeps one counter **per machine**. Now you can compare two events: if every number in A is less than or equal to B’s, A came before B. If each is larger somewhere, they are **concurrent**: neither knew of the other, which is a real **conflict** that you must merge or show to the user.",
    ],
    steps: [
      s('Local event', 'Increase your own counter.'),
      s('Send', 'Attach a copy of your whole clock to the message.'),
      s('Receive', 'Take the larger number at each position, then increase your own.'),
      s('Compare', 'All ≤ means “before”. Mixed means “concurrent”.'),
    ],
    tryIt: ['Create one event on A and one on B without messages: they are concurrent.', 'Send a message from A to B: now A’s event is before B’s.', 'Select two events and compare the Lamport numbers with the vector verdict.', 'Find two concurrent events whose Lamport numbers suggest an order that does not exist.'],
    terms: [s('Happened-before', 'One event could have influenced the other.'), s('Concurrent', 'Neither event knew about the other.'), s('Clock skew', 'The difference between two machines’ clocks.')],
    use: ['Vector clocks: finding conflicting edits between replicas.', 'Lamport clocks: giving a total order for logs and locks.', 'Hybrid clocks: real time plus a counter, used by CockroachDB.'],
    watch: ['Last-write-wins with wall clocks loses data. Accept it knowingly or not at all.', 'Vector clocks grow with the number of writers. Use replicas as entries, not clients.', 'NTP reduces the difference between clocks, but never to zero.'],
    code: { title: 'A vector clock in twelve lines', lang: 'js', src: `const tick  = (c, me) => ({ ...c, [me]: (c[me] ?? 0) + 1 });

const merge = (mine, theirs, me) => {
  const out = { ...mine };
  for (const k in theirs) out[k] = Math.max(out[k] ?? 0, theirs[k]);
  return tick(out, me);
};

const le = (a, b) => Object.keys(a).every((k) => a[k] <= (b[k] ?? 0));

const compare = (a, b) =>
  le(a, b) ? (le(b, a) ? 'same' : 'before') : le(b, a) ? 'after' : 'CONFLICT';

compare({ A: 2, B: 1 }, { A: 1, B: 2 });   // 'CONFLICT': merge them` },
    real: 'Google’s Spanner takes another road: GPS receivers and atomic clocks keep the uncertainty to a few milliseconds, and it simply waits that long before confirming a write.',
    quiz: { q: 'Clock of edit 1: {A:3, B:1}. Clock of edit 2: {A:2, B:4}. What is true?', options: ['Edit 1 came first', 'Edit 2 came first', 'They are concurrent', 'One clock is broken'], answer: 2, why: 'A is larger in edit 1, and B is larger in edit 2. Neither knew about the other, so it is a genuine conflict.' },
  },
  {
    id: 'gossip', n: 60, cat: 'distributed', icon: '🗣️', title: 'Gossip & failure detection',
    tagline: 'Spread news through a thousand machines like a rumour.',
    problem: "1,000 servers need to know which of the others are alive. If everybody checks everybody, that is a million messages per round. If one central server checks, its failure blinds you all.",
    idea: [
      "In a **gossip protocol** each machine, about once a second, tells a **few randomly chosen others** what it knows. They do the same. The number of informed machines grows very quickly, so news reaches 1,000 machines within **ten to twenty rounds**. No leader is needed, and each machine sends the same small amount however big the cluster is.",
      "The most common news is **“who is alive”**. Each machine raises its own **heartbeat** counter. If nobody has seen a machine’s counter move for a while, it is **suspected**, and later declared dead.",
      "You can never be **sure**: a slow machine looks exactly like a dead one. A short timeout finds failures fast but accuses healthy machines (**false positives**). A long one is calm but slow. Better detectors ask others to check too (**SWIM**), or output a growing level of suspicion instead of yes or no (**phi accrual**, used by Cassandra).",
    ],
    steps: [
      s('Choose random partners', 'Usually 1 to 3 per round.'),
      s('Exchange what you know', 'Members, versions, heartbeat counters.'),
      s('Keep the newer value', 'For every machine the higher counter wins.'),
      s('Suspect, then confirm', 'Ask others before declaring a machine dead.'),
    ],
    tryIt: ['Start a rumour at one machine and press Round: 1, 2, 4… it spreads explosively.', 'Raise the number of partners from 1 to 3 and count the rounds.', 'Lose 30% of the messages: it still reaches everyone, only a little later.', 'Compare the message count with “everybody tells everybody”.'],
    terms: [s('Heartbeat', 'A regular sign of life.'), s('False positive', 'Declaring a healthy machine dead.'), s('SWIM', 'A protocol that asks other members to double-check a silent one.')],
    use: ['Cluster membership: Cassandra, Consul, Redis Cluster.', 'Spreading configuration and load information.', 'Large clusters where a central list would be a bottleneck.'],
    watch: ['Gossip is eventually consistent. Never use it to elect a single leader.', 'Declaring machines dead too eagerly starts expensive data copying.', 'Long garbage-collection pauses look exactly like crashes.'],
    code: { title: 'One gossip round', lang: 'js', src: `setInterval(() => {
  me.heartbeat += 1;
  for (const peer of sample(members, FANOUT)) send(peer, table);
}, 1000);

onMessage((theirs) => {
  for (const [id, hb] of Object.entries(theirs)) {
    if (hb > (table[id]?.hb ?? -1)) table[id] = { hb, seen: Date.now() };
  }
});

const status = (id) => {
  const silent = Date.now() - table[id].seen;
  return silent < 5_000 ? 'alive' : silent < 15_000 ? 'suspect' : 'dead';
};` },
    real: 'HashiCorp’s Serf and Consul use a SWIM-based gossip library called memberlist. Redis Cluster nodes also gossip about each other’s health.',
    quiz: { q: 'What is the main weakness of gossip?', options: ['It needs a powerful leader', 'Different machines may believe different things for a short time', 'It only works for 10 machines', 'It cannot survive lost messages'], answer: 1, why: 'News needs several rounds to reach everybody. That is fine for membership, but wrong for decisions where exactly one machine may win.' },
  },
  {
    id: 'raft', n: 61, cat: 'distributed', icon: '📜', title: 'Consensus with Raft',
    tagline: 'Several machines, one agreed list of decisions.',
    problem: "Leader election (lesson 33) gives you one boss. But the boss accepts a change, tells one follower, and dies. The next boss has never heard of it. Did the change happen or not?",
    idea: [
      "**Consensus** means that a group agrees on the same decisions in the same order, even if some machines fail. **Raft** does it with a **log**: a numbered list of commands. If all machines run the same log, they all end in the same state (a **replicated state machine**).",
      "All changes go to the **leader**. It writes the entry to its log and sends it to the followers. When a **majority** has stored it, the entry is **committed**: it can never be lost, because any future majority contains at least one machine that has it. Only then does the client get “done”.",
      "Elections protect this promise: a machine only votes for a candidate whose log is **at least as complete** as its own. So a new leader always has every committed entry, and overwrites whatever unfinished entries others still hold. With 5 machines you survive 2 failures. **Paxos** solves the same problem and is older; Raft was designed to be easier to understand.",
    ],
    steps: [
      s('A client sends a command', 'Followers redirect it to the leader.'),
      s('The leader replicates it', 'Append to its own log, send it to all.'),
      s('Majority stored: commit', 'Apply it and answer the client.'),
      s('Followers catch up', 'They apply it when told the commit position.'),
    ],
    tryIt: ['Write with all 5 alive: the entry is committed (green) immediately.', 'Crash 2 followers: writing still works. Crash a third: entries stay uncommitted (yellow).', 'Cut the leader off with an uncommitted entry, elect a new leader, then reconnect: the entry disappears.', 'Check that a green entry never disappears, whatever you break.'],
    terms: [s('Term', 'The number of a leader’s period of office. It rises with each election.'), s('Committed', 'Stored on a majority, therefore permanent.'), s('Replicated state machine', 'Same start + same log = same state.')],
    use: ['Configuration, locks and leader election: etcd (inside Kubernetes), Consul.', 'Each shard of distributed SQL databases such as CockroachDB and TiDB.', 'Kafka’s own metadata (KRaft).'],
    watch: ['Every write costs a round trip to a majority. Do not run it across the world without a reason.', 'More machines means more fault tolerance but slower writes. 3 or 5 is normal.', 'Do not write your own. The rare cases are extremely subtle.'],
    code: { title: 'The heart of Raft: the commit rule', lang: 'js', src: `// Leader, after hearing from followers
function advanceCommit() {
  for (let i = log.length - 1; i > commitIndex; i--) {
    const stored = peers.filter((p) => matchIndex[p] >= i).length + 1; // + me
    // only entries of my own term count directly (Raft paper, section 5.4.2)
    if (stored > clusterSize / 2 && log[i].term === currentTerm) {
      commitIndex = i;                 // permanent from now on
      break;
    }
  }
}

// Follower, when asked for a vote
const upToDate = (cand, me) =>
  cand.lastTerm > me.lastTerm ||
  (cand.lastTerm === me.lastTerm && cand.lastIndex >= me.lastIndex);` },
    real: 'Raft was published in 2014 by Diego Ongaro and John Ousterhout with the clear goal of being understandable. raft.github.io has a well-known animated version.',
    quiz: { q: 'A Raft cluster has 5 machines. How many can fail while writes still work?', options: ['1', '2', '3', '4'], answer: 1, why: 'A majority of 5 is 3. With 2 down, 3 remain and can still commit. With 3 down there is no majority.' },
  },
  {
    id: 'distributed-locks', n: 62, cat: 'distributed', icon: '🔏', title: 'Distributed locks & fencing',
    tagline: 'Only one at a time, even when a machine falls asleep.',
    problem: "Worker 1 takes a lock for 10 seconds, then freezes for 15 because of garbage collection. The lock expires and worker 2 takes it. Worker 1 wakes up, thinks it still has the lock, and overwrites worker 2’s file.",
    idea: [
      "A lock across machines must have an **expiry time** (a **lease**); otherwise one crash blocks everybody for ever. But with a lease the owner can **lose the lock without noticing**. No timeout is long enough to make that impossible.",
      "The cure is a **fencing token**: every time the lock is given, it comes with a number that only goes **up**. The worker sends the number with each write, and the **storage rejects any number lower than the highest it has seen**. The late worker is stopped where it matters.",
      "First ask whether you need a lock at all. **Optimistic locking** lets everybody try and checks a **version** when saving: “update only if the version is still 7”. It is perfect when conflicts are rare. **Pessimistic locking** (`SELECT … FOR UPDATE`) makes others wait, and suits frequent conflicts. A **unique constraint** or an idempotency key often removes the need completely.",
    ],
    steps: [
      s('Take the lock with a lease', 'In one atomic step, with a random owner ID.'),
      s('Receive the fencing token', 'A number that grows each time.'),
      s('Do the work, renew if long', 'Stop if renewing fails.'),
      s('Release only your own lock', 'Compare the owner ID and delete it atomically.'),
    ],
    tryIt: ['No fencing: let worker 1 freeze longer than the lease. Both write, and the file is damaged.', 'Turn on fencing tokens and repeat: the late write is rejected.', 'Make the pause shorter than the lease: no problem at all.', 'Optimistic mode: two edits of version 7, the second one is told to reload.'],
    terms: [s('Lease', 'A lock that ends by itself.'), s('Fencing token', 'A growing number that exposes outdated owners.'), s('Optimistic locking', 'No lock; check the version when saving.')],
    use: ['Running one scheduled job at a time.', 'Optimistic: editing forms and documents.', 'Pessimistic: seats and stock, inside one database.'],
    watch: ['A Redis lock is fine to avoid double work, but not alone for correctness.', 'Releasing with a plain DEL may delete someone else’s lock.', 'Several locks in different orders cause a **deadlock**. Always take them in the same order.'],
    code: { title: 'Lock, fence, and the optimistic alternative', lang: 'js', src: `// Take: only if free, expires alone, with my own ID
const me = crypto.randomUUID();
const got = await redis.set('lock:report', me, { NX: true, PX: 10_000 });
const token = got && await redis.incr('fence:report');        // always grows

// The storage refuses outdated owners
await db.query(\`UPDATE reports SET body = $1, fence = $2
                WHERE id = 7 AND fence < $2\`, [body, token]);

// Release only if it is still mine (atomic Lua script)
await redis.eval(\`if redis.call('get', KEYS[1]) == ARGV[1]
  then return redis.call('del', KEYS[1]) end\`, { keys: ['lock:report'], arguments: [me] });

// Optimistic: no lock at all
const r = await db.query(\`UPDATE docs SET body = $1, version = version + 1
                          WHERE id = $2 AND version = $3\`, [body, id, seenVersion]);
if (r.rowCount === 0) throw new Error('Someone else changed this. Please reload.');` },
    real: 'Martin Kleppmann’s article “How to do distributed locking” explains the fencing problem and started a famous debate with the author of Redis about Redlock.',
    quiz: { q: 'Why is a lock with an expiry time alone not enough to protect a file?', options: ['Redis is too slow', 'The owner can be paused, lose the lock and still write afterwards', 'Files cannot be locked', 'The expiry is always too long'], answer: 1, why: 'A paused process does not notice that time has passed. A fencing token lets the storage recognise and reject the late write.' },
  },
  {
    id: 'two-phase-commit', n: 63, cat: 'distributed', icon: '💍', title: 'Two-phase commit',
    tagline: 'All databases say “I do”, or nobody marries.',
    problem: "Moving money from bank A to bank B changes two databases. You commit in A, and then B crashes. The money has left and never arrived.",
    idea: [
      "**Two-phase commit (2PC)** uses a **coordinator**. Phase 1, **prepare**: it asks every participant “can you do this?” Each does the work, locks the rows, writes it to its log and votes yes or no. A **yes is a binding promise**. Phase 2, **commit**: if all said yes, the coordinator tells everybody to commit; if anybody said no, everybody rolls back.",
      "The weakness is the moment after voting yes. If the coordinator dies now, participants are **in doubt**: they may neither commit nor roll back, and they **keep holding their locks** until it returns. One dead machine blocks others. **Three-phase commit** adds an extra round to reduce the blocking, but it does not survive network partitions and is rarely used.",
      "So 2PC gives real atomicity but costs waiting, locks and availability. Between microservices, most teams choose a **saga** (lesson 32): separate local commits with compensating steps. Modern distributed databases do use 2PC, but make the coordinator itself fault-tolerant with consensus.",
    ],
    steps: [
      s('Prepare', '“Can you?” Everybody does the work and locks the rows.'),
      s('Vote', 'Yes is a promise that survives a crash. No cancels everything.'),
      s('Decide', 'The coordinator writes the decision to its log.'),
      s('Finish', 'Everybody commits or rolls back and releases the locks.'),
    ],
    tryIt: ['All vote yes: both databases commit.', 'Let bank B vote no: both roll back, and no money is lost.', 'Crash the coordinator after the votes: both banks are stuck with locked rows.', 'Bring the coordinator back: it reads its log and finishes the job.'],
    terms: [s('Coordinator', 'Asks, counts the votes and announces the result.'), s('In doubt', 'Voted yes and waiting for the decision.'), s('XA', 'A standard interface for 2PC between databases and message brokers.')],
    use: ['Inside one distributed database, between its shards.', 'A few trusted databases in one data centre, with short transactions.'],
    watch: ['Never include slow or external parties, or people.', 'Forgotten prepared transactions hold locks for days. Monitor them.', 'If you need this often, your services may be split in the wrong place.'],
    code: { title: 'Two-phase commit in PostgreSQL', lang: 'sql', src: `-- Phase 1, on both banks
-- bank A
BEGIN; UPDATE accounts SET balance = balance - 100 WHERE id = 1;
PREPARE TRANSACTION 'tx-881';        -- a promise, survives a restart
-- bank B
BEGIN; UPDATE accounts SET balance = balance + 100 WHERE id = 9;
PREPARE TRANSACTION 'tx-881';

-- Phase 2: both succeeded
COMMIT PREPARED 'tx-881';            -- on A and on B
-- or, if one of them failed:
ROLLBACK PREPARED 'tx-881';

-- Find forgotten ones. They still hold their locks!
SELECT gid, prepared FROM pg_prepared_xacts ORDER BY prepared;` },
    real: 'Google’s Spanner runs two-phase commit between groups of machines, and each group is itself replicated with Paxos, so a single crash does not block anyone.',
    quiz: { q: 'All participants voted yes, then the coordinator crashes before sending the decision. What happens?', options: ['Everybody commits after a timeout', 'Everybody rolls back at once', 'They wait, holding their locks', 'They elect the fastest one'], answer: 2, why: 'A yes vote is a promise. Without the decision a participant cannot know what the others were told, so it must wait. This is why 2PC is called a blocking protocol.' },
  },
  {
    id: 'unique-ids', n: 64, cat: 'distributed', icon: '🔖', title: 'Unique IDs at scale',
    tagline: 'Millions of IDs per second and never the same one twice.',
    problem: "`AUTO_INCREMENT` was fine with one database. Now you have 16 shards, and all of them produce order number 1001. One central counter would work, but then every insert in the company depends on it.",
    idea: [
      "**Random UUIDs (v4)** need no coordination: 122 random bits practically never collide. But they are long and have **no order**. In a B-tree every insert lands on a random page, which makes big tables slow.",
      "**Snowflake IDs** pack everything into 64 bits: 41 bits of **milliseconds**, 10 bits of **machine number**, 12 bits of **counter**. Each machine makes up to 4,096 IDs per millisecond without asking anybody, and they sort **roughly by time**. **UUIDv7** and **ULID** use the same idea in 128 bits: time first, then randomness, so no machine numbers are needed.",
      "Watch the clock: if it jumps **backwards**, a Snowflake generator could repeat IDs, so it must wait or refuse. A third way is to hand out **ranges**: each server takes a block of 1,000 numbers from a central table and uses it up locally.",
    ],
    steps: [
      s('List your needs', 'Sortable? Short? Hard to guess? 64-bit?'),
      s('Pick a scheme', 'UUIDv7 is a good default; Snowflake if you need 64 bits.'),
      s('Give out machine numbers', 'Only for Snowflake: from configuration, ZooKeeper or the pod index.'),
      s('Plan for clock jumps', 'Wait until time has caught up.'),
    ],
    tryIt: ['Generate some Snowflake IDs and look at the three parts.', 'Turn the clock back 5 ms with protection off: duplicates appear.', 'Turn protection on and repeat: the generator waits.', 'Compare how UUIDv4 and UUIDv7 fall into index pages.'],
    terms: [s('Snowflake', 'A 64-bit ID made of time, machine and counter. Created at Twitter.'), s('UUIDv7', 'A standard 128-bit ID that starts with the time.'), s('Collision', 'Two different things with the same ID.')],
    use: ['Sharded databases, events, messages, orders.', 'Creating an ID on the client before the server answers.'],
    watch: ['JavaScript numbers are exact only up to 2⁵³. Send 64-bit IDs as **strings**.', 'Time-based IDs reveal when something was created. Counting IDs reveal how many orders you have.', 'An ID that is hard to guess does not replace a permission check.'],
    code: { title: 'A Snowflake generator', lang: 'js', src: `const EPOCH = 1735689600000n;            // 2025-01-01, your own start
let last = 0n, seq = 0n;

export function nextId(machine) {        // machine: 0n ... 1023n
  let now = BigInt(Date.now());
  if (now < last) throw new Error('Clock moved backwards, refusing');
  if (now === last) {
    seq = (seq + 1n) & 4095n;            // 12 bits
    if (seq === 0n) while (now <= last) now = BigInt(Date.now()); // full: wait 1 ms
  } else seq = 0n;
  last = now;
  return ((now - EPOCH) << 22n) | (machine << 12n) | seq;
}

nextId(5n).toString();                   // a string for JSON
// 41 bits of milliseconds last about 69 years` },
    real: 'Discord and Twitter/X use Snowflake IDs. Instagram described a variant built inside PostgreSQL that contains the shard number. UUIDv7 became an official standard with RFC 9562 in 2024.',
    quiz: { q: 'Why do random UUIDs (v4) make inserts into a huge table slow?', options: ['They are often duplicated', 'Each one lands on a random page of the index', 'They need a central server', 'They cannot be a primary key'], answer: 1, why: 'Ordered IDs always go to the last page, which is in memory. Random ones touch pages all over the disk.' },
  },
  {
    id: 'crdt', n: 65, cat: 'distributed', icon: '🧬', title: 'Real-time collaboration: OT & CRDTs',
    tagline: 'Two people type in one document, and both texts survive.',
    problem: "Asha and Ben edit the same sentence at the same moment. Ben is on a train and offline. Whoever saves last wins, and the other person’s work is gone.",
    idea: [
      "Locking the document is safe and annoying. Instead, everyone edits their **local copy** immediately and exchanges the **operations**. The trouble: “insert X at position 5” is wrong once someone else has inserted something at position 2.",
      "**Operational transformation (OT)** fixes the positions: a server puts operations in order and **adjusts** each one for those that came before. It is proven, and it is how Google Docs works, but the rules are hard to get right, and it normally needs a central server.",
      "**CRDTs** (conflict-free replicated data types) are data structures whose merge gives the **same result in any order**, even if messages arrive twice. For text, each character gets a permanent unique ID, and an insert says “after character A7”, not “at position 5”. They work offline and without a central server. The price is extra metadata. Simple CRDTs are useful everywhere: a **counter** with one number per machine, or a **set** that remembers what was added.",
    ],
    steps: [
      s('Apply locally at once', 'Typing must feel instant.'),
      s('Send the operation', 'Over a WebSocket, or later when online again.'),
      s('Merge', 'OT adjusts positions; a CRDT compares IDs.'),
      s('Converge', 'After all messages, every copy is identical.'),
    ],
    tryIt: ['Both offline: insert a word on each side, then sync with “Last save wins”: one word is lost.', 'Do the same with “Positions only”: the texts end up different.', 'And with a CRDT: both words survive and both copies are identical.', 'Press Sync twice in CRDT mode: nothing is duplicated.'],
    terms: [s('Convergence', 'All copies end up identical.'), s('Commutative', 'The order does not matter: a + b = b + a.'), s('Presence', 'Showing who is online and where their cursor is. Temporary, never stored.')],
    use: ['Shared documents, whiteboards, design tools.', 'Apps that work offline and sync later.', 'Counters and carts across regions.'],
    watch: ['Converging is not the same as making sense: two people fixing the same typo may give two fixes.', 'Undo is hard. It should undo **your** last change, not anybody’s.', 'Do not start from zero: Yjs and Automerge are mature libraries.'],
    code: { title: 'A counter CRDT, and a shared text with Yjs', lang: 'js', src: `// G-Counter: each machine only raises its own number
const inc   = (c, me) => ({ ...c, [me]: (c[me] ?? 0) + 1 });
const value = (c) => Object.values(c).reduce((a, b) => a + b, 0);
const merge = (a, b) => {
  const out = { ...a };
  for (const k in b) out[k] = Math.max(out[k] ?? 0, b[k]);
  return out;                 // any order, any number of times: same result
};

// Text: let a library do it
import * as Y from 'yjs';
const doc = new Y.Doc();
doc.getText('note').insert(0, 'Hello');
socket.send(Y.encodeStateAsUpdate(doc));                     // to the others
socket.onmessage = (m) => Y.applyUpdate(doc, new Uint8Array(m.data));` },
    real: 'Figma has written that its multiplayer editing is inspired by CRDTs but simplified, because it has a central server that decides the order.',
    quiz: { q: 'What property makes CRDTs work without a central server?', options: ['They lock the document', 'Merging gives the same result in any order, even with duplicates', 'They use very exact clocks', 'They only allow one writer'], answer: 1, why: 'Because the order and repetition of messages do not matter, every copy reaches the same state once it has seen all changes.' },
  },
  {
    id: 'merkle', n: 66, cat: 'distributed', icon: '🌳', title: 'Checksums & Merkle trees',
    tagline: 'Find the one difference in a terabyte by comparing a few hashes.',
    problem: "Two replicas should hold the same billion rows. Do they? Sending everything over the network to compare takes days. And how would you notice that a disk silently flipped one bit last month?",
    idea: [
      "A **checksum** or hash is a short fingerprint of data. Store it with the data, recalculate it when reading, and compare. If they differ, the data is damaged: fetch a good copy. Disks and networks really do corrupt data at scale, quietly.",
      "A **Merkle tree** is a tree of fingerprints. Split the data into blocks and hash each one. Hash pairs of hashes, and so on, up to a single **root**. If two roots are equal, **all** the data is equal, with one comparison.",
      "If the roots differ, compare the two children and follow only the side that differs. For a million blocks, about **20 levels** lead you straight to the bad one. You then copy only that block. The same tree gives a compact **proof** that a block belongs to a set: you need only the hashes along the path.",
    ],
    steps: [
      s('Hash the blocks', 'Each range of rows, or each piece of a file.'),
      s('Hash upwards', 'Parent = hash(left + right), until one root remains.'),
      s('Compare the roots', 'Equal? Finished.'),
      s('Follow the difference', 'Go down only where the hashes differ, then copy that block.'),
    ],
    tryIt: ['Change one block in replica B: the hashes on its path to the root turn red.', 'Press Compare: count the comparisons against the number of blocks.', 'Damage several neighbours, then several distant blocks: which is cheaper to find?', 'Press Repair: only the damaged blocks are copied.'],
    terms: [s('Checksum', 'A short fingerprint that reveals damage.'), s('Root hash', 'One value that stands for all the data.'), s('Anti-entropy', 'Comparing and repairing replicas in the background.')],
    use: ['Repairing replicas: Cassandra, DynamoDB.', 'File sync and version control: Git, backup tools.', 'Proving that a record belongs to a public log: certificate transparency, blockchains.'],
    watch: ['CRC32 finds accidents, not attackers. Use SHA-256 or an HMAC against tampering.', 'Both sides must split the data at the same points.', 'Building the tree reads all the data. Do it gradually.'],
    code: { title: 'Find different blocks', lang: 'js', src: `const h = (x) => createHash('sha256').update(x).digest('hex');

function build(blocks) {
  let level = blocks.map((b) => ({ hash: h(b) }));
  while (level.length > 1) {
    level = chunk(level, 2).map(([l, r = l]) => ({ hash: h(l.hash + r.hash), l, r }));
  }
  return level[0];
}

function diff(a, b, path = '') {
  if (a.hash === b.hash) return [];              // whole part is equal
  if (!a.l) return [path];                       // found a bad block
  return [...diff(a.l, b.l, path + '0'), ...diff(a.r, b.r, path + '1')];
}` },
    real: 'Git is built on this idea: each commit points to a tree of hashes, so two versions of a huge project can be compared by looking only at the folders whose hash changed.',
    quiz: { q: 'Two replicas have equal root hashes. What do you know?', options: ['Nothing yet', 'They have the same number of blocks', 'All of their data is, for practical purposes, identical', 'One is newer'], answer: 2, why: 'Any difference in any block would change its hash, its parent and finally the root. An accidental collision with a good hash is practically impossible.' },
  },
];
