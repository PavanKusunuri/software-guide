const s = new RideService();
s.addDriver('far', { x: 3, y: 0 }); s.addDriver('near', { x: 1, y: 0 }); s.addDriver('away', { x: 50, y: 0 }); s.addDriver('bike', { x: 0, y: 0 }, 'bike');
const home = { x: 0, y: 0 }, work = { x: 3, y: 4 };

const { trip, offeredTo } = s.request('asha', home, work);
check('the nearest free cars get the offer, nobody too far away', offeredTo.join() === 'near,far');
check('the price is 2.50 plus 1.20 for each km', trip.quoteCents === 250 + 5 * 120);
check('only the first driver to accept gets the trip', s.accept(trip.id, 'far') === true && s.accept(trip.id, 'near') === false);
check('a busy driver gets no new offers', s.request('ben', home, work).offeredTo.join() === 'near');
let twice = false; try { s.request('asha', home, work); } catch { twice = true; }
check('a rider has one trip at a time', twice);
let wrong = ''; try { s.act(trip.id, 'finish'); } catch (e) { wrong = e.message; }
check('steps cannot be skipped', wrong === 'cannot finish a trip that is accepted');
['arrive', 'start', 'finish'].forEach((x) => s.act(trip.id, x));
check('at the end the driver is free, at the new place', s.drivers.get('far').tripId === null && s.drivers.get('far').at === work && trip.feeCents === trip.quoteCents);
let paid = false; try { s.act(trip.id, 'cancel'); } catch { paid = true; }
check('a finished trip cannot be cancelled', paid);

const q = new RideService(); q.addDriver('d', home);
const t1 = q.request('a', home, work).trip; const t2 = q.request('b', home, work).trip;
check('more riders than drivers raises the price, up to double', t2.quoteCents === 2 * t1.quoteCents);
check('cancelling early is free', q.act(t2.id, 'cancel').feeCents === 0);
q.accept(t1.id, 'd'); q.act(t1.id, 'arrive');
check('cancelling at the door costs a fee and frees the driver', q.act(t1.id, 'cancel').feeCents === 300 && q.drivers.get('d').tripId === null);
const flat = new RideService({ fare: () => 999, match: (d) => [...d].reverse() }); flat.addDriver('one', home); flat.addDriver('two', home);
const x = flat.request('c', home, work);
check('another price or matching rule needs no change in the service', x.trip.quoteCents === 999 && x.offeredTo[0] === 'two');
log(trip.history);
