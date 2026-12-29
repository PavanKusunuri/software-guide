package elevator;

import java.util.*;

enum Direction { UP, DOWN, IDLE }

/** LOOK algorithm: keep going while there are stops ahead, then turn around. */
class Elevator {
  final int id;
  private int floor;
  private Direction dir = Direction.IDLE;
  private final TreeSet<Integer> up = new TreeSet<>();      // stops served while going up
  private final TreeSet<Integer> down = new TreeSet<>();    // stops served while going down

  Elevator(int id, int floor) { this.id = id; this.floor = floor; }

  int floor() { return floor; }
  Direction direction() { return dir; }
  boolean idle() { return up.isEmpty() && down.isEmpty(); }

  /** Button inside the cabin. */
  void goTo(int target) {
    if (target > floor) up.add(target);
    else if (target < floor) down.add(target);
  }

  /** Button in the hallway: the person at "from" wants to travel in direction "want". */
  void pickUp(int from, Direction want) { (want == Direction.UP ? up : down).add(from); }

  /** Moves one floor or opens the doors. Returns true when the doors open. */
  boolean step() {
    if (dir == Direction.IDLE) {
      if (idle()) return false;
      dir = nearest() >= floor ? Direction.UP : Direction.DOWN;
    }
    if (openHere()) return true;
    if (idle()) { dir = Direction.IDLE; return false; }
    if (!anyAhead()) {                                       // nothing further this way: turn
      dir = dir == Direction.UP ? Direction.DOWN : Direction.UP;
      return openHere();
    }
    floor += dir == Direction.UP ? 1 : -1;
    return false;
  }

  private boolean openHere() { return (dir == Direction.UP ? up : down).remove(floor); }

  private boolean anyAhead() {
    return dir == Direction.UP
        ? up.higher(floor) != null || down.higher(floor) != null
        : up.lower(floor) != null || down.lower(floor) != null;
  }

  private int nearest() {
    TreeSet<Integer> all = new TreeSet<>(up);
    all.addAll(down);
    return Collections.min(all, Comparator.comparingInt(f -> Math.abs(f - floor)));
  }

  /** Rough number of floors before this elevator can serve the call. */
  int cost(int from, Direction want) {
    int distance = Math.abs(from - floor);
    if (idle()) return distance;
    boolean ahead = dir == Direction.UP ? from >= floor : from <= floor;
    if (ahead && dir == want) return distance;               // on the way
    TreeSet<Integer> all = new TreeSet<>(up);
    all.addAll(down);
    int turn = dir == Direction.UP ? Math.max(all.last(), floor) : Math.min(all.first(), floor);
    return Math.abs(turn - floor) + Math.abs(turn - from);   // go to the end, then come back
  }
}

/** Swappable: cheapest, least busy, zones for tall buildings... */
interface Dispatcher { Elevator choose(List<Elevator> all, int floor, Direction want); }

class CheapestFirst implements Dispatcher {
  public Elevator choose(List<Elevator> all, int floor, Direction want) {
    return Collections.min(all, Comparator.comparingInt(e -> e.cost(floor, want)));
  }
}

public class ElevatorSystem {
  private final List<Elevator> elevators = new ArrayList<>();
  private final Dispatcher dispatcher;
  private final int floors;

  ElevatorSystem(int count, int floors, Dispatcher dispatcher) {
    for (int i = 0; i < count; i++) elevators.add(new Elevator(i, 0));
    this.floors = floors;
    this.dispatcher = dispatcher;
  }

  synchronized Elevator call(int floor, Direction want) {
    if (floor < 0 || floor >= floors || want == Direction.IDLE) throw new IllegalArgumentException("bad call");
    Elevator e = dispatcher.choose(elevators, floor, want);
    e.pickUp(floor, want);
    return e;
  }

  synchronized void select(int elevatorId, int target) {
    if (target < 0 || target >= floors) throw new IllegalArgumentException("bad floor");
    elevators.get(elevatorId).goTo(target);
  }

  synchronized void step() { elevators.forEach(Elevator::step); }   // called by a timer
}
