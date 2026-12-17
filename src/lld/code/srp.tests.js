const inv = new Invoice([{ name: 'pen', price: 2, qty: 5 }, { name: 'book', price: 10, qty: 1 }]);
check('Invoice only knows about money', inv.total() === 20 && typeof inv.toHtml === 'undefined');
const rows = []; new InvoiceRepository({ insert: (t, r) => rows.push([t, r]) }).save(inv);
check('storage lives in its own class (swap the DB without touching Invoice)', rows[0][1].total === 20);
const sent = []; new InvoiceMailer({ send: (to, body) => sent.push([to, body]) }, new InvoiceHtmlRenderer()).send(inv, 'a@x.com');
check('mailer composes renderer + transport', sent[0][0] === 'a@x.com' && sent[0][1].includes('<h1>Invoice</h1>'));
check('a different renderer can be injected without editing the mailer', (() => { const m = new InvoiceMailer({ send: (t, b) => sent.push(b) }, { render: () => 'plain' }); m.send(inv, 'b@x.com'); return sent.at(-1) === 'plain'; })());
