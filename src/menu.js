// Single source of truth for every guide on the site. The navbar, the home
// catalog, the breadcrumb and routing all read from here, so a new guide only
// needs one entry to show up everywhere.
export const GROUPS = [
  {
    id: 'foundations', name: 'Foundations', icon: '📚', blurb: 'Core concepts, explained visually',
    items: [
      { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '40 lessons · scale, data, reliability, architecture' },
      { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated · with real examples' },
      { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: '32 patterns · classic GoF + modern, with code' },
    ],
  },
  {
    id: 'cloud', name: 'Cloud & Security', icon: '☁️', blurb: 'Services and defences you will meet at work',
    items: [
      { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services · animated “why do we need it?”' },
      { id: 'security', icon: '🔐', name: 'Cyber Security', tag: '20 lessons · attacks, crypto, identity, defence' },
    ],
  },
  {
    id: 'cases', name: 'Case Studies', icon: '🏛️', blurb: 'Real products, simulated. Break them, then fix them',
    items: [
      { id: 'netflix', icon: '🎬', name: 'Netflix', tag: 'Streaming at scale' },
      { id: 'whatsapp', icon: '💬', name: 'WhatsApp', tag: 'Messaging at scale' },
      { id: 'phonepe', icon: '💸', name: 'PhonePe', tag: 'UPI payments at scale' },
      { id: 'booking', icon: '🎟️', name: 'Ticket Booking', tag: 'BookMyShow / redBus style' },
      { id: 'uber', icon: '🚕', name: 'Uber', tag: 'Ride hailing, break it yourself' },
      { id: 'youtube', icon: '▶️', name: 'YouTube', tag: 'Video platform, break it yourself' },
      { id: 'instagram', icon: '📸', name: 'Instagram', tag: 'Photo feeds, break it yourself' },
    ],
  },
];

export const ITEMS = GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g })));
export const findItem = (id) => ITEMS.find((i) => i.id === id);
