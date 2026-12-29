package lru;

import java.util.HashMap;
import java.util.Map;

/** get and put in O(1): the map finds a node, the linked list keeps the order of use. */
public class LruCache<K, V> {
  private static class Node<K, V> {
    K key; V value; Node<K, V> prev, next;
    Node(K key, V value) { this.key = key; this.value = value; }
  }

  private final int capacity;
  private final Map<K, Node<K, V>> map = new HashMap<>();
  // Sentinels: head.next is the most recent, tail.prev the least recent.
  // They remove every "is the list empty?" special case.
  private final Node<K, V> head = new Node<>(null, null);
  private final Node<K, V> tail = new Node<>(null, null);

  public LruCache(int capacity) {
    if (capacity <= 0) throw new IllegalArgumentException("capacity must be positive");
    this.capacity = capacity;
    head.next = tail;
    tail.prev = head;
  }

  public synchronized V get(K key) {
    Node<K, V> n = map.get(key);
    if (n == null) return null;
    unlink(n);
    addFirst(n);                       // a read also counts as a use
    return n.value;
  }

  public synchronized void put(K key, V value) {
    Node<K, V> n = map.get(key);
    if (n != null) {
      n.value = value;
      unlink(n);
      addFirst(n);
      return;
    }
    if (map.size() == capacity) {
      Node<K, V> oldest = tail.prev;
      unlink(oldest);
      map.remove(oldest.key);          // this is why a node stores its key
    }
    n = new Node<>(key, value);
    map.put(key, n);
    addFirst(n);
  }

  public synchronized int size() { return map.size(); }

  private void unlink(Node<K, V> n) {
    n.prev.next = n.next;
    n.next.prev = n.prev;
  }

  private void addFirst(Node<K, V> n) {
    n.next = head.next;
    n.prev = head;
    head.next.prev = n;
    head.next = n;
  }
}
