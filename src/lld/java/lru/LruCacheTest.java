package lru;

public class LruCacheTest {
  public static void main(String[] a) throws Exception {
    LruCache<Integer, String> c = new LruCache<>(2);
    c.put(1, "a"); c.put(2, "b");
    assert "a".equals(c.get(1));
    c.put(3, "c");                        // evicts 2, because 1 was just read
    assert c.get(2) == null && "a".equals(c.get(1)) && "c".equals(c.get(3)) && c.size() == 2;
    c.put(1, "z"); c.put(4, "d");         // update counts as use, so 3 leaves
    assert c.get(3) == null && "z".equals(c.get(1));
    LruCache<Integer, Integer> big = new LruCache<>(50);
    Thread[] ts = new Thread[8];
    for (int t = 0; t < 8; t++) { int s = t; ts[t] = new Thread(() -> { for (int i = 0; i < 20000; i++) { big.put((i * 7 + s) % 200, i); big.get(i % 200); } }); ts[t].start(); }
    for (Thread t : ts) t.join();
    assert big.size() == 50;
    System.out.println("lru ok");
  }
}
