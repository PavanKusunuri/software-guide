/* Core CS, Java essentials. Every example is a complete program: `node scripts/verify-java-lessons.mjs` compiles it,
   runs it and compares what it prints with its "// Output:" lines. */
const L = (o) => ({ cat: 'java', level: 'Junior to senior', minutes: 16, terms: [], mistakes: [], related: [], ...o });
const java = (title, src) => ({ title, code: { title: 'Java 21, complete program', lang: 'java', src: src.trim() } });

export const CS_JAVA = [
  L({
    id: 'java-hashmap', widget: 'hashmap', widgetTitle: 'Put keys into a HashMap, then break it', icon: '🗝️', title: 'equals, hashCode and how HashMap works', tagline: 'The most common Java question of all, from the contract down to the buckets.',
    intro: "A `HashMap` uses `hashCode()` to choose a **bucket** and `equals()` to find the right key **inside** it. So two objects that are equal must have the same hash code. Break that rule and the map loses your data without any error.",
    points: [
      { t: 'The contract', d: "If `a.equals(b)`, then `a.hashCode() == b.hashCode()`. The reverse is not required: different objects may share a hash code. That is a **collision**, and it is normal." },
      { t: 'put, step by step', d: "Compute the hash, mix its high bits into the low ones, and take `hash & (capacity − 1)` as the bucket. Empty bucket: store the entry. Otherwise compare with each entry there: equal key, replace the value; no equal key, add the entry." },
      { t: 'Growing', d: "A map starts with 16 buckets. When it holds more than **75%** of its capacity (13 entries in 16 buckets), it doubles and spreads the entries again. If you know the size, `HashMap.newHashMap(1000)` avoids the repeated growing." },
      { t: 'Long buckets become trees', d: "When a bucket reaches 8 entries and the table has at least 64 buckets, Java turns the list into a balanced tree. The worst lookup is then O(log n) instead of O(n). Since Java 8." },
      { t: 'Keys must not change', d: "The entry stays in the bucket of its **old** hash. Change a field that `hashCode` uses, and neither the old nor the new key finds it. Use immutable keys: `String`, `Integer`, records." },
    ],
    table: { title: 'Which map?', head: ['Map', 'Order', 'get / put', 'Use it when'], rows: [['`HashMap`', 'None', 'O(1) on average', 'The normal choice'], ['`LinkedHashMap`', 'Insertion or last access', 'O(1) on average', 'You need a stable order, or a small LRU cache'], ['`TreeMap`', 'Sorted by key', 'O(log n)', 'You need ranges, the first or the next key'], ['`ConcurrentHashMap`', 'None', 'O(1) on average', 'Several threads share it'], ['`EnumMap`', 'Order of the enum', 'O(1)', 'The keys are an enum']] },
    example: java('Three keys: one broken, one correct, one that changes', String.raw`
import java.util.*;

class KeyDemo {
  @SuppressWarnings("overrides")                    // silences the compiler: it would warn us about this bug
  static class Broken {
    final String id;
    Broken(String id) { this.id = id; }
    @Override public boolean equals(Object o) { return o instanceof Broken b && b.id.equals(id); }
    // no hashCode(): every object gets its own, unrelated number
  }

  record Good(String id) {}                         // a record writes equals and hashCode for you

  static class Changing {
    String id;
    Changing(String id) { this.id = id; }
    @Override public boolean equals(Object o) { return o instanceof Changing c && c.id.equals(id); }
    @Override public int hashCode() { return id.hashCode(); }
  }

  public static void main(String[] args) {
    Map<Object, String> map = new HashMap<>();

    map.put(new Broken("7"), "Maya");
    System.out.println("broken key:  " + map.get(new Broken("7")));

    map.put(new Good("7"), "Maya");
    System.out.println("record key:  " + map.get(new Good("7")));

    Changing key = new Changing("7");
    map.put(key, "Maya");
    key.id = "8";                                   // the entry stays in the bucket for "7"
    System.out.println("looking for 8: " + map.get(new Changing("8")));
    System.out.println("looking for 7: " + map.get(new Changing("7")));
    System.out.println("still inside: " + map.size() + " entries");
  }
}
// Output: broken key:  null
// Output: record key:  Maya
// Output: looking for 8: null
// Output: looking for 7: null
// Output: still inside: 3 entries
`),
    terms: [
      ['Bucket', "One slot of the array inside the map.", "The number of buckets is always a power of two, so `hash & (capacity − 1)` is a fast way to calculate the remainder."],
      ['Collision', "Two different keys land in the same bucket.", "Collisions are expected and only cost a few extra comparisons. A poor `hashCode`, such as one that always returns 1, sends every key into one bucket and removes the advantage of hashing."],
      ['Load factor', "How full the map may get before it doubles. The default is 0.75.", "A lower value uses more memory and has fewer collisions, a higher value does the opposite. Almost nobody needs to change it; giving the expected size is the useful adjustment."],
      ['Treeify', "Turning a long bucket into a red-black tree.", "It protects against bad hash codes and against attackers who send thousands of keys with the same hash. Keys that implement `Comparable` profit most, because the tree can sort them."],
    ],
    mistakes: ["Overriding `equals` but not `hashCode`", "Using a mutable object, or a list that still changes, as a key", "Saying “HashMap is O(1)” without “on average, with a good hash code”", "Comparing with `==` inside `equals`, where the fields need `equals` too"],
    followups: [
      { q: 'What happens when two different keys have the same hash code?', hint: "Both are stored in the same bucket, and `equals` decides which one you meant.", more: "`\"Aa\"` and `\"BB\"` are a real example: both have the hash code 2112. The map keeps both entries. A lookup goes to the bucket and compares the stored hash first, since that is cheap, and only then calls `equals`. Correctness never depends on hash codes being unique, only speed does." },
      { q: 'How would you write a good hashCode yourself?', hint: "Use the same fields as in `equals`, and let `Objects.hash(a, b, c)` combine them. Better: use a record.", more: "All fields in the hash must be part of `equals`, or equal objects could get different codes. Leave out fields that change. `Objects.hash` creates an array on each call, so very hot code sometimes multiplies by 31 by hand, but measure before you do that." },
      { q: 'How is HashSet implemented?', hint: "It is a `HashMap` inside: your elements are the keys, and the value is always the same dummy object.", more: "So everything here applies to sets as well. If `equals` and `hashCode` do not fit together, a `HashSet` will hold “the same” object twice. That is often how the bug is first noticed: duplicates in a set that should not have any." },
    ],
    quiz: { q: 'A class overrides `equals` but not `hashCode`. You put an object into a `HashMap` and look it up with an equal, newly created object. What usually happens?', options: ['You get the value, because `equals` says they are equal', 'You get null, because the new object has a different hash code', 'A compile error', 'A ClassCastException'], answer: 1, why: "The map looks at the hash code first. The inherited one differs from object to object, so the lookup fails before `equals` is ever asked.", notes: ["`equals` is only called for entries whose hash code already matches.", '', "The compiler accepts it. With `-Xlint` you get a warning.", "Nothing is cast here. The bug makes no noise at all."] },
    related: [['cs', 'concurrent-collections', 'Concurrent collections'], ['basics', 'hashing', 'Hashing, from the beginning'], ['lld', 'hash-map', 'Build a hash map']],
  }),
  L({
    id: 'java-language-traps', icon: '🪤', title: 'Strings, ==, pass-by-value and exceptions', tagline: 'The short “what does this print?” questions, and the one rule behind each.',
    intro: "These questions test four rules: `==` compares **references**, a `String` **never changes**, Java passes **copies of references**, and a resource must be closed **even when something fails**.",
    points: [
      { t: '== or equals', d: "For objects, `==` asks “is this the *same object*?” and `equals` asks “is it the *same content*?”. For `int`, `long`, `boolean` and other primitives, `==` compares values." },
      { t: 'The string pool', d: "Equal string literals are stored once and shared, so `\"hi\" == \"hi\"` is true. `new String(\"hi\")` always makes a new object. That is why `==` on strings works in a small test and fails with real input." },
      { t: 'Why String is immutable', d: "It can be shared between threads without a lock, its hash code can be remembered, and nobody can change a file name after it was checked. To build text in a loop, use `StringBuilder`." },
      { t: 'Always pass-by-value', d: "A method receives a **copy of the reference**. It can change the object behind it, and the caller sees that. Assigning a new object to the parameter changes only the copy." },
      { t: 'Checked or unchecked', d: "**Checked** exceptions (`IOException`) must be caught or declared: something outside your control failed. **Unchecked** ones (`IllegalArgumentException`) extend `RuntimeException` and usually mean a bug in the code." },
    ],
    table: { title: 'final, finally, finalize', head: ['Word', 'What it does'], rows: [['`final` variable', 'Cannot be assigned again. The object it points to can still change'], ['`final` method / class', 'Cannot be overridden / extended'], ['`finally`', 'Runs after `try`, with or without an exception. Never `return` from it: it hides the exception'], ['`finalize()`', 'Old clean-up hook, deprecated for removal. Use try-with-resources']] },
    example: java('Predict each line before you read the output', String.raw`
import java.util.*;

class Traps {
  static void change(List<String> list) {
    list.add("added");                    // changes the object that the caller also sees
    list = new ArrayList<>();             // changes only the local copy of the reference
    list.add("lost");
  }

  record Door(String name) implements AutoCloseable {
    @Override public void close() { System.out.println("closing " + name); }
  }

  public static void main(String[] args) {
    String a = "hi", b = "hi", c = new String("hi");
    System.out.println((a == b) + " " + (a == c) + " " + a.equals(c));

    Integer small1 = 127, small2 = 127, big1 = 128, big2 = 128;
    System.out.println((small1 == small2) + " " + (big1 == big2) + " " + big1.equals(big2));

    String s = "java";
    s.toUpperCase();                      // returns a new String, which we throw away
    System.out.println(s);

    List<String> list = new ArrayList<>();
    change(list);
    System.out.println(list);

    try (Door first = new Door("first"); Door second = new Door("second")) {
      throw new IllegalStateException("problem while " + first.name() + " and " + second.name() + " are open");
    } catch (IllegalStateException e) {
      System.out.println("caught: " + e.getMessage());
    }
  }
}
// Output: true false true
// Output: true false true
// Output: java
// Output: [added]
// Output: closing second
// Output: closing first
// Output: caught: problem while first and second are open
`),
    terms: [
      ['Integer cache', "Java keeps one shared object for each `Integer` from −128 to 127.", "So `==` seems to work for small numbers and suddenly fails at 128. A test with 5 orders passes, and production with 500 does not. Always use `equals`, or unwrap to `int`."],
      ['Autoboxing', "The automatic change between `int` and `Integer`.", "Unboxing a null throws a `NullPointerException` on a line that looks harmless, such as `int n = map.get(key)`. In a hot loop, a `Long` counter in place of a `long` also creates many objects."],
      ['try-with-resources', "Closes everything in the brackets automatically, last opened first.", "It works for every `AutoCloseable`. If both the body and `close()` throw, you get the exception from the body, and the other is attached to it as *suppressed*, so no information is lost."],
    ],
    mistakes: ["“Objects are passed by reference”: the reference itself is passed, as a copy", "Comparing strings or `Integer` objects with `==`", "`catch (Exception e) {}`: the error disappears, and somebody searches for days", "Joining strings with `+` in a loop over thousands of items"],
    followups: [
      { q: 'How do you make a class immutable?', hint: "Make the class `final`, all fields `private final`, offer no setters, and copy mutable things on the way in and on the way out.", more: "The step people forget is the copy. If the constructor stores the caller’s list directly, the caller can still change it later. `List.copyOf(items)` solves this. A record gives you final fields, `equals` and `hashCode`, but it does not copy a list for you: do that in its compact constructor." },
      { q: 'When would you create your own exception?', hint: "When the caller should react to it differently from other errors, such as `InsufficientFundsException`.", more: "Extend `RuntimeException` unless the caller is really expected to handle it. Always pass the original exception on as the cause: `new PaymentFailedException(\"order 42\", e)`. Otherwise the stack trace ends at your class, and the real reason is lost." },
      { q: 'What is the difference between an Error and an Exception?', hint: "An `Error`, such as `OutOfMemoryError`, means the JVM itself is in trouble. Do not catch it and carry on.", more: "After an `OutOfMemoryError`, some thread may have stopped halfway through a change, so nobody knows the state of the program. The safe reaction is to let the process end, write a heap dump, and let the platform start a new one: `-XX:+ExitOnOutOfMemoryError -XX:+HeapDumpOnOutOfMemoryError`." },
    ],
    quiz: { q: 'What does `Integer a = 1000, b = 1000; System.out.println(a == b);` normally print?', options: ['true, because the values are equal', 'false, because they are two different objects', 'It does not compile', 'true, because Integer objects are always shared'], answer: 1, why: "`==` compares references. Only −128 to 127 are guaranteed to be shared, so 1000 normally creates two objects. `a.equals(b)` is true.", notes: ["That would be right for `int`. These are objects.", '', "It compiles, which is what makes the bug so easy to miss.", "Only the small values from −128 to 127 are guaranteed to be shared."] },
    related: [['cs', 'java-hashmap', 'equals, hashCode and HashMap'], ['cs', 'java-memory-model', 'volatile and safe publication']],
  }),
  L({
    id: 'java-jvm-memory', icon: '♻️', title: 'JVM memory and garbage collection', tagline: 'Where objects live, when they die, and what to do when memory runs out.',
    intro: "Objects live on the **heap**, shared by all threads. Each thread has its own **stack** for method calls. The garbage collector removes objects that can no longer be **reached**. So a Java memory leak is an object that you no longer need but that something still points to.",
    points: [
      { t: 'The areas', d: "**Heap**: all objects. **Stacks**: local variables and calls, one per thread. **Metaspace**: information about classes, outside the heap. Add thread stacks, compiled code and direct buffers, and the process always needs more than `-Xmx`." },
      { t: 'Most objects die young', d: "That is the idea behind *generations*. New objects go into the **young** area, which is cleaned often and quickly. What survives several rounds moves to the **old** area, which is cleaned more rarely." },
      { t: 'Reachable from a root', d: "The collector starts at the **roots** (local variables of running methods, static fields, JNI references) and marks everything it can get to. The rest is garbage. Two objects that only point at each other are therefore removed." },
      { t: 'Stop-the-world', d: "Some steps need all application threads to pause. Users see this as a few slow requests, so look at p99 and not at the average." },
      { t: 'In a container', d: "By default the JVM takes only about a quarter of the container’s memory as its maximum heap. Set `-XX:MaxRAMPercentage`, often 60 to 75, and leave room for everything that is not heap." },
    ],
    table: { title: 'Which collector?', head: ['Collector', 'Strength', 'Typical use'], rows: [['Serial', 'Smallest overhead, one thread', 'Tiny containers, command-line tools'], ['Parallel', 'Most work done per second, longer pauses', 'Batch jobs'], ['G1', 'Balance, with a pause goal (200 ms by default)', 'The default on normal servers'], ['ZGC', 'Pauses usually below a millisecond, uses more CPU and memory', 'Large heaps, strict response times']] },
    example: java('See reachability decide', String.raw`
import java.lang.ref.WeakReference;

class MemoryDemo {
  static int depth = 0;
  static void down() { depth++; down(); }          // each call needs space on the stack

  static class Node { Node other; byte[] data = new byte[1_000_000]; }

  public static void main(String[] args) {
    try { down(); } catch (StackOverflowError e) {
      System.out.println("the stack is full, the heap is fine: " + (depth > 1000));
    }

    Node a = new Node(), b = new Node();
    a.other = b; b.other = a;                      // they point at each other
    WeakReference<Node> watch = new WeakReference<>(a);   // lets us look without keeping it alive

    System.gc();                                   // a request, used here only for the demonstration
    System.out.println("a variable still points to it: " + (watch.get() != null) + " " + a.data.length);

    a = null; b = null;                            // now nothing leads to the pair
    System.gc();
    System.out.println("collected, although they form a cycle: " + (watch.get() == null));
  }
}
// Output: the stack is full, the heap is fine: true
// Output: a variable still points to it: true 1000000
// Output: collected, although they form a cycle: true
`),
    terms: [
      ['GC root', "A starting point that the collector treats as “in use”.", "In a heap dump, “path to GC roots” answers the important question: who is still holding this object? Typical answers are a static map, a listener that was never removed, or a `ThreadLocal`."],
      ['Heap dump', "A file with every object in the heap at one moment.", "Create one with `jcmd <pid> GC.heap_dump file.hprof` and open it in Eclipse MAT. It contains real user data, including passwords in memory, so handle it like a copy of the database."],
      ['Weak reference', "A reference that does not keep its object alive.", "A `WeakHashMap` drops an entry once its key is no longer used elsewhere. It is good for extra information about objects that you do not own. For a cache, a size limit and a time limit are easier to predict."],
      ['JIT compiler', "Turns methods that are called often into fast machine code while the program runs.", "So a fresh JVM is slow for the first seconds or minutes. This matters for load tests (warm up first) and after a deployment, when a new instance should get only a little traffic at the beginning."],
    ],
    mistakes: ["“Java has a garbage collector, so it cannot leak memory”", "Calling `System.gc()` in production code", "Setting `-Xmx` to the full container limit: the process is killed from outside, without an `OutOfMemoryError`", "Changing GC flags before looking at what fills the heap"],
    followups: [
      { q: 'Memory grows until the service restarts every night. What do you do?', hint: "Look at the heap **after** each full collection. If that line rises, it is a leak: take two heap dumps, an hour apart, and compare them.", more: "See which class grew and follow its path to the GC roots. The usual culprits are a static map without a limit, listeners that are never removed, and `ThreadLocal` values in a thread pool, because those threads never end. Fix the cause, then add a limit or an expiry time so that it cannot happen again." },
      { q: 'The container is killed with exit code 137, but there is no OutOfMemoryError in the log. Why?', hint: "The operating system ended it because the **whole process** went over the container limit, while the Java heap was still allowed to grow.", more: "Heap is only one part. Add metaspace, one stack for each thread, compiled code and direct buffers used by network libraries. Lower `MaxRAMPercentage` or raise the limit, and turn on native memory tracking (`-XX:NativeMemoryTracking=summary`) to see which part is large." },
      { q: 'Is an object always created on the heap?', hint: "As the language sees it, yes. But the JIT compiler may avoid the allocation if the object never leaves the method.", more: "This is called *escape analysis*: the fields are then kept in registers like ordinary local variables. So creating small, short-lived objects is cheap, and “reuse objects to help the GC” usually makes code worse. Object pools are worth it only for expensive things such as database connections." },
    ],
    quiz: { q: 'Two objects point at each other, but nothing else points to them. What does the JVM do?', options: ['Keeps both forever, because each still has a reference', 'Removes both, because no root can reach them', 'Removes them only after `finalize()` breaks the cycle', 'Throws a memory leak error'], answer: 1, why: "The JVM does not count references. It marks what it can reach from the roots, and a cycle that nobody can reach is garbage.", notes: ["That is the weakness of pure reference counting, which the JVM does not use.", '', "No help is needed, and `finalize` is deprecated for removal.", "There is no such error. Leaks show up as growing memory."] },
    related: [['cs', 'memory-problems', 'Memory problems and the OOM killer'], ['cs', 'memory', 'Stack, heap and garbage collection, with a simulator'], ['cs', 'executors', 'Thread pools']],
  }),
  L({
    id: 'java-collections-generics', icon: '📚', title: 'Collections, generics and streams', tagline: 'Pick the right list, explain “extends or super”, and know when a stream runs.',
    intro: "Choose a collection by **what you do most often**. Generics let the compiler catch wrong types before the program runs, and then the type information is **erased**. Streams describe the work, and **nothing happens until the last step**.",
    points: [
      { t: 'ArrayList is the default', d: "It is one array: reading by index is O(1), and the processor’s cache loves it. Inserting at the front is O(n). `LinkedList` looks better on paper and is slower in nearly every real program." },
      { t: 'Queue and stack', d: "Use `ArrayDeque` for both. The old `Stack` class locks on every call for no benefit. Use `PriorityQueue` when the smallest element must come out first." },
      { t: 'Generics and erasure', d: "At run time, `List<String>` and `List<Integer>` are the same class. So you cannot write `new T()` or `x instanceof List<String>` for an unknown list." },
      { t: 'extends to read, super to write', d: "A `List<? extends Number>` gives you numbers, but you cannot add any. A `List<? super Integer>` accepts integers, but what you read is only an `Object`. Memory aid: **PECS**, producer extends, consumer super." },
      { t: 'Streams are lazy', d: "`filter` and `map` only write down the plan. A terminal step such as `toList()`, `count()` or `findFirst()` starts it, one element at a time, and stops as soon as the answer is known." },
    ],
    table: { title: 'What you need, and what to use', head: ['Need', 'Use', 'Cost'], rows: [['Read by position', '`ArrayList`', 'O(1)'], ['“Is it in here?”', '`HashSet`', 'O(1) on average'], ['Always sorted', '`TreeSet`', 'O(log n)'], ['First in, first out; or a stack', '`ArrayDeque`', 'O(1) at both ends'], ['Smallest first', '`PriorityQueue`', 'O(log n) to add or remove'], ['A list nobody may change', '`List.of`, `List.copyOf`', 'Throws if you try']] },
    example: java('Erasure, PECS, and a lazy stream', String.raw`
import java.util.*;
import java.util.stream.*;

class Generic {
  // reads from src (producer: extends) and writes to dst (consumer: super)
  static <T> void copy(List<? extends T> src, List<? super T> dst) {
    for (T item : src) dst.add(item);
  }

  record Order(String city, int amount) {}

  public static void main(String[] args) {
    System.out.println(new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass());

    List<Number> numbers = new ArrayList<>();
    copy(List.of(1, 2), numbers);                 // a list of Integer into a list of Number
    copy(List.of(2.5), numbers);                  // and a list of Double too
    System.out.println(numbers);

    int first = Stream.of(3, 8, 12, 20)
        .filter(n -> { System.out.println("looking at " + n); return n > 5; })
        .findFirst().orElseThrow();               // stops at 8; 12 and 20 are never looked at
    System.out.println("found " + first);

    var orders = List.of(new Order("Pune", 300), new Order("Delhi", 150), new Order("Pune", 200));
    Map<String, Integer> perCity = orders.stream()
        .collect(Collectors.groupingBy(Order::city, TreeMap::new, Collectors.summingInt(Order::amount)));
    System.out.println(perCity);
  }
}
// Output: true
// Output: [1, 2, 2.5]
// Output: looking at 3
// Output: looking at 8
// Output: found 8
// Output: {Delhi=150, Pune=500}
`),
    terms: [
      ['Type erasure', "The compiler checks generic types and then removes them.", "It was chosen so that old code without generics could still run. A side effect: a method `print(List<String>)` and a method `print(List<Integer>)` cannot exist in the same class, because after erasure they look the same."],
      ['Comparable and Comparator', "`Comparable` is the one natural order, inside the class. A `Comparator` is any other order, from outside.", "Example: `orders.sort(Comparator.comparing(Order::city).thenComparing(Order::amount, Comparator.reverseOrder()))`. Never write `a - b` as a comparison: for large numbers it overflows, and the order becomes wrong."],
      ['Terminal operation', "The stream step that starts the work and ends the stream.", "A stream can be used only once; a second terminal step throws an `IllegalStateException`. If you need the result twice, collect it into a list first."],
    ],
    mistakes: ["Saying `LinkedList` is better for inserting in the middle: finding the place is O(n) already", "Changing an outside variable inside `forEach`, which breaks as soon as the stream becomes parallel", "`parallelStream()` for database or network calls: all of them share one small pool", "Using `List.of(...)` and being surprised that `add` throws"],
    followups: [
      { q: 'Why can you not add an Integer to a List<? extends Number>?', hint: "The list might really be a `List<Double>`. The compiler does not know, so it refuses.", more: "If it allowed this, the owner of the `List<Double>` would later read an `Integer` and crash. Arrays do not have this protection: `Number[] n = new Double[1]; n[0] = 1;` compiles, and fails at run time with an `ArrayStoreException`. Generics move that error to compile time." },
      { q: 'When do you use a loop and when a stream?', hint: "A stream for “take these, filter, transform, collect”. A loop when you need an early exit with several conditions, a checked exception, or changes to several variables.", more: "Readability decides. Speed is usually similar: a simple loop over an `int[]` can be a few times faster, which matters in a very hot path and nowhere else. If a stream needs a comment to be understood, give its steps names as small methods, or write the loop." },
      { q: 'What is the difference between map and flatMap?', hint: "`map` turns each element into one result. `flatMap` turns each element into many and puts them all into one stream.", more: "With orders that each contain items, `orders.stream().map(Order::items)` gives a stream of lists. `flatMap(o -> o.items().stream())` gives one stream of items, which you can count or sum directly. `Optional` has both methods too, and there `flatMap` avoids an `Optional` inside an `Optional`." },
    ],
    quiz: { q: '`names.stream().filter(n -> { System.out.println(n); return true; });` and then nothing else. What is printed?', options: ['Every name', 'Only the first name', 'Nothing', 'An IllegalStateException'], answer: 2, why: "`filter` is only a plan. Without a terminal operation such as `toList()`, the stream never runs.", notes: ["That needs a terminal step at the end.", "One element at a time is right, but nobody started the stream.", '', "That happens when a stream is used twice. Here it was not even used once."] },
    related: [['cs', 'java-hashmap', 'How HashMap works'], ['cs', 'concurrent-collections', 'Concurrent collections'], ['basics', 'data-structures', 'Lists, maps and trees']],
  }),
  L({
    id: 'java-spring', icon: '🌱', title: 'Spring Boot: beans, injection and proxies', tagline: 'What the framework does for you, shown with a tiny version you can read.',
    intro: "Spring is a **container**: it creates your objects, called beans, and hands each one the others it needs. Annotations such as `@Transactional` work because Spring gives you a **wrapper** around your object. Know those two ideas, and most Spring questions answer themselves.",
    points: [
      { t: 'Inversion of control', d: "Your class does not write `new PaymentClient()`. It asks for one in its constructor, and the container decides which one. In a test you pass a fake, without Spring." },
      { t: 'Beans are singletons', d: "By default there is **one** object per container, used by all requests at the same time. So never keep data about one request in a field of a service or controller." },
      { t: 'Proxies', d: "`@Transactional`, `@Cacheable` and `@Async` are done by a wrapper around the bean. A call from another bean goes through it. A call inside the same class, `this.save()`, does not, so the annotation does nothing." },
      { t: 'Auto-configuration', d: "Spring Boot looks at the classpath and your properties and creates sensible beans: a database driver is present, so you get a connection pool. Define your own bean of that type and the automatic one usually steps back." },
      { t: 'The way of a request', d: "Filters (security, logging) → `DispatcherServlet` → interceptors → controller → service → repository. Errors go to one `@RestControllerAdvice`, so that each controller does not need its own try/catch." },
    ],
    table: { title: 'Annotations to know', head: ['Annotation', 'Meaning'], rows: [['`@Component`, `@Service`, `@Repository`', 'Make a bean from this class. The names show the layer; `@Repository` also translates database exceptions'], ['`@Configuration` + `@Bean`', 'Create a bean in a method, for classes you did not write'], ['`@RestController`', 'Handles HTTP, and return values become JSON'], ['`@Qualifier`, `@Primary`', 'Choose when several beans have the same type'], ['`@ConfigurationProperties`', 'Settings as a typed, checked object'], ['`@SpringBootTest`, `@WebMvcTest`', 'Start everything, or only the web layer']] },
    example: java('A tiny container with a proxy: why this.save() has no transaction', String.raw`
import java.lang.reflect.*;

interface Orders { void checkout(String id); void save(String id); }

class OrderService implements Orders {
  public void checkout(String id) {
    System.out.println("  checkout " + id);
    this.save(id);                                  // goes straight to the object, not to the wrapper
  }
  public void save(String id) { System.out.println("  save " + id); }
}

class TinySpring {
  // what @Transactional on save() does: wrap the bean and act before and after that method
  static Orders withTransaction(Orders target) {
    InvocationHandler wrapper = (proxy, method, args) -> {
      boolean tx = method.getName().equals("save");
      if (tx) System.out.println("BEGIN");
      Object result = method.invoke(target, args);
      if (tx) System.out.println("COMMIT");
      return result;
    };
    return (Orders) Proxy.newProxyInstance(Orders.class.getClassLoader(), new Class<?>[]{Orders.class}, wrapper);
  }

  public static void main(String[] args) {
    Orders bean = withTransaction(new OrderService());   // other beans receive the wrapper
    System.out.println("-- called from another bean");
    bean.save("A1");
    System.out.println("-- called from inside the same class");
    bean.checkout("B2");
  }
}
// Output: -- called from another bean
// Output: BEGIN
// Output:   save A1
// Output: COMMIT
// Output: -- called from inside the same class
// Output:   checkout B2
// Output:   save B2
`),
    terms: [
      ['Bean', "An object that Spring creates and manages.", "Its life: the constructor runs with the dependencies, then `@PostConstruct`, then it is used, and `@PreDestroy` runs when the application stops. Put clean-up there, not in `finalize`."],
      ['Constructor injection', "Dependencies come in as constructor parameters.", "Prefer it to `@Autowired` on fields: the fields can be `final`, a missing dependency stops the application at start-up, and a constructor with nine parameters shows clearly that the class does too much."],
      ['N+1 queries', "One query for a list, and then one more for each element.", "With JPA, 50 orders and `order.getCustomer().getName()` in a loop make 51 queries. Use `JOIN FETCH` or an `@EntityGraph` for that one query, and count the queries in a test."],
      ['LazyInitializationException', "Lazy data was read after the database session had been closed.", "Typical case: the service returns an entity, and turning it into JSON touches a lazy list. The clean solution is to load what you need inside the transaction and return a separate response object, not the entity."],
    ],
    mistakes: ["Keeping the current user or a counter in a field of a singleton bean", "`@Transactional` on a private method, or called with `this.`", "Returning JPA entities directly from a controller", "Saying “Spring Boot is Spring”: Boot adds auto-configuration, starters and an embedded server on top"],
    followups: [
      { q: 'Two beans implement the same interface. Which one is injected?', hint: "Spring cannot decide and stops at start-up, unless the parameter name matches a bean, one is `@Primary`, or you name it with `@Qualifier`.", more: "Often you want all of them: ask for `List<PaymentProvider>` or `Map<String, PaymentProvider>`, and Spring passes every implementation. This gives you the strategy pattern almost for free. To switch by environment, use `@Profile` or `@ConditionalOnProperty` instead." },
      { q: 'How do you handle a circular dependency between two beans?', hint: "Treat it as a design problem: move the shared part into a third class that both use.", more: "Spring Boot has refused circular references by default since version 2.6, and with constructor injection they cannot work at all: each needs the other first. `@Lazy` on one parameter makes it start, but hides the problem. Publishing an event in place of a direct call is another clean way out." },
      { q: 'How many requests can one Spring Boot instance handle at the same time?', hint: "With the embedded Tomcat, 200 worker threads by default. But the connection pool has only 10 connections by default, so the database usually limits you first.", more: "If each request holds a connection for 50 ms, 10 connections allow about 200 requests per second, no matter how many threads you have. Shorten transactions and never call another service inside one. Virtual threads (`spring.threads.virtual.enabled=true`, Java 21) remove the thread limit, but not the connection limit." },
    ],
    quiz: { q: 'A singleton `@Service` stores the current user in a field at the beginning of each request. What goes wrong?', options: ['Nothing, Spring creates a new service for each request', 'Two requests at the same time can see each other’s user', 'The application does not start', 'The field is cleared after each request'], answer: 1, why: "All requests share one object. The second request overwrites the field while the first is still working. Pass the user as a parameter instead.", notes: ["That would need `@RequestScope`. The default is one object for everybody.", '', "Spring cannot see this mistake. It appears under load, in production.", "Nobody clears it. Spring does not manage your fields."] },
    related: [['cs', 'tx-boundaries', '@Transactional and long transactions'], ['patterns', 'dependency-injection', 'Dependency injection'], ['patterns', 'proxy', 'Proxy pattern'], ['playbook', 'n-plus-one', 'N+1 queries']],
  }),
];
