import layered from './layered.jsx';
import mvc from './mvc.jsx';
import microservices from './microservices.jsx';
import events from './events.jsx';
import clean from './clean.jsx';
import hexagonal from './hexagonal.jsx';
import serverless from './serverless.jsx';
import microkernel from './microkernel.jsx';
import cqrs from './cqrs.jsx';
import clientServer from './clientServer.jsx';

export const SCENES = {
  layered,
  mvc,
  microservices,
  'event-driven': events,
  clean,
  hexagonal,
  serverless,
  microkernel,
  cqrs,
  'client-server': clientServer,
};
