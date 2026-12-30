/* Plain words for the 10 architecture styles. Each already has its own analogy on the page. */
export default {
  layered: { p: 'Sort your code into floors: screens on top, business rules in the middle, database code at the bottom. Each floor only calls the one below it.', pre: ['layers', 'code-design'] },
  mvc: { p: 'Three jobs kept apart: the model holds data and rules, the view shows it, and the controller reacts to what the user does.', pre: ['layers', 'http-apis'] },
  microservices: { p: 'Instead of one big program, many small ones, each doing one business job and released on its own. They talk over the network, which adds ways to fail.', pre: ['layers', 'distributed', 'cloud'] },
  'event-driven': { p: 'Parts of the system announce what happened, such as "order placed". Other parts listen and react. The announcer does not wait for them or know them.', pre: ['layers', 'distributed'] },
  clean: { p: 'Put your business rules in the centre, and make the database, web framework and screens depend on the rules, never the reverse. You can then swap the outer parts.', pre: ['layers', 'code-design'] },
  hexagonal: { p: 'Your core code states what it needs through interfaces, called ports. Small adapters connect real things, such as a database or payment provider, to those ports.', pre: ['layers', 'code-design'] },
  serverless: { p: 'You write small functions and let a cloud provider run them when something happens. There are no servers for you to manage, and you pay per use.', pre: ['cloud', 'state'] },
  microkernel: { p: 'A small core does the essentials, and features are added as plug-ins. Editors with extensions work this way.', pre: ['layers', 'code-design'] },
  cqrs: { p: 'Use one path for changing data and a different one for reading it, each shaped for its job. The read side may be slightly behind.', pre: ['databases', 'layers'] },
  'client-server': { p: 'Many clients, such as phones and browsers, ask one central server. The server keeps the data and enforces the rules.', pre: ['request-journey', 'http-apis'] },
};
