package bank;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.locks.ReentrantLock;

record Entry(long txId, String accountId, long deltaCents, String type) {}

record Receipt(long txId, String from, String to, long cents) {}

class NotEnoughMoney extends RuntimeException {
  private static final long serialVersionUID = 1L;
  NotEnoughMoney(String id) { super("not enough money in " + id); }
}

class Account {
  final String id;
  final long overdraftCents;
  final ReentrantLock lock = new ReentrantLock();
  private long balanceCents;                       // only touched while holding the lock

  Account(String id, long overdraftCents) { this.id = id; this.overdraftCents = overdraftCents; }

  long balance() { lock.lock(); try { return balanceCents; } finally { lock.unlock(); } }
  boolean canPay(long cents) { return balanceCents - cents >= -overdraftCents; }
  void add(long cents) { balanceCents = Math.addExact(balanceCents, cents); }   // an overflow throws instead of wrapping
}

public final class Bank {
  private final Map<String, Account> accounts = new ConcurrentHashMap<>();
  private final Map<String, Receipt> receipts = new ConcurrentHashMap<>();   // idempotency key -> first result
  private final List<Entry> ledger = Collections.synchronizedList(new ArrayList<>());
  private final AtomicLong nextTx = new AtomicLong(1);

  public Bank() { open("CASH", Long.MAX_VALUE / 2); }   // the other side of deposits and withdrawals

  public void open(String id, long overdraftCents) {
    if (accounts.putIfAbsent(id, new Account(id, overdraftCents)) != null) throw new IllegalArgumentException("account exists: " + id);
  }

  public Receipt deposit(String key, String id, long cents) { return transfer(key, "CASH", id, cents); }
  public Receipt withdraw(String key, String id, long cents) { return transfer(key, id, "CASH", cents); }

  /** Safe to call from many threads and safe to retry with the same key. */
  public Receipt transfer(String key, String fromId, String toId, long cents) {
    if (cents <= 0) throw new IllegalArgumentException("amount must be positive");
    if (fromId.equals(toId)) throw new IllegalArgumentException("choose two different accounts");
    // computeIfAbsent runs the move at most once for each key; two retries at once wait for each other.
    // If it throws, nothing is stored, so the customer can try again.
    Receipt r = receipts.computeIfAbsent(key, k -> move(get(fromId), get(toId), cents));
    if (!r.from().equals(fromId) || !r.to().equals(toId) || r.cents() != cents) throw new IllegalStateException("key used for another request");
    return r;
  }

  private Receipt move(Account from, Account to, long cents) {
    // Always lock the smaller id first, so A->B and B->A cannot block each other.
    Account first = from.id.compareTo(to.id) < 0 ? from : to, second = first == from ? to : from;
    first.lock.lock();
    try {
      second.lock.lock();
      try {
        if (!from.canPay(cents)) throw new NotEnoughMoney(from.id);
        long tx = nextTx.getAndIncrement();
        from.add(-cents);
        to.add(cents);
        ledger.addAll(List.of(new Entry(tx, from.id, -cents, "transfer"), new Entry(tx, to.id, cents, "transfer")));
        return new Receipt(tx, from.id, to.id, cents);
      } finally { second.lock.unlock(); }
    } finally { first.lock.unlock(); }
  }

  public long balance(String id) { return get(id).balance(); }

  public List<Entry> statement(String id) {
    synchronized (ledger) { return ledger.stream().filter(e -> e.accountId().equals(id)).toList(); }
  }

  /** The nightly check: all movements add up to zero, and each balance equals its ledger rows. */
  public boolean audit() {
    Map<String, Long> sums = new HashMap<>();
    synchronized (ledger) { for (Entry e : ledger) sums.merge(e.accountId(), e.deltaCents(), Long::sum); }
    return sums.values().stream().mapToLong(x -> x).sum() == 0
        && accounts.values().stream().allMatch(a -> a.balance() == sums.getOrDefault(a.id, 0L));
  }

  private Account get(String id) {
    Account a = accounts.get(id);
    if (a == null) throw new IllegalArgumentException("no account " + id);
    return a;
  }
}
