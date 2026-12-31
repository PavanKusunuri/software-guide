import { fmt } from '../../casekit/sim.js';

const src = {
  letter: { label: 'Netflix: shareholder letter, fourth quarter 2025 (PDF)', url: 'https://s22.q4cdn.com/959853165/files/doc_financials/2025/q4/FINAL-Q4-25-Shareholder-Letter.pdf' },
  cloud: { label: 'Netflix: completing the cloud migration (2016)', url: 'https://about.netflix.com/en/news/completing-the-netflix-cloud-migration' },
  oca: { label: 'Netflix: how it works with ISPs around the globe (2016)', url: 'https://about.netflix.com/en/news/how-netflix-works-with-isps-around-the-globe-to-deliver-a-great-viewing-experience' },
  server: { label: 'EuroBSDCon 2022: towards 800 Gb/s from one Netflix server (PDF)', url: 'https://people.freebsd.org/~gallatin/talks/euro2022.pdf' },
  evcache: { label: 'InfoQ: building a global caching system at Netflix', url: 'https://www.infoq.com/articles/netflix-global-cache/' },
  av1: { label: 'TV Technology: AV1 powers 30% of Netflix streaming (2025)', url: 'https://www.tvtechnology.com/news/av1-open-video-codec-now-powers-30-percent-of-netflix-streaming' },
  failover: { label: 'Opensource.com: how Netflix does failovers in 7 minutes flat (2018)', url: 'https://opensource.com/article/18/4/how-netflix-does-failovers-7-minutes-flat' },
  tyson: { label: 'TechRadar: Netflix struggled through Tyson vs Paul (2024)', url: 'https://techradar.com/streaming/netflix-struggled-through-tyson-vs-paul-beyonce-could-deliver-a-knockout-punch' },
  xmas: { label: 'The Register: the Christmas Eve 2012 outage explained', url: 'https://www.theregister.co.uk/2013/01/02/netflix_amazon_christmas_eve_outage_explained/' },
  ocOverview: { label: 'Netflix: Open Connect overview (PDF)', url: 'https://openconnect.netflix.com/Open-Connect-Overview.pdf' },
  appliances: { label: 'Netflix Open Connect: appliances', url: 'https://openconnect.netflix.com/en/appliances/' },
  chaos: { label: 'Netflix engineers, IEEE Software 2016: chaos engineering', url: 'https://arxiv.org/abs/1702.05843' },
  zuul: { label: 'GitHub: Netflix/zuul', url: 'https://github.com/Netflix/zuul' },
  eureka: { label: 'GitHub: Netflix/eureka', url: 'https://github.com/Netflix/eureka' },
  hystrix: { label: 'GitHub: Netflix/Hystrix', url: 'https://github.com/Netflix/Hystrix' },
  polyglot: { label: 'InfoQ: polyglot persistence powering microservices (2018)', url: 'https://www.infoq.com/articles/polyglot-persistence-microservices/' },
  viewing: { label: 'InfoQ: moving Netflix viewing history to async events (2022)', url: 'https://www.infoq.com/articles/microservices-async-migration/' },
  activeActive: { label: 'iTnews: Netflix flicks to active-active operations (2013)', url: 'https://www.itnews.com.au/news/netflix-flicks-to-active-active-operations-364302' },
  encodeTalk: { label: 'InfoQ talk: video encoding efficiency at Netflix (2021)', url: 'https://www.infoq.com/presentations/video-encoding-netflix/' },
  aom: { label: 'Alliance for Open Media: AV1 at Netflix', url: 'http://aomedia.org/av1-adoption-showcase/netflix-story/' },
  legacy: { label: 'Netflix Research: improving our video encodes (2020)', url: 'https://research.netflix.com/publication/improving-our-video-encodes-for-legacy-devices' },
  perTitle: { label: 'Streaming Media: per-title encoding, past and present (2021)', url: 'https://www.streamingmedia.com/Articles/Editorial/Featured-Articles/The-Past-Present-and-Future-of-Per-Title-Encoding-147705.aspx' },
  cosmos: { label: 'InfoQ: video quality measurement with Cosmos (2022)', url: 'https://www.infoq.com/news/2022/01/netflix-cosmos-video-quality/' },
  recs: { label: 'Netflix Help: how recommendations work', url: 'https://help.netflix.com/en/node/100639' },
  speeds: { label: 'Netflix Help: recommended internet speeds', url: 'https://help.netflix.com/en/node/306' },
  usage: { label: 'Netflix Help: how much data Netflix uses', url: 'https://help.netflix.com/en/node/87' },
};

