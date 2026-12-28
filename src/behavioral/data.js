export const THEMES = [
  { id: 'impact', t: 'Impact & delivery', icon: '🚀', q: 'Tell me about the project you are most proud of.' },
  { id: 'conflict', t: 'Disagreement', icon: '⚔️', q: 'Tell me about a time you disagreed with a colleague.' },
  { id: 'failure', t: 'Failure', icon: '🧯', q: 'Tell me about a time you failed.' },
  { id: 'ambiguity', t: 'Ambiguity', icon: '🌫️', q: 'Tell me about a time you had to act without enough information.' },
  { id: 'ownership', t: 'Ownership', icon: '🔑', q: 'Tell me about something you did that was not your job.' },
  { id: 'customer', t: 'Customer focus', icon: '🙋', q: 'Tell me about a time you went out of your way for a user.' },
  { id: 'deep', t: 'Hard technical problem', icon: '🔬', q: 'Tell me about the hardest bug you have solved.' },
  { id: 'influence', t: 'Influence & mentoring', icon: '🧑‍🏫', q: 'Tell me about a time you convinced others without authority.' },
  { id: 'feedback', t: 'Feedback & growth', icon: '🌱', q: 'Tell me about difficult feedback you received.' },
  { id: 'pressure', t: 'Pressure & priorities', icon: '⏳', q: 'Tell me about a time you could not finish everything.' },
];

export const FOLLOW = {
  impact: ['How did you measure that?', 'What would have happened without you?', 'What would you cut if you had half the time?'],
  conflict: ['What was their strongest argument?', 'How is your relationship today?', 'What if you had been overruled?'],
  failure: ['When did you first notice it?', 'Who did you tell, and when?', 'Show me that you have really changed.'],
  ambiguity: ['What was the riskiest assumption?', 'How could you have undone the decision?', 'What did you find out later?'],
  ownership: ['Why did nobody else do it?', 'What did you drop to make time?', 'Did your manager agree?'],
  customer: ['How did you know what they needed?', 'Did you ever have to say no to them?', 'What did it cost?'],
  deep: ['What did you rule out, and how?', 'Why did tests not catch it?', 'What prevents it now?'],
  influence: ['Who was the hardest to convince?', 'What did you change after hearing them?', 'What if they had said no?'],
  feedback: ['Did you agree at first?', 'What exactly did you change?', 'Would they say you improved?'],
  pressure: ['How did you decide what to drop?', 'Who was unhappy, and what did you say?', 'How do you avoid it now?'],
};

export const QUESTIONS = {
  impact: ['Tell me about the project you are most proud of.', 'Describe something you simplified.', 'Tell me about a goal you reached although much went wrong.'],
  conflict: ['Tell me about a time you disagreed with a colleague.', 'Tell me about a time you disagreed with your manager.', 'Describe a decision you did not support but had to carry out.'],
  failure: ['Tell me about a time you failed.', 'Tell me about an outage you caused.', 'Describe a deadline you missed.'],
  ambiguity: ['Tell me about a time you had to act without enough information.', 'Describe a project where the requirements kept changing.', 'Tell me about a risk you took.'],
  ownership: ['Tell me about something you did that was not your job.', 'Describe a problem you noticed before anyone else.', 'Tell me about a time you took over a project in trouble.'],
  customer: ['Tell me about a time you went out of your way for a user.', 'Describe a time you pushed back on a request from a customer.', 'How did customer feedback change something you built?'],
  deep: ['Tell me about the hardest bug you have solved.', 'Describe a time when the data contradicted your intuition.', 'Tell me about a technical decision you would make differently today.'],
  influence: ['Tell me about a time you convinced others without authority.', 'Tell me about someone you helped to grow.', 'Describe a time you raised the standard of your team.'],
  feedback: ['Tell me about difficult feedback you received.', 'Tell me about a time you gave hard feedback.', 'What did you learn in the last six months, and why?'],
  pressure: ['Tell me about a time you could not finish everything.', 'Describe a trade-off between speed and quality.', 'Tell me about a time you had to say no.'],
};

export const EXAMPLE = {
  title: 'Checkout timeouts before the sale', tags: ['deep', 'ownership', 'impact'],
  s: 'Two weeks before our biggest sale of the year, about 2% of checkouts at my company timed out. I worked on the search team, and the checkout team was fully busy with a new payment method.',
  t: 'Nobody owned the problem. I offered to find the cause within three days, and my manager agreed as long as my own release stayed on schedule.',
  a: 'First I grouped the failed requests by every field we logged, and I saw that all of them had more than twenty items in the cart. I reproduced it locally and found that we loaded the price of each item in a separate query. I considered two fixes. A cache would have been quick, but wrong prices during a sale are worse than slow ones. So I chose to load all prices in one query. I wrote a test with fifty items that fails if we send more than three queries. Because it was not my code, I walked the checkout lead through the change before I opened the pull request, and she pointed out that gift cards took a different path, which I had missed. I fixed that too. I released it to 5% of users first, compared the error rate for a day, and then moved to everyone.',
  r: 'Timeouts fell from 2% to 0.05%, and the slowest one percent of checkouts went from 9 seconds to 1.2. On the day of the sale we handled 4 times the usual traffic without an incident. The query-count test is now part of the template for new services.',
  l: 'I learned to talk to the owner of the code before writing the fix. She found in five minutes what I would have found in production.',
};

