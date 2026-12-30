/* Core CS, second batch: concurrency, with Java examples. Every Java example is a complete program:
   `node scripts/verify-java-lessons.mjs` compiles it, runs it and compares what it prints with its "// Output:" lines. */
const L = (o) => ({ cat: 'conc', level: 'Mid to senior', minutes: 16, terms: [], mistakes: [], related: [], ...o });
const java = (title, src) => ({ title, code: { title: 'Java 21, complete program', lang: 'java', src: src.trim() } });

export const CS_CONC2 = [
  L({
    id: 'sync-primitives', icon: '🧰', title: 'Mutex, semaphore, monitor, latch: the toolbox', tagline: 'One sentence and one use for each, so you always pick the right tool.',
    intro: "Every tool answers one of two questions: **who may enter now?** (mutex, semaphore, read-write lock) or **when may I continue?** (condition, latch, barrier). Say which question you have, and the tool follows.",
    points: [
      { t: 'Mutex: one at a time', d: "Has an **owner**: only the thread that locked it may unlock it. Use it to protect data that several threads change." },
      { t: 'Semaphore: at most N at a time', d: "A counter of permits with **no owner**: any thread may release. Use it to limit how many threads use something, such as 10 calls to a partner API." },
      { t: 'Monitor: a mutex plus waiting', d: "A lock together with a way to sleep until a condition becomes true. Every Java object is one: `synchronized`, `wait()`, `notifyAll()`." },
      { t: 'Read-write lock', d: "Many readers **or** one writer. It pays off only when reads are frequent *and* long; for tiny reads a plain lock is often faster." },
      { t: 'Latch and barrier', d: "A **latch** opens once: wait until 3 services have started. A **barrier** is reusable: all threads meet, then go on to the next round together." },
      { t: 'Spinlock', d: "Waits in a loop instead of sleeping. Good only for waits shorter than a context switch, mostly inside kernels." },
    ],
    table: { title: 'Pick by the sentence you would say', head: ['You say…', 'Use', 'In Java'], rows: [
      ['“Only one thread may change this”', 'Mutex', '`synchronized`, `ReentrantLock`'], ['“No more than 10 at once”', 'Semaphore', '`Semaphore(10)`'], ['“Sleep until the queue is not empty”', 'Condition variable', '`Condition`, `wait`/`notifyAll`'], ['“Start when all three are ready”', 'Latch', '`CountDownLatch(3)`'], ['“Everyone finishes step 1 before step 2”', 'Barrier', '`CyclicBarrier`, `Phaser`'], ['“Mostly reads, rare writes”', 'Read-write lock or an immutable snapshot', '`ReentrantReadWriteLock`'], ['“Just count”', 'Atomic', '`AtomicLong`, `LongAdder`'],
    ] },
    example: java('A semaphore limits concurrency; a latch waits for everyone', String.raw`
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class LimitDemo {
  public static void main(String[] args) throws Exception {
    Semaphore permits = new Semaphore(3);          // at most 3 calls at once
    CountDownLatch done = new CountDownLatch(20);  // wait for all 20 tasks
    AtomicInteger now = new AtomicInteger(), peak = new AtomicInteger();

    try (ExecutorService pool = Executors.newFixedThreadPool(20)) {
      for (int i = 0; i < 20; i++) pool.submit(() -> {
        try {
          permits.acquire();
          try {
            peak.accumulateAndGet(now.incrementAndGet(), Math::max);
            Thread.sleep(20);                      // the partner API call
          } finally {
            now.decrementAndGet();
            permits.release();                     // always in finally
          }
        } catch (InterruptedException e) {
          Thread.currentThread().interrupt();
        } finally {
          done.countDown();
        }
      });
      done.await();
    }
    System.out.println("20 threads, most at once: " + peak.get());
  }
}
// Output: 20 threads, most at once: 3
`),
    terms: [
      ['Condition variable', "A waiting room attached to a lock.", "Waiting releases the lock and sleeps in one step; being woken takes the lock again. Always check the condition in a loop, because another thread may have changed it before you got the lock."],
      ['Reentrant', "The same thread may take a lock it already holds.", "The lock counts how often, and is free only after the same number of unlocks. Without this, a synchronized method that calls another synchronized method would block itself."],
      ['Spurious wake-up', "A waiting thread wakes although nobody signalled it.", "The Java and POSIX specifications allow it. It is one of two reasons to write `while (!ready) wait();` and never `if`. The other is that someone else took the item first."],
      ['Binary semaphore', "A semaphore with one permit.", "It looks like a mutex but has no owner: thread B can release what thread A acquired, and it is not reentrant. That makes it a signalling tool, not a safe replacement for a lock."],
    ],
    mistakes: ["Forgetting to release in a `finally` block", "Using a semaphore of 1 as a mutex and having the wrong thread release it", "Adding a read-write lock around a map lookup that takes nanoseconds"],
    followups: [
      { q: 'What is the difference between a mutex and a binary semaphore?', hint: "Ownership. Only the thread that locked a mutex may unlock it. Any thread can release a semaphore.", more: "Because a mutex knows its owner, it can be reentrant and can support priority inheritance, and it can report wrong use. A semaphore is for signalling and counting: one thread can wait for a permit that a completely different thread provides." },
      { q: 'When does a read-write lock make things slower?', hint: "When the protected work is tiny. Readers still update a shared counter, so they fight over the same cache line.", more: "Writers may also starve if readers keep arriving, or readers may wait behind a queued writer. For read-mostly data I prefer an immutable object behind a `volatile` reference: readers take no lock at all, and the writer replaces the whole snapshot." },
      { q: 'What is priority inversion?', hint: "A low-priority thread holds a lock that a high-priority thread needs, while medium-priority threads keep the low one from running.", more: "So the important thread waits for unimportant ones. It famously caused repeated resets on the Mars Pathfinder lander in 1997. The cure is priority inheritance: the lock holder temporarily gets the priority of the most important waiter." },
    ],
    quiz: { q: 'A service may make at most 10 calls to a partner at the same time, from 200 request threads. Which tool fits?', options: ['A mutex around the call', 'A semaphore with 10 permits', 'A latch with a count of 10', 'A barrier for 10 threads'], answer: 1, why: "A semaphore counts permits: ten threads may enter and the eleventh waits until one is released.", notes: ["That allows one call at a time, ten times too strict.", '', "A latch opens once and never closes again, so it cannot limit ongoing traffic.", "A barrier makes threads wait for each other; it does not limit them."] },
    related: [['cs', 'race-conditions', 'Race conditions'], ['lld', 'concurrency-limiter', 'Build a concurrency limiter']],
  }),
  L({
    id: 'java-locks', icon: '🔏', title: 'Java threads: synchronized, wait/notify and ReentrantLock', tagline: 'Thread states, the two kinds of lock, and how to stop a thread properly.',
    intro: "`synchronized` is the default: short, and it always unlocks. Move to `ReentrantLock` only when you need something it cannot do: **a timeout, an interruptible wait, fairness, or several conditions**.",
    points: [
      { t: 'Thread states', d: "NEW, RUNNABLE, **BLOCKED** (waiting for a `synchronized` lock), **WAITING** (for a signal, no time limit), TIMED_WAITING (sleep or a wait with a limit), TERMINATED." },
      { t: 'What synchronized locks', d: "An **object**, not code. An instance method locks `this`, a static method locks the class, a block locks what you name. Two methods protect the same data only if they lock the **same object**." },
      { t: 'wait and notify', d: "`wait()` releases the lock and sleeps; `notifyAll()` wakes all waiters, which then compete for the lock. Call both while holding that lock, and wait in a `while` loop." },
      { t: 'sleep vs wait', d: "`sleep` keeps every lock it holds. `wait` releases the lock of the object it waits on. Sleeping while holding a lock stops everyone else." },
      { t: 'Stopping a thread', d: "You cannot safely kill one. Call `interrupt()`: blocked calls throw `InterruptedException` and loops check `isInterrupted()`. If you catch it and cannot rethrow, restore the flag." },
    ],
    table: { title: 'synchronized or ReentrantLock?', head: ['', '`synchronized`', '`ReentrantLock`'], rows: [
      ['Unlocks by itself, even on an exception', 'Yes', 'No: you need `finally`'], ['Give up after a time', 'No', '`tryLock(50, MILLISECONDS)`'], ['Can be interrupted while waiting', 'No', '`lockInterruptibly()`'], ['Fair order', 'No', 'Optional, slower'], ['Several waiting rooms', 'One per object', 'Many `Condition`s'], ['With virtual threads on Java 21–23', 'Can pin the carrier thread while blocking', 'Does not pin'],
    ] },
    example: java('Transfer without deadlock, giving up when busy', String.raw`
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

class Account {
  final long id;
  private final ReentrantLock lock = new ReentrantLock();
  private long cents;
  Account(long id, long cents) { this.id = id; this.cents = cents; }
  long cents() { lock.lock(); try { return cents; } finally { lock.unlock(); } }

  static boolean transfer(Account from, Account to, long amount) throws InterruptedException {
    if (from == to || amount <= 0) throw new IllegalArgumentException();
    Account a = from.id < to.id ? from : to, b = a == from ? to : from;  // one global order
    if (!a.lock.tryLock(1, TimeUnit.SECONDS)) return false;
    try {
      if (!b.lock.tryLock(1, TimeUnit.SECONDS)) return false;
      try {
        if (from.cents < amount) return false;
        from.cents -= amount;
        to.cents += amount;
        return true;
      } finally { b.lock.unlock(); }
    } finally { a.lock.unlock(); }
  }
}

class TransferDemo {
  public static void main(String[] args) throws Exception {
    Account x = new Account(1, 100_000), y = new Account(2, 100_000);
    Runnable there = () -> move(x, y), back = () -> move(y, x);
    Thread t1 = new Thread(there), t2 = new Thread(back);
    t1.start(); t2.start(); t1.join(); t2.join();
    System.out.println("total: " + (x.cents() + y.cents()));
  }
  static void move(Account from, Account to) {
    try { for (int i = 0; i < 50_000; i++) Account.transfer(from, to, 1); }
    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
  }
}
// Output: total: 200000
`),
    terms: [
      ['Intrinsic lock', "The lock built into every Java object, used by synchronized.", "It is also called the object’s monitor. Because any code that can reach the object can lock it, prefer a private final lock object over locking `this`."],
      ['Lost notification', "notify() was called before the other thread began to wait.", "Signals are not stored, so the waiter sleeps for ever. The cure is a condition variable plus a real state flag, checked in a loop while holding the lock."],
      ['Fair lock', "Gives the lock to the thread that has waited longest.", "It prevents starvation but lowers throughput noticeably, because the next thread must be woken each time instead of a running thread taking the free lock."],
      ['Daemon thread', "A thread that does not keep the JVM running.", "When only daemon threads are left, the JVM exits and stops them in the middle of their work. Use them for housekeeping and never for writing data."],
    ],
    mistakes: ["Locking a `String`, a boxed `Integer` or another object that unrelated code may share", "`catch (InterruptedException e) {}`, which hides the request to stop", "One method synchronized and another that touches the same field without a lock"],
    followups: [
      { q: 'Why must wait() be called inside a loop?', hint: "When the thread wakes, the condition may be false again: another thread took the item first, or the wake-up was spurious.", more: "`notifyAll` wakes everybody, but only one gets the lock first. The rest must check again before continuing. With an `if`, a consumer would try to take from an empty queue. The loop costs nothing and makes both situations safe." },
      { q: 'notify() or notifyAll()?', hint: "Use notifyAll unless every waiter waits for the same thing and one signal can satisfy only one of them.", more: "With producers and consumers waiting on the same object, `notify` may wake another producer when a consumer was needed, and the program stops. Two `Condition` objects, notFull and notEmpty, solve it properly, because you signal exactly the group that can continue." },
      { q: 'Two threads call two different synchronized methods on the same object. Can they run together?', hint: "No. Both methods lock the same object, `this`, so one waits. On two different objects they can.", more: "A static synchronized method locks the class object instead, so it can run at the same time as an instance method. That is a common hidden bug: a static counter changed by both kinds of method is not protected, because they use different locks." },
    ],
    quiz: { q: 'A thread holds a lock and calls `Thread.sleep(5000)`. What happens to the other threads that need the lock?', options: ['They continue, because sleep releases the lock', 'They wait, because sleep keeps the lock', 'They get an InterruptedException', 'They get the lock after one time slice'], answer: 1, why: "Sleep only stops the thread; it keeps every lock. `wait()` is the one that releases the lock.", notes: ["That describes `wait()`, not `sleep()`.", '', "Only an explicit interrupt causes that exception.", "The scheduler shares CPU time, not locks."] },
    related: [['cs', 'deadlock', 'Deadlock'], ['cs', 'debugging-concurrency', 'Debugging concurrency']],
  }),
  L({
    id: 'java-memory-model', icon: '👁️', title: 'volatile, happens-before and safe publication', tagline: 'Why a thread can miss a change, and the four rules that prevent it.',
    intro: "Without synchronisation, one thread is **not guaranteed ever to see** another’s write, and may see writes in a different order. The Java Memory Model lists what creates a **happens-before** link, which is the guarantee you need.",
    points: [
      { t: 'Three separate problems', d: "**Atomicity**: is it one step? **Visibility**: do others see it? **Ordering**: do they see things in the order you wrote them? A lock gives all three. `volatile` gives the last two only." },
      { t: 'What volatile does', d: "Every read sees the latest write, and everything written **before** the volatile write is visible after the read. It does not make `count++` safe, since that is still read, add, write." },
      { t: 'What creates happens-before', d: "Unlock → later lock of the same lock. Volatile write → later read of it. `start()` → everything in the new thread. Everything in a thread → after `join()` on it returns." },
      { t: 'Safe publication', d: "Sharing a reference is not enough: another thread could see the object half built. Publish it through a `final` field, a `volatile`, a lock, a concurrent collection or a static initialiser." },
      { t: 'Immutable objects', d: "If all fields are `final` and `this` does not escape the constructor, any thread may read the object without a lock. This is the simplest thread safety there is." },
    ],
    table: { title: 'Which tool gives you what?', head: ['', 'Atomic', 'Visible', 'Ordered', 'Good for'], rows: [
      ['Plain field', 'Single read or write (not always for `long`/`double`)', 'No', 'No', 'One thread'], ['`volatile`', 'Single read or write', 'Yes', 'Yes', 'Stop flags, publishing a snapshot'], ['`AtomicInteger`', 'Read-modify-write', 'Yes', 'Yes', 'Counters'], ['Lock', 'The whole block', 'Yes', 'Yes', 'Rules that cover several fields'], ['`final` field', 'Not needed', 'After construction', 'Yes', 'Immutable objects'],
    ] },
    example: java('Two correct singletons and a stop flag', String.raw`
class Config {
  private static volatile Config instance;       // volatile is required here
  static Config get() {
    Config c = instance;                         // one volatile read when it already exists
    if (c == null) {
      synchronized (Config.class) {
        c = instance;
        if (c == null) instance = c = new Config();
      }
    }
    return c;
  }
}

class Settings {                                 // simpler: the class loader does the locking
  private Settings() {}
  private static class Holder { static final Settings INSTANCE = new Settings(); }
  static Settings get() { return Holder.INSTANCE; }
}

class VisibilityDemo {
  static volatile boolean running = true;        // without volatile this loop may never end
  public static void main(String[] args) throws Exception {
    Thread worker = new Thread(() -> { while (running) Thread.onSpinWait(); });
    worker.start();
    Thread.sleep(50);
    running = false;
    worker.join(2000);
    System.out.println("stopped: " + !worker.isAlive());
    System.out.println("one instance: " + (Config.get() == Config.get() && Settings.get() == Settings.get()));
  }
}
// Output: stopped: true
// Output: one instance: true
`),
    terms: [
      ['Happens-before', "A guarantee that one action’s effects are visible to another.", "It is not about time. Without such a link, even a write that happened seconds ago may be invisible. The links chain: if A comes before B and B before C, then A comes before C."],
      ['Reordering', "The compiler and CPU may run independent operations in another order.", "One thread alone never notices, but a second thread can. A flag may become visible before the data it announces, unless the flag is volatile."],
      ['Escaping reference', "Letting other threads see an object before its constructor ends.", "Registering `this` as a listener or starting a thread inside a constructor does it. The other thread may then read fields that still have default values, even final ones."],
      ['Double-checked locking', "Check, lock, check again, then create.", "Without volatile it is broken: another thread may see a non-null reference to an object whose fields are not written yet. The holder class does the same with less to get wrong."],
    ],
    mistakes: ["Thinking `volatile` makes `count++` safe", "“It works on my machine”: x86 hides reorderings that ARM servers show", "Fixing a visibility bug with `sleep` or a print statement, which only changes the timing"],
    followups: [
      { q: 'When is volatile enough, and when do you need a lock?', hint: "Volatile is enough when one thread writes, or when the new value does not depend on the old. Otherwise use an atomic or a lock.", more: "A stop flag and a reference to an immutable configuration are perfect for volatile. A counter needs an atomic. A rule that covers two fields, such as lower ≤ upper, needs a lock, because readers must see both values from the same moment." },
      { q: 'Why does double-checked locking need volatile?', hint: "Creating an object is several steps: allocate, run the constructor, store the reference. The store may become visible before the constructor’s writes.", more: "Then a second thread sees a non-null reference, skips the lock and uses a half-built object. The volatile write forbids that order. I would normally suggest the holder class or an enum instead, as neither needs this explanation in a code review." },
    ],
    quiz: { q: 'Two threads each run `count++` 100,000 times on a `volatile int`. What is the final value?', options: ['Always 200,000, because volatile makes it atomic', 'Usually less than 200,000, because updates are lost', 'Always 100,000, because the threads share one value', 'It throws a concurrent modification error'], answer: 1, why: "`count++` is a read, an add and a write. Volatile makes each step visible but does not join them, so two threads can write the same result.", notes: ["Visibility is not atomicity. Use `AtomicInteger`.", '', "Many updates do survive, just not all of them.", "That exception comes from collections, not from integers."] },
    related: [['cs', 'locks-memory-model', 'Locks, atomics and memory visibility'], ['patterns', 'singleton', 'Singleton pattern']],
  }),
  L({
    id: 'atomics-cas', icon: '⚛️', title: 'Atomics, compare-and-swap and the ABA problem', tagline: 'Thread safety without a lock, and when it stops being a good idea.',
    intro: "**Compare-and-swap** (CAS) is one CPU instruction: “set it to B, but only if it is still A”. If someone changed it, you read again and retry. Atomic classes and lock-free queues are built on it, and optimistic locking in databases is the same idea.",
    points: [
      { t: 'The CAS loop', d: "Read the value, compute a new one, try to swap. On failure, repeat. Nobody ever sleeps, and at least one thread always makes progress." },
      { t: 'Where it wins', d: "Short updates of **one** value with little competition. No context switches, no deadlock." },
      { t: 'Where it loses', d: "With many threads on one value, most attempts fail and are repeated. `LongAdder` spreads a counter over several cells and adds them up when read, so it is better for busy counters." },
      { t: 'The ABA problem', d: "You read A. Others change it to B and back to A. Your CAS succeeds although the world has changed. It matters when A is a node in a lock-free stack that has been reused." },
      { t: 'The fix for ABA', d: "Add a version that only grows and compare both: `AtomicStampedReference`. A `version` column in SQL does exactly the same." },
    ],
    example: java('A CAS loop, and ABA caught by a stamp', String.raw`
import java.util.concurrent.atomic.*;

class CasDemo {
  /** Take up to n seats; never go below zero. One atomic value, no lock. */
  static int take(AtomicInteger free, int n) {
    while (true) {
      int now = free.get();
      int got = Math.min(n, now);
      if (got == 0) return 0;
      if (free.compareAndSet(now, now - got)) return got;   // failed? someone was faster: retry
    }
  }

  public static void main(String[] args) throws Exception {
    AtomicInteger free = new AtomicInteger(1000), sold = new AtomicInteger();
    Thread[] ts = new Thread[8];
    for (int i = 0; i < ts.length; i++) {
      ts[i] = new Thread(() -> { int g; while ((g = take(free, 3)) > 0) sold.addAndGet(g); });
      ts[i].start();
    }
    for (Thread t : ts) t.join();
    System.out.println("sold " + sold + ", left " + free);

    String a = "A", b = "B";
    AtomicStampedReference<String> ref = new AtomicStampedReference<>(a, 0);
    int seen = ref.getStamp();                      // we read A at version 0
    ref.compareAndSet(a, b, 0, 1);                  // others: A -> B
    ref.compareAndSet(b, a, 1, 2);                  // others: B -> A
    System.out.println("swap with old stamp: " + ref.compareAndSet(a, "C", seen, seen + 1));
  }
}
// Output: sold 1000, left 0
// Output: swap with old stamp: false
`),
    terms: [
      ['Lock-free', "Some thread always makes progress, whatever the others do.", "A thread that is paused cannot block the rest, unlike one paused while holding a lock. It does not mean faster, and it does not mean that each single thread finishes soon."],
      ['LongAdder', "A counter split into several cells.", "Threads update different cells, so they rarely collide. Reading adds the cells together and is not an exact snapshot, which is fine for metrics and wrong for a stock level."],
      ['False sharing', "Two unrelated values on the same cache line.", "When one core writes its value, the other core’s copy of the whole line becomes invalid, so both slow down. Padding, or `@Contended` inside the JDK, moves them apart."],
      ['Optimistic locking', "Work first, check for changes when saving.", "It is CAS at the scale of a database row: `UPDATE … WHERE id = ? AND version = ?`. Zero rows updated means somebody else was faster, so read again and retry."],
    ],
    mistakes: ["Calling `get()` and then `set()` on an atomic: two atomic steps are not one", "Using two atomics for one rule that covers both", "Writing your own lock-free structure instead of using `java.util.concurrent`"],
    followups: [
      { q: 'Is lock-free always faster than a lock?', hint: "No. With little competition both are fast. With heavy competition CAS retries burn CPU, while a lock puts the waiters to sleep.", more: "The real benefits are no deadlocks and no problem when a thread is paused at a bad moment. I would start with a lock or a ready-made concurrent class, measure, and only then consider something lock-free, because proving such code correct is hard." },
      { q: 'Does Java suffer from ABA, given that it has garbage collection?', hint: "Less. A node’s memory cannot be reused while you hold a reference to it, so the classic crash cannot happen.", more: "You can still meet it when your code recycles objects through a pool, or when the value itself matters, such as a balance that went from 100 to 50 and back. If “it changed in between” matters, compare a version, not the value." },
    ],
    quiz: { q: 'What is wrong with `if (stock.get() > 0) stock.decrementAndGet();` on an `AtomicInteger`?', options: ['Nothing, because both calls are atomic', 'Two threads can both pass the check, so stock can go below zero', 'decrementAndGet is not visible to other threads', 'It can deadlock when two threads call it'], answer: 1, why: "Each call is atomic, but the pair is not. Use a CAS loop, or `updateAndGet`, or one conditional `UPDATE` in SQL.", notes: ["Atomic steps do not add up to one atomic action.", '', "Atomics also guarantee visibility.", "There is no lock here, so there is nothing to deadlock on."] },
    related: [['cs', 'race-conditions', 'Race conditions'], ['cs', 'tx-row-locks', 'Row locks in practice']],
  }),
  L({
    id: 'producer-consumer', icon: '🏭', title: 'Producer–consumer, written three ways', tagline: 'The most asked concurrency coding question.',
    intro: "Producers add to a **bounded** buffer and consumers take from it. Producers wait when it is full, consumers when it is empty. Write it by hand once, then say that you would use `BlockingQueue` at work.",
    points: [
      { t: 'Why bounded?', d: "An unbounded queue hides overload until memory runs out. A limit pushes back on the producer, which is what you want." },
      { t: 'Two conditions, one lock', d: "`notFull` for producers and `notEmpty` for consumers. After a put, signal `notEmpty`; after a take, signal `notFull`. Nobody is woken for nothing." },
      { t: 'Always wait in a loop', d: "`while (count == 0) notEmpty.await();`. Another consumer may have taken the item between the signal and your turn." },
      { t: 'How to stop: poison pill', d: "After the last item, put one special “stop” message per consumer. Each consumer ends when it reads one, and no work is lost." },
      { t: 'At work', d: "`ArrayBlockingQueue` does all of this. Use `offer` with a time limit so an overloaded service can refuse work instead of hanging." },
    ],
    example: java('By hand, with a lock and two conditions', String.raw`
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.locks.*;

class BoundedBuffer<T> {
  private final Object[] items;
  private int head, tail, count;
  private final Lock lock = new ReentrantLock();
  private final Condition notFull = lock.newCondition(), notEmpty = lock.newCondition();
  BoundedBuffer(int capacity) { items = new Object[capacity]; }

  void put(T x) throws InterruptedException {
    lock.lock();
    try {
      while (count == items.length) notFull.await();   // releases the lock while waiting
      items[tail] = x;
      tail = (tail + 1) % items.length;
      count++;
      notEmpty.signal();
    } finally { lock.unlock(); }
  }

  @SuppressWarnings("unchecked")
  T take() throws InterruptedException {
    lock.lock();
    try {
      while (count == 0) notEmpty.await();
      T x = (T) items[head];
      items[head] = null;                              // let the collector free it
      head = (head + 1) % items.length;
      count--;
      notFull.signal();
      return x;
    } finally { lock.unlock(); }
  }
}

class ProducerConsumerDemo {
  static final int STOP = -1;
  public static void main(String[] args) throws Exception {
    BoundedBuffer<Integer> buf = new BoundedBuffer<>(8);
    AtomicLong sum = new AtomicLong();
    Thread[] consumers = new Thread[3];
    for (int i = 0; i < 3; i++) {
      consumers[i] = Thread.ofPlatform().start(() -> {
        try { for (int x; (x = buf.take()) != STOP; ) sum.addAndGet(x); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
      });
    }
    for (int i = 1; i <= 10_000; i++) buf.put(i);
    for (int i = 0; i < 3; i++) buf.put(STOP);         // one pill per consumer
    for (Thread t : consumers) t.join();
    System.out.println("sum = " + sum);
  }
}
// Output: sum = 50005000
`),
    table: { title: 'Three versions and what to say about each', head: ['Version', 'Strength', 'Weakness'], rows: [['`synchronized` + `wait`/`notifyAll`', 'Shows you know monitors', 'Wakes producers and consumers together'], ['`Lock` + two `Condition`s', 'Wakes only the right side', 'You must unlock in `finally`'], ['`BlockingQueue`', 'Correct, fast, three lines', 'Hides the part they want to see']] },
    terms: [
      ['Backpressure', "A full consumer slows the producer down.", "Blocking the producer is one form. Refusing with an error is another and is better at the edge of a system, because the caller can react instead of waiting."],
      ['Poison pill', "A special message that tells a consumer to stop.", "It travels through the same queue, so everything placed before it is handled first. You need one for each consumer, because each one takes exactly one pill."],
      ['SynchronousQueue', "A queue with no space at all.", "Each put waits for a take, so it hands work directly from one thread to another. `Executors.newCachedThreadPool` uses it, which is why that pool creates threads so eagerly."],
    ],
    mistakes: ["`if` instead of `while` around the wait", "Processing the item while still holding the lock, so only one consumer works", "One poison pill for three consumers"],
    followups: [
      { q: 'Why does the consumer process the item outside the lock?', hint: "The lock protects the buffer, not the work. Holding it while processing would let only one thread work at a time.", more: "It is the general rule for critical sections: take what you need, unlock, then do the slow part. If the work includes a network call, holding the lock would also make every producer wait for that network." },
      { q: 'How would you do this across several machines?', hint: "Replace the buffer with a broker such as SQS, RabbitMQ or Kafka. Then plan for duplicates, because a consumer may crash after working but before acknowledging.", more: "So the consumer must be idempotent. Poison pills are replaced by scaling the consumers and by a dead-letter queue for messages that keep failing. Backpressure becomes a limit on queue length or age, with an alert when the oldest message is too old." },
    ],
    quiz: { q: 'Producers are much faster than consumers all day. What is the best queue configuration?', options: ['Unbounded, so that nothing is ever refused', 'Bounded, and block or refuse producers when it is full', 'Capacity 1, to keep memory low', 'Unbounded, with a very large heap'], answer: 1, why: "No queue size fixes a permanent imbalance. A bound makes the overload visible early; then add consumers or reduce the input.", notes: ["It grows until memory runs out, and waiting time grows with it.", '', "That removes the smoothing of short bursts and slows both sides.", "This only delays the same failure."] },
    related: [['lld', 'bounded-queue', 'Build a bounded queue'], ['playbook', 'queues', 'Queues and background jobs']],
  }),
  L({
    id: 'classic-sync-problems', icon: '🍝', title: 'Classic problems: odd–even printing, dining philosophers, readers–writers', tagline: 'Small programs interviewers use to see whether you really understand waiting.',
    intro: "They all test the same skills: share **one piece of state**, wait **in a loop** until it is your turn, change the state, **wake the others**. Learn the pattern, not the programs.",
    points: [
      { t: 'Taking turns (odd–even, ABC, FizzBuzz)', d: "Keep a shared `next` number. Each thread waits while it is not its turn, prints, increases `next`, and calls `notifyAll()`." },
      { t: 'Dining philosophers', d: "Five people, five forks, each needs two. If all take the left fork first, everybody waits for ever. It is deadlock in its simplest form." },
      { t: 'Three ways out', d: "Take the lower-numbered fork first (no circle). Let only four sit down (semaphore). Try the second fork and put the first back if it is taken (risk of livelock, so add a random pause)." },
      { t: 'Readers–writers', d: "Many may read together, a writer needs to be alone. The hard part is fairness: if readers always win, writers starve." },
      { t: 'What they listen for', d: "That you name the shared state, the lock that protects it and the condition you wait for, before you write code." },
    ],
    example: java('Odd–even printing and philosophers in one file', String.raw`
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.locks.*;

class TurnPrinter {                                  // N threads take turns printing 1..max
  private int next = 1;
  private final int max, threads;
  final StringBuilder out = new StringBuilder();
  TurnPrinter(int max, int threads) { this.max = max; this.threads = threads; }
  synchronized void run(int me) throws InterruptedException {
    while (true) {
      while (next <= max && next % threads != me) wait();
      if (next > max) return;
      out.append(next++).append(' ');
      notifyAll();
    }
  }
}

class ClassicsDemo {
  public static void main(String[] args) throws Exception {
    TurnPrinter p = new TurnPrinter(10, 2);
    Thread odd = start(() -> p.run(1)), even = start(() -> p.run(0));
    odd.join(); even.join();
    System.out.println(p.out.toString().trim());

    Lock[] forks = new Lock[5];
    for (int i = 0; i < 5; i++) forks[i] = new ReentrantLock();
    AtomicInteger meals = new AtomicInteger();
    Thread[] people = new Thread[5];
    for (int i = 0; i < 5; i++) {
      Lock low = forks[Math.min(i, (i + 1) % 5)], high = forks[Math.max(i, (i + 1) % 5)];
      people[i] = start(() -> {
        for (int k = 0; k < 1000; k++) {
          low.lock();                                // lower number first: no circle, no deadlock
          try { high.lock(); try { meals.incrementAndGet(); } finally { high.unlock(); } }
          finally { low.unlock(); }
        }
      });
    }
    for (Thread t : people) t.join();
    System.out.println("meals: " + meals);
  }
  interface Job { void run() throws InterruptedException; }
  static Thread start(Job j) {
    return Thread.ofPlatform().start(() -> { try { j.run(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } });
  }
}
// Output: 1 2 3 4 5 6 7 8 9 10
// Output: meals: 5000
`),
    terms: [
      ['Circular wait', "A closed loop of threads, each waiting for the next.", "Numbering the resources and always taking the lowest first makes a loop impossible: the thread that holds the highest one never has to wait for a lower one."],
      ['Livelock', "Threads keep reacting to each other but nobody gets anywhere.", "It happens when everyone puts the fork back at the same time and tries again at the same time. A random pause breaks the rhythm."],
      ['Writer starvation', "Readers keep arriving, so the writer never gets in.", "Let a waiting writer stop new readers from entering. A fair `ReentrantReadWriteLock` does about that, at the cost of some reading speed."],
    ],
    mistakes: ["Using `Thread.sleep` to get the right order: it works until the machine is busy", "`notify()` with three or more threads, which may wake the wrong one", "Leaving a thread waiting for ever after the last number has been printed"],
    followups: [
      { q: 'Extend odd–even to three threads that print A, B, C in turn.', hint: "The same code: use `turn % 3` and let each thread wait until the remainder is its own number.", more: "That is why I write it with a number of threads from the start. With `notifyAll` it stays correct for any number, although each step wakes all of them. For many threads I would give each its own semaphore and let each release the next one, so exactly one wakes." },
      { q: 'Which solution to dining philosophers would you use in real code?', hint: "Ordering. It is simple, needs no extra object, and works for any resources that can be compared.", more: "It is exactly what you do for bank transfers: lock the account with the lower id first. The semaphore version is useful when you cannot order the resources. Timeouts are a safety net, but on their own they turn a deadlock into slow retries." },
    ],
    quiz: { q: 'In odd–even printing, why does each thread call `notifyAll()` after printing?', options: ['To release the lock', 'To wake the other thread so it can check whether it is its turn', 'To make the printed number visible to the console', 'To stop spurious wake-ups'], answer: 1, why: "The waiting thread sleeps until it is woken, and then checks the shared number again in its loop.", notes: ["The lock is released by `wait()` or by leaving the synchronized block.", '', "Console output has nothing to do with it.", "Spurious wake-ups cannot be prevented, only handled with a loop."] },
    related: [['cs', 'deadlock', 'Deadlock'], ['cs', 'producer-consumer', 'Producer–consumer']],
  }),
  L({
    id: 'executors', widget: 'threadpool', widgetTitle: 'Thread-pool simulator: core, queue, maximum, reject', icon: '🏊', title: 'Executors, thread-pool sizing and virtual threads', tagline: 'The rule that surprises everyone: the queue fills before extra threads start.',
    intro: "A pool reuses threads and **limits** how many run. For `ThreadPoolExecutor` you must know the order: use core threads, then **fill the queue**, only then add threads up to the maximum, then reject.",
    points: [
      { t: 'The surprising order', d: "Core 5, max 50, unbounded queue: you will **never** have more than 5 threads, because the queue never fills. A maximum matters only with a bounded queue." },
      { t: 'Do not use the shortcuts blindly', d: "`newFixedThreadPool` has an unbounded queue (memory risk). `newCachedThreadPool` has unbounded threads. In a server, build the pool yourself with a bounded queue and a rejection policy." },
      { t: 'Size for CPU work', d: "About one thread per core. More only adds switching." },
      { t: 'Size for waiting work', d: "threads ≈ cores × (1 + wait ÷ compute). With 8 cores, 90 ms waiting and 10 ms computing: 8 × 10 = 80. Then check what the database can take: its limit usually comes first." },
      { t: 'Virtual threads (Java 21)', d: "Very cheap threads run by the JVM. A blocked one gives up its real thread, so you can have one per request. They help **waiting**, not computing. Do not pool them; limit scarce resources with a semaphore." },
    ],
    table: { title: 'When the pool is full: rejection policies', head: ['Policy', 'What happens', 'Use it when'], rows: [
      ['`AbortPolicy` (default)', 'Throws an exception', 'You turn it into a 503'], ['`CallerRunsPolicy`', 'The submitting thread does the work', 'You want natural slowing down'], ['`DiscardPolicy`', 'Drops it silently', 'Almost never'], ['`DiscardOldestPolicy`', 'Drops the longest-waiting task', 'Only the newest value matters'],
    ] },
    example: java('Proof of the order, then 10,000 virtual threads', String.raw`
import java.time.Duration;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class PoolDemo {
  public static void main(String[] args) throws Exception {
    CountDownLatch hold = new CountDownLatch(1);
    Runnable task = () -> { try { hold.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } };
    ThreadPoolExecutor pool = new ThreadPoolExecutor(2, 4, 30, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(3), new ThreadPoolExecutor.AbortPolicy());
    int rejected = 0;
    StringBuilder threads = new StringBuilder();
    for (int i = 1; i <= 8; i++) {
      try { pool.execute(task); } catch (RejectedExecutionException e) { rejected++; }
      threads.append(pool.getPoolSize()).append(' ');
    }
    System.out.println("threads after each task: " + threads.toString().trim());
    System.out.println("queued " + pool.getQueue().size() + ", rejected " + rejected);
    hold.countDown();
    pool.shutdown();
    pool.awaitTermination(5, TimeUnit.SECONDS);

    AtomicInteger done = new AtomicInteger();
    try (ExecutorService vt = Executors.newVirtualThreadPerTaskExecutor()) {
      for (int i = 0; i < 10_000; i++) vt.submit(() -> { Thread.sleep(Duration.ofMillis(100)); return done.incrementAndGet(); });
    }                                                 // close() waits for all of them
    System.out.println("virtual threads finished: " + done);
  }
}
// Output: threads after each task: 1 2 2 2 2 3 4 4
// Output: queued 3, rejected 1
// Output: virtual threads finished: 10000
`),
    terms: [
      ['Core and maximum size', "Core threads are kept; extra ones exist only while the queue is full.", "Extra threads end after the keep-alive time. Setting core equal to maximum gives a fixed pool that is easy to reason about, and it is a sensible default."],
      ['Pool starvation', "All threads wait for tasks that are in the queue of the same pool.", "It happens when a task submits another task to its own pool and waits for the result. Nothing is locked, yet nothing moves. Use a separate pool, or do not block."],
      ['Pinning', "A virtual thread that cannot leave its real thread while blocked.", "In Java 21 to 23 it happens when blocking inside a `synchronized` block. Java 24 removed that limit. On 21, use `ReentrantLock` around slow operations."],
      ['Work stealing', "Idle threads take tasks from the queues of busy ones.", "`ForkJoinPool` does this. The common pool is shared by parallel streams and `CompletableFuture`, so one blocking task there slows down unrelated code."],
    ],
    mistakes: ["Setting a high maximum with an unbounded queue and expecting growth", "Never calling `shutdown()`, so the JVM does not exit", "Ignoring the `Future` from `submit()`: exceptions stay hidden inside it"],
    followups: [
      { q: 'How do you choose the size of a thread pool?', hint: "Decide whether the work computes or waits. CPU work: about the number of cores. Waiting work: cores × (1 + wait ÷ compute), limited by what is downstream.", more: "If the database allows 50 connections, 200 threads only move the queue from the pool to the connection pool. So I start with the formula, limit it by the scarcest resource, bound the queue so waiting stays within the latency target, and confirm with a load test." },
      { q: 'Do virtual threads make thread pools obsolete?', hint: "For tasks that mostly wait, largely yes: create one per task. For CPU-heavy work you still want about one platform thread per core.", more: "The pool also acted as a limit, and that limit is still needed. If 10,000 virtual threads ask a database with 50 connections, they queue there. So I use a semaphore or the connection pool as the explicit limit. Large `ThreadLocal` caches also become expensive with so many threads." },
      { q: 'What does shutdown() do compared with shutdownNow()?', hint: "`shutdown` accepts no new tasks and finishes the queued ones. `shutdownNow` also drops the queue and interrupts the running tasks.", more: "The usual sequence is `shutdown()`, then `awaitTermination` with a limit, then `shutdownNow()` if time runs out. Interruption works only when tasks react to it. In Java 19 and later, `close()` in a try-with-resources block does an orderly shutdown and waits." },
    ],
    quiz: { q: 'Core 4, maximum 20, queue capacity 100. 50 long tasks arrive at once. How many threads run?', options: ['20, because 50 is more than the maximum', '4, and 46 tasks wait in the queue', '50, one for each task', '4 now, growing to 20 after the keep-alive time'], answer: 1, why: "Threads above core are created only when the queue is full. 46 waiting tasks fit into 100 places.", notes: ["The maximum is used only after the queue is full.", '', "It can never exceed the maximum, and here it does not even pass core.", "Keep-alive removes extra threads; it never adds any."] },
    related: [['playbook', 'thread-pooling', 'Thread pools, simulated'], ['playbook', 'bulkheads', 'Bulkheads']],
  }),
  L({
    id: 'completable-future', icon: '🔗', title: 'CompletableFuture: calling services in parallel', tagline: 'Combine, time out and recover without blocking a thread for each call.',
    intro: "A page needs three services at 200 ms each. One after another: 600 ms. In parallel: 200 ms. `CompletableFuture` lets you start them, combine the results, and decide what happens if one is slow or fails.",
    points: [
      { t: 'Start', d: "`supplyAsync(task, pool)`. Pass **your own pool** for blocking calls. Without it, everything shares the common pool, which has about one thread per core." },
      { t: 'Transform or chain', d: "`thenApply` changes the value (like map). `thenCompose` starts another async call with it (like flatMap) and avoids a future inside a future." },
      { t: 'Combine', d: "`thenCombine` joins two; `allOf` waits for many. `anyOf` gives you the first to finish, even if that one failed." },
      { t: 'Time out', d: "`orTimeout(300, MILLISECONDS)` fails it. `completeOnTimeout(value, …)` uses a default instead. Neither stops the underlying work." },
      { t: 'Recover', d: "`exceptionally` supplies a fallback. `handle` sees both the result and the error. Decide **for each call** whether it is required or optional." },
    ],
    example: java('Required calls, an optional call with a fallback', String.raw`
import java.util.concurrent.*;

class PageDemo {
  static String call(String name, int ms) {
    try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    return name;
  }
  public static void main(String[] args) {
    try (ExecutorService io = Executors.newFixedThreadPool(8)) {
      long t0 = System.nanoTime();
      var product = CompletableFuture.supplyAsync(() -> call("Laptop", 200), io);
      var price   = CompletableFuture.supplyAsync(() -> call("899", 200), io);
      var reviews = CompletableFuture.supplyAsync(() -> call("4.5 stars", 1000), io)
          .completeOnTimeout("no reviews right now", 250, TimeUnit.MILLISECONDS)   // optional: slow is fine
          .exceptionally(e -> "no reviews right now");                             // optional: broken is fine

      String page = product.thenCombine(price, (p, c) -> p + " for " + c)          // required: errors propagate
          .thenCombine(reviews, (a, r) -> a + ", " + r)
          .orTimeout(800, TimeUnit.MILLISECONDS)
          .join();
      long ms = (System.nanoTime() - t0) / 1_000_000;
      System.out.println(page);
      System.out.println("faster than 600 ms: " + (ms < 600));
    }
  }
}
// Output: Laptop for 899, no reviews right now
// Output: faster than 600 ms: true
`),
    table: { title: 'Methods people mix up', head: ['Pair', 'Difference'], rows: [['`thenApply` / `thenCompose`', 'Returns a value / returns another future'], ['`thenApply` / `thenApplyAsync`', 'May run in the thread that completed the future / goes to a pool'], ['`get` / `join`', 'Checked exceptions / unchecked `CompletionException`'], ['`orTimeout` / `completeOnTimeout`', 'Fails / gives a default value'], ['`allOf` / `anyOf`', 'Waits for all / the first to finish, success or failure']] },
    terms: [
      ['Common pool', "The shared pool used when you name none.", "Parallel streams and other libraries use it too. A few blocking calls can occupy all of it and slow down unrelated parts of the program."],
      ['Fan-out', "One request that triggers several calls.", "The total time is that of the slowest call, so the more calls you make, the more often you meet a slow one. Timeouts and optional parts keep the page fast."],
      ['Structured concurrency', "Subtasks live and end together with the task that started them.", "If one fails, the others are cancelled, and none is left running. Java offers it as a preview feature (`StructuredTaskScope`), so check its status in your version."],
    ],
    mistakes: ["Calling `join()` right after each `supplyAsync`, which makes it sequential again", "Blocking calls on the common pool", "Believing that `cancel` or a timeout stops the running call: it does not interrupt it"],
    followups: [
      { q: 'thenApply or thenCompose?', hint: "`thenApply` for a normal function. `thenCompose` when the function itself returns a CompletableFuture, so you do not get a nested one.", more: "For example, `getUser(id).thenCompose(u -> getOrders(u))` starts the second call when the first is done and gives a flat future of orders. With `thenApply` you would hold a future of a future, and a timeout or error handler on the outside would miss the inner call." },
      { q: 'One of the five parallel calls fails. What should the page do?', hint: "It depends on that call. Price is required, so fail the page or use a cached price. Reviews are optional, so show the page without them.", more: "I decide this with the product owner for each part, write it as a fallback in code, and record how often it is used. Otherwise a broken review service stays unnoticed for weeks, because the page looks fine." },
    ],
    quiz: { q: 'Three independent calls take 100, 200 and 300 ms and are started together with supplyAsync on a large enough pool. When is `allOf` complete?', options: ['After about 600 ms', 'After about 300 ms', 'After about 100 ms', 'After about 200 ms, the average'], answer: 1, why: "They run at the same time, so the total is that of the slowest call.", notes: ["That is the sequential time.", '', "That is `anyOf`, which stops at the first.", "Parallel time is the maximum, not the average."] },
    related: [['cs', 'async-patterns', 'Timeouts, retries, backpressure'], ['playbook', 'tail-latency', 'Tail latency']],
  }),
  L({
    id: 'concurrent-collections', icon: '🗂️', title: 'Concurrent collections in Java', tagline: 'ConcurrentHashMap, copy-on-write and blocking queues, and the compound-action trap.',
    intro: "A thread-safe collection makes **each method** safe. It does not make **your sequence** of methods safe. Most bugs here are “check, then act” on a map that is itself perfectly safe.",
    points: [
      { t: 'What breaks in HashMap', d: "Concurrent writes can lose entries or corrupt its structure while it grows. Reading during a write may miss data. It is never safe with even one writer and no lock." },
      { t: 'How ConcurrentHashMap works', d: "Reads take no lock. A write locks only the first node of **one bucket**, and an empty bucket is filled with CAS. So threads that use different keys rarely meet." },
      { t: 'Use the atomic methods', d: "`computeIfAbsent`, `merge`, `putIfAbsent`, `replace`. They do the check and the action as one step for that key." },
      { t: 'CopyOnWriteArrayList', d: "Every change copies the whole array, and readers never lock. Ideal for listeners: read constantly, changed rarely. Terrible for frequent writes." },
      { t: 'Iterators', d: "`ArrayList` and `HashMap` are **fail-fast**: they usually throw `ConcurrentModificationException`. Concurrent collections are **weakly consistent**: no exception, and they may or may not show new entries." },
    ],
    table: { title: 'Which one?', head: ['Need', 'Use', 'Why'], rows: [['Shared map', '`ConcurrentHashMap`', 'Locks per bucket'], ['Shared map, sorted', '`ConcurrentSkipListMap`', 'Sorted, no global lock'], ['Listeners, small config lists', '`CopyOnWriteArrayList`', 'Free reads'], ['Pass work between threads', '`ArrayBlockingQueue`', 'Bounded, blocks'], ['Wrap an old list quickly', '`Collections.synchronizedList`', 'One lock for all; lock it yourself while iterating']] },
    example: java('The trap and the fix', String.raw`
import java.util.*;
import java.util.concurrent.*;

class WordCount {
  public static void main(String[] args) throws Exception {
    Map<String, Integer> safe = new ConcurrentHashMap<>();
    String[] words = {"a", "b", "a", "c"};
    Runnable job = () -> {
      for (int i = 0; i < 100_000; i++) {
        String w = words[i % words.length];
        // WRONG, even on a ConcurrentHashMap: another thread can write between get and put
        //   safe.put(w, safe.getOrDefault(w, 0) + 1);
        safe.merge(w, 1, Integer::sum);              // RIGHT: one atomic step for this key
      }
    };
    Thread[] ts = new Thread[4];
    for (int i = 0; i < 4; i++) { ts[i] = new Thread(job); ts[i].start(); }
    for (Thread t : ts) t.join();
    System.out.println(new TreeMap<>(safe));

    try {
      List<Integer> list = new ArrayList<>(List.of(1, 2, 3, 4));
      for (Integer x : list) if (x == 2) list.remove(x);
    } catch (ConcurrentModificationException e) {
      System.out.println("one thread is enough for a ConcurrentModificationException");
    }
  }
}
// Output: {a=200000, b=100000, c=100000}
// Output: one thread is enough for a ConcurrentModificationException
`),
    terms: [
      ['Compound action', "Several steps that must behave as one.", "“If absent, then put” and “read, add, write back” are the usual ones. Look for a single method that does it, and only otherwise add a lock around the steps."],
      ['Fail-fast iterator', "Throws when the collection changed during iteration.", "It is a best-effort check to reveal bugs, not a guarantee, so never write code that depends on the exception. To remove while iterating, use `Iterator.remove` or `removeIf`."],
      ['Lock striping', "Several locks, each protecting one part of the data.", "ConcurrentHashMap used 16 segments by default before Java 8 and now locks single buckets. The idea is general: more independent locks mean less waiting, until you need all of them at once."],
    ],
    mistakes: ["`if (!map.containsKey(k)) map.put(k, v)`", "A slow call, or a second change to the same map, inside `computeIfAbsent`: it holds the bucket and may throw or hang", "Trusting `size()` while other threads are writing"],
    followups: [
      { q: 'Why does ConcurrentHashMap not allow null keys or values?', hint: "`get` returning null would be ambiguous: is the key missing, or is its value null?", more: "In a HashMap you can check with `containsKey`, but in a concurrent map another thread might change the entry between the two calls, so you could never be sure. Forbidding null keeps `get(k) == null` meaning exactly one thing." },
      { q: 'How is it different from Collections.synchronizedMap?', hint: "synchronizedMap uses one lock for everything, so all threads wait for each other, readers included.", more: "You must also lock the map yourself while iterating, or you risk an exception. ConcurrentHashMap lets reads pass without a lock, locks one bucket for a write, offers atomic compound methods, and its iterators never throw because of concurrent changes." },
    ],
    quiz: { q: 'Several threads fill a cache with `if (cache.get(k) == null) cache.put(k, load(k))` on a ConcurrentHashMap. What can go wrong?', options: ['The map can be corrupted', '`load(k)` may run several times for one key', 'A ConcurrentModificationException', 'Nothing, because the map is thread-safe'], answer: 1, why: "Both threads can see null before either puts. `computeIfAbsent(k, this::load)` runs the loader at most once per key.", notes: ["Its own structure stays correct; your sequence is the problem.", '', "Its iterators do not throw that, and nobody iterates here.", "Each call is safe, the pair is not."] },
    related: [['cs', 'race-conditions', 'Race conditions'], ['lld', 'lru-cache', 'Build an LRU cache']],
  }),
  L({
    id: 'debugging-concurrency', icon: '🕵️', title: 'Finding and testing concurrency bugs', tagline: 'Read a thread dump, recognise three patterns, and write tests that can fail.',
    intro: "“The service hangs once a week.” They want a method: **take a thread dump, look for the pattern, prove it, prevent it**. And a test that passes proves very little unless it tries to break the code.",
    points: [
      { t: 'Take three dumps', d: "`jcmd <pid> Thread.print` or `jstack <pid>`, a few seconds apart. One dump is a photo; three show who never moves." },
      { t: 'Pattern 1: deadlock', d: "The dump itself says “Found one Java-level deadlock” and lists the threads and locks. The fix is one lock order everywhere." },
      { t: 'Pattern 2: everybody BLOCKED on one lock', d: "Look for the one thread that **owns** it and what it is doing. Often it is a network call or a log write inside a synchronized block." },
      { t: 'Pattern 3: all pool threads WAITING', d: "At `getConnection`: the pool is used up or leaking. At `Future.get`: tasks wait for tasks in the same pool." },
      { t: 'Testing', d: "Start many threads together with a latch, repeat many times, and check an **invariant** (the total stays the same), not a particular order. For small critical code, OpenJDK’s jcstress explores the interleavings." },
    ],
    example: java('Create a deadlock and let the JVM find it', String.raw`
import java.lang.management.*;
import java.util.concurrent.CountDownLatch;

class DeadlockFinder {
  public static void main(String[] args) throws Exception {
    Object a = new Object(), b = new Object();
    CountDownLatch bothHoldOne = new CountDownLatch(2);
    daemon("transfer-1", a, b, bothHoldOne);
    daemon("transfer-2", b, a, bothHoldOne);          // opposite order: a circle

    ThreadMXBean mx = ManagementFactory.getThreadMXBean();
    long[] ids = null;
    for (int i = 0; i < 100 && ids == null; i++) { Thread.sleep(20); ids = mx.findDeadlockedThreads(); }
    for (ThreadInfo t : mx.getThreadInfo(ids))
      System.out.println(t.getThreadState() + ", waits for a lock held by another thread: " + (t.getLockOwnerName() != null));
  }
  static void daemon(String name, Object first, Object second, CountDownLatch latch) {
    Thread t = new Thread(() -> {
      synchronized (first) {
        latch.countDown();
        try { latch.await(); } catch (InterruptedException e) { return; }
        synchronized (second) { System.out.println("never printed"); }
      }
    }, name);
    t.setDaemon(true);                                // let the JVM exit anyway
    t.start();
  }
}
// Output: BLOCKED, waits for a lock held by another thread: true
// Output: BLOCKED, waits for a lock held by another thread: true
`),
    table: { title: 'Symptom to suspect', head: ['Symptom', 'Suspect', 'First look'], rows: [['Hangs, CPU near 0%', 'Deadlock or used-up pool', 'Thread dump'], ['Hangs, CPU at 100%', 'Livelock, busy loop, broken HashMap', 'Three dumps: the same stack each time'], ['Wrong totals now and then', 'Lost update', 'Shared state changed without a lock'], ['Slower with more threads', 'Lock contention', 'Many BLOCKED threads, a lock profiler'], ['Disappears when you add logging', 'Race: logging changed the timing', 'Read the code, do not trust the test']] },
    terms: [
      ['Thread dump', "The state and stack of every thread at one moment.", "It is cheap and safe in production. Name your threads (`payments-pool-3`), because twenty threads called `pool-1-thread-7` tell you nothing when it matters."],
      ['Heisenbug', "A bug that disappears when you observe it.", "Logging and breakpoints change the timing. So reason from the code: list the shared state, and ask for each access which lock protects it."],
      ['Invariant', "Something that must be true at any moment, whatever the order.", "“The sum of all accounts never changes” is one. Tests that check invariants work for every interleaving, while tests that expect one order are fragile or meaningless."],
    ],
    mistakes: ["Restarting before taking a thread dump: the evidence is gone", "One test with two threads that passes once", "“Fixing” a race with `Thread.sleep`"],
    followups: [
      { q: 'A service stops answering but the process is alive and the CPU is idle. What do you do?', hint: "Take three thread dumps, then restart to help users. In the dumps, see where the request threads are waiting.", more: "If they all wait for a database connection, I look for a leak or a slow query. If they are blocked on one lock, I find its owner. If the JVM reports a deadlock, I fix the order. Afterwards I add timeouts, so that next time the service fails with an error instead of hanging." },
      { q: 'How would you unit test a thread-safe counter?', hint: "Start for example 16 threads behind a latch so they begin together, let each add 100,000 times, join them, and expect exactly 1,600,000.", more: "Then I check that the test can fail: with a plain `int` it should go red almost every time. A test that has never failed proves nothing. I would also run it repeatedly in the build and on a machine with several cores." },
    ],
    quiz: { q: 'A dump shows 200 threads BLOCKED on the same lock, and its owner is in `socketRead`. What is the problem?', options: ['A deadlock between the 200 threads', 'A lock is held during a network call', 'The network card is too slow', 'The thread pool is too small'], answer: 1, why: "One slow remote call now stops everyone. Do the call outside the lock and lock only to store the result.", notes: ["Nobody waits in a circle: the owner will finish when the network answers.", '', "The remote service may be slow, but only the lock turns that into 200 blocked threads.", "More threads would only make the queue longer."] },
    related: [['cs', 'deadlock', 'Deadlock'], ['cs', 'linux-troubleshooting', 'Linux troubleshooting']],
  }),
];
