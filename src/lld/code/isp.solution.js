// Interface Segregation: many small role interfaces. A class implements only the roles it really has.
// JS has no interfaces, so a role is a duck-typed method set; `can()` documents and checks it.
const can = (obj, ...methods) => methods.every((m) => typeof obj[m] === 'function');

class BasicPrinter { print(d) { return 'printed ' + d; } }
class Scanner { scan(d) { return 'scanned ' + d; } }
class OfficeMachine { print(d) { return 'printed ' + d; } scan(d) { return 'scanned ' + d; } fax(d) { return 'faxed ' + d; } }

// Clients depend only on the role they need:
const printAll = (printer, docs) => docs.map((d) => printer.print(d));
const archive = (scanner, docs) => docs.map((d) => scanner.scan(d));