export const COMPARE = [
  {
    theme: 'conflict', q: 'Tell me about a time you disagreed with a colleague.',
    weak: 'A colleague wanted to use MongoDB and I knew it was a bad idea. We argued a lot, he was quite stubborn. In the end we escalated to our manager and she agreed with me. So we used Postgres and everything went fine.',
    weakWhy: ['Never says what the other person’s reasons were.', 'He “won” because of rank, not evidence.', 'Shows little respect. The interviewer imagines being the colleague.', '“Went fine” is not a result.'],
    strong: [['S', 'A colleague and I had to choose a database for order history. He wanted MongoDB, I wanted PostgreSQL, and the team was waiting for us.'], ['T', 'We needed a decision in a week that both of us could stand behind.'], ['A', 'I asked him to explain his main worry first. It was a fair one: the order format changed almost every month, and migrations had hurt us before. My worry was reports, which join orders with payments. I realised that both of us were guessing. So I proposed to write down the five most important queries and test both databases with 10 million orders. I built the test data, he tuned the MongoDB side so that nobody could call it unfair, and it took two days. MongoDB was easier for changes, but two of the reports took over 20 seconds. PostgreSQL with a JSON column handled both. I wrote the summary and put his point about changing formats first, because that is why the JSON column exists.'], ['R', 'We decided on day four. The column absorbed eleven format changes in the first year without a migration. He later asked me to review his next design.'], ['L', 'I now ask for the other person’s biggest worry before I defend my own idea.']],
    strongWhy: ['States the other side fairly.', 'Uses a test, not volume or rank.', 'The solution contains something from both.', 'The relationship got better.'],
  },
  {
    theme: 'failure', q: 'Tell me about a time you failed.',
    weak: 'I am a bit of a perfectionist, so once I spent too long on a feature and we shipped it a few days late. But the client was very happy with the quality in the end.',
    weakWhy: ['A strength in disguise. Interviewers hear it every day.', 'No real consequence.', 'No sign that anything changed.'],
    strong: [['S', 'Last year I ran a script to clean up inactive accounts in our production database.'], ['T', 'It was my task from start to finish, including the check that nothing important would be lost.'], ['A', 'I tested it on staging, where it worked. I did not notice that production had business accounts that log in only once a quarter. The script deactivated 340 of them. Support told me after 40 minutes. My first thought was to repair it quietly, but I knew others were already searching for the cause. I stopped the script, posted what had happened in the incident channel, including that it was my script, and restored the accounts from a backup table I had made beforehand. Then I called the three largest customers together with support. In the following week I built a small tool for such scripts: it first prints what it would change, needs a second person to approve, and works in batches of 50.'], ['R', 'All accounts were back after two hours. Nobody left, but 340 companies could not work for part of a morning because of me. The team has used my tool for 30 scripts since then, and it stopped two bad ones. One of them was mine.'], ['L', 'I no longer ask “does it work on staging?” but “how does production differ from staging?”']],
    strongWhy: ['A real mistake with real damage.', 'Admits it openly and early.', 'Fixes the cause for everybody, not only this case.', 'Proves the change with a later example.'],
  },
  {
    theme: 'ambiguity', q: 'Tell me about a time you had to act without enough information.',
    weak: 'Our product manager gave us very unclear requirements for a dashboard. I kept asking for details, but they were too busy. So I just built what I thought was right and luckily they liked it.',
    weakWhy: ['Blames somebody else.', 'Describes luck, not method.', 'No sign of reducing the risk.'],
    strong: [['S', 'Our CEO asked for “a dashboard to see how sellers are doing” before a board meeting in three weeks. The product manager was on leave.'], ['T', 'I had to find out what was really needed and deliver it, without a specification.'], ['A', 'I asked myself which mistake would be expensive. The layout is easy to change. The definition of “doing well” is not. So I spent the first day talking to two account managers and one seller, and heard the same thing three times: they look at late shipments, not at sales. I drew three sketches on paper and got ten minutes with the CEO. She crossed out two of them at once. I built that one with a nightly export, not a live connection, and wrote down that choice and when we would need to change it. I sent a link after a week and asked one question: which decision would you make with this?'], ['R', 'It was ready five days early, and in the board meeting they decided to stop onboarding in one region. The nightly export is still enough a year later.'], ['L', 'With vague requests I first separate what is cheap to change from what is not, and ask only about the second.']],
    strongWhy: ['Has a method for uncertainty.', 'Checks early and cheaply.', 'Makes a simple choice and documents its limit.', 'Result is a decision, not “they liked it”.'],
  },
];

