package scheduler;

import java.util.*;
import java.util.concurrent.atomic.*;

public class JobSchedulerTest {
  public static void main(String[] a) throws Exception {
    List<String> seen = Collections.synchronizedList(new ArrayList<>());
    AtomicInteger ticks = new AtomicInteger();
    try (JobScheduler s = new JobScheduler(2)) {
      s.once(() -> seen.add("late"), 200);
      s.once(() -> seen.add("early"), 50);             // added later but due first
      s.once(() -> seen.add("never"), 120).cancel();
      s.once(() -> { throw new RuntimeException("expected in this test"); }, 10);
      JobScheduler.Handle h = s.every(ticks::incrementAndGet, 20);
      Thread.sleep(400); h.cancel(); Thread.sleep(60); int n = ticks.get(); Thread.sleep(100);
      assert ticks.get() == n && n >= 5 : n;
    }
    assert seen.equals(List.of("early", "late")) : seen;
    System.out.println("scheduler ok");
  }
}
