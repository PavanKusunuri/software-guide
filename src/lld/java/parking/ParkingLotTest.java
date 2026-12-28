package parking;

import java.time.*;
import java.util.*;
import java.util.concurrent.*;

public class ParkingLotTest {
  public static void main(String[] a) throws Exception {
    Instant[] now = { Instant.parse("2030-01-01T10:00:00Z") };
    List<Spot> spots = List.of(new Spot("0-A", 0, VehicleType.BIKE), new Spot("0-B", 0, VehicleType.CAR), new Spot("1-A", 1, VehicleType.CAR), new Spot("1-B", 1, VehicleType.TRUCK));
    ParkingLot lot = new ParkingLot(spots, new SmallestThenNearest(), new HourlyPricing(Map.of(VehicleType.BIKE, 20L, VehicleType.CAR, 50L, VehicleType.TRUCK, 100L)), () -> now[0]);
    Ticket t = lot.enter(new Vehicle("KA1", VehicleType.CAR)).orElseThrow();
    assert t.spot().id.equals("0-B");
    assert lot.enter(new Vehicle("KA2", VehicleType.BIKE)).orElseThrow().spot().id.equals("0-A");
    assert lot.enter(new Vehicle("T1", VehicleType.TRUCK)).isPresent();
    assert lot.enter(new Vehicle("T2", VehicleType.TRUCK)).isEmpty();
    now[0] = now[0].plus(Duration.ofMinutes(61));
    assert lot.exit(t.id()) == 100;
    try { lot.exit(t.id()); assert false; } catch (IllegalArgumentException ok) { }
    // 200 cars, 50 spots, 16 gates: exactly 50 must get in
    List<Spot> many = new ArrayList<>(); for (int i = 0; i < 50; i++) many.add(new Spot("s" + i, 0, VehicleType.CAR));
    ParkingLot busy = new ParkingLot(many, new SmallestThenNearest(), (v, d) -> 0, Instant::now);
    ExecutorService ex = Executors.newFixedThreadPool(16); List<Future<Optional<Ticket>>> fs = new ArrayList<>();
    for (int i = 0; i < 200; i++) { int n = i; fs.add(ex.submit(() -> busy.enter(new Vehicle("c" + n, VehicleType.CAR)))); }
    Set<String> used = new HashSet<>(); int in = 0;
    for (var f : fs) if (f.get().isPresent()) { in++; assert used.add(f.get().get().spot().id); }
    ex.shutdown();
    assert in == 50 && busy.free(VehicleType.CAR) == 0;
    System.out.println("parking ok");
  }
}
