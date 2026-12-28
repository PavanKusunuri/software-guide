package vending;

import java.util.*;

/** Each state answers only what is legal in it. Everything else is refused by default. */
interface State {
  default void insert(VendingMachine m, int coin) { throw new IllegalStateException("cannot insert money now"); }
  default Result select(VendingMachine m, String code) { throw new IllegalStateException("insert money first"); }
  default List<Integer> cancel(VendingMachine m) { return List.of(); }
}

record Result(String product, List<Integer> change) {}

class Idle implements State {
  public void insert(VendingMachine m, int coin) {
    m.accept(coin);
    m.setState(new HasMoney());
  }
}

class HasMoney implements State {
  public void insert(VendingMachine m, int coin) { m.accept(coin); }

  public Result select(VendingMachine m, String code) {
    Slot slot = m.slot(code);
    if (slot.count == 0) throw new IllegalStateException("sold out");
    if (m.credit() < slot.price) throw new IllegalStateException("needs " + (slot.price - m.credit()) + " more");
    // Work out the change BEFORE giving anything away
    List<Integer> change = m.change(m.credit() - slot.price)
        .orElseThrow(() -> new IllegalStateException("cannot give exact change"));
    slot.count--;
    m.payOut(change);
    m.setState(new Idle());
    return new Result(slot.product, change);
  }

  public List<Integer> cancel(VendingMachine m) {
    List<Integer> back = m.change(m.credit()).orElseThrow();   // always possible: the coins are in here
    m.payOut(back);
    m.setState(new Idle());
    return back;
  }
}

class OutOfService implements State {}

class Slot {
  final String product; final int price; int count;
  Slot(String product, int price, int count) { this.product = product; this.price = price; this.count = count; }
}

public class VendingMachine {
  private final Map<String, Slot> slots = new HashMap<>();
  private final TreeMap<Integer, Integer> coins = new TreeMap<>(Comparator.reverseOrder());
  private State state = new Idle();
  private int credit = 0;

  VendingMachine(Collection<Integer> accepted) { accepted.forEach(c -> coins.put(c, 0)); }

  // --- public buttons: always delegate to the current state ---
  public synchronized void insert(int coin) { state.insert(this, coin); }
  public synchronized Result select(String code) { return state.select(this, code); }
  public synchronized List<Integer> cancel() { return state.cancel(this); }
  public synchronized void load(String code, Slot s) { slots.put(code, s); }
  public synchronized void shutDown() { state.cancel(this); state = new OutOfService(); }
  public synchronized int credit() { return credit; }

  // --- used by the states ---
  void setState(State s) { state = s; }

  Slot slot(String code) {
    Slot s = slots.get(code);
    if (s == null) throw new IllegalArgumentException("unknown code " + code);
    return s;
  }

  void accept(int coin) {
    if (!coins.containsKey(coin)) throw new IllegalArgumentException("coin not accepted: " + coin);
    coins.merge(coin, 1, Integer::sum);
    credit += coin;
  }

  void payOut(List<Integer> change) {
    change.forEach(c -> coins.merge(c, -1, Integer::sum));
    credit = 0;
  }

  /** Tries larger coins first and backtracks, so it finds change whenever change exists. */
  Optional<List<Integer>> change(int amount) {
    return change(amount, new ArrayList<>(coins.keySet()), 0);
  }

  private Optional<List<Integer>> change(int amount, List<Integer> kinds, int i) {
    if (amount == 0) return Optional.of(new ArrayList<>());
    if (i == kinds.size()) return Optional.empty();
    int coin = kinds.get(i);
    for (int n = Math.min(amount / coin, coins.get(coin)); n >= 0; n--) {
      Optional<List<Integer>> rest = change(amount - n * coin, kinds, i + 1);
      if (rest.isPresent()) {
        rest.get().addAll(0, Collections.nCopies(n, coin));
        return rest;
      }
    }
    return Optional.empty();
  }
}