/* Names follow Amazon's published list; the explanations are ours. */
export const LPS = [
  ['Customer Obsession', 'Start from the customer’s need and work backwards.', 'When did you push for a customer against an easier internal plan?', 'Speaking only about technology.', 'customer'],
  ['Ownership', 'Think long term and never say “not my job”.', 'Tell me about something you did outside your responsibility.', 'Leaving a mess for the next team.', 'ownership'],
  ['Invent and Simplify', 'Find new ideas, and remove complexity.', 'What did you make simpler?', 'A clever solution nobody needed.', 'impact'],
  ['Are Right, A Lot', 'Good judgement, and looking for evidence against yourself.', 'Tell me about a time you were wrong.', 'Never having changed your mind.', 'deep'],
  ['Learn and Be Curious', 'Always learning something new.', 'What did you teach yourself recently, and how did you use it?', 'A course without any application.', 'feedback'],
  ['Hire and Develop the Best', 'Raise the level of the people around you.', 'Whom did you help to grow?', 'Doing the work for them.', 'influence'],
  ['Insist on the Highest Standards', 'Do not accept “good enough” when it is not.', 'When did you refuse to ship?', 'Perfection without regard for cost.', 'pressure'],
  ['Think Big', 'Propose a bold direction.', 'Describe a proposal that went far beyond your task.', 'A big idea without a first step.', 'influence'],
  ['Bias for Action', 'Speed matters, and many decisions can be reversed.', 'Tell me about a risk you took with little data.', 'Being reckless with a one-way decision.', 'ambiguity'],
  ['Frugality', 'Do more with less.', 'What did you achieve with very few resources?', 'Saving money where it hurt customers.', 'impact'],
  ['Earn Trust', 'Listen, speak honestly, admit mistakes.', 'Tell me about hard feedback you received.', 'Blaming others.', 'feedback'],
  ['Dive Deep', 'Know the details and check the numbers.', 'When did the metric and the stories disagree?', 'Stopping at the first explanation.', 'deep'],
  ['Have Backbone; Disagree and Commit', 'Object respectfully, then support the decision fully.', 'When did you disagree with your manager?', 'Giving in too early, or never committing.', 'conflict'],
  ['Deliver Results', 'Finish the important things in spite of setbacks.', 'Tell me about a goal you nearly missed.', 'Effort described instead of a result.', 'impact'],
  ['Strive to be Earth’s Best Employer', 'Create a safe, fair and better workplace.', 'How did you make your team a better place?', 'Only social events.', 'influence'],
  ['Success and Scale Bring Broad Responsibility', 'Think about side effects on society and the environment.', 'When did you consider the wider effect of your work?', 'Never having thought about it.', 'customer'],
];

export const COMPANIES = [
  { n: 'Amazon', icon: '📦', d: 'The Leadership Principles are discussed in almost every round, next to the technical part. Expect several detailed stories and many follow-ups about data. One interviewer, the Bar Raiser, comes from outside the hiring team.', p: 'Prepare at least two stories for each frequent principle, and do not tell the same story to two interviewers.', url: 'https://www.aboutamazon.com/about-us/leadership-principles', l: 'Official principles' },
  { n: 'Google', icon: '🔎', d: 'Candidates commonly describe one conversation about leadership and “Googleyness”: working with others, handling uncertainty, putting users first, helping without being asked. Hypothetical questions (“what would you do if…”) appear too.', p: 'For hypothetical questions, give a method first and then a real example.', url: 'https://www.google.com/about/careers/applications/how-we-hire/', l: 'How we hire' },
  { n: 'Meta', icon: '♾️', d: 'Usually one behavioral round. Typical themes are conflict, moving fast, working through unclear situations, and growth after feedback.', p: 'Have one honest conflict story and one honest failure. Say what changed afterwards.', url: 'https://www.metacareers.com/', l: 'Meta careers' },
  { n: 'Apple', icon: '🍎', d: 'Teams hire for themselves, so the process differs from team to team. Expect detailed questions about your own past work and about care for quality and privacy.', p: 'Know every project on your resume in depth, and explain why this team and this product.', url: 'https://www.apple.com/careers/', l: 'Apple careers' },
  { n: 'Netflix', icon: '🎬', d: 'Culture carries unusual weight. Interviewers use the public culture memo: high performance, direct feedback, freedom with responsibility.', p: 'Read the memo and prepare one point you like and one you find hard. Honest answers are welcome.', url: 'https://jobs.netflix.com/culture', l: 'Culture memo' },
];

export const SIGNALS = [
  ['Mid-level', 'My task, my part', 'You deliver a feature reliably and ask for help in time.'],
  ['Senior', 'My project, several people', 'You set the direction, solve conflicts and improve how the team works.'],
  ['Staff', 'Several teams, open problem', 'You find the right problem, convince others and leave something that lasts.'],
];
export const ASK_THEM = ['What would make you say after six months that hiring me was a great decision?', 'What is the hardest problem the team has right now?', 'Tell me about the last time the team changed its mind.', 'How do you decide what not to do?', 'What does on-call look like, and when did it last hurt?', 'What surprised you after you joined?'];
