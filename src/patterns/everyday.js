/* The pattern in apps people already use. `map` pairs what you see with the role it plays.
   These describe behaviour you can observe, not the private source code of any product. */
const A = (icon, app, what, ...map) => ({ icon, app, what, map });

export const EVERYDAY = {
  singleton: [
    A('🔊', 'Phone volume', 'Spotify, YouTube and games all change the same media volume. There is only one.', ['Media volume', 'The instance'], ['Any app', 'Caller']),
    A('📋', 'Clipboard', 'Copy in one app, paste in another. Everybody shares one clipboard.', ['Clipboard', 'The instance'], ['Copy / paste', 'Static accessor']),
    A('🖨️', 'Print queue', 'Ten people print at once, and one spooler keeps the pages in order.', ['Spooler', 'The instance'], ['Waiting jobs', 'Shared state']),
  ],
  'factory-method': [
    A('🔔', 'Order updates', 'You pick SMS, email or push. The shop asks for "a sender" and gets the right one.', ['Your setting', 'Type key'], ['SMS / email / push', 'Products']),
    A('📎', 'Opening a file', 'Double-click a file, and the system picks the program from its extension.', ['File extension', 'Type key'], ['Viewer that opens', 'Product']),
    A('🚕', 'Ride types', 'Choose Bike, Auto or Sedan. You always get "a ride" you can track the same way.', ['Ride option', 'Type key'], ['Ride', 'Product interface']),
  ],
  'abstract-factory': [
    A('🌗', 'Dark mode', 'One switch, and every button, menu and card comes from the dark set.', ['Theme', 'Factory'], ['Buttons, menus', 'Product family']),
    A('📱', 'Flutter and React Native', 'The same screen can show iPhone-style or Android-style controls, as a matching set.', ['Platform', 'Factory'], ['Switch, dialog', 'Products']),
    A('🎮', 'Game worlds', 'Enter the ice level, and the trees, enemies and music all match.', ['Level', 'Factory'], ['Trees, enemies', 'Product family']),
  ],
  builder: [
    A('🍕', 'Custom pizza', 'Base, sauce, toppings, then "Add to cart". You cannot order one without a base.', ['Each choice', 'Builder step'], ['Add to cart', 'build()']),
    A('✈️', 'Flight booking', 'Seat, meal and bags are added one screen at a time, and checked before you pay.', ['Each screen', 'Builder step'], ['Ticket', 'Product']),
    A('🔍', 'Search filters', 'Price, brand, rating: each filter adds a piece to one final search.', ['Filter', 'Builder step'], ['Apply', 'build()']),
  ],
  prototype: [
    A('📄', 'Google Docs "Make a copy"', 'Start from a finished document and change only the title and date.', ['Original doc', 'Prototype'], ['Make a copy', 'clone()']),
    A('🎨', 'Canva templates', 'You never start from a blank page. You copy a design and edit it.', ['Template', 'Prototype'], ['Your design', 'Clone']),
    A('🧟', 'Game enemies', 'One zombie is loaded carefully. The next hundred are copies with a new position.', ['First zombie', 'Prototype'], ['Spawn', 'clone()']),
  ],
  'object-pool': [
    A('🚲', 'City bikes', 'Take a bike, ride, return it. If the station is empty, you wait.', ['Station', 'Pool'], ['Unlock / return', 'acquire / release']),
    A('🛒', 'Shopping trolleys', 'The shop owns 100 trolleys and reuses them all day.', ['Trolley bay', 'Pool'], ['Trolley', 'Pooled object']),
    A('🔫', 'Bullets in a game', 'A shooter keeps a few dozen bullets and recycles them, so the game never stutters.', ['Bullet list', 'Pool'], ['Bullet leaves screen', 'release()']),
  ],
  adapter: [
    A('🔌', 'Travel plug', 'Your charger and the foreign wall socket stay the same. The adapter fits between them.', ['Charger', 'Client'], ['Wall socket', 'Adaptee']),
    A('🎧', 'USB-C to headphone jack', 'Old headphones work on a new phone through a small dongle that converts the signal.', ['Dongle', 'Adapter'], ['Headphones', 'Client']),
    A('💳', 'Checkout pages', 'Card, PayPal and UPI all have different APIs. The shop shows one "Pay" button.', ['Pay button', 'Target'], ['Each provider', 'Adaptee']),
  ],
  bridge: [
    A('📺', 'Universal remote', 'The simple and the smart remote both work with any brand of TV.', ['Remote', 'Abstraction'], ['TV brand', 'Implementor']),
    A('🖨️', 'Printing', 'Any app can print to any printer, because both meet at one print interface.', ['App', 'Abstraction'], ['Printer driver', 'Implementor']),
    A('📡', 'Casting video', 'Many apps can cast to many screens. Nobody builds an app for each pair.', ['Video app', 'Abstraction'], ['TV or speaker', 'Implementor']),
  ],
  composite: [
    A('📁', 'Folders', 'Ask for the size of a file or of a folder full of folders. It is the same question.', ['File', 'Leaf'], ['Folder', 'Composite']),
    A('🎨', 'Groups in Figma', 'Move one shape or a group of fifty with the same drag.', ['Shape', 'Leaf'], ['Group', 'Composite']),
    A('🎁', 'Amazon-style bundles', 'A bundle sits in the cart like any single product, with one price.', ['Product', 'Leaf'], ['Bundle', 'Composite']),
  ],
  decorator: [
    A('☕', 'Coffee extras', 'Milk, then caramel, then cream. Each one wraps the same coffee and adds to the price.', ['Coffee', 'Component'], ['Each extra', 'Decorator']),
    A('🤳', 'Instagram filters', 'Filter, text and stickers stack on top. The original photo is still underneath.', ['Photo', 'Component'], ['Filter, sticker', 'Decorator']),
    A('📦', 'Gift wrap', 'Paper, ribbon and a card go around the present. The present does not change.', ['Present', 'Component'], ['Each layer', 'Decorator']),
  ],
  facade: [
    A('🎙️', '"Good night" to a smart speaker', 'One sentence turns off lights, locks doors and sets an alarm.', ['One phrase', 'Facade'], ['Lights, lock, alarm', 'Subsystems']),
    A('🛍️', 'One-tap buy', 'One tap handles stock, payment, address and receipt behind the scenes.', ['Buy button', 'Facade'], ['Stock, payment…', 'Subsystems']),
    A('🚗', 'Start button in a car', 'You press one button. Fuel pump, ignition and computer are not your problem.', ['Start button', 'Facade'], ['Engine parts', 'Subsystems']),
  ],
  flyweight: [
    A('😀', 'Emoji in chats', 'A thousand 😀 on your screen can all draw from one stored picture.', ['Emoji picture', 'Shared state'], ['Place in the chat', 'Unique state']),
    A('⛏️', 'Block games', 'Millions of blocks, but only a few hundred block types with textures.', ['Block type', 'Flyweight'], ['Position', 'Unique state']),
    A('🗺️', 'Pins on a map', 'Thousands of restaurant pins share one icon. Only the location differs.', ['Pin icon', 'Flyweight'], ['Location', 'Unique state']),
  ],
  proxy: [
    A('💳', 'Bank card', 'A card stands in for your account. It checks the PIN before any money moves.', ['Card', 'Proxy'], ['Bank account', 'Real subject']),
    A('🏫', 'School or office web filter', 'Your request goes through a gateway that may block, log or cache it.', ['Gateway', 'Proxy'], ['Website', 'Real subject']),
    A('🖼️', 'Blurred photos in chats', 'You see a tiny preview first. The full photo downloads when you tap it.', ['Preview', 'Virtual proxy'], ['Full photo', 'Real subject']),
  ],
  strategy: [
    A('🗺️', 'Google Maps', 'Same destination, but drive, walk or take the bus. You switch with one tap.', ['Travel mode', 'Strategy'], ['Maps', 'Context']),
    A('🏷️', 'Sort by…', 'Price, rating or newest: the list stays, and the sorting rule is swapped.', ['Sort option', 'Strategy'], ['Product list', 'Context']),
    A('💰', 'Paying at checkout', 'Card, wallet or cash on delivery. The order does not care which.', ['Payment method', 'Strategy'], ['Checkout', 'Context']),
  ],
  observer: [
    A('▶️', 'YouTube bell', 'Hit the bell once. Every new upload is announced to everyone who did.', ['Channel', 'Subject'], ['You', 'Observer']),
    A('📉', 'Price alerts', 'Ask to be told when a phone gets cheaper, then stop checking the page.', ['Product price', 'Subject'], ['Your alert', 'Observer']),
    A('📊', 'Spreadsheets', 'Change one cell, and every formula and chart that depends on it updates.', ['Cell', 'Subject'], ['Chart, formula', 'Observer']),
  ],
  command: [
    A('↩️', 'Ctrl + Z', 'Every edit is remembered as an action, so it can be reversed.', ['One edit', 'Command'], ['Undo list', 'Invoker history']),
    A('🧾', 'Kitchen tickets', 'An order on paper can wait, be cooked later or be cancelled.', ['Ticket', 'Command'], ['Cook', 'Receiver']),
    A('🏠', 'Smart home routines', 'Save "lights off, heating down" and replay it every night.', ['Each action', 'Command'], ['Lamp, heater', 'Receiver']),
  ],
  state: [
    A('🍔', 'Food delivery', 'Cancel is free while the order is "placed" and gone once it is "on the way".', ['Order status', 'State'], ['Cancel button', 'Action']),
    A('🎵', 'Play / pause', 'One button. What it does depends on whether music is playing.', ['Playing, paused', 'State'], ['Player', 'Context']),
    A('🏧', 'Cash machine', 'The keypad means PIN first, amount later. Same keys, different state.', ['Step you are in', 'State'], ['Machine', 'Context']),
  ],
  'template-method': [
    A('📄', 'CV templates', 'Name, experience, education: the order is fixed, and you fill the boxes.', ['Layout', 'Template method'], ['Your text', 'Abstract step']),
    A('🧪', 'Test frameworks', 'Set up, run, clean up. You write the middle, the framework calls it.', ['Runner', 'Template method'], ['setUp / tearDown', 'Hooks']),
    A('🍔', 'Burger kitchens', 'Every burger follows the same line. Only the filling step changes.', ['Assembly line', 'Template method'], ['Filling', 'Abstract step']),
  ],
  'chain-of-responsibility': [
    A('🛫', 'Airport', 'Ticket check, security, passport, gate. Fail at one and you go no further.', ['Each desk', 'Handler'], ['You', 'Request']),
    A('🎧', 'Customer support', 'A bot tries first, then an agent, then a specialist.', ['Bot, agent', 'Handlers'], ['Your problem', 'Request']),
    A('📧', 'Email filters', 'Spam check, then your rules, then the inbox. Any step can stop the mail.', ['Each filter', 'Handler'], ['Email', 'Request']),
  ],
  iterator: [
    A('📱', 'Endless feeds', 'You keep scrolling. The app fetches the next batch when you get close.', ['Scroll', 'next()'], ['Posts', 'Collection']),
    A('⏭️', 'Next song', 'Next works the same for an album, a playlist or shuffle.', ['Next button', 'next()'], ['Playlist', 'Collection']),
    A('🎫', '"Now serving 42"', 'The counter calls one ticket at a time. Nobody needs to see the whole line.', ['Display', 'Iterator'], ['Waiting people', 'Collection']),
  ],
  mediator: [
    A('💬', 'Group chats', 'You send one message to the group, and the group delivers it to everyone.', ['Group', 'Mediator'], ['Members', 'Colleagues']),
    A('🗼', 'Air traffic control', 'Pilots talk to the tower, and the tower decides who lands first.', ['Tower', 'Mediator'], ['Planes', 'Colleagues']),
    A('🚕', 'Ride apps', 'Riders and drivers never search for each other. The app matches them.', ['App', 'Mediator'], ['Riders, drivers', 'Colleagues']),
  ],
  memento: [
    A('🎮', 'Save points', 'Save before the boss. Lose, reload, and try again with the same health.', ['Save file', 'Memento'], ['Game', 'Originator']),
    A('📝', 'Version history in Docs', 'Go back to how the document looked on Tuesday.', ['A version', 'Memento'], ['History list', 'Caretaker']),
    A('📱', 'Phone backups', 'A new phone looks like your old one after a restore.', ['Backup', 'Memento'], ['Cloud', 'Caretaker']),
  ],
  visitor: [
    A('🛒', 'Supermarket checkout', 'Food is taxed one way, alcohol another. The till knows the rule for each type.', ['Till', 'Visitor'], ['Items', 'Elements']),
    A('📤', 'Export as…', 'One document goes out as PDF, Word or a web page. The document stays the same.', ['Exporter', 'Visitor'], ['Headings, images', 'Elements']),
    A('🩺', 'Health check-ups', 'Different specialists examine the same patients, each doing their own test.', ['Specialist', 'Visitor'], ['Patient', 'Element']),
  ],
  interpreter: [
    A('🧮', 'Spreadsheet formulas', 'You type =SUM(A1:A9)*2, and the sheet reads and runs it.', ['Formula', 'Expression'], ['Cells', 'Context']),
    A('🔎', 'Gmail search', 'from:mum has:attachment is a tiny language for finding mail.', ['from: has:', 'Terminals'], ['Your mail', 'Context']),
    A('💡', '"If this, then that" apps', 'If I leave home and it is dark, turn on the light. You wrote a rule, not code.', ['Your rule', 'Expression tree'], ['Phone and sensors', 'Context']),
  ],
  'dependency-injection': [
    A('🔋', 'Battery slot', 'The toy does not make its own power. You put in any AA battery.', ['Toy', 'Consumer'], ['Battery', 'Dependency']),
    A('📷', 'Camera lenses', 'One camera body, and you attach the lens the job needs.', ['Body', 'Consumer'], ['You', 'Injector']),
    A('🎮', 'Controllers', 'Plug in any controller. The game only cares that it has the right buttons.', ['Game', 'Consumer'], ['Controller', 'Dependency']),
  ],
  repository: [
    A('🖼️', 'Photo gallery', 'Search "beach". You do not know if the photos are on the phone or in the cloud.', ['Gallery search', 'Repository'], ['Phone or cloud', 'Data source']),
    A('📇', 'Contacts', 'One list of people, even when they come from the SIM, Google and work.', ['Contacts app', 'Repository'], ['SIM, Google', 'Data sources']),
    A('📚', 'Library desk', 'Ask for a book by title. Which shelf it lives on is not your concern.', ['Librarian', 'Repository'], ['Shelves', 'Storage']),
  ],
  'unit-of-work': [
    A('🛒', 'Shopping cart', 'Add and remove freely. Nothing is bought until you press Pay.', ['Cart', 'Unit of Work'], ['Pay', 'commit()']),
    A('💸', 'Bank transfer', 'Money leaves one account and reaches the other, or nothing happens at all.', ['Transfer', 'Unit of Work'], ['Failed payment', 'rollback()']),
    A('⚙️', 'Settings with "Save"', 'Change five things, then Save or Cancel all of them together.', ['Your changes', 'Pending list'], ['Cancel', 'rollback()']),
  ],
  'null-object': [
    A('👤', 'Guest checkout', 'The shop treats you as a customer called Guest, and everything still works.', ['Guest', 'Null object'], ['Account holder', 'Real object']),
    A('🖼️', 'Grey profile picture', 'No photo uploaded? You get a default picture, not a broken image.', ['Default avatar', 'Null object'], ['Your photo', 'Real object']),
    A('🔕', 'Silent mode', 'Apps still "ring" the phone. The silent ringer just does nothing.', ['Silent ringer', 'Null object'], ['Ringtone', 'Real object']),
  ],
  specification: [
    A('🏠', 'Flat search', 'Under $900 and pets allowed and not on the ground floor.', ['Each filter', 'Specification'], ['and / not', 'Combinators']),
    A('🎬', 'Movie filters', 'Comedy or action, after 2015, under two hours.', ['Each filter', 'Specification'], ['Movie list', 'Candidates']),
    A('💼', 'Job alerts', 'Save a set of rules once. New jobs are checked against it every day.', ['Saved alert', 'Combined spec'], ['New job', 'Candidate']),
  ],
  pubsub: [
    A('📻', 'Radio', 'The station broadcasts and has no list of who is listening.', ['Station', 'Publisher'], ['Frequency', 'Topic']),
    A('🛵', 'Food order events', 'One "order placed" message can reach the kitchen, the courier and the receipt service.', ['Order', 'Publisher'], ['Kitchen, courier', 'Subscribers']),
    A('⚽', 'Live score topics', 'Follow a team and get its goals. Other teams stay quiet.', ['Team', 'Topic'], ['Your phone', 'Subscriber']),
  ],
  mvc: [
    A('📈', 'Trading apps', 'One price, shown as a number, a chart and a colour. All change together.', ['Price', 'Model'], ['Chart, number', 'Views']),
    A('🍽️', 'Restaurant', 'Kitchen, waiter and plate each have one job.', ['Kitchen', 'Model'], ['Waiter', 'Controller']),
    A('🌗', 'Light and dark theme', 'The look changes completely, and your data does not move.', ['Theme', 'View'], ['Your data', 'Model']),
  ],
  'lazy-loading': [
    A('📸', 'Photo feeds', 'Pictures further down load only when you scroll to them.', ['Scroll into view', 'Trigger'], ['Loaded photo', 'Cache']),
    A('🎬', 'Video streaming', 'A two-hour film starts in a second, because only the next bit is downloaded.', ['Play', 'Trigger'], ['Buffer', 'Cache']),
    A('🗺️', 'Online maps', 'Only the streets on your screen are fetched, not the whole planet.', ['Moving the map', 'Trigger'], ['Map tiles', 'Lazy parts']),
  ],
};
