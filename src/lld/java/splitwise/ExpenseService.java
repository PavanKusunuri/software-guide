package splitwise;

import java.util.*;

/** All amounts are whole paise (long). Never use double for money. */
interface SplitStrategy { Map<String, Long> split(long total); }

/** 100 between 3 people is 34 + 33 + 33: hand out the remainder, never lose it. */
record EqualSplit(List<String> people) implements SplitStrategy {
  public Map<String, Long> split(long total) {
    Map<String, Long> out = new LinkedHashMap<>();
    long base = total / people.size(), extra = total % people.size();
    for (String p : people) out.put(p, base + (extra-- > 0 ? 1 : 0));
    return out;
  }
}

record ExactSplit(Map<String, Long> amounts) implements SplitStrategy {
  public Map<String, Long> split(long total) {
    long sum = amounts.values().stream().mapToLong(Long::longValue).sum();
    if (sum != total) throw new IllegalArgumentException("parts add up to " + sum + ", not " + total);
    return amounts;
  }
}

record PercentSplit(LinkedHashMap<String, Integer> percents) implements SplitStrategy {
  public Map<String, Long> split(long total) {
    if (percents.values().stream().mapToInt(Integer::intValue).sum() != 100)
      throw new IllegalArgumentException("percentages must add up to 100");
    Map<String, Long> out = new LinkedHashMap<>();
    percents.forEach((p, pc) -> out.put(p, total * pc / 100));
    long left = total - out.values().stream().mapToLong(Long::longValue).sum();
    for (String p : percents.keySet()) if (left-- > 0) out.merge(p, 1L, Long::sum);
    return out;
  }
}

record Transfer(String from, String to, long amount) {}

public class ExpenseService {
  /** Positive: the group owes this person. Negative: this person owes the group. */
  private final Map<String, Long> net = new TreeMap<>();

  public synchronized void addExpense(String paidBy, long total, SplitStrategy how) {
    if (total <= 0) throw new IllegalArgumentException("total must be positive");
    Map<String, Long> parts = how.split(total);              // validate before changing anything
    net.merge(paidBy, total, Long::sum);
    parts.forEach((person, part) -> net.merge(person, -part, Long::sum));
  }

  public synchronized void settle(Transfer t) {
    net.merge(t.from(), t.amount(), Long::sum);
    net.merge(t.to(), -t.amount(), Long::sum);
  }

  public synchronized long balance(String person) { return net.getOrDefault(person, 0L); }

  /**
   * Greedy: the largest debtor pays the largest creditor. Needs at most n - 1 transfers.
   * The true minimum is NP-hard, so say that and stop here.
   */
  public synchronized List<Transfer> simplify() {
    record Entry(String who, long amount) {}
    Comparator<Entry> largest = Comparator.comparingLong(Entry::amount).reversed().thenComparing(Entry::who);
    PriorityQueue<Entry> creditors = new PriorityQueue<>(largest), debtors = new PriorityQueue<>(largest);
    net.forEach((p, v) -> {
      if (v > 0) creditors.add(new Entry(p, v));
      if (v < 0) debtors.add(new Entry(p, -v));
    });
    List<Transfer> out = new ArrayList<>();
    while (!debtors.isEmpty()) {
      Entry d = debtors.poll(), c = creditors.poll();
      long pay = Math.min(d.amount(), c.amount());
      out.add(new Transfer(d.who(), c.who(), pay));
      if (d.amount() > pay) debtors.add(new Entry(d.who(), d.amount() - pay));
      if (c.amount() > pay) creditors.add(new Entry(c.who(), c.amount() - pay));
    }
    return out;
  }
}
