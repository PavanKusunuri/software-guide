/* Interview Prep 13–17 · Operating systems & concurrency */
export const OS = [
  {
    id: 'process-thread', n: 13, cat: 'os', icon: '🏭', title: 'Processes vs threads',
    tagline: 'Separate houses, or flatmates sharing one kitchen?',
    asked: ['What is the difference between a process and a thread?', 'When would you use several processes instead of several threads?', 'What is a context switch, and why is it expensive?'],
    short: 'A **process** is a running program with its **own memory**. A **thread** is a line of execution *inside* a process, and all threads of a process **share its memory**. Threads are cheaper to create and can share data directly, but one bad thread can corrupt or crash all of them. Processes are heavier but isolated from each other.',
    idea: [
      "Think of a process as a house and threads as the people living in it. Flatmates share the kitchen: passing something over is instant, but they can also get in each other’s way, and a fire affects everyone. People in different houses are safe from each other, but sending something means going outside.",
      "What is shared matters. Threads in one process share the **heap**, global variables and open files. Each thread has its own **stack** (its local variables and function calls) and its own registers. That is why a local variable is safe and a shared counter is not.",
      "A **context switch** is the CPU pausing one thread and resuming another. The registers must be saved and restored, and that part is quick, around a microsecond or so. The bigger cost comes afterwards, because the CPU’s caches are full of the *other* thread’s data. Switching between processes costs more still, because the memory mapping changes too.",
      "How many threads should you run? It depends on the work. **CPU-bound** work (video encoding, compression) gains nothing from more threads than CPU cores. **I/O-bound** work (waiting for databases and APIs) spends most of its time doing nothing, so many threads per core make sense. A rule of thumb: threads ≈ cores × (1 + wait time / compute time).",
      "Real systems choose differently for good reasons. Chrome gives sites separate **processes**, so one crashing or malicious page cannot reach the others. PostgreSQL uses a process per connection, which is why connection pools matter. Most Java servers use **threads**. Node.js runs your JavaScript on **one** thread and uses several processes to fill many cores.",
    ],
    terms: [
      { t: 'Heap', d: 'Memory for objects that outlive a function. Shared by all threads.' },
      { t: 'Stack', d: 'Memory for local variables and calls. One per thread.' },
      { t: 'IPC', d: 'Inter-process communication: pipes, sockets, shared memory.' },
      { t: 'Coroutine / virtual thread', d: 'A very light thread scheduled by the language, not by the OS. Go and modern Java have them.' },
    ],
    example: {
      title: 'Sizing a thread pool on an 8-core server',
      table: {
        head: ['Work', 'Compute', 'Waiting', 'Good pool size'],
        rows: [
          ['Resize images', '50 ms', '0 ms', '8 × (1 + 0) = **8**'],
          ['Call an API, then format the reply', '5 ms', '45 ms', '8 × (1 + 9) = **80**'],
          ['Half and half', '20 ms', '20 ms', '8 × (1 + 1) = **16**'],
        ],
      },
      outro: 'Then check the limits downstream. 80 threads are no use if the database pool has 20 connections.',
    },
    tryIt: ['Choose 8 workers as threads, then crash one. How many survive?', 'Do the same with processes, and compare the memory.', 'Set the work to CPU-bound on 4 cores and go from 4 to 16 workers. What changes?', 'Now make it I/O-bound and do it again.'],
    code: { title: 'Two threads share memory, two processes do not (Python)', lang: 'python', src: `import threading, multiprocessing

data = []

def work():
    data.append("hello")

if __name__ == "__main__":
    t = threading.Thread(target=work)
    t.start(); t.join()
    print("after thread: ", data)     # ['hello']   same memory

    p = multiprocessing.Process(target=work)
    p.start(); p.join()
    print("after process:", data)     # ['hello']   the child changed its own copy` },
    strong: ['States the memory difference **first**; everything else follows from it.', 'Names what threads share (heap, files) and what they do not (stack, registers).', 'Gives a real example of each choice, such as Chrome or PostgreSQL.'],
    mistakes: ['“Threads are always faster.” Not for CPU-bound work beyond the number of cores.', 'Forgetting that one thread’s crash, such as a segmentation fault, takes the whole process with it.', 'Mixing up **concurrency** (dealing with many things) and **parallelism** (doing many things at the same instant).'],
    follow: [
      { q: 'What is Python’s GIL?', a: 'A lock that lets only one thread run Python bytecode at a time in the standard build. Threads still help with I/O, because the lock is released while waiting. For CPU work use `multiprocessing`, or libraries that release the lock. Newer versions also offer an optional build without it.' },
      { q: 'Concurrency vs parallelism?', a: 'One cook switching between three dishes is concurrent. Three cooks with one dish each is parallel. A single core can be concurrent but never parallel.' },
      { q: 'What is a zombie process?', a: 'A process that has finished but whose parent has not yet collected its exit status. It uses almost no memory but keeps an entry in the process table, and too many can exhaust it. The fix is for the parent to call `wait()`.' },
    ],
    quiz: { q: 'Which of these does each thread have for itself?', options: ['Global variables', 'The heap', 'The stack', 'Open files'], answer: 2, why: 'Every thread has its own stack and registers. Heap, globals and open files belong to the process and are shared.' },
  },
  {
    id: 'race-conditions', n: 14, cat: 'os', icon: '🏁', title: 'Race conditions & locks',
    tagline: 'The bug that vanishes the moment you try to look at it.',
    asked: ['What is a race condition? Give an example.', 'Mutex vs semaphore: what is the difference?', 'Is `count++` thread-safe?'],
    short: 'A race condition is when the result depends on **who gets there first**. `count++` looks like one step but is three: read, add, write. Two threads can read the same value, and one update is lost. Protect the **critical section** with a **mutex** (one thread at a time), or use an **atomic** operation. A **semaphore** is different: it lets up to *N* threads in.',
    idea: [
      "Two threads each run `count++` on a shared counter that holds 5. Thread 1 reads 5. Before it can write, thread 2 also reads 5. Both add one. Both write 6. Two increments, but the counter moved by one. The code looks right, and it *is* right most of the time, which is the real danger.",
      "Races hide. Add a log line and the timing changes, so the bug disappears. Tests on a laptop pass; a busy 32-core server fails once an hour. You cannot find them by trying harder, so you **prevent** them with a rule: shared data that somebody changes must be protected.",
      "A **mutex** (mutual exclusion) is a key to a room. Whoever holds the key may enter the **critical section**, and everyone else waits. Keep that section *small*: doing a network call while holding a lock turns your parallel program back into a queue.",
      "A **semaphore** is a counter of permits. A car park with 10 spaces lets 10 cars in, and the 11th waits. Use it to limit access: “at most 20 database calls at once”. A mutex also has an owner, so only the thread that locked it may unlock it. A semaphore has no owner, so one thread may release what another acquired.",
      "Better than locking well is **not needing a lock**. In order of preference: do not share (give each thread its own copy and combine at the end); share only things that never change (immutable data); use an **atomic** type such as `AtomicInteger`; and only then use a lock.",
      "“Check, then act” is the same bug in disguise: `if (!file.exists()) create()` or `if (balance >= 100) withdraw(100)`. Between the check and the action the world can change. The fix is always to make both **one atomic step**.",
    ],
    terms: [
      { t: 'Critical section', d: 'Code that must be run by one thread at a time.' },
      { t: 'Mutex', d: 'A lock with an owner. One holder.' },
      { t: 'Semaphore', d: 'N permits, no owner. Good for limiting.' },
      { t: 'Atomic', d: 'Happens completely or not at all; nobody can see the middle.' },
    ],
    example: {
      title: 'count = 5, two threads each run count++',
      table: {
        head: ['Time', 'Thread 1', 'Thread 2', 'count'],
        rows: [
          ['1', 'read → 5', '', '5'],
          ['2', '', 'read → 5', '5'],
          ['3', 'add → 6', '', '5'],
          ['4', 'write 6', '', '6'],
          ['5', '', 'add → 6', '6'],
          ['6', '', 'write 6', '**6, should be 7**'],
        ],
      },
      outro: 'The line to say: “Thread 2 was working with a **stale** copy.”',
    },
    tryIt: ['Step the threads yourself and make the counter end at 1 instead of 2.', 'Turn on the mutex and try to break it again.', 'Press “Run 1,000 times at random”. How often is the result wrong?'],
    code: { title: 'Broken, locked and atomic (Java)', lang: 'java', src: `import java.util.concurrent.atomic.AtomicInteger;

public class Counters {
  static int broken = 0;
  static int locked = 0;
  static final AtomicInteger atomic = new AtomicInteger();
  static final Object lock = new Object();

  public static void main(String[] args) throws InterruptedException {
    Runnable work = () -> {
      for (int i = 0; i < 100_000; i++) {
        broken++;                               // read, add, write: a race
        synchronized (lock) { locked++; }       // one thread at a time
        atomic.incrementAndGet();               // one hardware-level step
      }
    };
    Thread a = new Thread(work), b = new Thread(work);
    a.start(); b.start();
    a.join(); b.join();
    System.out.println("broken = " + broken);   // usually less than 200000
    System.out.println("locked = " + locked);   // 200000
    System.out.println("atomic = " + atomic);   // 200000
  }
}` },
    strong: ['Breaks `count++` into three steps without being asked.', 'Recognises **check-then-act** as the same problem.', 'Prefers avoiding shared state over adding locks.'],
    mistakes: ['Calling a mutex “a semaphore with one permit” and stopping there. Ownership is the difference.', 'Locking the write but not the read.', 'Thinking Java’s `volatile` makes `count++` safe. It makes changes *visible*, not atomic.'],
    follow: [
      { q: 'JavaScript has one thread. Can it have race conditions?', a: 'Yes, across `await`. Read a balance, `await` something, then write it back: another request may have run in between. No two lines run at the same instant, but the *steps* still interleave. Use an atomic database update.' },
      { q: 'What is a compare-and-swap?', a: 'A CPU instruction: “if this memory still holds X, set it to Y, otherwise tell me it changed”. Atomics use it in a retry loop. It is optimistic locking at the hardware level.' },
      { q: 'What is a read-write lock good for?', a: 'Many readers *or* one writer. It helps when reads are common and not tiny. For very short critical sections a plain mutex is often just as fast, because managing the read-write lock has its own cost.' },
    ],
    quiz: { q: 'You want at most 5 threads calling a slow API at once. What do you use?', options: ['A mutex', 'A semaphore with 5 permits', 'An atomic integer', 'A volatile boolean'], answer: 1, why: 'A semaphore exists to limit how many may enter at once. A mutex would allow only one.' },
  },
  {
    id: 'deadlock', n: 15, cat: 'os', icon: '🔐', title: 'Deadlocks',
    tagline: 'You hold what I need. I hold what you need. Nobody moves, ever.',
    asked: ['What is a deadlock? What conditions cause it?', 'How do you prevent deadlocks?', 'Your database reports “deadlock detected”. What do you do?'],
    short: 'A deadlock is a circle of threads each **waiting for a lock another one holds**. It needs four conditions at once: mutual exclusion, hold and wait, no preemption, and circular wait. Break any one and it cannot happen. In practice you break the circle: **always take locks in the same order**. In databases, also expect it and **retry** the transaction that was cancelled.',
    idea: [
      "Alice sends money to Bob while Bob sends money to Alice. Thread 1 locks Alice’s account and then wants Bob’s. Thread 2 has locked Bob’s and wants Alice’s. Each waits for the other. There is no error and no CPU use, just two requests that never finish.",
      "The four **Coffman conditions** must all be true. **Mutual exclusion**: only one thread can hold the lock. **Hold and wait**: a thread keeps its lock while asking for another. **No preemption**: nobody can take a lock away by force. **Circular wait**: the waiting forms a loop. Remember the consequence rather than the list: *break one and you are safe*.",
      "The best fix is **lock ordering**, which removes circular wait. Give every lock a position, such as the account id, and always lock the smaller id first. Now both transfers try Alice first. One gets her, the other waits *without holding anything*, and no circle can form.",
      "Other tools: **timeouts** (`tryLock` for one second, then release everything and try again after a random pause) break no-preemption. **One lock for everything** removes hold-and-wait, but also removes concurrency. Making transactions shorter does not prevent deadlocks, but makes them rarer.",
      "Databases take a different approach: they **detect**. They keep a graph of who waits for whom, and if they find a loop they cancel one transaction with an error. That is normal behaviour, not a broken database. Your job is to catch that error and retry, and to update rows in a consistent order so it stays rare.",
      "Two relatives to know. **Livelock**: both threads keep politely stepping aside and nobody gets through, like two people in a corridor; random delays fix it. **Starvation**: one thread never gets its turn because others keep winning.",
    ],
    terms: [
      { t: 'Circular wait', d: 'T1 waits for T2, and T2 waits for T1. Longer loops count too.' },
      { t: 'Lock ordering', d: 'A global rule for which lock to take first.' },
      { t: 'Victim', d: 'The transaction a database cancels to break the loop.' },
      { t: 'Livelock', d: 'Everyone is busy reacting, and nobody makes progress.' },
    ],
    example: {
      title: 'Four conditions, four ways out',
      table: {
        head: ['Condition', 'In plain words', 'How to break it'],
        rows: [
          ['Mutual exclusion', 'One holder at a time', 'Use immutable or lock-free data'],
          ['Hold and wait', 'Keep one, ask for another', 'Take all locks in one go, or none'],
          ['No preemption', 'Nobody can take it from you', '`tryLock` with a timeout, then back off'],
          ['Circular wait', 'The waiting makes a loop', '**Same order everywhere** (the usual choice)'],
        ],
      },
    },
    tryIt: ['Press “Step T1” then “Step T2” and repeat. You have a deadlock in four clicks.', 'Reset and run T1 to the end first. No deadlock. That is why tests miss it.', 'Turn on lock ordering and try as hard as you can to deadlock it.'],
    code: { title: 'Lock ordering and a database retry', lang: 'js', src: `// SQL: always lock rows in the same order, whoever is sending the money
async function transfer(db, from, to, amount) {
  await db.query(
    'SELECT id FROM accounts WHERE id = ANY($1) ORDER BY id FOR UPDATE', [[from, to]]);
  await db.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [amount, from]);
  await db.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amount, to]);
}

// Still be ready for it: 40P01 is PostgreSQL's "deadlock detected"
async function withRetry(runTransaction, attempts = 3) {
  for (let i = 1; ; i += 1) {
    try {
      return await runTransaction();
    } catch (err) {
      if (err.code !== '40P01' || i >= attempts) throw err;
      await new Promise((r) => setTimeout(r, Math.random() * 50 * 2 ** i));
    }
  }
}` },
    strong: ['Tells the two-accounts story, then names the four conditions.', 'Offers **lock ordering** as the first answer.', 'Knows that databases detect deadlocks and cancel one side.'],
    mistakes: ['Listing the four conditions but not knowing how to break even one.', '“Just use a timeout.” That recovers from a deadlock; it does not prevent it.', 'Calling every slow query a deadlock. Waiting for a lock is normal; a *cycle* is a deadlock.'],
    follow: [
      { q: 'How do you debug a deadlock in production?', a: 'In Java, take a thread dump (`jstack`): it prints “Found one Java-level deadlock” with both stack traces. In PostgreSQL, read the server log, which shows both queries; `pg_blocking_pids()` shows who is blocking whom right now. In MySQL use `SHOW ENGINE INNODB STATUS`.' },
      { q: 'Can you deadlock with only one lock?', a: 'Yes, if the lock is not *reentrant* and the same thread tries to take it again. Java’s `synchronized` is reentrant, so it is safe there; Go’s `sync.Mutex` is not.' },
      { q: 'Can you have a deadlock without locks at all?', a: 'Yes, with any limited resource. Every thread in a pool submits a task to the *same pool* and waits for it: no free thread is left to run those tasks. The same can happen with a database connection pool.' },
    ],
    quiz: { q: 'Every thread in the program always locks accounts in order of account id. Which condition can no longer hold?', options: ['Mutual exclusion', 'Hold and wait', 'No preemption', 'Circular wait'], answer: 3, why: 'In a loop, somebody must be waiting for a smaller id while holding a larger one. The rule forbids exactly that.' },
  },
  {
    id: 'memory-gc', n: 16, cat: 'os', icon: '🧠', title: 'Memory: stack, heap & garbage collection',
    tagline: 'Where your variables live, and who cleans up after them.',
    asked: ['What is the difference between the stack and the heap?', 'How does garbage collection work?', 'How can you have a memory leak in a garbage-collected language?'],
    short: 'The **stack** holds function calls and local variables: small, very fast, and cleaned up automatically when a function returns. The **heap** holds objects that must live longer. A **garbage collector** starts from the **roots** (globals, local variables), follows every reference, and frees whatever it cannot reach. A leak in such a language means something is *still reachable* although you no longer need it.',
    idea: [
      "Calling a function pushes a **frame** on the stack with its local variables. Returning pops it. That is just moving a pointer, so it costs next to nothing. But it also means the data dies with the function. Recursion without an end keeps pushing frames until the space runs out: **stack overflow**.",
      "Anything that must outlive the call, or whose size is not known in advance, goes on the **heap**. In `const user = { name: 'Asha' }` the object lives on the heap, and the variable holds a **reference** to it. Copying the variable copies the reference, not the object. That explains half of all “why did my other variable change?” questions.",
      "Somebody has to free heap memory. In C you do it by hand, and get it wrong in two ways: forget (leak) or free too early and keep using it (a security hole). **Rust** checks ownership when compiling. Java, Go, JavaScript and Python have a **garbage collector**.",
      "The main idea is **mark and sweep**. *Mark*: start at the roots and follow every reference, ticking off what you can reach. *Sweep*: free everything without a tick. The simpler alternative, **reference counting**, frees an object when nobody points at it, but two objects pointing at *each other* never reach zero. Python counts references **and** runs a cycle detector for that reason.",
      "Most objects die young: think of all the temporary objects made for one request. **Generational** collectors use this by checking a small “young” area often and cheaply, and the “old” area rarely. The cost you feel is a **pause** while the collector works. Modern collectors such as ZGC and Go’s keep pauses at a millisecond or below by doing most of their work while your program runs.",
      "**Virtual memory** often comes next. Each process believes it has the whole memory to itself. The hardware translates its addresses to real memory in **pages**, usually 4 KB. A page that is not in memory causes a **page fault** and is loaded. If memory is so full that the machine is mostly swapping pages to disk, it is **thrashing**, and everything crawls.",
    ],
    terms: [
      { t: 'Root', d: 'A starting point that is always alive: globals, active local variables.' },
      { t: 'Reachable', d: 'There is a path of references from a root to the object.' },
      { t: 'Generational GC', d: 'Collect new objects often, old ones rarely.' },
      { t: 'Page fault', d: 'The page needed is not in physical memory and must be loaded.' },
    ],
    example: {
      title: 'Four ways to leak memory in JavaScript, and the fix',
      table: {
        head: ['Leak', 'Why it stays reachable', 'Fix'],
        rows: [
          ['A `Map` used as a cache that only grows', 'The map is global', 'Set a size limit (LRU) or an expiry'],
          ['Event listener never removed', 'The emitter keeps your callback', '`removeEventListener` on clean-up'],
          ['`setInterval` never cleared', 'The timer keeps the closure alive', '`clearInterval`'],
          ['Per-request data pushed to a global array', 'The array is a root', 'Keep request data in the request'],
        ],
      },
      outro: 'How to spot it: memory after each collection keeps climbing. Take two heap snapshots a few minutes apart and compare what grew.',
    },
    tryIt: ['Cut the link from `root` to A and run mark and sweep. What is freed?', 'Look at the pair D ⇄ E. Nobody can reach them, but reference counting keeps them. Why?', 'Turn on the forgotten cache. Now nothing it points to can ever be freed.'],
    code: { title: 'A leak and its fix (Node.js)', lang: 'js', src: `// LEAK: every user ever seen stays in memory for the life of the server
const cache = new Map();
async function getProfileLeaky(id, loadFromDb) {
  if (!cache.has(id)) cache.set(id, await loadFromDb(id));
  return cache.get(id);
}

// FIXED: bounded. A Map remembers insertion order, so the first key is the oldest use.
const MAX = 10_000;
const bounded = new Map();
async function getProfile(id, loadFromDb) {
  if (bounded.has(id)) {
    const hit = bounded.get(id);
    bounded.delete(id); bounded.set(id, hit);          // mark as recently used
    return hit;
  }
  const profile = await loadFromDb(id);
  bounded.set(id, profile);
  if (bounded.size > MAX) bounded.delete(bounded.keys().next().value);
  return profile;
}` },
    strong: ['Says the word **reachable**. It is the heart of garbage collection.', 'Explains why plain reference counting fails on cycles.', 'Gives a leak from real experience and how it was found.'],
    mistakes: ['“Garbage collection means no memory leaks.”', '“Primitives go on the stack, objects on the heap.” Roughly right, but a primitive inside an object or closure is on the heap too, and compilers optimise freely.', 'Calling the GC by hand to “fix” memory growth.'],
    follow: [
      { q: 'Your service’s memory climbs until it is killed every six hours. What do you do?', a: 'Confirm it is a leak: does memory *after* each collection keep rising? Take two heap snapshots, compare which type grows, and follow the retaining path back to a root. Usual suspects: an unbounded cache, listeners, timers. Restarting on a schedule buys time but is not a fix.' },
      { q: 'What is a weak reference?', a: 'A reference that does not keep the object alive. `WeakMap` in JavaScript is ideal for attaching extra data to an object: when the object goes, so does the entry.' },
      { q: 'Why does a GC pause matter for a web service?', a: 'Requests that arrive during a pause wait, so your slowest 1% gets worse while the average looks fine. Long pauses can even fail a health check and get a healthy server removed. Create less garbage, choose a low-pause collector, and watch p99.' },
    ],
    quiz: { q: 'Objects X and Y point at each other. Nothing else points at either. What does a mark-and-sweep collector do?', options: ['Keeps both: each has a reference', 'Frees both: neither is reachable from a root', 'Frees only X', 'Throws an error'], answer: 1, why: 'It only matters whether a **root** can reach them. None can, so both are freed. Pure reference counting would leak them.' },
  },
  {
    id: 'event-loop', n: 17, cat: 'os', icon: '🔄', title: 'The event loop',
    tagline: 'How one thread serves thousands of users, and what makes it freeze.',
    asked: ['What does this code print, and in what order?', 'If JavaScript is single-threaded, how does it handle many requests?', 'What is the difference between a microtask and a macrotask?'],
    short: 'JavaScript runs on one thread with a **call stack**. Slow work such as network and timers is handed to the system, and its callback waits in a queue. The event loop repeats: run the current code until the stack is empty, run **all microtasks** (promises), then take **one macrotask** (a timer or an I/O callback). Never block the thread, because everybody waits.',
    idea: [
      "Imagine a waiter working alone. They take your order, hand it to the kitchen, and go to the next table instead of standing there waiting. When a dish is ready, the kitchen rings a bell. One waiter can serve fifty tables this way, *because most of the time is spent waiting for the kitchen*.",
      "In JavaScript, the waiter is the one thread and the kitchen is the browser or the operating system. `fetch`, timers and file reads are handed over. When they finish, their callback joins a **queue**. The **event loop** takes callbacks from the queue when the call stack is empty.",
      "There are two kinds of queue, and that is what the “what does this print?” question tests. **Microtasks**: promise callbacks (`.then`, and code after `await`) and `queueMicrotask`. **Macrotasks**: `setTimeout`, clicks, I/O. After each macrotask, *all* microtasks run, including new ones added along the way, before the next macrotask starts.",
      "So `setTimeout(fn, 0)` does not mean “now”. It means “after the current code *and* after every pending promise”. And `await` does not block the thread: it pauses only *this* function, and the rest of it is queued as a microtask.",
      "The danger is **blocking**. A 2-second loop, or a `JSON.parse` of 200 MB, stops everything: no clicks, no other requests, no health checks. Cut the work into pieces, or move it to a worker thread. This is also why Node.js is great for I/O-heavy services and weak for heavy computation on its main thread.",
    ],
    terms: [
      { t: 'Call stack', d: 'The functions running right now.' },
      { t: 'Microtask', d: 'Promise callbacks. The queue is emptied completely before moving on.' },
      { t: 'Macrotask', d: 'Timers, events, I/O. One at a time.' },
      { t: 'Blocking', d: 'Keeping the thread busy so that nothing else can run.' },
    ],
    example: {
      title: 'The classic: what does it print?',
      intro: "`console.log('A'); setTimeout(() => console.log('B'), 0); Promise.resolve().then(() => console.log('C')); console.log('D');`",
      table: {
        head: ['Step', 'What happens', 'Printed so far'],
        rows: [
          ['1', 'Synchronous code runs first: log A', 'A'],
          ['2', '`setTimeout` puts B in the macrotask queue', 'A'],
          ['3', '`.then` puts C in the microtask queue', 'A'],
          ['4', 'Synchronous code continues: log D', 'A D'],
          ['5', 'The stack is empty: run **all** microtasks', 'A D C'],
          ['6', 'Then one macrotask', '**A D C B**'],
        ],
      },
    },
    tryIt: ['Write down the order for each snippet **before** you press Step.', 'Try “Promise inside a timer”: why does it run before the second timer?', 'Try the async/await snippet. Where exactly does the function pause?'],
    code: { title: 'Do not block the loop', lang: 'js', src: `// BAD: nobody else is served until this finishes
function sumBlocking(items) {
  let total = 0;
  for (const x of items) total += x;
  return total;
}

// BETTER: work in slices and let other callbacks run in between
async function sumInSlices(items, slice = 50_000) {
  let total = 0;
  for (let i = 0; i < items.length; i += slice) {
    for (const x of items.slice(i, i + slice)) total += x;
    await new Promise((r) => setTimeout(r));   // a macrotask: the loop can breathe
  }
  return total;
}

// A plain "await Promise.resolve()" here would NOT help:
// microtasks run before timers and I/O, so the loop would still be stuck.

// Run independent waits together, not one after the other
const loadPage = async (api) => {
  const [user, orders] = await Promise.all([api.user(), api.orders()]);
  return { user, orders };
};` },
    strong: ['Solves the output question by naming the queues, not by guessing.', 'Says that `await` pauses the function, not the thread.', 'Brings up **blocking** and how to avoid it.'],
    mistakes: ['“`setTimeout(fn, 0)` runs immediately.”', '“Node.js is single-threaded”, full stop. Your JavaScript is, but file access, DNS lookups and some crypto use a small thread pool underneath.', 'Using `await` in a loop when the calls could run together.'],
    follow: [
      { q: 'Can microtasks freeze the page?', a: 'Yes. The microtask queue is emptied completely, so a promise that keeps scheduling another promise never lets timers, clicks or rendering happen.' },
      { q: 'What is the difference between `Promise.all` and `Promise.allSettled`?', a: '`all` fails as soon as one promise fails. `allSettled` waits for every one and tells you how each ended. Use `all` when you need everything, and `allSettled` when partial results are useful.' },
      { q: 'How does Node.js use all 16 cores?', a: 'Run several processes, one per core: the `cluster` module, a process manager, or simply more containers. Use `worker_threads` for heavy computation inside one process.' },
    ],
    quiz: { q: 'What prints? `setTimeout(() => log(1), 0); Promise.resolve().then(() => log(2)); log(3);`', options: ['1 2 3', '3 1 2', '3 2 1', '2 3 1'], answer: 2, why: 'Synchronous code first (3), then all microtasks (2), then the timer (1).' },
  },
];
