package vending;

import java.util.*;

public class VendingMachineTest {
  static void fails(Runnable r) { try { r.run(); } catch (RuntimeException ok) { return; } throw new AssertionError("should fail"); }
  public static void main(String[] a) {
    VendingMachine m = new VendingMachine(List.of(5, 10, 20, 50));
    m.load("A1", new Slot("Chips", 25, 1)); m.load("B1", new Slot("Water", 20, 9));
    fails(() -> m.select("A1")); fails(() -> m.insert(3));
    m.insert(20); fails(() -> m.select("A1")); m.insert(10); fails(() -> m.select("A1")); // no 5 for change
    assert m.credit() == 30; m.insert(5);
    Result r = m.select("A1"); assert r.product().equals("Chips") && r.change().equals(List.of(10)) && m.credit() == 0;
    m.insert(50); fails(() -> m.select("A1")); assert m.cancel().equals(List.of(50));
    // greedy would fail here: 60 from {50, 20, 20, 20}
    VendingMachine g = new VendingMachine(List.of(50, 20)); g.insert(50); g.insert(20); g.insert(20); g.insert(20);
    assert g.change(60).orElseThrow().equals(List.of(20, 20, 20));
    m.shutDown(); fails(() -> m.insert(10));
    System.out.println("vending ok");
  }
}
