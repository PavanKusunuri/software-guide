package meeting;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class RoomSchedulerTest {
  static final LocalDateTime DAY = LocalDateTime.of(2027, 1, 4, 0, 0);
  static Request ask(int from, int to, int people, String... needs) { return new Request(DAY.plusMinutes(from), DAY.plusMinutes(to), people, Set.of(needs), "asha"); }
  public static void main(String[] a) throws Exception {
    RoomScheduler s = new RoomScheduler(List.of(new Room("Big", 12, Set.of("screen")), new Room("Small", 4, Set.of())));
    Booking b = s.book(ask(540, 600, 3)).orElseThrow();
    assert b.room().equals("Small") && s.book(ask(600, 660, 3)).orElseThrow().room().equals("Small");
    assert s.book(ask(570, 630, 3)).orElseThrow().room().equals("Big") && s.book(ask(580, 610, 1)).isEmpty();
    assert s.book(ask(0, 10, 2, "screen")).orElseThrow().room().equals("Big") && s.book(ask(0, 10, 13)).isEmpty();
    try { s.cancel(b.id(), "ben"); assert false; } catch (SecurityException ok) { }
    assert s.cancel(b.id(), "asha") && !s.cancel(b.id(), "asha") && s.book(ask(540, 600, 3)).orElseThrow().room().equals("Small");

    // the same answers as a version that checks every booking
    RoomScheduler one = new RoomScheduler(List.of(new Room("R", 5, Set.of()))); List<int[]> slow = new ArrayList<>(); Random r = new Random(1);
    for (int i = 0; i < 5_000; i++) {
      int from = r.nextInt(20_000), to = from + 1 + r.nextInt(60);
      boolean free = slow.stream().allMatch(x -> x[1] <= from || x[0] >= to);
      assert one.book(ask(from, to, 1)).isPresent() == free;
      if (free) slow.add(new int[] {from, to});
    }
    // 200 people want the same hour in 3 rooms
    RoomScheduler hot = new RoomScheduler(List.of(new Room("1", 5, Set.of()), new Room("2", 5, Set.of()), new Room("3", 5, Set.of())));
    AtomicInteger won = new AtomicInteger();
    try (ExecutorService pool = Executors.newFixedThreadPool(32)) {
      for (int i = 0; i < 200; i++) pool.submit(() -> { if (hot.book(ask(0, 60, 2)).isPresent()) won.incrementAndGet(); });
    }
    assert won.get() == 3;
    System.out.println("meeting ok");
  }
}
