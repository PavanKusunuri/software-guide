class Machine {                       // one fat interface
  print(doc) {} scan(doc) {} fax(doc) {}
}
class BasicPrinter extends Machine {
  print(d) { return 'printed ' + d; }
  scan() { throw new Error('not supported'); }   // forced to implement what it cannot do
  fax() { throw new Error('not supported'); }
}
