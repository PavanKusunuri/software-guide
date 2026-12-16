// Incident Lab content. Each incident is a decision game: read the signals, pick a move, see the consequence.
// q: 2 = best move, 1 = defensible, 0 = makes things worse.  i = change in customer impact (points), m = minutes lost.
// "public" incidents are simplified from the company's own published post-incident write-up; "teaching" ones are invented.

export const EVIDENCE = {
  public: { icon: '📄', label: 'Public postmortem', hint: 'Simplified from the company’s published write-up. Details, timings and numbers are rounded for teaching.' },
  teaching: { icon: '🧪', label: 'Teaching scenario', hint: 'An invented but realistic situation. Not a real company’s outage.' },
};

export const CATEGORIES = ['All', 'Network', 'Data', 'Deploy', 'Capacity', 'Security'];

export const GRADES = [
  [0.85, 'S', 'Incident commander material'],
  [0.65, 'A', 'Calm and effective'],
  [0.4, 'B', 'You got there, slowly'],
  [0, 'C', 'Read the postmortem twice'],
];

export const INCIDENTS = [
  {
    id: 'fb-bgp', icon: '🌐', company: 'Facebook', year: 2021, cat: 'Network', level: 'Hard', ev: 'public',
    title: 'The day the company vanished from the internet',
    blurb: 'A routine backbone maintenance command takes every data centre offline, and the tools to fix it depend on the same network.',
    start: { impact: 0, label: 'Global users' },
    steps: [
      {
        at: '15:40', say: 'A maintenance job to assess backbone capacity runs. Seconds later, every dashboard goes red: all your data centres have lost contact with each other, and the outside world can no longer resolve your domain names.',
        signals: [['Backbone links', 'down', 'bad'], ['Public DNS lookups', 'failing', 'bad'], ['Internal tools', 'timing out', 'warn']],
        opts: [
          { t: 'Roll back the last change from your laptop over VPN', q: 0, i: 6, m: 25, o: 'The VPN, the config system and the rollback tooling all run on the network that just disappeared. You lose half an hour discovering that your recovery path was part of the outage.' },
          { t: 'Declare an incident and switch to out-of-band access (separate management network, on-site engineers)', q: 2, i: 0, m: 10, o: 'Right call. Recovery tools must not share fate with what they recover. Out-of-band access exists for exactly this moment, even though it is slow.' },
          { t: 'Restart the DNS servers to see if they recover', q: 1, i: 3, m: 15, o: 'They restart fine, but they have deliberately withdrawn themselves because they cannot reach the data centres. Restarting does not fix the cause and wastes time.' },
        ],
      },
      {
        at: '16:30', say: 'You learn the DNS servers are healthy but pulled their own routes when they could not reach the backbone (a safety check meant to stop unhealthy servers taking traffic). Employees cannot badge into buildings either. Where do people go?',
        signals: [['Data centre doors', 'badge system offline', 'bad'], ['Remote access', 'none', 'bad'], ['Engineers on site', 'a few', 'warn']],
        opts: [
          { t: 'Send trained engineers to the data centres to restore the backbone configuration by hand', q: 2, i: 0, m: 60, o: 'Slow and unglamorous, but physical access is the last resort that works when everything else fails. Plan for it before you need it.' },
          { t: 'Wait for the network to heal itself', q: 0, i: 8, m: 90, o: 'It will not. Nothing is retrying a command that removed the links. Every minute idle is a minute of global outage.' },
          { t: 'Disable the DNS health check so the servers advertise again', q: 1, i: 2, m: 40, o: 'Reasonable, and one of the real follow-ups, but with no backbone behind them the servers would just point users at dead data centres. It has to come after the network is back.' },
        ],
      },
      {
        at: '19:00', say: 'The backbone is back up. If you bring every data centre online at once, power and traffic will spike as billions of retries arrive together. How do you restore service?',
        signals: [['Backbone', 'restored', 'good'], ['Pent-up retries', 'enormous', 'warn'], ['Cache/DB tier', 'cold', 'warn']],
        opts: [
          { t: 'Switch everything on at once to end the outage fastest', q: 0, i: 6, m: 30, o: 'A thundering herd on cold caches and busy power systems can cause a second outage. Fast on paper, slower in practice.' },
          { t: 'Bring services back gradually, region by region, watching power and load', q: 2, i: -10, m: 45, o: 'Controlled ramp-up avoids a repeat. This is why large systems practise “storm” drills: restarting is its own hazard.' },
          { t: 'Keep it down until you are sure everything is perfect', q: 1, i: 2, m: 60, o: 'Cautious, but every extra hour costs billions of users. Be gradual, not stalled.' },
        ],
      },
    ],
    real: 'In October 2021 a command issued during routine maintenance disconnected Facebook’s data centres. An audit tool that should have stopped it had a bug. DNS servers then withdrew their own routes, and recovery was slowed because internal tools and physical access relied on the same network. Services came back gradually after roughly six hours.',
    lessons: ['Keep an out-of-band path (separate network, console access) that does not depend on production.', 'Guard dangerous commands with independent safety checks, and test the checks.', 'Restarting after a total outage is its own risk; ramp traffic gradually.'],
    concepts: ['Blast radius', 'Shared fate', 'Out-of-band management', 'BGP/DNS', 'Gradual restore'],
  },
  {
    id: 's3-typo', icon: '🪣', company: 'AWS S3', year: 2017, cat: 'Deploy', level: 'Medium', ev: 'public',
    title: 'One typo, a quarter of the internet',
    blurb: 'A debugging command removes far more servers than intended, and the storage service has not been restarted in years.',
    start: { impact: 0, label: 'Dependent sites' },
    steps: [
      {
        at: '09:37', say: 'Billing is slow, so an engineer runs a playbook command to remove a few servers from a subsystem. An input is entered wrong and many more servers than intended are taken out, including parts of the index and placement systems. Requests start failing in one region.',
        signals: [['GET/PUT error rate', '100%', 'bad'], ['Servers removed', 'far more than planned', 'bad'], ['Status page', 'also failing', 'warn']],
        opts: [
          { t: 'Stop all capacity-removal tooling and start restoring the removed servers', q: 2, i: 0, m: 10, o: 'First rule of an incident: stop making changes that might widen it, then restore known-good state.' },
          { t: 'Retry the original command to finish the job', q: 0, i: 15, m: 5, o: 'You repeat the very action that caused the damage. Never rerun the trigger without understanding it.' },
          { t: 'Fail users over to another region immediately', q: 1, i: 5, m: 10, o: 'Many dependent services are tied to this region’s buckets and metadata, so cross-region failover is not instant. Worth considering, rarely a quick fix.' },
        ],
      },
      {
        at: '10:30', say: 'The index and placement subsystems must restart, but they have grown huge and have not been fully restarted in years. Safety checks run on startup. Time estimate: unknown.',
        signals: [['Index subsystem', 'restarting', 'warn'], ['Startup time', 'much longer than expected', 'bad'], ['Customers', 'many apps broken', 'bad']],
        opts: [
          { t: 'Skip the startup integrity checks to come up faster', q: 0, i: 10, m: 20, o: 'You might serve corrupt or wrong objects. Durable storage must not trade correctness for speed.' },
          { t: 'Let the integrity checks run while you parallelise restarts and communicate honestly', q: 2, i: -15, m: 70, o: 'Correctness first, with regular updates. This is the slow, right path.' },
          { t: 'Roll the whole region back to yesterday’s state', q: 0, i: 8, m: 30, o: 'There is no simple “snapshot” of a live storage service; this would lose writes.' },
        ],
      },
      {
        at: '13:00', say: 'Service is recovering. Everyone wants to know how to stop this happening again. Which first fix is best?',
        signals: [['S3', 'recovering', 'good'], ['Post-incident review', 'scheduled', 'plain'], ['Tool behaviour', 'removes capacity quickly', 'warn']],
        opts: [
          { t: 'Make the tool remove capacity slowly and refuse to go below a minimum safe size', q: 2, i: 0, m: 0, o: 'Exactly the real fix: slow, bounded operations turn a typo into a small incident.' },
          { t: 'Tell engineers to be more careful', q: 0, i: 0, m: 0, o: 'Humans will always make typos. Fix the system, not the person.' },
          { t: 'Never restart the big subsystems again', q: 0, i: 0, m: 0, o: 'That is how it grew too slow to restart. Cell-based architecture (smaller partitions) is the better answer.' },
        ],
      },
    ],
    real: 'In February 2017 an engineer’s command during a billing-system debug removed more servers than intended in the US-East-1 region, taking down key S3 subsystems. They needed a full restart, which took hours because they had not been restarted at that scale for years. AWS made the tool slower and added safety limits, and began partitioning the service into smaller cells.',
    lessons: ['Operational tools need rate limits and minimum-capacity guards.', 'Blameless review: the fix is the tool, not “be careful”.', 'Smaller cells recover faster than one giant system.', 'Do not host your status page on the thing that is failing.'],
    concepts: ['Safety limits', 'Cell-based architecture', 'Blameless postmortem', 'Dependency on a single region'],
  },
  {
    id: 'gitlab-db', icon: '🗄️', company: 'GitLab', year: 2017, cat: 'Data', level: 'Medium', ev: 'public',
    title: 'Five backup methods, none of them worked',
    blurb: 'Late at night, tired, fighting replication lag, someone deletes a database directory on the wrong server.',
    start: { impact: 0, label: 'Projects affected' },
    steps: [
      {
        at: '21:00', say: 'The replica has fallen far behind the primary after a spike in load, and replication is failing. An engineer is trying to resync it. The primary is healthy and serving everyone.',
        signals: [['Primary DB', 'healthy', 'good'], ['Replica lag', 'growing', 'warn'], ['On-call fatigue', 'late-night', 'warn']],
        opts: [
          { t: 'Wipe the replica’s data directory and re-sync it from the primary', q: 1, i: 0, m: 10, o: 'A normal repair, but this is the moment accidents happen: confirm which host you are on before every destructive command.' },
          { t: 'Pause, confirm the hostname of your terminal, and snapshot before touching anything', q: 2, i: 0, m: 15, o: 'A 15-second habit that prevents the disaster in this story. Label prompts, name hosts clearly, and make deletions need a confirmation of the target.' },
          { t: 'Delete data on both servers to start fresh', q: 0, i: 40, m: 5, o: 'You have just removed your only live copy. Never destroy the primary to fix a replica.' },
        ],
      },
      {
        at: '23:00', say: 'Disaster: the delete ran on the primary. About 300 GB shrinks to a few. Production is down. You check the backups: the regular dump has been failing silently, snapshot copies are not in the expected place, and the failure e-mails were rejected.',
        signals: [['Primary DB', 'data gone', 'bad'], ['Nightly dump', 'empty (failing)', 'bad'], ['Backup alerts', 'never delivered', 'bad']],
        opts: [
          { t: 'Look for any other copy: disk snapshots, the lagging replica’s data, staging copies', q: 2, i: -20, m: 90, o: 'This is how it was salvaged: a copy used to refresh staging, about six hours old, was the best survivor. Always hunt for unexpected copies.' },
          { t: 'Try low-level file recovery tools on the disk', q: 1, i: 0, m: 60, o: 'Worth a try in parallel, but these rarely recover a live database in a consistent state.' },
          { t: 'Hide the problem and rebuild quietly', q: 0, i: 20, m: 30, o: 'Your customers are already affected. Silence destroys trust faster than data loss.' },
        ],
      },
      {
        at: '00:30', say: 'You find a six-hour-old copy. Restoring will lose about six hours of changes (issues, comments, merge requests). How do you handle communication?',
        signals: [['Latest valid copy', '~6 h old', 'warn'], ['Users', 'waiting', 'warn'], ['Public interest', 'high', 'plain']],
        opts: [
          { t: 'Restore, publish what was lost, and live-stream the recovery', q: 2, i: -15, m: 120, o: 'Radical transparency earned lasting goodwill. Be specific about what is lost and what you are doing.' },
          { t: 'Restore silently and hope no one notices missing data', q: 0, i: 5, m: 120, o: 'People will notice missing issues and comments. Trust gone for a long time.' },
          { t: 'Refuse to restore until you can recover the six lost hours', q: 0, i: 20, m: 240, o: 'Chasing a perfect recovery keeps everyone down. Restore the good copy; investigate the gap later.' },
        ],
      },
    ],
    real: 'In January 2017 an engineer working late removed a directory on the primary database instead of the replica. The usual backups were found not to work (silent failures, misconfigured notifications), and recovery used a staging copy about six hours old. GitLab published a candid, detailed post-incident report and streamed the restore.',
    lessons: ['A backup you have never restored is a hope, not a backup. Drill restores.', 'Alert on missing backups, not just failed ones.', 'Make destructive actions name their target and ask twice.', 'Honest, fast communication preserves trust.'],
    concepts: ['Backups & restores', 'RPO / RTO', 'Operational safety', 'Replication', 'Transparency'],
  },
  {
    id: 'cf-regex', icon: '🧮', company: 'Cloudflare', year: 2019, cat: 'Deploy', level: 'Medium', ev: 'public',
    title: 'A regex that ate every CPU on earth',
    blurb: 'A routine firewall rule goes out everywhere at once. A single pattern makes servers spin at 100% CPU.',
    start: { impact: 0, label: 'Traffic served' },
    steps: [
      {
        at: '13:42', say: 'Within seconds of a new managed firewall rule deploying, CPU on every edge server worldwide hits 100% and sites start returning 502 errors. Traffic drops sharply.',
        signals: [['Edge CPU', '100%', 'bad'], ['HTTP 502s', 'spiking worldwide', 'bad'], ['Last deploy', 'minutes ago', 'warn']],
        opts: [
          { t: 'Suspect an attack and start DDoS mitigation', q: 0, i: 5, m: 10, o: 'Understandable, since DDoS is a common cause, but every correlated clue (global, instant, right after a deploy) points to the change. The real team spent time here too.' },
          { t: 'Correlate with the most recent deploy and find the kill switch', q: 2, i: -5, m: 5, o: 'The best first question during any incident is “what changed?”. Fast rollback beats deep diagnosis.' },
          { t: 'Scale up the edge fleet', q: 0, i: 5, m: 10, o: 'A runaway CPU bug eats any capacity you add. Treat the cause, not the symptom.' },
        ],
      },
      {
        at: '14:02', say: 'The suspect rule is part of a feature that was deployed to production without a staged rollout (it was deemed low-risk, so it skipped canaries). You have a global “kill switch” for this feature, but few people remember how to use it.',
        signals: [['Suspect', 'new WAF rule', 'warn'], ['Rollout type', 'global at once', 'bad'], ['Kill switch', 'exists', 'good']],
        opts: [
          { t: 'Use the kill switch to disable the managed rules globally', q: 2, i: -45, m: 5, o: 'Traffic returns almost immediately. Kill switches are the cheapest insurance you can build, so rehearse using them.' },
          { t: 'Fix the regex and redeploy it everywhere', q: 1, i: -10, m: 25, o: 'It works, but you would ship a new global change under pressure with no test. Disable first, fix later.' },
          { t: 'Block the offending requests at the load balancer', q: 0, i: 5, m: 15, o: 'The problem is not a bad request, it is every request hitting the slow rule.' },
        ],
      },
      {
        at: '14:30', say: 'Service is restored. What is the most valuable long-term change?',
        signals: [['Traffic', 'normal', 'good'], ['Root cause', 'regex backtracking', 'warn'], ['Process gap', 'no staged deploy', 'warn']],
        opts: [
          { t: 'Roll out all rule changes gradually (canary, then regions) and use a regex engine with guaranteed run time', q: 2, i: 0, m: 0, o: 'Both real fixes: limit blast radius, and remove a whole class of bug (catastrophic backtracking).' },
          { t: 'Add a code-review checklist item: “check regexes”', q: 1, i: 0, m: 0, o: 'Helps a little, but humans miss this. Automated protection beats a checklist.' },
          { t: 'Stop shipping rules quickly', q: 0, i: 0, m: 0, o: 'Slower is not safer; staged is. Rapid rule updates are the product.' },
        ],
      },
    ],
    real: 'In July 2019 a new WAF rule containing a badly behaved regular expression caused catastrophic backtracking, driving CPU to 100% on Cloudflare’s global edge for about half an hour. The rule had been pushed globally at once. Cloudflare used a kill switch, then moved to staged rollouts and a regex engine with a linear-time guarantee.',
    lessons: ['“What changed?” is the first question in any incident.', 'Every change, even a “safe” one, goes through a staged rollout.', 'Build and rehearse kill switches.', 'Choose tools that make the bad case impossible, e.g. linear-time regex.'],
    concepts: ['Canary releases', 'Kill switch', 'ReDoS / backtracking', 'Blast radius'],
  },
  {
    id: 'knight', icon: '📉', company: 'Knight Capital', year: 2012, cat: 'Deploy', level: 'Hard', ev: 'public',
    title: '45 minutes, 440 million dollars',
    blurb: 'A deploy reaches seven of eight servers. The eighth still runs old code that wakes up from a reused flag.',
    start: { impact: 0, label: 'Money lost (scaled)' },
    steps: [
      {
        at: '09:30', say: 'The market opens. Your trading system starts sending huge numbers of unintended orders. Position sizes balloon. Alerts fire that look like routine system messages, and no single dashboard shows “stop”.',
        signals: [['Order volume', 'wildly abnormal', 'bad'], ['Open positions', 'ballooning', 'bad'], ['Servers on new code', '7 of 8', 'warn']],
        opts: [
          { t: 'Trigger the emergency kill switch: halt all automated trading immediately', q: 2, i: -10, m: 3, o: 'The single most valuable control any trading system has. Practise it until pressing it is a reflex, not a debate.' },
          { t: 'Investigate which server is the cause before doing anything', q: 0, i: 25, m: 15, o: 'While you analyse, the machine keeps losing money every second. When damage compounds, stop first and diagnose second.' },
          { t: 'Roll back the new software on the seven updated servers', q: 0, i: 30, m: 15, o: 'This was actually attempted in reality and made things worse: the old code was the faulty one on the eighth server, and now all eight ran it.' },
        ],
      },
      {
        at: '09:45', say: 'The system is still trading. There is no single big red button; halting takes several steps across systems. How do you reduce the damage right now?',
        signals: [['Loss rate', 'millions per minute', 'bad'], ['Control path', 'manual, multi-step', 'warn'], ['Human decision', 'needed', 'plain']],
        opts: [
          { t: 'Stop the specific server and cut its market connectivity', q: 2, i: -15, m: 10, o: 'Isolate the misbehaving component fast. A coarse stop is better than a precise stop that arrives too late.' },
          { t: 'Call a meeting to agree on a plan', q: 0, i: 25, m: 20, o: 'Incident response needs a single commander with authority to act, not a committee.' },
          { t: 'Attempt to reverse trades manually, position by position', q: 1, i: 10, m: 20, o: 'Eventually needed, but it does not stop new positions piling up.' },
        ],
      },
      {
        at: '10:15', say: 'Trading is halted. The post-mortem begins. The old feature flag had been reused for new meaning and the old code path was never removed. What matters most?',
        signals: [['Trading', 'halted', 'good'], ['Loss', 'severe', 'bad'], ['Deploy process', 'manual copy to servers', 'warn']],
        opts: [
          { t: 'Automate deployments, verify every server has the same build, and delete dead code and reused flags', q: 2, i: 0, m: 0, o: 'The real root causes: manual deployment drift, dead code left behind, and a repurposed flag.' },
          { t: 'Hire more engineers to check deployments by hand', q: 1, i: 0, m: 0, o: 'More hands do not fix a process that depends on hands. Automate and verify.' },
          { t: 'Blame the engineer who missed one server', q: 0, i: 0, m: 0, o: 'If one missed step ends the company, the problem is the process.' },
        ],
      },
    ],
    real: 'In August 2012 a software release reached only seven of eight production servers. The eighth still ran old code that responded to a reused flag by sending a flood of orders. Knight Capital lost roughly 440 million dollars in about 45 minutes and was later acquired. The lessons became standard teaching on deployment, feature flags and kill switches.',
    lessons: ['Verify all targets got the same build; automate deployments.', 'Never reuse a flag for a new meaning; delete dead code.', 'Have a tested, easy kill switch with clear authority to use it.', 'When harm compounds per second, stop first, diagnose later.'],
    concepts: ['Deployment drift', 'Feature flags', 'Kill switch', 'Incident command'],
  },
  {
    id: 'crowdstrike', icon: '🛡️', company: 'CrowdStrike', year: 2024, cat: 'Deploy', level: 'Hard', ev: 'public',
    title: 'The update that blue-screened the world',
    blurb: 'A content update to a security agent running in the kernel crashes millions of Windows machines that cannot reboot cleanly.',
    start: { impact: 0, label: 'Machines crashed' },
    steps: [
      {
        at: '04:09 UTC', say: 'A routine configuration update (content, not code) is released to all customers. Soon machines begin crashing in a boot loop. The agent runs with deep system privileges, so a crash takes the whole machine down.',
        signals: [['Crash reports', 'surging', 'bad'], ['Rollout scope', 'everyone', 'bad'], ['Affected machines', 'cannot boot', 'bad']],
        opts: [
          { t: 'Revert the faulty update at the source immediately', q: 2, i: -5, m: 78, o: 'Stops new machines from receiving it. It does not fix those already crashed, since they cannot download anything to heal.' },
          { t: 'Push a fix update to all machines', q: 0, i: 5, m: 30, o: 'A crashed machine cannot download your fix. Think about whether your remedy can actually reach the patient.' },
          { t: 'Wait for confirmation of root cause before acting', q: 0, i: 10, m: 40, o: 'Waiting while the blast radius still grows is costly. Stop the distribution first.' },
        ],
      },
      {
        at: '05:30 UTC', say: 'The bad file is withdrawn. Millions of machines still crash on boot. Fixing each requires booting into safe mode and deleting one file, often with disk-encryption recovery keys. How do you help customers?',
        signals: [['Distribution', 'stopped', 'good'], ['Recovery', 'manual, per machine', 'bad'], ['Customers', 'airlines, hospitals, banks', 'bad']],
        opts: [
          { t: 'Publish clear workaround steps, work directly with large customers, and build automated recovery tools', q: 2, i: -30, m: 180, o: 'Communication and tooling matter as much as the root-cause fix. Prioritise critical services (hospitals, airlines) first.' },
          { t: 'Say it is not a security incident and leave it at that', q: 0, i: 5, m: 20, o: 'Technically true and useless. People needed instructions, not classification.' },
          { t: 'Ask every customer to reinstall their operating system', q: 0, i: 10, m: 60, o: 'Hugely destructive and slow; there is a one-file fix.' },
        ],
      },
      {
        at: 'Next week', say: 'What changes would have contained the blast radius in the first place?',
        signals: [['Root cause', 'content validation gap', 'warn'], ['Rollout', 'no staging for content', 'warn'], ['Agent', 'in kernel space', 'warn']],
        opts: [
          { t: 'Staged rollout (canary rings), customer control over update timing, stronger validation and testing of content', q: 2, i: 0, m: 0, o: 'These are the real commitments: treat content updates like code, roll out in rings, and let customers choose their risk.' },
          { t: 'Stop updating security content', q: 0, i: 0, m: 0, o: 'Threats change daily; not updating is a different, serious risk.' },
          { t: 'Add a manual approval step for each update', q: 1, i: 0, m: 0, o: 'A human cannot spot an out-of-bounds read. Automated validation and gradual exposure scale better.' },
        ],
      },
    ],
    real: 'In July 2024 a content update to CrowdStrike’s Falcon sensor triggered a logic error that crashed Windows hosts, causing a worldwide outage of an estimated 8.5 million machines that needed manual recovery. CrowdStrike’s root-cause analysis led to staged deployment of content updates, additional validation and customer control over rollout timing.',
    lessons: ['Data and config are code: roll them out in stages too.', 'A fix must be able to reach a broken machine; plan the recovery path.', 'Software in the kernel has an enormous blast radius.', 'Give customers control over update timing for critical systems.'],
    concepts: ['Canary rings', 'Blast radius', 'Recovery path', 'Config as code'],
  },
  {
    id: 'github-2018', icon: '🔀', company: 'GitHub', year: 2018, cat: 'Data', level: 'Hard', ev: 'public',
    title: '43 seconds that split the database in two',
    blurb: 'A brief network partition causes an automatic failover, and now two clusters both accept writes.',
    start: { impact: 0, label: 'Users affected' },
    steps: [
      {
        at: '22:52 UTC', say: 'Routine maintenance replaces failed optical equipment, and connectivity between your East Coast network hub and the primary data centre drops for 43 seconds. Your automation promoted West Coast database replicas to primary. Then connectivity returns.',
        signals: [['East Coast primaries', 'accepted writes', 'warn'], ['West Coast primaries', 'accepted writes too', 'bad'], ['Replication', 'diverged', 'bad']],
        opts: [
          { t: 'Fail back immediately to East Coast to restore normal service', q: 0, i: 15, m: 5, o: 'Failing back would discard the writes accepted on the West Coast. That is permanent data loss for users.' },
          { t: 'Pause, protect data integrity, and restore consistency before serving normally', q: 2, i: -5, m: 20, o: 'The real decision: prioritise correct data over a fast return. Better down and right than up and wrong.' },
          { t: 'Keep both clusters live and merge later', q: 0, i: 25, m: 10, o: 'Two diverging sources of truth make every later hour harder, and users see inconsistent data.' },
        ],
      },
      {
        at: '23:15 UTC', say: 'Writes exist in both places that the other lacks, and the East Coast side has about a half-minute of writes that never replicated. Restoring from backup will take hours. What do you do about the website?',
        signals: [['Data divergence', 'both sides', 'bad'], ['Restore time', 'hours', 'warn'], ['Webhooks / Pages / API', 'inconsistent', 'warn']],
        opts: [
          { t: 'Degrade deliberately: pause webhooks and builds, keep reads working where safe, and tell users plainly', q: 2, i: -10, m: 90, o: 'Controlled degradation buys time for safe recovery and avoids compounding the inconsistency.' },
          { t: 'Take everything fully offline', q: 1, i: 10, m: 40, o: 'Safe for data but needlessly harsh. Partial service reduces harm.' },
          { t: 'Hide the issue and claim a minor delay', q: 0, i: 10, m: 60, o: 'Developers rely on this platform for work. Credibility lost here lasts.' },
        ],
      },
      {
        at: '+24 h', say: 'Restoring backups and replaying changes takes most of a day, but data is preserved. What do you change?',
        signals: [['Service', 'recovered', 'good'], ['Backlog', 'draining', 'warn'], ['Automation', 'too eager', 'warn']],
        opts: [
          { t: 'Make failover less eager across distant regions, improve cross-region coordination, and publish a detailed review', q: 2, i: 0, m: 0, o: 'Real follow-ups. Automation should not make irreversible decisions on a 43-second blip.' },
          { t: 'Turn off automatic failover everywhere', q: 1, i: 0, m: 0, o: 'Humans are slower and err too. Tune and bound it instead.' },
          { t: 'Move all databases into a single region', q: 0, i: 0, m: 0, o: 'Saves split-brain, creates a bigger single point of failure.' },
        ],
      },
    ],
    real: 'In October 2018 a roughly 43-second network partition caused GitHub’s orchestrator to promote West Coast MySQL primaries while East Coast primaries held unreplicated writes. GitHub chose to preserve data integrity, restoring from backups and reconciling, which meant degraded service for around 24 hours. It published a thorough post-incident analysis.',
    lessons: ['Split-brain is worse than downtime for data you cannot lose.', 'Be careful with automatic failover across distant regions.', 'Degrade deliberately and tell people.', 'Consistency vs availability is a real choice (CAP).'],
    concepts: ['Split-brain', 'CAP theorem', 'Failover', 'Data integrity over availability'],
  },
  {
    id: 'dynamo-2015', icon: '🔁', company: 'AWS DynamoDB', year: 2015, cat: 'Capacity', level: 'Hard', ev: 'public',
    title: 'The retry storm that kept the outage alive',
    blurb: 'A metadata service slows down. Clients retry. Retries make it slower. Traffic that should fade instead grows.',
    start: { impact: 0, label: 'Requests failing' },
    steps: [
      {
        at: '02:19', say: 'A brief network disruption delays responses from the metadata service that storage servers query for their data assignments. Storage servers time out and retry, and the metadata service is now overloaded by retries.',
        signals: [['Metadata latency', 'climbing', 'bad'], ['Request retries', 'exploding', 'bad'], ['Error rate', 'rising', 'warn']],
        opts: [
          { t: 'Reduce load: pause or throttle incoming requests so the metadata service can recover', q: 2, i: -5, m: 20, o: 'Break the feedback loop by cutting offered load. Only a quiet system can climb out of overload.' },
          { t: 'Add more storage servers', q: 0, i: 10, m: 15, o: 'More servers means more clients asking the overloaded metadata service. More power in the wrong place deepens the problem.' },
          { t: 'Restart the metadata service', q: 1, i: 5, m: 10, o: 'It comes back cold and is immediately buried again by the waiting retries.' },
        ],
      },
      {
        at: '02:45', say: 'The metadata service needs more capacity, but adding servers is itself blocked by the overload. What is your next move?',
        signals: [['Request rate', 'throttled', 'good'], ['Metadata capacity', 'insufficient', 'warn'], ['Cause', 'retry amplification', 'warn']],
        opts: [
          { t: 'Add capacity to the metadata service while traffic is held back, then ramp requests back gradually', q: 2, i: -35, m: 120, o: 'Once the service can handle the load it needs and the traffic returns slowly, you recover. This matches what happened.' },
          { t: 'Remove all rate limits to let work drain faster', q: 0, i: 15, m: 15, o: 'More load on a failing system is the thing that broke it.' },
          { t: 'Do nothing and wait for it to resolve', q: 0, i: 10, m: 60, o: 'Retry storms persist as long as the loop exists. Intervene.' },
        ],
      },
      {
        at: 'After', say: 'What design changes prevent a retry loop from happening again?',
        signals: [['Service', 'stable', 'good'], ['Client behaviour', 'immediate retries', 'warn'], ['Metadata size', 'grew with feature', 'warn']],
        opts: [
          { t: 'Retry with exponential backoff and jitter, protect the metadata service with limits, and make that service scale independently', q: 2, i: 0, m: 0, o: 'The standard answer: backoff plus jitter spreads retries out; limits and isolation stop one dependency from taking down the rest.' },
          { t: 'Retry faster so clients recover sooner', q: 0, i: 0, m: 0, o: 'This is the retry storm.' },
          { t: 'Never retry', q: 1, i: 0, m: 0, o: 'Retries are useful for transient errors; the flaw is unbounded, synchronised retries.' },
        ],
      },
    ],
    real: 'In September 2015 DynamoDB in US-East experienced a multi-hour disruption when a delay in a metadata service, combined with a recently launched feature that increased metadata size, led storage servers to time out and retry, overloading the service. AWS paused requests, added capacity and later improved metadata handling and isolation.',
    lessons: ['Retries need exponential backoff and jitter.', 'Protect shared dependencies with limits and isolation.', 'During overload, shed load before adding capacity.', 'A new feature can change a hidden resource (metadata size).'],
    concepts: ['Retry storm', 'Backoff & jitter', 'Load shedding', 'Cascading failure'],
  },
  {
    id: 'flash-sale', icon: '🛒', company: 'Flash sale', year: 2026, cat: 'Capacity', level: 'Medium', ev: 'teaching',
    title: 'Cache stampede on a hot product',
    blurb: 'A celebrity promotes one product. The cache entry expires and ten thousand requests hit the database in the same second.',
    start: { impact: 0, label: 'Shoppers affected' },
    steps: [
      {
        at: '12:00', say: 'A single product page gets a hundredfold surge. Its cache entry expires at exactly 12:00:00. Every request misses the cache, and the product database CPU leaps to 100%.',
        signals: [['Cache hit rate', 'dropping', 'bad'], ['DB CPU', '100%', 'bad'], ['Page latency', 'seconds', 'bad']],
        opts: [
          { t: 'Make one request rebuild the value while others wait or serve the stale copy (request coalescing)', q: 2, i: -25, m: 5, o: 'Only one request reaches the database. This is the classic fix for a stampede.' },
          { t: 'Scale the database vertically on the spot', q: 1, i: -5, m: 25, o: 'Helps eventually, but you are paying a lot to serve the same row over and over.' },
          { t: 'Clear the entire cache to start fresh', q: 0, i: 20, m: 5, o: 'Now every product misses at once. You have created a bigger stampede.' },
        ],
      },
      {
        at: '12:10', say: 'Things are steadier. Many other keys expire at the same time every hour because they were all set with the same time-to-live. What do you change?',
        signals: [['DB CPU', '60%', 'warn'], ['TTLs', 'all identical', 'warn'], ['Next expiry wave', '13:00', 'plain']],
        opts: [
          { t: 'Add random jitter to TTLs and refresh hot keys in the background before they expire', q: 2, i: -10, m: 5, o: 'Spreads expirations over time and keeps hot items warm. Two small changes with a big effect.' },
          { t: 'Remove expiry from all keys', q: 0, i: 5, m: 5, o: 'Stale prices and stock counts would be a different incident.' },
          { t: 'Lower all TTLs to one second', q: 0, i: 10, m: 5, o: 'More misses, more database load. The opposite of what you want.' },
        ],
      },
      {
        at: '12:30', say: 'Stock levels for the promoted product must stay accurate, since overselling is worse than a slow page. What protects correctness under the surge?',
        signals: [['Inventory reads', 'cached', 'warn'], ['Orders', 'racing', 'warn'], ['Oversell risk', 'real', 'bad']],
        opts: [
          { t: 'Serve product details from cache but reserve stock with an atomic decrement at checkout', q: 2, i: -5, m: 5, o: 'Cache the read-heavy view, make the write path strictly correct. Different data, different guarantees.' },
          { t: 'Cache stock counts for five minutes', q: 0, i: 15, m: 5, o: 'You will sell items you do not have.' },
          { t: 'Lock the entire product table during checkout', q: 0, i: 20, m: 5, o: 'Everyone queues behind everyone else. Scale dies.' },
        ],
      },
    ],
    real: 'This is a teaching scenario. Cache stampedes (also called thundering herds or dog-piling) are a standard failure at large sites. Common defences are request coalescing, stale-while-revalidate, TTL jitter and proactive refresh for hot keys.',
    lessons: ['Coalesce concurrent misses so one request refills the cache.', 'Jitter TTLs; do not let everything expire together.', 'Cache reads, but make writes (stock) atomic.', 'Serving slightly stale data is often better than no data.'],
    concepts: ['Cache stampede', 'Request coalescing', 'TTL jitter', 'Hot key'],
  },
  {
    id: 'leaked-key', icon: '🔑', company: 'Security', year: 2026, cat: 'Security', level: 'Medium', ev: 'teaching',
    title: 'An access key in a public repository',
    blurb: 'A cloud access key is pushed to a public repo. Bots find it in minutes and start launching servers.',
    start: { impact: 0, label: 'Exposure' },
    steps: [
      {
        at: '10:12', say: 'You receive a cloud-provider alert: an access key was found in a public repository. Billing shows many new large servers starting in regions your company never uses.',
        signals: [['Key', 'public for ~20 min', 'bad'], ['Unknown instances', 'dozens', 'bad'], ['Billing', 'spiking', 'warn']],
        opts: [
          { t: 'Revoke (disable) the key immediately, then investigate', q: 2, i: -20, m: 3, o: 'Contain first. Disabling a key is cheap and reversible, and it stops the bleed.' },
          { t: 'Delete the commit from the repository and carry on', q: 0, i: 15, m: 5, o: 'The key is already copied by scanners and sits in forks and caches. Deleting history does not un-leak a secret.' },
          { t: 'Monitor the activity quietly to learn what the attacker does', q: 0, i: 20, m: 30, o: 'Watching while someone mines coins on your account or exfiltrates data is not an investigation, it is an invitation.' },
        ],
      },
      {
        at: '10:30', say: 'The key is dead. The attacker may have created other access: new users, roles or keys. How do you make sure they are out?',
        signals: [['Original key', 'disabled', 'good'], ['New IAM users/roles', 'unknown', 'warn'], ['Audit logs', 'available', 'good']],
        opts: [
          { t: 'Review audit logs for everything this key did, remove any persistence they created, and rotate related secrets', q: 2, i: -30, m: 45, o: 'Attackers create backdoors quickly. Audit logs show exactly what they touched; assume anything the key could read is compromised.' },
          { t: 'Terminate the extra servers and consider it done', q: 1, i: -10, m: 10, o: 'Necessary but incomplete. Hidden users or roles would let them back in.' },
          { t: 'Only rotate the leaked key', q: 0, i: 5, m: 5, o: 'If they made their own credentials, rotating the original does nothing.' },
        ],
      },
      {
        at: 'Next day', say: 'How do you stop this class of leak from recurring?',
        signals: [['Root cause', 'long-lived key in code', 'warn'], ['Dev laptops', 'many keys', 'warn'], ['Scanning', 'none in CI', 'warn']],
        opts: [
          { t: 'Use short-lived credentials via roles, scan commits for secrets before they are pushed, and apply least privilege', q: 2, i: 0, m: 0, o: 'Remove long-lived secrets where you can, catch the rest early, and limit what any one key can do.' },
          { t: 'Ask developers not to commit keys', q: 0, i: 0, m: 0, o: 'It will happen again; controls must not rely on perfect behaviour.' },
          { t: 'Block all developer access to the cloud', q: 0, i: 0, m: 0, o: 'You have stopped the company working.' },
        ],
      },
    ],
    real: 'This is a teaching scenario, but leaked cloud keys are a very common real cause of account compromise. Automated scanners can find exposed keys within minutes of a public push.',
    lessons: ['Revoke first, investigate second.', 'Deleting a commit does not un-leak a secret.', 'Check audit logs for persistence; assume what the key could read is exposed.', 'Prefer short-lived credentials and least privilege; scan before push.'],
    concepts: ['Secrets management', 'Least privilege', 'Audit logs', 'Incident containment'],
  },

  {
    id: 'cert-expiry', icon: '📜', company: 'Certificates', year: 2026, cat: 'Network', level: 'Easy', ev: 'teaching',
    title: 'The certificate that expired at midnight',
    blurb: 'Every internal service call fails at once because one TLS certificate quietly expired.',
    start: { label: 'Services failing' },
    steps: [
      {
        at: '00:01', say: 'Service-to-service calls start failing with “certificate has expired”. Nothing was deployed. Customers see errors across the app.',
        signals: [['Error', 'TLS handshake failed', 'bad'], ['Last deploy', 'none', 'good'], ['Time', 'midnight exactly', 'warn']],
        opts: [
          { t: 'Check the certificate expiry dates, then renew and roll out the new certificate', q: 2, i: -25, m: 20, o: 'The error message told you the answer. Read errors literally before theorising.' },
          { t: 'Roll back the last deploy', q: 0, i: 5, m: 20, o: 'Nothing was deployed. Time-based failures have no deploy to blame.' },
          { t: 'Disable certificate verification everywhere to get traffic flowing', q: 0, i: 10, m: 10, o: 'It works for a minute and opens every connection to impersonation. Never turn off verification as a fix.' },
        ],
      },
      {
        at: '00:25', say: 'Traffic is back. Where else might the same thing be waiting?',
        signals: [['Certificates', 'hundreds, across teams', 'warn'], ['Inventory', 'incomplete', 'warn'], ['Renewal', 'manual', 'bad']],
        opts: [
          { t: 'Inventory all certificates, alert at 30/14/7 days before expiry, and automate renewal', q: 2, i: 0, m: 0, o: 'Automation (for example ACME) plus monitoring removes the human who forgets.' },
          { t: 'Set a calendar reminder for the person who renewed it', q: 0, i: 0, m: 0, o: 'People leave and calendars get ignored.' },
          { t: 'Issue certificates valid for ten years', q: 0, i: 0, m: 0, o: 'Long-lived certificates hide the problem and raise the damage if a key leaks.' },
        ],
      },
    ],
    real: 'Certificate expiry outages have hit large companies and even government services. They are among the most preventable incidents.',
    lessons: ['Monitor expiry dates and alert well ahead.', 'Automate renewal; short-lived certificates make automation a must.', 'Never disable verification to fix an outage.'],
    concepts: ['TLS', 'Automation', 'Monitoring', 'Expiry'],
  },
  {
    id: 'bad-migration', icon: '🧱', company: 'Database', year: 2026, cat: 'Data', level: 'Medium', ev: 'teaching',
    title: 'The migration that locked the orders table',
    blurb: 'A schema change on a table with 400 million rows blocks every write during peak traffic.',
    start: { label: 'Checkouts failing' },
    steps: [
      {
        at: '11:05', say: 'A deploy ran “ALTER TABLE orders ADD COLUMN …”. Checkouts hang, connections pile up and the database is at its connection limit.',
        signals: [['Order writes', 'blocked', 'bad'], ['DB connections', 'at limit', 'bad'], ['Migration', 'still running', 'warn']],
        opts: [
          { t: 'Kill the migration to release the lock, then check the app recovers', q: 2, i: -25, m: 10, o: 'Stop the thing holding the lock. Writes resume as soon as the transaction ends.' },
          { t: 'Wait; it should finish soon', q: 0, i: 15, m: 30, o: 'On 400 million rows “soon” is hours, and every second blocks revenue.' },
          { t: 'Increase the connection limit', q: 0, i: 10, m: 10, o: 'More connections just queue behind the same lock.' },
        ],
      },
      {
        at: '11:30', say: 'Service is back. You still need that column. How do you ship it safely?',
        signals: [['Table size', '400 M rows', 'warn'], ['Traffic', 'high', 'warn'], ['Need', 'new nullable column', 'plain']],
        opts: [
          { t: 'Use an online, expand-and-contract migration: add the column nullable, backfill in batches, then switch code and tighten constraints', q: 2, i: 0, m: 0, o: 'Backwards-compatible steps mean old and new code both work at every moment.' },
          { t: 'Run the same migration at 3 a.m.', q: 1, i: 0, m: 0, o: 'Lower traffic helps, but it can still block and you are alone when it does.' },
          { t: 'Never change the schema again', q: 0, i: 0, m: 0, o: 'Products evolve; make changes safe instead.' },
        ],
      },
    ],
    real: 'Teaching scenario. Locking migrations are a classic cause of production incidents; tools such as online schema change utilities exist to avoid them.',
    lessons: ['Test migrations against production-sized data.', 'Make schema changes backwards-compatible and run them in small steps.', 'Know how to cancel a long-running statement quickly.'],
    concepts: ['Expand and contract', 'Locks', 'Online schema change', 'Connection limits'],
  },
  {
    id: 'ransom-incident', icon: '🔒', company: 'Security', year: 2026, cat: 'Security', level: 'Hard', ev: 'teaching',
    title: 'Ransomware on the file servers',
    blurb: 'Files are being encrypted across the company network and a ransom note appears on screen.',
    start: { label: 'Systems encrypted' },
    steps: [
      {
        at: '08:40', say: 'Several users report files with a .locked extension. A ransom demand appears. The file server is encrypting quickly and nearby machines are showing the same symptom.',
        signals: [['Encryption', 'in progress', 'bad'], ['Spread', 'across network', 'bad'], ['Backups', 'unknown', 'warn']],
        opts: [
          { t: 'Isolate affected machines and network segments immediately, then start incident response', q: 2, i: -10, m: 10, o: 'Containment first. Cutting the network stops the spread while you work out what happened.' },
          { t: 'Pay the ransom quickly to get keys', q: 0, i: 15, m: 60, o: 'No guarantee of working keys, it funds attackers and marks you as a payer.' },
          { t: 'Reboot affected machines and see if it stops', q: 0, i: 15, m: 20, o: 'Rebooting can destroy evidence and some strains restart encryption.' },
        ],
      },
      {
        at: '09:30', say: 'Contained. Now check what you can recover. Your backups run to a network share that the same admin account can reach.',
        signals: [['Primary data', 'encrypted', 'bad'], ['Backup share', 'maybe encrypted too', 'warn'], ['Offline copy', 'weekly tapes', 'good']],
        opts: [
          { t: 'Verify backups in isolation, restore from the last clean copy, and rebuild affected machines from known-good images', q: 2, i: -30, m: 480, o: 'Restoring from clean, verified sources is slower than panic but works. Rebuild rather than clean infected hosts.' },
          { t: 'Restore backups straight onto the infected network', q: 0, i: 10, m: 60, o: 'The malware is still there and may encrypt the restored data again.' },
          { t: 'Skip investigating how they got in', q: 0, i: 10, m: 0, o: 'Without closing the entry point they will return.' },
        ],
      },
      {
        at: 'Next week', say: 'What gives the best protection next time?',
        signals: [['Entry point', 'phishing + reused admin', 'warn'], ['Backups', 'reachable', 'bad'], ['Segmentation', 'flat network', 'warn']],
        opts: [
          { t: 'Immutable offline backups, network segmentation, MFA and EDR, plus a rehearsed recovery plan', q: 2, i: 0, m: 0, o: 'Layers: prevent entry, limit spread, detect early, and be able to restore.' },
          { t: 'Buy cyber insurance and stop there', q: 0, i: 0, m: 0, o: 'It reduces money risk, not downtime or data loss.' },
          { t: 'Train staff not to click', q: 1, i: 0, m: 0, o: 'Useful, but someone will always click. Assume it happens.' },
        ],
      },
    ],
    real: 'Teaching scenario modelled on how many real ransomware cases unfold. Tested, immutable backups are the most dependable defence.',
    lessons: ['Contain first: isolate machines and segments.', 'Backups must be offline or immutable and tested.', 'Rebuild from known-good images; do not trust cleaned hosts.', 'Close the entry point or it will happen again.'],
    concepts: ['Containment', 'Immutable backups', 'Segmentation', 'EDR'],
  },
  {
    id: 'dns-outage', icon: '📛', company: 'DNS', year: 2026, cat: 'Network', level: 'Medium', ev: 'teaching',
    title: 'Your DNS provider goes down',
    blurb: 'Servers are healthy but nobody can reach you, because your domain no longer resolves.',
    start: { label: 'Users who cannot reach you' },
    steps: [
      {
        at: '16:10', say: 'Monitoring from outside the data centre shows total failure, yet every server is healthy and internal checks pass. Lookups for your domain return SERVFAIL. Your single DNS provider has a major outage.',
        signals: [['Servers', 'healthy', 'good'], ['Public DNS', 'SERVFAIL', 'bad'], ['DNS providers', 'one', 'warn']],
        opts: [
          { t: 'Confirm it with an external DNS check, then switch nameservers to a secondary provider if you have one', q: 2, i: -15, m: 40, o: 'A second authoritative provider would have kept you up. Switching takes time to propagate because of TTLs.' },
          { t: 'Restart all web servers', q: 0, i: 5, m: 20, o: 'The servers were never the problem.' },
          { t: 'Tell customers to use your raw IP address', q: 1, i: -3, m: 10, o: 'A stopgap for technical users only, and certificates will not match.' },
        ],
      },
      {
        at: '17:00', say: 'You recover. How do you prevent a single point of failure in DNS?',
        signals: [['TTL', '24 hours', 'warn'], ['Secondary DNS', 'none', 'bad'], ['Monitoring', 'internal only', 'warn']],
        opts: [
          { t: 'Use two independent DNS providers, sensible TTLs, and monitor resolution from outside your network', q: 2, i: 0, m: 0, o: 'Redundancy at a layer everyone forgets, plus outside-in checks that see what customers see.' },
          { t: 'Set TTL to one second for everything', q: 0, i: 0, m: 0, o: 'Massively more DNS queries, higher latency and cost.' },
          { t: 'Run your own single DNS server', q: 0, i: 0, m: 0, o: 'You swap one single point of failure for another, now your own.' },
        ],
      },
    ],
    real: 'Teaching scenario. Large DNS provider outages have taken many major sites offline even though their own servers were fine.',
    lessons: ['DNS is a dependency; give it redundancy.', 'Monitor from outside your network.', 'Choose TTLs deliberately; they decide how fast you can change course.'],
    concepts: ['DNS', 'Single point of failure', 'TTL', 'Synthetic monitoring'],
  },
  {
    id: 'region-failover', icon: '🗺️', company: 'Cloud', year: 2026, cat: 'Capacity', level: 'Hard', ev: 'teaching',
    title: 'A whole cloud region goes dark',
    blurb: 'Your primary region is unavailable. Do you fail over, and how do you avoid crushing the standby?',
    start: { label: 'Users offline' },
    steps: [
      {
        at: '03:20', say: 'Your cloud provider reports a regional outage. Your primary region is unreachable. A warm standby region exists, with a database replica a few seconds behind.',
        signals: [['Primary region', 'unreachable', 'bad'], ['Standby', 'warm, small', 'warn'], ['Replica lag', 'seconds', 'warn']],
        opts: [
          { t: 'Declare disaster, promote the standby database, and shift traffic gradually while scaling the standby up', q: 2, i: -35, m: 30, o: 'A deliberate, rehearsed failover accepts a few seconds of lost writes and avoids overloading the standby.' },
          { t: 'Wait; the provider will fix it soon', q: 1, i: 10, m: 90, o: 'Sometimes right, but with no end time you are down indefinitely. Set a decision deadline.' },
          { t: 'Flip 100% of traffic instantly to the small standby', q: 0, i: 15, m: 15, o: 'The cold, undersized standby falls over under full load, and now you have two outages.' },
        ],
      },
      {
        at: '04:10', say: 'You are live in the standby. The primary region returns two hours later with some data it never replicated. What now?',
        signals: [['Standby', 'serving traffic', 'good'], ['Old primary', 'back, stale', 'warn'], ['Data', 'divergence risk', 'bad']],
        opts: [
          { t: 'Keep serving from the standby, rebuild the old primary as a replica, reconcile the unreplicated writes, and fail back later in a planned window', q: 2, i: -5, m: 0, o: 'Never auto-return. Reconcile first and pick a calm time to move back.' },
          { t: 'Immediately switch back to the old primary', q: 0, i: 15, m: 20, o: 'You would lose everything written during the outage.' },
          { t: 'Let both regions accept writes', q: 0, i: 20, m: 0, o: 'Split-brain: two truths that disagree.' },
        ],
      },
    ],
    real: 'Teaching scenario. Regional outages are rare but real; the winners are teams that rehearse failover and keep standby capacity honest.',
    lessons: ['Rehearse failover; an untested standby is a guess.', 'Ramp traffic into the standby and scale it.', 'Decide RPO/RTO beforehand.', 'Fail back deliberately, never automatically.'],
    concepts: ['Disaster recovery', 'RPO / RTO', 'Warm standby', 'Split-brain'],
  },
  {
    id: 'tatkal-10am', icon: '🚆', company: 'Ticket booking', year: 2026, cat: 'Capacity', level: 'Medium', ev: 'teaching',
    title: 'The 10:00 AM booking rush',
    blurb: 'Two million people press "Book" in the same minute for a few hundred seats. Seats are double-sold and the payment page times out.',
    start: { impact: 0, label: 'Users affected' },
    steps: [
      {
        at: '09:59', say: 'Booking opens in a minute. Last week the site fell over at 10:00:05. Traffic is expected to be 200 times normal within seconds. Where do you spend your effort first?',
        signals: [['Expected spike', '200× in seconds', 'bad'], ['Auto scaling', 'takes ~5 min', 'warn'], ['Seats', 'about 250/s possible', 'plain']],
        opts: [
          { t: 'Put a waiting room in front: admit users at a rate the booking path can handle, with randomised order', q: 2, i: -25, m: 5, o: 'The bottleneck is seats, not page views. Admission control protects the core and feels fair.' },
          { t: 'Rely on auto scaling to add servers when load arrives', q: 0, i: 20, m: 5, o: 'Scaling reacts in minutes; the spike lasts seconds. And the database is the real limit.' },
          { t: 'Buy a much bigger database server', q: 1, i: -5, m: 30, o: 'Helps a little but does not fix a thundering herd on a few hot rows.' },
        ],
      },
      {
        at: '10:01', say: 'Support reports that two people hold tickets for the same seat. Both read "available" and both wrote a booking.',
        signals: [['Duplicate bookings', 'rising', 'bad'], ['Seat check', 'read then write', 'bad'], ['Refund queue', 'growing', 'warn']],
        opts: [
          { t: 'Make the seat claim one atomic conditional update (only if still available) and a unique constraint on (train, seat)', q: 2, i: -25, m: 3, o: 'The database decides the winner. A losing request gets a clean "seat taken".' },
          { t: 'Add a check in the application just before saving', q: 0, i: 10, m: 3, o: 'Still racy: the gap between check and write remains.' },
          { t: 'Serialise every booking through one server process', q: 1, i: -5, m: 10, o: 'Correct but slow, and a single point of failure.' },
        ],
      },
      {
        at: '10:05', say: 'Held seats are not being released. Users who closed the payment page still block seats, so the train appears sold out while payments are pending.',
        signals: [['Held seats', 'many stale', 'bad'], ['Payment success', 'low', 'warn'], ['Hold lifetime', 'unlimited', 'bad']],
        opts: [
          { t: 'Give each hold a short expiry (a few minutes) and release automatically, with idempotent payment confirmation', q: 2, i: -20, m: 3, o: 'Seats return to the pool without manual work, and a late payment cannot double-charge.' },
          { t: 'Ask support to release seats by hand', q: 0, i: 10, m: 10, o: 'Cannot keep up with thousands of holds.' },
          { t: 'Remove holds entirely and charge first', q: 1, i: 0, m: 8, o: 'Avoids ghost holds but you may charge people for seats someone else just took.' },
        ],
      },
    ],
    real: 'Teaching scenario modelled on high-demand booking windows. The patterns are standard: a virtual waiting room, atomic seat claims, short holds with expiry and idempotent payments.',
    lessons: ['Admission control protects the scarce resource.', 'Never check-then-write; make the claim atomic.', 'Holds need expiry.', 'Payments must be idempotent.'],
    concepts: ['Waiting room', 'Atomic conditional update', 'Seat holds with TTL', 'Idempotency'],
  },
  {
    id: 'sale-meltdown', icon: '🛍️', company: 'Big sale day', year: 2026, cat: 'Capacity', level: 'Hard', ev: 'teaching',
    title: 'Big sale day meltdown',
    blurb: 'The biggest sale of the year opens at midnight. Checkout slows, then everything, including the home page, goes down.',
    start: { impact: 0, label: 'Shoppers affected' },
    steps: [
      {
        at: '00:00', say: 'Traffic is 30 times the normal peak. Checkout latency climbs, and the product browse pages, which share the same database connection pool, start timing out too.',
        signals: [['Checkout p99', '12 s', 'bad'], ['Browse errors', 'rising', 'bad'], ['DB connections', 'exhausted', 'bad']],
        opts: [
          { t: 'Isolate checkout from browsing (separate pools and capacity) and shed non-essential features such as recommendations', q: 2, i: -25, m: 5, o: 'Bulkheads keep the money path alive and degrade the rest gracefully.' },
          { t: 'Restart all application servers', q: 0, i: 15, m: 5, o: 'Connections reset, then pile up again. You also lose warm caches.' },
          { t: 'Double the connection pool size', q: 0, i: 15, m: 8, o: 'The database is already the bottleneck; more connections make it slower.' },
        ],
      },
      {
        at: '00:08', say: 'The payment provider is slow and returning errors. Your checkout threads are waiting on it and retrying. Retries triple the load.',
        signals: [['Payment latency', '15 s', 'bad'], ['Retries', 'tripling traffic', 'bad'], ['Threads', 'all blocked', 'bad']],
        opts: [
          { t: 'Use timeouts and a circuit breaker with backoff; queue orders and confirm asynchronously', q: 2, i: -25, m: 5, o: 'You stop hammering a struggling dependency and keep accepting orders.' },
          { t: 'Retry immediately until it works', q: 0, i: 25, m: 3, o: 'A retry storm. You are now the cause of the outage.' },
          { t: 'Disable payments for everyone', q: 1, i: -5, m: 10, o: 'Safe but you lose all sales; the breaker lets some through.' },
        ],
      },
      {
        at: '00:20', say: 'You are stable but the autoscaler is only now adding servers. The team asks what to do before the next sale event.',
        signals: [['Autoscaler lag', '~10 min', 'warn'], ['Next event', 'in two weeks', 'plain'], ['Load test', 'never run at 30×', 'warn']],
        opts: [
          { t: 'Pre-scale for known events, load test at the target peak, warm caches and CDN, and rehearse a degrade plan', q: 2, i: -15, m: 3, o: 'Known traffic should not depend on reactive scaling.' },
          { t: 'Hope the autoscaler is faster next time', q: 0, i: 10, m: 1, o: 'Reactive scaling can not follow a step change.' },
          { t: 'Cap the number of shoppers permanently', q: 1, i: 0, m: 5, o: 'Safe but defeats the purpose; use a waiting room only at the extreme.' },
        ],
      },
    ],
    real: 'Teaching scenario inspired by retail sale events. Typical failures include shared connection pools, retry storms against payment providers and reactive scaling that arrives after the spike.',
    lessons: ['Isolate critical paths with bulkheads.', 'Timeouts, breakers and backoff stop retry storms.', 'Pre-scale and load test for predictable events.', 'Degrade features, not checkout.'],
    concepts: ['Bulkhead', 'Circuit breaker', 'Retry storm', 'Pre-scaling'],
  },
  {
    id: 'live-score-stampede', icon: '🏏', company: 'Live scores', year: 2026, cat: 'Capacity', level: 'Medium', ev: 'teaching',
    title: 'The final-over stampede',
    blurb: 'Ten million fans refresh the live score every second during the last over. The score API and the database behind it fall over.',
    start: { impact: 0, label: 'Fans affected' },
    steps: [
      {
        at: '21:40', say: 'Every app polls the score endpoint every second, and each request queries the database. The database is at 100% CPU and the score is minutes late.',
        signals: [['Requests', '10M/s', 'bad'], ['DB CPU', '100%', 'bad'], ['Score delay', 'minutes', 'bad']],
        opts: [
          { t: 'Make the score a small cacheable document with a short TTL (1 to 2 s) on the CDN, so millions of requests hit one cached copy', q: 2, i: -30, m: 5, o: 'Everyone sees the same data, so cache it at the edge. The database sees a handful of requests.' },
          { t: 'Add more read replicas', q: 1, i: -5, m: 20, o: 'Helps, but the load is a million times redundant. Cache first.' },
          { t: 'Ask fans to refresh less often', q: 0, i: 5, m: 1, o: 'You do not control clients.' },
        ],
      },
      {
        at: '21:46', say: 'After a wicket, millions of clients refetch at the same instant when the cached document changes and expires together.',
        signals: [['Origin spikes', 'every few seconds', 'bad'], ['Cache expiry', 'synchronised', 'warn'], ['Clients', 'poll in lockstep', 'warn']],
        opts: [
          { t: 'Collapse concurrent misses at the CDN, add jitter to client poll times and serve stale while revalidating', q: 2, i: -20, m: 3, o: 'One request refills the cache and clients spread out.' },
          { t: 'Turn the cache off to avoid stale data', q: 0, i: 25, m: 1, o: 'Back to ten million database queries.' },
          { t: 'Increase the TTL to one minute', q: 1, i: -5, m: 1, o: 'Protects the origin but the score becomes unacceptably late.' },
        ],
      },
      {
        at: '21:52', say: 'Fans want instant updates for wickets and boundaries, not 2-second-old data. How do you deliver them cheaply?',
        signals: [['Latency target', '< 1 s', 'warn'], ['Push connections', 'millions', 'warn'], ['Event rate', 'a few per minute', 'plain']],
        opts: [
          { t: 'Send small push or SSE hints for key events and let the client fetch the cacheable score; fan out in batches', q: 2, i: -15, m: 8, o: 'Events are rare and tiny. Push the hint, fetch the cached payload.' },
          { t: 'Open a WebSocket per fan and push full scorecards on every ball', q: 1, i: -5, m: 25, o: 'Works but expensive and heavy for a mostly read-only feed.' },
          { t: 'Poll every 100 ms', q: 0, i: 25, m: 5, o: 'Ten times the traffic for the same information.' },
        ],
      },
    ],
    real: 'Teaching scenario. Live-score services serve identical data to a huge audience, which makes CDN caching with short TTLs, request collapsing and lightweight push the standard tools.',
    lessons: ['Identical read-heavy data belongs in a CDN cache.', 'Collapse misses and jitter polls to avoid synchronised spikes.', 'Push small hints, fetch cacheable payloads.', 'Stale for a second beats down for a minute.'],
    concepts: ['CDN caching', 'Request collapsing', 'Jitter', 'Push vs poll'],
  },
  {
    id: 'bus-seat-ghost-locks', icon: '🚌', company: 'Bus booking', year: 2026, cat: 'Data', level: 'Medium', ev: 'teaching',
    title: 'Ghost locks on a bus seat map',
    blurb: 'Seats show as taken for hours, yet nobody has paid. Meanwhile one seat on a multi-stop route sold twice for overlapping legs.',
    start: { impact: 0, label: 'Bookings affected' },
    steps: [
      {
        at: '18:00', say: 'Popular evening buses look full, but sales are low. Seat locks created at checkout are never freed when users abandon the page.',
        signals: [['Locked seats', '60% stale', 'bad'], ['Lock TTL', 'none', 'bad'], ['Conversion', 'down', 'warn']],
        opts: [
          { t: 'Give locks a short TTL (for example 5 minutes), extend on payment start and release on failure or expiry', q: 2, i: -25, m: 3, o: 'Seats flow back to inventory automatically.' },
          { t: 'Delete all locks nightly', q: 0, i: 5, m: 3, o: 'Far too late. Evening buses are already lost.' },
          { t: 'Remove locking and let the first payment win', q: 1, i: -5, m: 8, o: 'Avoids ghosts but users pay and then lose the seat.' },
        ],
      },
      {
        at: '18:20', say: 'A bus runs A → B → C → D. Seat 12 was sold for A→C and again for B→D. Seats are tracked as a single boolean per seat.',
        signals: [['Overlap conflicts', 'appearing', 'bad'], ['Seat model', 'one flag per seat', 'bad'], ['Complaints', 'rising', 'warn']],
        opts: [
          { t: 'Track occupancy per segment (for example a bitmask of legs) and claim all requested segments in one atomic update', q: 2, i: -25, m: 5, o: 'A seat is free only if every leg you need is free; the claim is all-or-nothing.' },
          { t: 'Treat each trip leg as a separate bus', q: 0, i: 10, m: 5, o: 'The same seat could still be sold for overlapping legs.' },
          { t: 'Block the seat for the entire route once sold', q: 1, i: -5, m: 1, o: 'No conflicts but you waste capacity on partial-trip tickets.' },
        ],
      },
      {
        at: '18:40', say: 'Bus operators have their own systems and also sell the same seats. Their confirmation arrives after you showed the seat as available.',
        signals: [['Operator confirmations', 'delayed', 'warn'], ['Oversell', 'possible', 'bad'], ['Customer promise', 'confirmed seat', 'plain']],
        opts: [
          { t: 'Hold the seat with the operator first, confirm only on payment, and release on timeout; reconcile with the operator regularly', q: 2, i: -20, m: 8, o: 'Two-phase hold and confirm protects customers when inventory is shared.' },
          { t: 'Sell first and apologise if the operator rejects', q: 0, i: 20, m: 1, o: 'Trust drops quickly.' },
          { t: 'Stop selling operator seats online', q: 1, i: 0, m: 5, o: 'Safe but gives away revenue.' },
        ],
      },
    ],
    real: 'Teaching scenario. Bus aggregators share inventory with operators, so expiring locks, per-segment seat tracking and a hold then confirm protocol are the usual defences.',
    lessons: ['Every lock needs an expiry.', 'Model overlapping legs per segment, not per seat.', 'Claim atomically and all-or-nothing.', 'Use hold then confirm with external inventory.'],
    concepts: ['TTL locks', 'Segment bitmask', 'Atomic claim', 'Two-phase hold'],
  },
];
