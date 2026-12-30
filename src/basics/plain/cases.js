/* One plain-words introduction per case study. */
const start = 'Read the problem first and say in your own words what the system must do.';
const play = 'Use the simulator: change one control at a time and watch which box turns red.';
export default {
  netflix: {
    p: 'Netflix has to play video to millions of people at once without pauses. Small requests (menus, search) go to its servers. The video itself, which is enormous, is served from machines placed close to viewers.',
    hard: 'Video is so large that sending it all from one place is not practical.',
    order: [play, 'Try a mission, then read the Field guide card for each box you changed.'],
    pre: ['request-journey', 'measuring', 'scaling', 'state'],
  },
  whatsapp: {
    p: 'WhatsApp passes messages between phones. A phone may be switched off, so messages wait on the server until they can be delivered. Messages are locked so that only the people in the chat can read them.',
    hard: 'Keeping a huge number of phones connected at once, and never losing a message.',
    order: [play, 'Follow one message journey step by step, then read the Field guide.'],
    pre: ['http-apis', 'concurrency', 'distributed', 'encryption'],
  },
  phonepe: {
    p: 'A payment app asks banks to move money from one account to another through India\'s shared payment network, UPI. Several independent organisations take part, and any of them can be slow.',
    hard: 'When a reply does not arrive, you do not know whether the money moved. You must find out without paying twice.',
    order: [play, 'Follow a payment journey, especially the failing ones, then read the Field guide.'],
    pre: ['transactions', 'distributed', 'encryption', 'measuring'],
  },
  booking: {
    p: 'A ticket site sells a fixed number of seats. When a popular show opens, a great many people want the same seats in the same second.',
    hard: 'Two people must never be sold the same seat, even when both click at once and even if a payment fails halfway.',
    order: [play, 'In the seat race, watch how two buyers collide and which fix stops it.', 'Then read the payment failures and the design sheet.'],
    pre: ['concurrency', 'transactions', 'distributed', 'databases'],
  },
  uber: {
    p: 'A ride app keeps track of where drivers are, finds a suitable one near a rider, and follows the trip to payment. Drivers report their position every few seconds.',
    hard: 'Searching fast through positions that change all the time.',
    order: [start, 'Read the scaling story to see why each piece was added.', play, 'Skim the database, infrastructure, failure and cost chapters. Come back to them later.'],
    pre: ['measuring', 'data-structures', 'databases', 'distributed'],
  },
  youtube: {
    p: 'People upload videos, which are converted into several sizes and then watched by huge audiences. Uploading is slow background work. Watching must be instant.',
    hard: 'Video files are very big, so storage, conversion and delivery dominate the cost.',
    order: [start, 'Read the scaling story to see why each piece was added.', play, 'Skim the database, infrastructure, failure and cost chapters. Come back to them later.'],
    pre: ['request-journey', 'scaling', 'state', 'distributed'],
  },
  instagram: {
    p: 'People post photos, and each follower sees them in a feed. The app can prepare everyone\'s feed when a photo is posted, or build a feed when someone opens the app.',
    hard: 'Someone with millions of followers: preparing millions of feeds for one photo is very expensive.',
    order: [start, 'Read the early design and what went wrong with it.', play, 'Skim the database, infrastructure, failure and cost chapters. Come back to them later.'],
    pre: ['databases', 'state', 'scaling', 'distributed'],
  },
};
