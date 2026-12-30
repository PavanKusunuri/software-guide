package elevator;

import java.util.*;

public class ElevatorTest {
  static List<Integer> stops(Elevator e) { List<Integer> out = new ArrayList<>(); for (int i = 0; i < 500 && !(e.idle() && e.direction() == Direction.IDLE); i++) if (e.step()) out.add(e.floor()); return out; }
  public static void main(String[] a) {
    Elevator e = new Elevator(0, 3);
    e.goTo(7); e.goTo(5); e.pickUp(6, Direction.DOWN); e.goTo(1);
    // starts with 5 or 1 (both two away), serves everything, and stops at 6 only on the way down
    List<Integer> s = stops(e);
    assert new HashSet<>(s).equals(Set.of(7, 5, 6, 1)) : s;
    assert s.indexOf(7) < s.indexOf(6) : s;
    Random r = new Random(7);
    for (int k = 0; k < 5000; k++) {     // nobody is ever forgotten
      Elevator x = new Elevator(0, r.nextInt(20)); Set<Integer> want = new HashSet<>();
      for (int i = 0; i < 1 + r.nextInt(8); i++) { int f = r.nextInt(20); if (r.nextBoolean()) { if (f != x.floor()) { x.goTo(f); want.add(f); } } else { x.pickUp(f, r.nextBoolean() ? Direction.UP : Direction.DOWN); want.add(f); } }
      List<Integer> got = stops(x);
      assert x.idle() && got.containsAll(want) : want + " " + got;
    }
    ElevatorSystem sys = new ElevatorSystem(2, 10, new CheapestFirst());
    Elevator first = sys.call(8, Direction.DOWN);
    for (int i = 0; i < 6; i++) sys.step();
    assert sys.call(1, Direction.UP) != first;
    System.out.println("elevator ok");
  }
}
