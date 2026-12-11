const e = new Elevator(0, 10);
[5, 2, 8].forEach((f) => e.addStop(f));
for (let i = 0; i < 30; i++) e.step();
check('serves everything ahead before reversing (SCAN)', JSON.stringify(e.log) === JSON.stringify([2, 5, 8]));
check('goes idle when no stops remain', e.dir === 'IDLE');

const e2 = new Elevator(1, 10); e2.floor = 4; e2.dir = 'UP'; e2.addStop(7); e2.addStop(1);
for (let i = 0; i < 20; i++) e2.step();
check('reverses only after the upward sweep', JSON.stringify(e2.log) === JSON.stringify([7, 1]));

const sys = new ElevatorSystem(2, 10);
sys.cars[0].floor = 0; sys.cars[1].floor = 8;
check('nearest idle car gets the call', sys.call(7, 'DOWN') === 1);
check('another call goes to the other idle car', sys.call(1, 'UP') === 0);
sys.tick(12);
check('both calls were served', sys.cars[1].log.includes(7) && sys.cars[0].log.includes(1));

const busy = new ElevatorSystem(2, 10);
busy.cars[0].floor = 2; busy.cars[0].dir = 'UP'; busy.cars[0].addStop(9);
busy.cars[1].floor = 9;
check('a car already heading up picks up a passenger going up on the way', busy.call(5, 'UP') === 0);
let bad = false; try { sys.select(0, 99); } catch (err) { bad = true; }
check('invalid floor is rejected', bad);
log('car 0 stops:', sys.cars[0].log, 'car 1 stops:', sys.cars[1].log);
