/* Operating systems & concurrency */
export const OS = [
  {
    id: 'processes-threads', n: 1, cat: 'os', icon: '🧵', title: 'Processes, threads & scheduling',
    tagline: 'Who gets the CPU next, and what does switching cost?',
    problem: "Your laptop has 8 cores and 400 running programs. Your server has 4 cores and 2,000 requests. Something has to decide who runs, for how long, and what happens to everyone else. Add more threads and at some point the machine gets slower, not faster.",
    idea: [
      "A **process** is a running program with its own private memory. A **thread** is a line of execution inside a process. Threads of one process **share memory and open files**, but each has its own stack and registers. So threads are cheap to create and can share data easily, and one bad thread can crash or corrupt them all. Processes are isolated and must talk through pipes, sockets or shared memory.",
      "The **scheduler** gives each ready thread a short turn. Moving from one to another is a **context switch**: save registers, load the other’s, and then suffer cache misses because the new thread’s data is not in the CPU cache. The switch takes a few microseconds, and the cold cache often costs more.",
      "Match threads to the work. **CPU-bound** work (compression, image resizing) wants about one thread per core. **I/O-bound** work (waiting for a database) can use many more, because most of them are asleep. A useful estimate is **threads = cores × (1 + wait time / compute time)**.",
    ],
    steps: [
      { t: 'Ready', d: 'Waiting in the run queue for a core.' },
      { t: 'Running', d: 'On a core until its time slice ends or it blocks.' },
      { t: 'Blocked', d: 'Waiting for disk, network or a lock. Uses no CPU.' },
      { t: 'Ready again', d: 'An interrupt says the data arrived.' },
    ],
    tryIt: ['Compare first-come-first-served with shortest-job-first on average waiting time.', 'Use round robin with a slice of 1: great response, many switches.', 'Raise the switch cost and see the CPU time wasted.', 'Make the slice 20: which algorithm does it turn into?'],
    terms: [{ t: 'Context switch', d: 'Saving one thread’s state and loading another’s.' }, { t: 'Preemption', d: 'The OS takes the CPU away when the slice ends.' }, { t: 'Virtual thread', d: 'A thread managed by the runtime instead of the OS, such as a goroutine. Millions are possible.' }],
    use: ['Threads share memory; processes do not.', 'One thread per core for CPU work, more for I/O work.', 'A thread pool caps memory use and switching.', 'Python’s standard build lets one thread run Python code at a time (the GIL), so use processes for CPU work.'],
    watch: ['Saying threads always make things faster. They need cores or waiting to exploit.', 'Forgetting that each OS thread reserves stack space, often 1 MB (8 MB on Linux by default) of virtual memory.', 'Confusing concurrency (dealing with many things) and parallelism (doing many at once).'],
    code: { title: 'Sizing pools by type of work', lang: 'java', src: `int cores = Runtime.getRuntime().availableProcessors();

// CPU-bound: more threads than cores only adds switching
ExecutorService cpu = Executors.newFixedThreadPool(cores);

// I/O-bound: 5 ms of compute, 95 ms waiting -> cores * (1 + 95/5) = cores * 20
ExecutorService io = new ThreadPoolExecutor(
    cores * 20, cores * 20, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(1000),                 // bounded: refuse, do not run out of memory
    new ThreadPoolExecutor.CallerRunsPolicy());     // slows the producer down

// Java 21+: one cheap virtual thread per task for blocking I/O
try (var vt = Executors.newVirtualThreadPerTaskExecutor()) {
  vt.submit(() -> fetchUser(42));
}` },
    real: 'Chrome runs sites in separate processes so one crash or exploit is contained. Nginx uses a few worker processes with event loops. PostgreSQL starts one process per connection, which is why connection pooling matters so much there.',
    asked: [
      { q: 'What is the difference between a process and a thread?', a: 'A process has its own address space; threads live inside one and share its heap and file handles, while keeping their own stack and registers. Threads are cheaper to create and to share data between. Processes give isolation: one can crash without taking down the others.' },
      { q: 'You double the thread pool and throughput drops. Why?', a: 'The bottleneck is elsewhere, so the extra threads only compete: for CPU (more context switches and cache misses), for a lock, or for database connections. I would check CPU use, lock waits and the connection pool before changing the number again.' },
      { q: 'What happens in a context switch?', a: 'An interrupt or system call enters the kernel, the current registers are saved, the scheduler picks another thread, and its registers are loaded. If it belongs to another process the page tables change too, so address translations may have to be reloaded.' },
    ],
    quiz: { q: 'A service spends 10 ms computing and 90 ms waiting for a database per request. On 4 cores, about how many threads keep the CPU busy?', options: ['4', '8', '40', '400'], answer: 2, why: '4 × (1 + 90/10) = 40. With only 4 threads the CPU would be idle 90% of the time.' },
  },
  {
    id: 'race-conditions', n: 2, cat: 'os', icon: '🏁', title: 'Race conditions & mutexes',
    tagline: 'counter++ is three steps, and that is the problem.',
    problem: "Two threads each add 1 to a counter that holds 5. You expect 7. Sometimes you get 6. The test passes a thousand times and then fails in production on a Friday night.",
    idea: [
      "`counter++` is really **read, add, write**. If thread B reads between A’s read and A’s write, both compute 6 and one update is lost. A **race condition** is any bug whose result depends on timing. The lines that must not be interleaved are the **critical section**.",
      "A **mutex** lets one thread in at a time. An **atomic** operation does the read-add-write as a single CPU instruction and is faster for simple counters. A **read-write lock** allows many readers or one writer. A **semaphore** lets N in.",
      "Locks do a second job: **visibility**. CPUs and compilers reorder memory operations and keep values in caches, so without synchronisation another thread may *never* see your write. Unlocking publishes everything you wrote to the next thread that locks. In Java, `volatile` gives visibility but does not make `++` atomic.",
      "Often the best fix is to share less: immutable objects, one owner per piece of data, or passing messages through a queue.",
    ],
    steps: [
      { t: 'Find shared, changing data', d: 'If it is not shared or never changes, there is no race.' },
      { t: 'Name the invariant', d: 'For example: balance never goes below zero.' },
      { t: 'Guard every access', d: 'Same lock, for reads as well as writes.' },
      { t: 'Keep it short', d: 'No network calls while holding a lock.' },
    ],
    tryIt: ['Step A, then B, then A, then B… and finish with 1 instead of 2.', 'Reset, turn on the mutex and try to break it.', 'Run 1,000 random schedules without protection.', 'Switch to atomic and run them again.'],
    terms: [{ t: 'Critical section', d: 'Code only one thread may execute at a time.' }, { t: 'Atomic', d: 'Happens completely or not at all, with nothing in between.' }, { t: 'Compare-and-swap', d: 'Update only if the value is still what I read. The basis of lock-free code.' }],
    use: ['Check-then-act is a race: “if absent, then insert” needs one atomic operation.', 'Use concurrent collections and atomics before writing your own locks.', 'Every shared variable should have one documented lock.', 'The same bug exists in databases: `SELECT` then `UPDATE` loses updates.'],
    watch: ['Believing `volatile` makes `count++` safe.', 'Locking only the writes. Readers can still see half-finished state.', 'Assuming tests prove a race is absent.'],
    code: { title: 'Broken, atomic, and locked', lang: 'java', src: `class Counter {
  private int broken = 0;
  void incBroken() { broken++; }                    // read, add, write: updates get lost

  private final AtomicInteger n = new AtomicInteger();
  void inc() { n.incrementAndGet(); }               // one atomic step
}

class Account {
  private final ReentrantLock lock = new ReentrantLock();
  private long balance;

  // An atomic number is not enough here: the check and the
  // subtraction have to happen together.
  boolean withdraw(long amount) {
    lock.lock();
    try {
      if (balance < amount) return false;
      balance -= amount;
      return true;
    } finally { lock.unlock(); }                    // always, even on exceptions
  }
}

// Same trap with maps: containsKey() then put() is a race
cache.computeIfAbsent(key, this::load);             // atomic` },
    real: 'The Therac-25 radiation machine injured patients in the 1980s partly because of race conditions. In 2016 the “Dirty COW” bug, a race in the Linux kernel, let ordinary users gain root access.',
    asked: [
      { q: 'Mutex or semaphore?', a: 'A mutex has an owner and protects a critical section: whoever locks it unlocks it. A semaphore is a counter without an owner. It limits how many can proceed, for example 10 concurrent downloads, or signals from one thread to another.' },
      { q: 'How would you make a singleton thread-safe?', a: 'In Java, an enum or a static holder class: class loading is already thread-safe. Double-checked locking also works, but the field must be volatile, or another thread can see a half-built object.' },
      { q: 'How do you find a race condition?', a: 'Look for shared mutable state first. Then use a race detector such as Go’s -race flag or ThreadSanitizer, stress tests with many threads, and random delays. Finally check that each piece of data has one lock guarding all accesses.' },
    ],
    quiz: { q: 'A field is declared volatile and 10 threads each call field++ 1,000 times. What is the final value?', options: ['Always 10,000', 'Possibly less than 10,000', 'Always 0', 'It does not compile'], answer: 1, why: 'volatile makes writes visible but the increment is still three steps, so updates can be lost.' },
  },
  {
    id: 'deadlocks', n: 3, cat: 'os', icon: '🔒', title: 'Deadlocks',
    tagline: 'Everyone is waiting, and nobody will ever stop.',
    problem: "Asha sends money to Ravi while Ravi sends money to Asha. Thread 1 locks Asha’s account and wants Ravi’s. Thread 2 locks Ravi’s and wants Asha’s. CPU use is zero, there is no error, and the service is frozen.",
    idea: [
      "A **deadlock** needs four conditions at the same time: **mutual exclusion** (only one holder), **hold and wait** (keep one while asking for another), **no preemption** (nobody can take it away) and **circular wait** (A waits for B, B waits for A). Break any one and deadlock is impossible.",
      "The usual fix breaks circular wait: **always take locks in the same global order**, for example by account ID. Other fixes: take everything at once, or use `tryLock` with a timeout, then release, wait a random moment and retry.",
      "Databases let it happen and **detect** it. They keep a *waits-for* graph, look for a cycle, and abort one transaction. Your code must be ready to **retry** that error. Two relatives: in a **livelock** threads keep reacting to each other without progress, and in **starvation** one thread never gets its turn.",
    ],
    steps: [
      { t: 'Draw the graph', d: 'An arrow from each waiting thread to the holder.' },
      { t: 'Look for a cycle', d: 'With single-holder locks, a cycle means deadlock.' },
      { t: 'Order the locks', d: 'Sort by a stable key before locking.' },
      { t: 'Add a safety net', d: 'Timeouts, and retry with random delay.' },
    ],
    tryIt: ['Step T1, then T2, then T1, then T2. Frozen.', 'Turn on lock ordering and try every order you can.', 'Use the timeout instead: one thread gives up and retries.', 'Find an order that avoids deadlock even without protection.'],
    terms: [{ t: 'Waits-for graph', d: 'Threads as nodes, “is waiting for” as arrows.' }, { t: 'Lock ordering', d: 'One global order that every thread follows.' }, { t: 'Livelock', d: 'Busy, polite and getting nowhere.' }],
    use: ['All four conditions are required, so breaking one is enough.', 'Lock ordering is the standard prevention.', 'Databases detect the cycle and abort a victim; retry the transaction.', 'Update rows in a consistent order, such as by primary key.'],
    watch: ['Calling unknown code (callbacks, listeners) while holding a lock.', 'Retrying immediately after a timeout, so both threads collide again.', 'Pool deadlock: tasks waiting for other tasks in the same full thread pool.'],
    code: { title: 'Transfer without deadlock', lang: 'java', src: `// Deadlocks when two threads transfer in opposite directions
void broken(Account from, Account to, long amt) {
  synchronized (from) { synchronized (to) { move(from, to, amt); } }
}

// Global order by id: nobody can hold the higher one while waiting for the lower
void transfer(Account from, Account to, long amt) {
  if (from.id == to.id) return;
  Account first  = from.id < to.id ? from : to;
  Account second = from.id < to.id ? to : from;
  synchronized (first) {
    synchronized (second) { move(from, to, amt); }
  }
}

/* Same rule in SQL: lock the rows in id order first
   SELECT * FROM accounts WHERE id IN (7, 3) ORDER BY id FOR UPDATE; */` },
    real: 'PostgreSQL checks for a cycle after a lock wait of 1 second by default and aborts one transaction. For a stuck Java service, `jstack` prints a thread dump and names the deadlock.',
    asked: [
      { q: 'Name the four conditions and how to break each.', a: 'Mutual exclusion: use lock-free or read-only data. Hold and wait: take all locks at once. No preemption: use tryLock with a timeout and give up what you hold. Circular wait: order the locks. The last is the most practical.' },
      { q: 'Production is frozen. How do you confirm it is a deadlock?', a: 'Low CPU with growing latency is the hint. Take a thread dump and look for threads blocked on locks held by each other. For a database, look at the lock-wait views and the deadlock log. Restart to restore service, then fix the lock order.' },
    ],
    quiz: { q: 'Which condition does a global lock order remove?', options: ['Mutual exclusion', 'Hold and wait', 'No preemption', 'Circular wait'], answer: 3, why: 'If everyone climbs in the same order, nobody holding a high lock waits for a low one, so no cycle can form.' },
  },
  {
    id: 'producer-consumer', n: 4, cat: 'os', icon: '📥', title: 'Producer–consumer & blocking queues',
    tagline: 'A bounded buffer between a fast side and a slow side.',
    problem: "A web server receives log lines faster than the disk can write them. With an unlimited list in between, memory grows until the process dies. Without any buffer, every request waits for the disk.",
    idea: [
      "Put a **bounded queue** between producers and consumers. When it is full, producers wait. When it is empty, consumers wait. Short bursts are absorbed, and long overload pushes back on the producer. That push is called **backpressure**, and it is far better than running out of memory.",
      "Waiting must not burn CPU. A **condition variable** lets a thread sleep until someone signals that things have changed. The rule every interviewer checks: **wait in a `while` loop, not an `if`**. A thread can wake up without a signal, or another thread may take the item first, so the condition must be checked again.",
      "You need **two conditions** (“not full” and “not empty”) and one lock. In real code use a library class such as `ArrayBlockingQueue` or a Go channel. In an interview, be able to write it by hand.",
    ],
    steps: [
      { t: 'Producer locks', d: 'While the buffer is full, wait on “not full”.' },
      { t: 'Add and signal', d: 'Put the item in, signal “not empty”.' },
      { t: 'Consumer locks', d: 'While the buffer is empty, wait on “not empty”.' },
      { t: 'Take and signal', d: 'Remove the item, signal “not full”, then unlock and process.' },
    ],
    tryIt: ['Make producers faster than consumers and watch the buffer fill up.', 'Turn off the limit and watch memory instead.', 'Add consumers until the producers never wait.', 'Swap: slow producers, fast consumers. Who is sleeping?'],
    terms: [{ t: 'Backpressure', d: 'Slowing the sender when the receiver cannot keep up.' }, { t: 'Condition variable', d: 'Sleep until signalled, releasing the lock meanwhile.' }, { t: 'Spurious wakeup', d: 'Waking up with no signal. Allowed, so re-check.' }],
    use: ['Always give a queue a limit.', 'Check the condition in a `while` loop.', 'Process items outside the lock.', 'The same idea scales up: Kafka and SQS sit between services in this role.'],
    watch: ['Using `if` instead of `while` around wait.', 'With one shared condition, `notify` may wake the wrong kind of thread. Use `notifyAll` or two conditions.', 'Forgetting shutdown: consumers wait forever unless you send a stop marker or interrupt them.'],
    code: { title: 'A bounded blocking queue by hand', lang: 'java', src: `class BoundedQueue<T> {
  private final Deque<T> items = new ArrayDeque<>();
  private final int capacity;
  private final Lock lock = new ReentrantLock();
  private final Condition notFull = lock.newCondition();
  private final Condition notEmpty = lock.newCondition();

  BoundedQueue(int capacity) { this.capacity = capacity; }

  void put(T x) throws InterruptedException {
    lock.lock();
    try {
      while (items.size() == capacity) notFull.await();  // while, never if
      items.addLast(x);
      notEmpty.signal();
    } finally { lock.unlock(); }
  }

  T take() throws InterruptedException {
    lock.lock();
    try {
      while (items.isEmpty()) notEmpty.await();
      T x = items.removeFirst();
      notFull.signal();
      return x;
    } finally { lock.unlock(); }
  }
}` },
    real: 'Every thread pool is a producer–consumer queue inside. Java’s `Executors.newFixedThreadPool` uses an unbounded queue, which has caused many out-of-memory incidents. TCP’s receive window is the same idea across a network.',
    asked: [
      { q: 'Why does wait() have to be in a while loop?', a: 'Because being woken does not mean the condition is true. There are spurious wakeups, and another thread may take the item between the signal and the moment I get the lock back. The loop checks again.' },
      { q: 'What are the choices when the queue is full?', a: 'Block the producer, drop the newest item, drop the oldest, or refuse with an error so the caller can retry. Logs may be dropped, payments may not. For user requests, failing fast is often kinder than a long wait.' },
    ],
    quiz: { q: 'Producers create 120 items/s and consumers handle 100 items/s, forever. What does a larger buffer change?', options: ['It only delays the moment it is full', 'It fixes the problem', 'Consumers speed up', 'Producers slow down'], answer: 0, why: 'A buffer absorbs bursts, not a permanent difference. You need more consumers, fewer items or backpressure.' },
  },
  {
    id: 'virtual-memory', n: 5, cat: 'os', icon: '🗺️', title: 'Virtual memory & paging',
    tagline: 'Every program thinks it owns all the memory.',
    problem: "Two programs both use address 1000. They must not see each other’s data. Together they want 24 GB and the machine has 16 GB.",
    idea: [
      "Programs use **virtual addresses**. The hardware translates each one to a physical address through a **page table**, in blocks called **pages** (usually 4 KB). Each process has its own table, so address 1000 means something different in each. That gives isolation, and lets processes share pages on purpose, such as common libraries.",
      "Looking up the table for each access would be slow, so the CPU keeps recent translations in a small cache, the **TLB**. If a page is not in memory, a **page fault** occurs: the OS loads it from disk and resumes the program. Memory takes about 100 ns, while an SSD read takes about 100 µs, so a fault that goes to disk is roughly **a thousand times slower**.",
      "When memory is full, a page must be evicted. **LRU** removes the one unused for longest and suits most programs, because of **locality**: recently used things tend to be used again. If the programs actively need more pages than fit, the machine spends its time swapping. That is **thrashing**.",
    ],
    steps: [
      { t: 'Split the address', d: 'Page number plus offset in the page.' },
      { t: 'Check the TLB', d: 'Hit: done, almost free.' },
      { t: 'Walk the page table', d: 'Find the physical frame, fill the TLB.' },
      { t: 'Page fault', d: 'Not in memory: load it, evicting another if needed.' },
    ],
    tryIt: ['Run the default pattern with FIFO, LRU and OPT.', 'Choose the Bélády pattern with FIFO: go from 3 frames to 4 and get *more* faults.', 'Try LRU on that same pattern.', 'Use the loop pattern with 3 frames: LRU misses every time.'],
    terms: [{ t: 'Page / frame', d: 'A block of virtual / physical memory of the same size.' }, { t: 'TLB', d: 'A cache of recent address translations.' }, { t: 'Copy-on-write', d: 'Share pages until someone writes, then copy only that page.' }, { t: 'Working set', d: 'The pages a program is really using now.' }],
    use: ['It provides isolation, sharing and the illusion of more memory.', 'Sequential access is fast because it stays on the same page and cache line.', '`fork()` is quick thanks to copy-on-write.', 'Databases manage their own page cache (the buffer pool) with the same ideas.'],
    watch: ['Saying “page fault” always means disk. A minor fault just maps a page that is already in memory.', 'Letting a latency-sensitive server swap.', 'Confusing virtual size with memory really used (RSS).'],
    code: { title: 'See locality for yourself', lang: 'java', src: `int n = 8_000;
int[][] a = new int[n][n];
long sum = 0;

// Row by row: neighbours in memory, each cache line is fully used
for (int r = 0; r < n; r++)
  for (int c = 0; c < n; c++) sum += a[r][c];

// Column by column: every access jumps to another row, so to another
// cache line and usually another page. Same O(n^2), several times slower.
for (int c = 0; c < n; c++)
  for (int r = 0; r < n; r++) sum += a[r][c];` },
    real: 'Redis saves snapshots by calling `fork()`: copy-on-write lets the child write the old data to disk while the parent keeps serving. A write-heavy load during a snapshot can still use much more memory.',
    asked: [
      { q: 'What happens when a program reads an address?', a: 'The CPU checks the TLB. On a miss it walks the page table. If the page is present, it fills the TLB and reads through the CPU caches. If not, a page fault enters the kernel, which finds the page, loads it if necessary, updates the table and restarts the instruction. An invalid address becomes a segmentation fault.' },
      { q: 'How would you implement LRU?', a: 'A hash map to nodes of a doubly linked list gives O(1) get and update. An operating system cannot afford to update a list on each memory access, so it approximates LRU with a “recently used” bit that the hardware sets (the clock algorithm).' },
    ],
    quiz: { q: 'A program loops over 5 pages in order and only 4 frames exist. Which happens with LRU?', options: ['No faults after the first loop', 'One fault per loop', 'Every access faults', 'The program crashes'], answer: 2, why: 'LRU always evicts the page that will be needed next in this pattern. It is the classic worst case.' },
  },
  {
    id: 'stack-heap-gc', n: 6, cat: 'os', icon: '🧹', title: 'Stack, heap & garbage collection',
    tagline: 'Where your variables live and who cleans up.',
    problem: "A Java service runs well for two days, then response times jump to 3 seconds every minute, and finally it dies with “out of memory”. Nobody called `free` incorrectly. There is no `free` in Java.",
    idea: [
      "The **stack** holds function calls: local variables and return addresses. It is fast and cleans itself when the function returns, but it is small and per thread. The **heap** holds objects that outlive a call. It is large and shared, and someone must decide when each object is no longer needed.",
      "A **tracing garbage collector** starts from **roots** (stacks, globals), follows references and marks what it can reach. The rest is garbage. **Reference counting** instead tracks how many references each object has and frees it at zero. That is immediate, but two objects pointing at each other never reach zero.",
      "Most objects die young, so **generational** collectors clean a small “young” area often and cheaply, and the “old” area rarely. Parts of the work need a **stop-the-world pause**. Modern collectors do nearly everything while your code runs.",
      "A leak in a managed language means objects you no longer need but **can still reach**: a static map that only grows, listeners never removed, a cache without a limit.",
    ],
    steps: [
      { t: 'Allocate', d: 'New objects go to the young area.' },
      { t: 'Mark', d: 'Follow references from the roots.' },
      { t: 'Sweep or copy', d: 'Free the dead or move the living together.' },
      { t: 'Promote', d: 'Objects that survive several rounds become old.' },
    ],
    tryIt: ['Cut the root’s reference to “session” and run the tracing collector.', 'Reset, cut “cycle A” and use reference counting. What stays?', 'Run the tracing collector on the same cycle.', 'Keep “static cache” referenced: the garbage collector cannot help you.'],
    terms: [{ t: 'GC root', d: 'A starting point that is always alive.' }, { t: 'Stop-the-world', d: 'All program threads pause.' }, { t: 'Memory leak', d: 'Memory that is reachable but useless.' }, { t: 'Stack overflow', d: 'Too many nested calls, typically endless recursion.' }],
    use: ['Reachability decides, not usefulness.', 'Limit every cache and remove every listener.', 'Fewer short-lived objects means less GC work on hot paths.', 'Deep recursion can overflow the stack. Mention an iterative version.'],
    watch: ['“Java has no memory leaks.” It does.', 'Making the heap huge and being surprised by long pauses.', 'Relying on finalizers to close files or connections.'],
    code: { title: 'A classic leak and its fix', lang: 'java', src: `// Leak: reachable forever through a static field
static final Map<String, Session> SESSIONS = new HashMap<>();

// Fix: bounded size, oldest entry leaves first
static final int MAX = 10_000;
static final Map<String, Session> BOUNDED = Collections.synchronizedMap(
    new LinkedHashMap<>(16, 0.75f, true) {          // true = access order (LRU)
      @Override protected boolean removeEldestEntry(Map.Entry<String, Session> e) {
        return size() > MAX;
      }
    });

/* Investigate a live process:
   jcmd <pid> GC.heap_info
   jcmd <pid> GC.heap_dump /tmp/heap.hprof   -> open in Eclipse MAT, "dominator tree"
   Start with -Xlog:gc* to see the pauses */` },
    real: 'Discord moved a service from Go to Rust in 2020 after garbage collection caused latency spikes about every two minutes. CPython combines reference counting with a separate collector for cycles. Java’s ZGC aims for pauses below a millisecond.',
    asked: [
      { q: 'Memory grows slowly and never comes down. What do you do?', a: 'Check that memory after a full collection keeps rising, which separates a leak from normal use. Take two heap dumps some time apart, compare which class grew, and look at what holds the reference. Usual suspects are static collections, caches without a limit, thread-locals in pools and listeners.' },
      { q: 'Stack or heap for a local array in Java?', a: 'The array object is on the heap, and the reference to it is on the stack. The JIT compiler may avoid the allocation if it proves the object never escapes the method.' },
    ],
    quiz: { q: 'Objects A and B point to each other and nothing else points to them. Which is true?', options: ['Neither method can free them', 'Tracing frees them, plain reference counting does not', 'Reference counting frees them, tracing does not', 'Both free them at once'], answer: 1, why: 'They are unreachable from the roots, so tracing collects them. Each still has a count of 1, so reference counting alone leaks them.' },
  },
  {
    id: 'event-loop', n: 7, cat: 'os', icon: '🔁', title: 'Blocking I/O, async & the event loop',
    tagline: 'How one thread can serve ten thousand connections.',
    problem: "A chat server holds 10,000 open connections, and most are silent. With one thread each, that is 10,000 stacks and a scheduler working hard to run threads that have nothing to do.",
    idea: [
      "With **blocking I/O**, a thread calls `read()` and sleeps until data arrives. The code is simple, but it is one thread per connection. With **non-blocking I/O**, you ask the OS to watch many sockets (`epoll` on Linux, `kqueue` on macOS) and it tells you which are ready. One thread handles them all. That is the **event loop**.",
      "Node.js runs your JavaScript on one such loop. While a query is in flight, the loop serves others. When the answer arrives, its callback is queued. In JavaScript, **microtasks** (promise callbacks) all run before the next **macrotask** (timer, I/O event).",
      "The golden rule: **never block the loop**. A 2-second calculation freezes every user, not just one. Move heavy work to worker threads or another service. An event loop does not make CPU work faster. It makes *waiting* cheap.",
      "Goroutines and Java’s virtual threads combine both: you write simple blocking code, and the runtime parks the cheap thread and reuses the OS thread.",
    ],
    steps: [
      { t: 'Register interest', d: 'Tell the OS which sockets matter.' },
      { t: 'Wait once', d: 'A single call returns all that are ready.' },
      { t: 'Run callbacks', d: 'Short pieces of code, one after another.' },
      { t: 'Repeat', d: 'Around again, thousands of times per second.' },
    ],
    tryIt: ['Set 10,000 connections and compare memory between models.', 'Raise CPU work per request to 50 ms: the event loop’s advantage disappears.', 'Cut the I/O wait to 0 ms. Does async still help?', 'Set 100 connections: is the simple model good enough?'],
    terms: [{ t: 'epoll / kqueue', d: 'OS calls that report which of many sockets are ready.' }, { t: 'Microtask', d: 'Runs right after the current code, before timers and I/O.' }, { t: 'C10k', d: 'The famous challenge of serving 10,000 clients at once.' }],
    use: ['Async suits many connections with much waiting.', 'Threads suit CPU work and simple code.', '`await` in a loop runs calls one after another; `Promise.all` runs them together.', 'Set a limit on how many run together, or you overload the database.'],
    watch: ['Blocking the loop with big JSON, slow regular expressions or `readFileSync`.', 'Thinking async makes one request faster. It raises how many you can hold.', 'Unhandled promise rejections.'],
    code: { title: 'Order of execution, and a limited Promise.all', lang: 'js', src: `console.log('1 sync');
setTimeout(() => console.log('4 macrotask'), 0);
Promise.resolve().then(() => console.log('3 microtask'));
console.log('2 sync');
// prints 1, 2, 3, 4: microtasks always run before the next macrotask

// Run many calls together, but at most "limit" at a time
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;                 // safe: no await between read and add
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}` },
    real: 'Nginx, Redis and Node.js are built around event loops. Redis runs commands on a single thread, which is why each command is atomic and why `KEYS *` on a large database freezes everyone.',
    asked: [
      { q: 'Node is single-threaded. How does it handle 10,000 requests?', a: 'My JavaScript runs on one thread, but waiting is done by the OS with epoll, and some work such as file access and password hashing goes to a small thread pool. As long as each callback is short, one loop can manage thousands of open requests. To use all cores I would run one process per core.' },
      { q: 'What does this print: setTimeout 0, a promise, and a console.log?', a: 'Synchronous code first, then the promise callback because microtasks drain fully, then the timeout.' },
    ],
    quiz: { q: 'A Node server gets slow for all users when one of them uploads a large CSV. The likely cause?', options: ['Too few connections', 'The network card', 'Parsing the CSV blocks the event loop', 'Promises are slow'], answer: 2, why: 'CPU work on the loop stops every other callback. Stream it in pieces or move it to a worker thread.' },
  },
];
