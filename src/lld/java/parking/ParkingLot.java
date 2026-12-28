package parking;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Supplier;

enum VehicleType { BIKE, CAR, TRUCK }

record Vehicle(String plate, VehicleType type) {}

record Ticket(String id, Vehicle vehicle, Spot spot, Instant entry) {}

class Spot {
  final String id; final int floor; final VehicleType size;
  // compareAndSet makes "check if free, then take it" a single step,
  // so two gates can never hand out the same spot
  private final AtomicReference<Vehicle> parked = new AtomicReference<>();

  Spot(String id, int floor, VehicleType size) { this.id = id; this.floor = floor; this.size = size; }

  boolean fits(Vehicle v) { return size.ordinal() >= v.type().ordinal(); }
  boolean isFree() { return parked.get() == null; }
  boolean tryPark(Vehicle v) { return fits(v) && parked.compareAndSet(null, v); }
  void leave() { parked.set(null); }
}

/** Which spot? Swappable: nearest first, spread over floors, keep EV spots free... */
interface SpotStrategy { List<Spot> order(List<Spot> spots, Vehicle v); }

/** How much? Swappable: hourly, flat, weekend price... */
interface PricingStrategy { long price(Vehicle v, Duration stay); }

class SmallestThenNearest implements SpotStrategy {
  public List<Spot> order(List<Spot> spots, Vehicle v) {
    return spots.stream()
        .filter(s -> s.isFree() && s.fits(v))
        .sorted(Comparator.comparing((Spot s) -> s.size).thenComparingInt(s -> s.floor))
        .toList();
  }
}

class HourlyPricing implements PricingStrategy {
  private final Map<VehicleType, Long> perHour;
  HourlyPricing(Map<VehicleType, Long> perHour) { this.perHour = perHour; }

  public long price(Vehicle v, Duration stay) {
    long hours = Math.max(1, (stay.toMinutes() + 59) / 60);   // every started hour counts
    return hours * perHour.get(v.type());
  }
}

public class ParkingLot {
  private final List<Spot> spots;
  private final SpotStrategy spotStrategy;
  private final PricingStrategy pricing;
  private final Supplier<Instant> clock;                      // injected, so tests control time
  private final Map<String, Ticket> active = new ConcurrentHashMap<>();

  ParkingLot(List<Spot> spots, SpotStrategy s, PricingStrategy p, Supplier<Instant> clock) {
    this.spots = List.copyOf(spots); this.spotStrategy = s; this.pricing = p; this.clock = clock;
  }

  Optional<Ticket> enter(Vehicle v) {
    for (Spot s : spotStrategy.order(spots, v)) {
      if (!s.tryPark(v)) continue;                            // another gate was faster: try the next
      Ticket t = new Ticket(UUID.randomUUID().toString(), v, s, clock.get());
      active.put(t.id(), t);
      return Optional.of(t);
    }
    return Optional.empty();                                  // full
  }

  long exit(String ticketId) {
    Ticket t = active.remove(ticketId);                       // atomic: a ticket works once
    if (t == null) throw new IllegalArgumentException("unknown or used ticket");
    t.spot().leave();
    return pricing.price(t.vehicle(), Duration.between(t.entry(), clock.get()));
  }

  long free(VehicleType size) { return spots.stream().filter(s -> s.size == size && s.isFree()).count(); }
}
