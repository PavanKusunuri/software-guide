check('basic printer implements only printing', can(new BasicPrinter(), 'print') && !can(new BasicPrinter(), 'scan', 'fax'));
check('print client accepts a printer or the full machine', printAll(new BasicPrinter(), ['a']).length === 1 && printAll(new OfficeMachine(), ['a', 'b']).length === 2);
check('scan client works with any scanner', archive(new Scanner(), ['x'])[0] === 'scanned x' && archive(new OfficeMachine(), ['y'])[0] === 'scanned y');
check('no class has to throw "not supported"', ![BasicPrinter, Scanner, OfficeMachine].some((C) => Object.getOwnPropertyNames(C.prototype).some((m) => m !== 'constructor' && C.prototype[m].toString().includes('not supported'))));
