package ratelimit;

import java.util.concurrent.atomic.*;

public class RateLimiterTest {
  static int burst(RateLimiter r, String k, int n) { int ok = 0; for (int i = 0; i < n; i++) if (r.allow(k)) ok++; return ok; }
  public static void main(String[] a) throws Exception {
    AtomicLong t = new AtomicLong();
    RateLimiter b = new TokenBucket(5, 2, t::get);
    assert burst(b, "u", 9) == 5; assert burst(b, "other", 1) == 1;
    t.addAndGet(1_000_000_000L); assert burst(b, "u", 9) == 2;
    t.addAndGet(60_000_000_000L); assert burst(b, "u", 9) == 5;
    RateLimiter s = new SlidingWindowLog(3, 1_000_000_000L, t::get);
    assert burst(s, "u", 5) == 3; t.addAndGet(999_999_999L); assert !s.allow("u"); t.addAndGet(1); assert burst(s, "u", 5) == 3;
    AtomicInteger ok = new AtomicInteger(); RateLimiter c = new TokenBucket(100, 0, t::get); Thread[] ts = new Thread[8];
    for (int i = 0; i < 8; i++) { ts[i] = new Thread(() -> ok.addAndGet(burst(c, "k", 1000))); ts[i].start(); }
    for (Thread x : ts) x.join();
    assert ok.get() == 100;
    System.out.println("ratelimit ok");
  }
}
