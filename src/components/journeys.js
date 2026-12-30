/* The three learning journeys on the home page. Each topic is [label, section, lesson?],
   `paths` are ids of guided paths (components/paths.js) and `more` is one extra [label, section] link. */
export const JOURNEYS = [
  {
    id: 'system-design', icon: '🏛️', title: 'System Design & Architecture',
    blurb: 'How systems behave under load, and what happens when parts fail.',
    topics: [
      ['Distributed systems', 'playbook', 'cap-theorem'],
      ['Scalability', 'playbook', 'vertical-horizontal'],
      ['Database design', 'playbook', 'indexes'],
      ['Caching', 'playbook', 'redis-cache'],
      ['Message queues', 'playbook', 'queues'],
      ['Reliability and fault tolerance', 'playbook', 'circuit-breaker'],
    ],
    paths: ['scale', 'data', 'reliable'],
  },
  {
    id: 'full-stack', icon: '🧰', title: 'Full-Stack Engineering',
    blurb: 'The language, the frameworks, the database and the deploy.',
    topics: [
      ['JavaScript', 'js'],
      ['React', 'react'],
      ['Node.js', 'node'],
      ['Python', 'python'],
      ['Databases', 'sqlcourse'],
      ['AWS and deployment', 'aws'],
    ],
    paths: ['aws', 'secure', 'code'],
  },
  {
    id: 'interviews', icon: '🎤', title: 'Engineering Interview Preparation',
    blurb: 'Practise the rounds you will actually sit.',
    topics: [
      ['System design interviews', 'problems'],
      ['Machine coding', 'lld'],
      ['JavaScript and React interviews', 'jsprep'],
      ['Backend engineering', 'cs'],
      ['Architecture discussions', 'arch'],
      ['Practical engineering challenges', 'incidents'],
    ],
    paths: [],
    more: ['Start with the day-by-day study plan', 'interview'],
  },
];