export default {
  id: 'netflix', name: 'Netflix', accent: '#e50914', src,
  numbers: [
    { value: '325M+', label: 'paid memberships at the end of 2025', level: 'documented', src: ['letter'] }, { value: '$45.2B', label: 'revenue in 2025', level: 'documented', src: ['letter'] },
    { value: '100%', label: 'of video comes from Netflix’s own delivery network, Open Connect', level: 'documented', src: ['oca'] }, { value: '~730 Gb/s', label: 'from a single prototype video server, shown in 2022', level: 'documented', src: ['server'] },
    { value: '400M/s', label: 'cache operations, on 22,000 servers', level: 'documented', src: ['evcache'] }, { value: '65M', label: 'streams at once at the peak of Tyson vs Paul in 2024', level: 'reported', src: ['tyson'] },
    { value: '30%', label: 'of streaming uses AV1, which needs a third less bandwidth', level: 'reported', src: ['av1'] }, { value: '7 min', label: 'to move everybody out of a failing region; it once took 45', level: 'documented', src: ['failover'] },
  ],
  evolution: {
    title: 'What really happened: DVDs by post to live boxing', lead: 'The scaling story above is a model. These are the dated events, with their sources.',
    steps: [
      { when: 'August 2008', title: 'The database breaks', text: 'A corrupted database stopped DVD shipments for three days. Netflix decided to leave its single, large machines behind and move to the cloud.', lesson: 'Look for the one part that can stop everything.', level: 'documented', src: ['cloud'] },
      { when: '2011', title: 'A delivery network of its own', text: 'Netflix began building Open Connect. Internet providers get Netflix servers to place in their own networks, and they are filled with films during quiet hours.', lesson: 'If you know what people will want tomorrow, move it tonight.', level: 'documented', src: ['oca'] },
      { when: 'January 2016', title: 'The last data centre closes', text: 'The move took seven years, because Netflix did not just copy its old system. One large program became hundreds of small services. Viewing had grown a thousand times in eight years.', lesson: 'Moving old problems to new machines leaves you with old problems.', level: 'documented', src: ['cloud'] },
      { when: '2018', title: 'Leave a region in seven minutes', text: 'Moving all members out of a broken AWS region used to take about 45 minutes. Most of that was waiting for new servers to start, so Netflix prepared them in advance.', lesson: 'A recovery plan is only useful if it is faster than the problem.', level: 'documented', src: ['failover'] },
      { when: 'November 2024', title: 'Live, for 65 million', text: 'The Tyson vs Paul fight drew a peak of 65 million streams, and many viewers saw buffering. Live removes Netflix’s best trick, which is copying films the night before.', lesson: 'A new kind of traffic can break a system that is excellent at the old kind.', level: 'reported', src: ['tyson'] },
      { when: '2025', title: 'More picture, less data', text: 'AV1 reached 30% of streaming. It uses about a third less bandwidth, and those sessions had 45% fewer interruptions.', lesson: 'Saving bytes improves quality and cost at the same time.', level: 'reported', src: ['av1'] },
    ],
  },
  failures: {
    title: 'Three days that changed Netflix', lead: 'Each of these is the reason for something in today’s design.',
    items: [
      { when: 'August 2008', title: 'Three days without DVDs', level: 'documented', src: ['cloud'], chain: ['The main database was corrupted.', 'Nothing could be shipped for three days.', 'The company chose many small, spread-out systems over one big one.'], lesson: 'A single point of failure will fail one day.' },
      { when: '24 December 2012', title: 'No films on Christmas Eve', level: 'reported', src: ['xmas'], chain: ['At Amazon, a maintenance task was run on the live system by mistake.', 'It deleted the settings of some load balancers in one region.', 'Many devices could not reach Netflix.', 'Service was fully back only the next morning.'], lesson: 'Being in the cloud is not enough. You need to be able to leave one part of it.' },
      { when: '15 November 2024', title: 'The fight that kept stopping', level: 'reported', src: ['tyson'], chain: ['65 million streams at the peak, many starting together.', 'Live video cannot be placed close to viewers the day before.', 'Many people saw buffering and poor picture quality.'], lesson: 'Test the new situation at the size you hope for, not the size you expect.' },
    ],
  },
  estimate: {
    lead: 'How many of Netflix’s video servers would one big evening need?',
    inputs: [
      { key: 'v', label: 'Watching at the same time', min: 1e6, max: 1e8, step: 1e6, start: 6.5e7, show: fmt }, { key: 'b', label: 'Average quality', min: 1, max: 20, step: 0.5, start: 5, show: (x) => `${x} Mbps` },
      { key: 's', label: 'One server sends', min: 50, max: 800, step: 50, start: 200, show: (x) => `${x} Gbps` }, { key: 'c', label: 'Saved by a better codec', min: 0, max: 50, step: 5, start: 0, show: (x) => `${x}%` },
    ],
    rows: (x) => {
      const tb = (x.v * x.b * (1 - x.c / 100)) / 1e6;
      return [
        { label: 'Total traffic', how: 'viewers × quality', value: `${fmt(tb)} Tbps` }, { label: 'Servers at full speed', how: 'traffic ÷ server', value: fmt(Math.ceil((tb * 1000) / x.s)) }, { label: 'Servers with 40% spare', how: '÷ 0.6', value: fmt(Math.ceil((tb * 1000) / x.s / 0.6)) },
        { label: 'Data in a two-hour film', how: 'quality × time', value: `${((x.b * (1 - x.c / 100) * 7200) / 8000).toFixed(1)} GB` },
      ];
    },
    takeaway: 'Set the codec saving to 30%. Nearly a third of the servers disappears without one new cable, which is why Netflix invests so much in video formats.',
  },
  quiz: [
    { q: 'Three equal regions each run at 80% of their capacity. One fails. What happens?', options: ['Nothing, two are left', 'The other two would need 120%, so they fail too', 'Only new users are affected', 'The CDN takes over'], answer: 1, why: 'Each remaining region gets half of the lost traffic: 80% + 40% = 120%. With three regions you have to stay below about 67%.' },
    { q: 'Why copy cached data to other regions, if it can be rebuilt from the database?', options: ['For backups', 'So a region that takes over does not start cold', 'To save money', 'For legal reasons'], answer: 1, why: 'A cold cache would send millions of reads to the databases at the worst possible moment.' },
    { q: 'Why does live video need a different design from films?', options: ['The files are larger', 'It cannot be copied to servers the night before', 'It needs more colours', 'Devices cannot store it'], answer: 1, why: 'Open Connect’s main strength is filling servers in quiet hours. Live has no quiet hours.' },
    { q: 'Why did the move to the cloud take seven years?', options: ['Slow internet', 'They rebuilt the system instead of copying it', 'They changed provider twice', 'DVDs had to be scanned'], answer: 1, why: 'Netflix says that copying everything as it was would have been easier, but would also have moved all its problems.' },
  ],
  notPublic: ['How many people watch at the same time on a normal evening.', 'Netflix’s total traffic today.', 'How many servers it runs in AWS.', 'How appliances are ranked for each viewer and what each one holds.', 'The encoding ladder used for any particular title today.'],
  assumptions: ['The capacities and prices in the playground.', 'The equal split between regions in the region lab. Real regions differ in size.', 'The quality scores, ladders, traffic by hour, compression ratios and relative prices in the publishing, data and delivery labs.'],
};
