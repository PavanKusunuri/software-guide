package inventory;

import java.time.*;
import java.util.*;

enum State { ACTIVE, CONFIRMED, RELEASED, EXPIRED }

record Result(boolean ok, List<String> missing) {}

/** One lock for the whole inventory: simple and correct. Across servers the same rules become SQL (see the notes). */
public class Inventory {
  private static final class Stock { int onHand, reserved; int available() { return onHand - reserved; } }

  private static final class Reservation {
    final String orderId; final Map<String, Integer> items; final Instant expiresAt;
    State state = State.ACTIVE;
    Reservation(String orderId, Map<String, Integer> items, Instant expiresAt) { this.orderId = orderId; this.items = items; this.expiresAt = expiresAt; }
  }

  private final Clock clock;
  private final Duration hold;
  private final Map<String, Stock> stock = new HashMap<>();
  private final Map<String, Reservation> reservations = new HashMap<>();
  // Same hold time for everybody, so the oldest reservation always expires first: a simple queue is enough.
  private final Deque<Reservation> byExpiry = new ArrayDeque<>();

  public Inventory(Clock clock, Duration hold) { this.clock = clock; this.hold = hold; }

  public synchronized void receive(String sku, int qty) {
    if (qty <= 0) throw new IllegalArgumentException("quantity must be positive");
    Stock s = stock.computeIfAbsent(sku, k -> new Stock());
    s.onHand = Math.addExact(s.onHand, qty);
  }

  public synchronized int available(String sku) {
    expireOld();
    Stock s = stock.get(sku);
    return s == null ? 0 : s.available();
  }

  /** All items or none. Calling it again with the same order id is harmless. */
  public synchronized Result reserve(String orderId, Map<String, Integer> items) {
    expireOld();
    Reservation old = reservations.get(orderId);
    if (old != null) return new Result(old.state == State.ACTIVE || old.state == State.CONFIRMED, List.of());
    if (items.isEmpty() || items.values().stream().anyMatch(q -> q <= 0)) throw new IllegalArgumentException("bad quantity");
    List<String> missing = items.entrySet().stream()
        .filter(e -> !stock.containsKey(e.getKey()) || stock.get(e.getKey()).available() < e.getValue())
        .map(Map.Entry::getKey).sorted().toList();
    if (!missing.isEmpty()) return new Result(false, missing);
    items.forEach((sku, q) -> stock.get(sku).reserved += q);
    Reservation r = new Reservation(orderId, Map.copyOf(items), clock.instant().plus(hold));
    reservations.put(orderId, r);
    byExpiry.add(r);
    return new Result(true, List.of());
  }

  public synchronized boolean confirm(String orderId) { return finish(orderId, State.CONFIRMED); }
  public synchronized boolean release(String orderId) { return finish(orderId, State.RELEASED); }

  private boolean finish(String orderId, State to) {
    expireOld();
    Reservation r = reservations.get(orderId);
    if (r == null) return false;
    if (r.state != State.ACTIVE) return r.state == to;   // again: fine. Something else: refused.
    end(r, to);
    return true;
  }

  private void end(Reservation r, State to) {
    r.items.forEach((sku, q) -> {
      Stock s = stock.get(sku);
      s.reserved -= q;
      if (to == State.CONFIRMED) s.onHand -= q;          // paid: it leaves the shelf
    });
    r.state = to;
  }

  private void expireOld() {
    Instant now = clock.instant();
    while (!byExpiry.isEmpty() && !byExpiry.peek().expiresAt.isAfter(now)) {
      Reservation r = byExpiry.poll();
      if (r.state == State.ACTIVE) end(r, State.EXPIRED);
    }
  }
}
