import * as C from './creational.jsx';
import * as S from './structural.jsx';
import * as B from './behavioral.jsx';
import * as M from './modern.jsx';

/* The live simulation for each pattern, with things worth trying in it. */
const sim = (Sim, title, ...tryIt) => ({ Sim, title, tryIt });

export const SIMS = {
  singleton: sim(C.SingletonSim, 'Load modules until the database gives up', 'Tap the modules one by one. Which one crashes first?', 'Switch to “With Singleton” and load all six again.'),
  'factory-method': sim(C.FactorySim, 'Run a notification centre', 'Send an email, then a push. Which part of your app changed?', 'Pick Slack and send. Then tick “Add Slack” and try again.', 'Turn the factory off and look at the five files.'),
  'abstract-factory': sim(C.AbstractFactorySim, 'Dress a dialog in matching parts', 'Switch between iPhone, Android and Retro.', 'Pick each part by hand and try to make it look right.'),
  builder: sim(C.BuilderSim, 'Build a burger, step by step', 'Press build() on an empty plate.', 'Add a bun and lettuce only. What does build() say?', 'Make it valid, and watch the code grow with you.'),
  prototype: sim(C.PrototypeSim, 'Spawn a zombie army', 'Spawn five from scratch, then five deep clones. Compare the time.', 'Choose shallow clones, then change one hat.'),
  'object-pool': sim(C.PoolSim, 'Run a bike station', 'Set rush hour with two bikes. How long does the line get?', 'Add bikes until the line disappears.', 'Turn on the leak and wait.'),
  adapter: sim(S.AdapterSim, 'Pay through three very different SDKs', 'Pay with Stripe, PayPal and the old bank. Which lines stay the same?', 'Remove the adapter and pay again.'),
  bridge: sim(S.BridgeSim, 'Match any remote to any device', 'Turn on the TV with the voice remote.', 'Set six remotes and eight devices, and compare the class counts.'),
  composite: sim(S.CompositeSim, 'Ask a cart for its price', 'Ask the whole cart and watch the question travel down.', 'Remove the mic and ask again.', 'Ask only the audio bundle.'),
  decorator: sim(S.DecoratorSim, 'Wrap a shaky network call', 'Call it twice. How many real network calls happened?', 'Remove Retry and call again on the shaky network.', 'Move Log outside Cache. What gets logged now?'),
  facade: sim(S.FacadeSim, 'Set up movie night', 'Do it by hand. Try the speakers first.', 'Then use the one-button facade.'),
  flyweight: sim(S.FlyweightSim, 'Grow a forest without running out of memory', 'Drag to a million trees with separate meshes.', 'Switch on Flyweight at the same size.', 'Add more kinds of tree. Does the memory change much?'),
  proxy: sim(S.ProxySim, 'Guard a secret report', 'Read it as a visitor.', 'Read it twice as the manager and compare the times.', 'Remove the proxy and go back to being a visitor.'),
  strategy: sim(B.StrategySim, 'Plan a trip to the airport', 'Switch between the four ways to travel.', 'Choose “Fastest”, then turn on rush hour.'),
  observer: sim(B.ObserverSim, 'Run a video channel', 'Subscribe everyone, then upload.', 'Unsubscribe one person and upload again.', 'Break the first phone. Who still gets the video?'),
  command: sim(B.CommandSim, 'Paint with undo, redo and replay', 'Paint a few dots, add a smile, then undo it in one step.', 'Undo twice, then paint something new. What happened to redo?', 'Replay the whole drawing.'),
  state: sim(B.StateSim, 'Follow a food order', 'Cancel right away. Then start again, accept it first, and try to cancel.', 'Get an order all the way to a rating.'),
  'template-method': sim(B.TemplateSim, 'Three drinks from one recipe', 'Press make() and watch the steps stay in line.', 'Change the shared step once. How many drinks changed?', 'Turn off the hook for tea.'),
  'chain-of-responsibility': sim(B.ChainSim, 'Send requests through the checks', 'Send a request without logging in.', 'Log in and send it again.', 'Log out, remove the Login check, and send. What leaks?'),
  iterator: sim(B.IteratorSim, 'Scroll a feed that loads itself', 'Press next() four times. When is page 2 fetched?', 'Start over and loop until the birthday post. How many pages were needed?'),
  mediator: sim(B.MediatorSim, 'Land four planes on one runway', 'Let them talk directly, and hope.', 'Bring in the tower and try again.'),
  memento: sim(B.MementoSim, 'Beat a tiny dungeon with save points', 'Collect a coin, save, then find a trap.', 'Load the save. What came back?'),
  visitor: sim(B.VisitorSim, 'Export one document in four ways', 'Send the HTML visitor, then Markdown.', 'Send the word counter. Did the document change?'),
  interpreter: sim(B.InterpreterSim, 'Write rules in a tiny language', 'Change 30 to 20 and see who joins.', 'Tap different people to follow the tree for each of them.', 'Break the rule on purpose and read the message.'),
  'dependency-injection': sim(M.DiSim, 'Swap the parts of a service', 'Run the test with production parts. What did it really do?', 'Swap in the fakes and run it again.', 'Turn off the internet and compare both.'),
  repository: sim(M.RepositorySim, 'Change databases without touching your code', 'Ask for inactive users in Postgres, then in MongoDB.', 'Compare the two lines under the picture.'),
  'unit-of-work': sim(M.UnitOfWorkSim, 'Crash a bank transfer', 'Transfer with a crash at write 2. Where did $100 go?', 'Do the same with a Unit of Work.', 'Set the crash to “Never” and watch the commit.'),
  'null-object': sim(M.NullObjectSim, 'Open a page with nobody logged in', 'Look at the crash, then log Ada in.', 'Log her out and switch on the Null Object.'),
  specification: sim(M.SpecificationSim, 'Find a home with rules you can snap together', 'Find homes that are cheap and have a garden.', 'Turn AND into OR. How many match now?', 'Use NOT to avoid pets.'),
  pubsub: sim(M.PubSubSim, 'Run a food app on messages', 'Publish an order. Who receives it?', 'Take the courier offline, publish three orders, then bring it back.'),
  mvc: sim(M.MvcSim, 'One vote, three live views', 'Vote for tacos until they lead.', 'Close two views and vote again.', 'Try to push a vote below zero. Who says no?'),
  'lazy-loading': sim(M.LazySim, 'Open a photo feed', 'Scroll slowly and watch the downloads.', 'Load everything first and compare the first screen.'),
};
