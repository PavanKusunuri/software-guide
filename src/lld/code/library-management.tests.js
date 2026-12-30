let time = 0; const days = (n) => { time += n * 24 * 60 * 60 * 1000; };
const mail = [];
const lib = new Library({ now: () => time, notify: (id, name) => mail.push(`${id}:${name}`) });
lib.addTitle('111', 'Clean Code', 'Robert Martin', 1); lib.addTitle('222', 'Refactoring', 'Martin Fowler', 2);
lib.addTitle('333', 'SICP', 'Abelson', 1); lib.addTitle('444', 'Dune', 'Herbert', 1);
['asha', 'ben', 'cho'].forEach((x) => lib.join(x, x));

check('search finds titles by name or author', lib.search('martin').length === 2);
const loan = lib.borrow('asha', '111');
check('one copy cannot be lent twice', loan.copy.barcode === '111-1' && lib.borrow('ben', '111') === null);
check('people wait in order', lib.reserve('ben', '111') === 1 && lib.reserve('cho', '111') === 2 && lib.reserve('ben', '111') === 1);
check('no renewal while others are waiting', lib.renew('asha', '111-1') === false);
days(17);
check('three days late costs 60 cents', lib.giveBack('asha', '111-1') === 60);
check('the first person in the queue is told, and the copy is held', mail.join() === 'ben:Clean Code' && lib.borrow('cho', '111') === null);
days(4);
check('a hold that nobody collects goes to the next person', lib.borrow('cho', '111') !== null && mail.at(-1) === 'cho:Clean Code');
check('two copies of one title are separate things', lib.borrow('asha', '222').copy.barcode !== lib.borrow('ben', '222').copy.barcode);
lib.borrow('asha', '333'); lib.borrow('asha', '444');
let limit = ''; try { lib.borrow('asha', '222'); } catch (e) { limit = e.message; }
check('the loan limit is enforced', limit === 'loan limit reached');
check('a renewal works once', lib.renew('asha', '333-1') === true && lib.renew('asha', '333-1') === false);
let foreign = false; try { lib.giveBack('ben', '333-1'); } catch { foreign = true; }
check('you can only return what you borrowed', foreign);
days(200); lib.giveBack('asha', '444-1');
let blocked = ''; try { lib.borrow('asha', '444'); } catch (e) { blocked = e.message; }
check('fines are capped, and high fines stop new loans', lib.members.get('asha').fineCents === 2060 && blocked === 'pay your fines first');
