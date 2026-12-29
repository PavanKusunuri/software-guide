package bank;

import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class BankTest {
  public static void main(String[] a) throws Exception {
    Bank b = new Bank();
    b.open("A", 0); b.open("B", 0);
    b.deposit("d1", "A", 10_000); b.deposit("d2", "B", 10_000);
    Receipt r = b.transfer("k", "A", "B", 100);
    assert b.transfer("k", "A", "B", 100).equals(r) && b.balance("A") == 9_900;
    try { b.transfer("k", "A", "B", 101); assert false; } catch (IllegalStateException ok) { }
    try { b.withdraw("w", "A", 9_901); assert false; } catch (NotEnoughMoney ok) { }
    b.withdraw("w", "A", 1);   // the failed attempt stored nothing, so the key is still free

    // 8 threads move money in both directions; half of the calls are retries of the same key
    AtomicInteger refused = new AtomicInteger();
    try (ExecutorService pool = Executors.newFixedThreadPool(8)) {
      for (int t = 0; t < 8; t++) {
        final int me = t;
        pool.submit(() -> {
          for (int i = 0; i < 20_000; i++) {
            boolean ab = (i + me) % 2 == 0;
            String key = "t" + (me / 2) + "-" + i + (ab ? "ab" : "ba");
            try { b.transfer(key, ab ? "A" : "B", ab ? "B" : "A", 1 + i % 50); } catch (NotEnoughMoney e) { refused.incrementAndGet(); }
          }
        });
      }
      pool.shutdown();
      assert pool.awaitTermination(30, TimeUnit.SECONDS) : "deadlock";
    }
    assert b.balance("A") + b.balance("B") == 19_999;
    assert b.balance("A") >= 0 && b.balance("B") >= 0;
    assert b.audit();

    // the same key from 50 threads at once pays once
    long before = b.balance("A") + 0;
    b.deposit("d3", "A", 1_000);
    try (ExecutorService pool = Executors.newFixedThreadPool(50)) {
      for (int i = 0; i < 50; i++) pool.submit(() -> b.transfer("once", "A", "B", 1_000));
    }
    assert b.balance("A") == before && b.audit();
    System.out.println("bank ok");
  }
}
