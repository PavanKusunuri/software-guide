package meeting;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

record Booking(long id, String room, LocalDateTime start, LocalDateTime end, String by) {}

record Request(LocalDateTime start, LocalDateTime end, int people, Set<String> needs, String by) {
  Request { if (!start.isBefore(end)) throw new IllegalArgumentException("the end must be after the start"); }
}

class Room {
  final String name; final int seats; final Set<String> equipment;
  private final NavigableMap<LocalDateTime, Booking> byStart = new TreeMap<>();   // guarded by this

  Room(String name, int seats, Set<String> equipment) { this.name = name; this.seats = seats; this.equipment = Set.copyOf(equipment); }

  boolean suits(Request r) { return seats >= r.people() && equipment.containsAll(r.needs()); }

  /** Check and insert in one step under this room's lock, so two people cannot both see "free". */
  synchronized boolean tryAdd(Booking b) {
    var before = byStart.lowerEntry(b.end());                 // the last booking that starts before our end
    if (before != null && before.getValue().end().isAfter(b.start())) return false;
    byStart.put(b.start(), b);
    return true;
  }
  synchronized boolean remove(Booking b) { return byStart.remove(b.start(), b); }
}

public class RoomScheduler {
  private final List<Room> rooms;                              // smallest first
  private final Map<Long, Booking> bookings = new ConcurrentHashMap<>();
  private final AtomicLong ids = new AtomicLong(1);

  public RoomScheduler(Collection<Room> rooms) {
    this.rooms = rooms.stream().sorted(Comparator.comparingInt((Room r) -> r.seats).thenComparing(r -> r.name)).toList();
  }

  public Optional<Booking> book(Request r) {
    for (Room room : rooms) {
      if (!room.suits(r)) continue;
      Booking b = new Booking(ids.getAndIncrement(), room.name, r.start(), r.end(), r.by());
      if (room.tryAdd(b)) { bookings.put(b.id(), b); return Optional.of(b); }   // taken meanwhile? try the next room
    }
    return Optional.empty();
  }

  public boolean cancel(long id, String by) {
    Booking b = bookings.get(id);
    if (b == null) return false;
    if (!b.by().equals(by)) throw new SecurityException("only the organiser can cancel");
    if (!bookings.remove(id, b)) return false;                  // somebody else cancelled it at the same moment
    return rooms.stream().filter(x -> x.name.equals(b.room())).findFirst().orElseThrow().remove(b);
  }
}
