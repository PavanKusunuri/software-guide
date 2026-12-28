package ratelimit;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

public interface RateLimiter {
  boolean allow(String key);
}

/** Refills steadily and allows bursts up to the capacity. Two numbers per key. */
class TokenBucket implements RateLimiter {
  private static class Bucket { double tokens; long last; }

  private final double capacity, perNano;
  private final LongSupplier nanos;                    // System::nanoTime, or a fake in tests
  private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

  TokenBucket(int capacity, double perSecond, LongSupplier nanos) {
    this.capacity = capacity; this.perNano = perSecond / 1e9; this.nanos = nanos;
  }

  public boolean allow(String key) {
    long now = nanos.getAsLong();
    Bucket b = buckets.computeIfAbsent(key, k -> {
      Bucket fresh = new Bucket();
      fresh.tokens = capacity;
      fresh.last = now;
      return fresh;
    });
    synchronized (b) {                                 // locks one key, not the whole limiter
      // no background thread: work out the refill when somebody asks
      b.tokens = Math.min(capacity, b.tokens + Math.max(0, now - b.last) * perNano);
      b.last = Math.max(b.last, now);
      if (b.tokens < 1) return false;
      b.tokens -= 1;
      return true;
    }
  }
}

/** Exact: never more than the limit in ANY window. Costs one timestamp per request. */
class SlidingWindowLog implements RateLimiter {
  private final int limit;
  private final long windowNanos;
  private final LongSupplier nanos;
  private final Map<String, Deque<Long>> logs = new ConcurrentHashMap<>();

  SlidingWindowLog(int limit, long windowNanos, LongSupplier nanos) {
    this.limit = limit; this.windowNanos = windowNanos; this.nanos = nanos;
  }

  public boolean allow(String key) {
    long now = nanos.getAsLong();
    Deque<Long> log = logs.computeIfAbsent(key, k -> new ArrayDeque<>());
    synchronized (log) {
      while (!log.isEmpty() && now - log.peekFirst() >= windowNanos) log.pollFirst();
      if (log.size() >= limit) return false;
      log.addLast(now);
      return true;
    }
  }
}
