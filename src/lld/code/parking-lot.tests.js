let now = 0; const clock = () => now;
const lot = new ParkingLot([[1, 2, 3], [2, 2]], new HourlyPricing(), clock);
const bike = lot.park(new Vehicle('B-1', 'motorcycle'));
check('motorcycle takes the smallest spot', bike.spotId === 'F1-1');
const car = lot.park(new Vehicle('C-1', 'car'));
check('car takes the nearest medium spot', car.spotId === 'F1-2');
const truck = lot.park(new Vehicle('T-1', 'truck'));
check('truck takes the only large spot', truck.spotId === 'F1-3');
let full = false; try { lot.park(new Vehicle('T-2', 'truck')); } catch (e) { full = true; }
check('rejects when no spot can fit', full);
let dup = false; try { lot.park(new Vehicle('C-1', 'car')); } catch (e) { dup = true; }
check('cannot park the same plate twice', dup);
now = 2.5 * 3600000;
const out = lot.unpark(car.id);
check('fee rounds partial hours up (3h x 20)', out.fee === 60);
check('spot is free again after unpark', lot.park(new Vehicle('C-2', 'car')).spotId === 'F1-2');
check('availability counts by size', JSON.stringify(lot.available()) === JSON.stringify({ small: 0, medium: 2, large: 0 }));
log('available now:', lot.available());
