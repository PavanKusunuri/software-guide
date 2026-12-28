package splitwise;

import java.util.*;

public class ExpenseServiceTest {
  public static void main(String[] a) {
    ExpenseService s = new ExpenseService();
    s.addExpense("asha", 10000, new EqualSplit(List.of("asha", "ravi", "mei")));
    assert s.balance("asha") == 6666 && s.balance("ravi") == -3333 && s.balance("mei") == -3333;
    s.addExpense("ravi", 9000, new ExactSplit(Map.of("mei", 9000L)));
    try { s.addExpense("mei", 5, new ExactSplit(Map.of("mei", 4L))); assert false; } catch (IllegalArgumentException ok) { }
    var pc = new LinkedHashMap<String, Integer>(); pc.put("asha", 33); pc.put("ravi", 33); pc.put("mei", 34);
    assert new PercentSplit(pc).split(101).values().stream().mapToLong(x -> x).sum() == 101;
    Random r = new Random(1); List<String> all = List.of("a", "b", "c", "d", "e", "f");
    for (int k = 0; k < 2000; k++) {
      ExpenseService x = new ExpenseService();
      for (int i = 0; i < 10; i++) x.addExpense(all.get(r.nextInt(6)), 1 + r.nextInt(99999), new EqualSplit(all.subList(0, 1 + r.nextInt(6))));
      List<Transfer> ts = x.simplify(); assert ts.size() <= 5; ts.forEach(x::settle);
      for (String p : all) assert x.balance(p) == 0;
    }
    System.out.println("splitwise ok");
  }
}
