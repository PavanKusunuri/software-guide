package scheduler;

import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.locks.*;

/** One thread waits for the next due job; a pool does the actual work. */
public class JobScheduler implements AutoCloseable {
  private static class Job {
    final Runnable task; final long everyNanos; final long seq; long at; volatile boolean cancelled;
    Job(Runnable task, long at, long everyNanos, long seq) {
      this.task = task; this.at = at; this.everyNanos = everyNanos; this.seq = seq;
    }
  }
  public interface Handle { void cancel(); }

  private final PriorityQueue<Job> queue = new PriorityQueue<>((a, b) -> {
    int byTime = Long.compare(a.at - b.at, 0);               // safe when nanoTime overflows
    return byTime != 0 ? byTime : Long.compare(a.seq, b.seq); // same time: first come, first served
  });
  private final Lock lock = new ReentrantLock();
  private final Condition changed = lock.newCondition();
  private final AtomicLong seq = new AtomicLong();
  private final ExecutorService workers;
  private final Thread timer;
  private boolean closed;

  public JobScheduler(int threads) {
    workers = Executors.newFixedThreadPool(threads);
    timer = new Thread(this::loop, "scheduler");
    timer.start();
  }

  public Handle once(Runnable task, long delayMs) { return add(task, delayMs, 0); }

  public Handle every(Runnable task, long periodMs) {
    if (periodMs <= 0) throw new IllegalArgumentException("period must be positive");
    return add(task, periodMs, periodMs);
  }

  private Handle add(Runnable task, long delayMs, long everyMs) {
    Job job = new Job(task, System.nanoTime() + delayMs * 1_000_000, everyMs * 1_000_000, seq.getAndIncrement());
    offer(job);
    return () -> job.cancelled = true;                       // removed lazily when it comes up
  }

  private void offer(Job job) {
    lock.lock();
    try {
      if (closed) return;
      queue.add(job);
      changed.signal();                                      // it may be due before the current wait ends
    } finally { lock.unlock(); }
  }

  private void loop() {
    lock.lock();
    try {
      while (!closed) {
        Job next = queue.peek();
        if (next == null) { changed.await(); continue; }
        long wait = next.at - System.nanoTime();
        if (wait > 0) { changed.awaitNanos(wait); continue; } // woken early? the loop looks again
        queue.poll();
        if (!next.cancelled) workers.execute(() -> run(next));
      }
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
    } finally { lock.unlock(); }
  }

  private void run(Job job) {
    if (job.cancelled) return;
    try { job.task.run(); }
    catch (RuntimeException e) { System.err.println("job failed: " + e); }  // one bad job must not kill a worker
    if (job.everyNanos > 0 && !job.cancelled) {              // next run after this one: runs never overlap
      job.at = System.nanoTime() + job.everyNanos;
      offer(job);
    }
  }

  @Override public void close() {
    lock.lock();
    try { closed = true; changed.signalAll(); } finally { lock.unlock(); }
    workers.shutdown();                                      // lets running jobs finish
  }
}
