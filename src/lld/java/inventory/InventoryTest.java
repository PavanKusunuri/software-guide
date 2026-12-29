package inventory;

import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class InventoryTest {
  static class TestClock extends Clock {
    Instant now = Instant.EPOCH;
    public Instant instant() { return now; }
    public ZoneId getZone() { return ZoneOffset.UTC; }
    public Clock withZone(ZoneId z) { return this; }
  }
  public static void main(String[] a) throws Exception {
    TestClock clock = new TestClock();
    Inventory inv = new Inventory(clock, Duration.ofMinutes(10));
    inv.receive("phone", 2); inv.receive("case", 5);
    assert inv.reserve("o1", Map.of("phone", 1, "case", 2)).ok();
    assert inv.reserve("o1", Map.of("phone", 1, "case", 2)).ok() && inv.available("phone") == 1;
    assert inv.reserve("o2", Map.of("phone", 2, "case", 1)).missing().equals(List.of("phone")) && inv.available("case") == 3;
    assert inv.confirm("o1") && inv.confirm("o1") && !inv.release("o1") && inv.available("phone") == 1;
    inv.reserve("o3", Map.of("phone", 1));
    clock.now = clock.now.plus(Duration.ofMinutes(10));
    assert inv.available("phone") == 1 && !inv.confirm("o3");
    inv.reserve("o4", Map.of("phone", 1));
    assert inv.release("o4") && inv.release("o4") && inv.available("phone") == 1;

    inv.receive("ticket", 100);
    AtomicInteger won = new AtomicInteger();
    try (ExecutorService pool = Executors.newFixedThreadPool(32)) {
      for (int i = 0; i < 5_000; i++) { String id = "u" + i; pool.submit(() -> { if (inv.reserve(id, Map.of("ticket", 1)).ok()) { won.incrementAndGet(); inv.confirm(id); } }); }
    }
    assert won.get() == 100 && inv.available("ticket") == 0 : won.get();
    System.out.println("inventory ok");
  }
}
