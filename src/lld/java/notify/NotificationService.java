package notify;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;

/** Worth trying again: a timeout, a 503. */
class TemporaryException extends Exception {
  private static final long serialVersionUID = 1L;
  TemporaryException(String m) { super(m); }
}

/** Strategy: one class for each channel. A new channel changes nothing else. */
interface Channel { void send(String userId, String text) throws Exception; }

record Message(String id, String userId, boolean urgent, String text) {}

record Delivery(boolean sent, String via, List<String> errors) {}

public class NotificationService implements AutoCloseable {
  private final Map<String, Channel> channels;
  private final Map<String, List<String>> preferences;          // user -> channels in order
  private final int attempts;
  private final Duration baseDelay;
  private final Map<String, CompletableFuture<Delivery>> byId = new ConcurrentHashMap<>();
  // Bulkhead: urgent login codes have their own threads and never wait behind a newsletter.
  private final ExecutorService urgent = pool("notify-urgent", 4, 1_000), normal = pool("notify-normal", 8, 10_000);

  public NotificationService(Map<String, Channel> channels, Map<String, List<String>> preferences, int attempts, Duration baseDelay) {
    this.channels = Map.copyOf(channels); this.preferences = Map.copyOf(preferences); this.attempts = attempts; this.baseDelay = baseDelay;
  }

  private static ExecutorService pool(String name, int threads, int queue) {
    return new ThreadPoolExecutor(threads, threads, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(queue),
        Thread.ofPlatform().name(name + "-", 1).factory(), new ThreadPoolExecutor.AbortPolicy());   // full: tell the caller
  }

  /** The same message id is delivered once, even if two threads ask at the same time. */
  public CompletableFuture<Delivery> notify(Message m) {
    CompletableFuture<Delivery> mine = new CompletableFuture<>();
    CompletableFuture<Delivery> first = byId.putIfAbsent(m.id(), mine);
    if (first != null) return first;
    try {
      (m.urgent() ? urgent : normal).execute(() -> {
        try { mine.complete(deliver(m)); } catch (Throwable t) { mine.completeExceptionally(t); }
      });
    } catch (RejectedExecutionException full) {
      byId.remove(m.id());                                       // not accepted, so a later retry is allowed
      mine.completeExceptionally(full);
    }
    return mine;
  }

  private Delivery deliver(Message m) throws InterruptedException {
    List<String> errors = new ArrayList<>();
    for (String name : preferences.getOrDefault(m.userId(), List.of("email"))) {
      try {
        withRetry(channels.get(name), m);
        return new Delivery(true, name, List.copyOf(errors));
      } catch (InterruptedException e) { throw e; }
      catch (Exception e) { errors.add(name + ": " + e.getMessage()); }   // next channel
    }
    return new Delivery(false, null, List.copyOf(errors));       // in production: dead-letter queue and an alert
  }

  private void withRetry(Channel c, Message m) throws Exception {
    for (int n = 1; ; n++) {
      try { c.send(m.userId(), m.text()); return; }
      catch (TemporaryException e) {
        if (n >= attempts) throw e;
        long max = baseDelay.toMillis() << (n - 1);
        Thread.sleep(ThreadLocalRandom.current().nextLong(max / 2, max + 1));   // jitter: not all at the same moment
      }
    }
  }

  @Override public void close() { urgent.close(); normal.close(); }   // finish what was accepted
}
