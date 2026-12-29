#!/bin/sh
# Compiles the solutions shown on the Low-Level Design page and runs their tests (JDK 21+).
set -e
cd "$(dirname "$0")"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
javac -Xlint:all,-auxiliaryclass -d "$out" $(find . -name '*.java')
for t in lru.LruCacheTest parking.ParkingLotTest elevator.ElevatorTest ratelimit.RateLimiterTest splitwise.ExpenseServiceTest vending.VendingMachineTest scheduler.JobSchedulerTest bank.BankTest inventory.InventoryTest notify.NotificationServiceTest meeting.RoomSchedulerTest; do
  java -ea -cp "$out" "$t"
done
