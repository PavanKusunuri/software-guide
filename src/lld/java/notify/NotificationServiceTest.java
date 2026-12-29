package notify;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class NotificationServiceTest {
  public static void main(String[] a) throws Exception {
    AtomicInteger flaky = new AtomicInteger(), mails = new AtomicInteger(), dead = new AtomicInteger();
    CountDownLatch slow = new CountDownLatch(1);
    Map<String, Channel> channels = Map.of(
        "push", (u, t) -> { if (flaky.incrementAndGet() < 3) throw new TemporaryException("503"); },
        "sms", (u, t) -> { dead.incrementAndGet(); throw new IllegalArgumentException("wrong number"); },
        "email", (u, t) -> mails.incrementAndGet(),
        "slow", (u, t) -> slow.await());
    var prefs = Map.of("asha", List.of("push", "email"), "ben", List.of("sms", "email"), "cho", List.of("sms"), "news", List.of("slow"));
    try (NotificationService s = new NotificationService(channels, prefs, 3, Duration.ofMillis(4))) {
      assert s.notify(new Message("1", "asha", false, "hi")).get().via().equals("push") && flaky.get() == 3 && mails.get() == 0;
      Delivery d = s.notify(new Message("2", "ben", false, "hi")).get();
      assert d.via().equals("email") && dead.get() == 1 && d.errors().size() == 1;
      assert !s.notify(new Message("3", "cho", false, "hi")).get().sent();
      for (int i = 0; i < 100; i++) s.notify(new Message("n" + i, "news", false, "newsletter"));      // blocks all normal threads
      assert s.notify(new Message("otp", "zoe", true, "123456")).get(2, TimeUnit.SECONDS).sent();        // urgent still works
      slow.countDown();
      int before = mails.get();
      try (ExecutorService pool = Executors.newFixedThreadPool(20)) {
        for (int i = 0; i < 200; i++) pool.submit(() -> s.notify(new Message("same", "zoe", false, "once")).get());
      }
      assert mails.get() == before + 1;
    }
    System.out.println("notify ok");
  }
}
