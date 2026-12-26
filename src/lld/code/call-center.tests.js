const c = new CallCenter([['Dora', 'director'], ['Ann', 'agent'], ['Ben', 'agent'], ['Mia', 'manager']]);
const calls = Array.from({ length: 7 }, (_, i) => new Call(i + 1));
c.dispatch(calls[0]); c.dispatch(calls[1]);
check('agents are asked first', calls[0].employee.name === 'Ann' && calls[1].employee.name === 'Ben');
c.dispatch(calls[2]); c.dispatch(calls[3]);
check('then the manager, then the director', calls[2].employee.name === 'Mia' && calls[3].employee.name === 'Dora');
c.dispatch(calls[4]); c.dispatch(calls[5]);
check('nobody free: calls wait', c.waitingCount === 2 && calls[4].status === 'waiting');
c.finish(calls[0]);
check('the first waiting call is next', calls[4].employee.name === 'Ann' && c.waitingCount === 1);

c.escalate(calls[1]); // Ben cannot help; manager and director are busy
check('an escalated call waits for a higher level', calls[1].status === 'waiting' && calls[1].minLevel === 1);
check('Ben takes the next simple call', calls[5].employee.name === 'Ben');
c.finish(calls[4]); // Ann is free, but may not take the escalated call
check('an agent does not take an escalated call', calls[1].status === 'waiting' && c.staff.find((e) => e.name === 'Ann').isFree);
c.finish(calls[2]); // the manager is free
check('the manager takes it', calls[1].employee.name === 'Mia');

let threw = false; try { c.escalate(calls[3]); } catch (e) { threw = true; }
check('a director cannot escalate', threw && calls[3].status === 'active');
threw = false; try { c.finish(calls[0]); } catch (e) { threw = true; }
check('a call cannot be finished twice', threw);
log('waiting:', c.waitingCount);
