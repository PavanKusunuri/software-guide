/* "Start here": the basics the rest of the site assumes.
   For readers with no computer science background: short sentences,
   one everyday comparison per lesson, and every new word explained. */

export const BASICS = [
  {
    id: 'client-server', icon: '📱', title: 'What happens when you open an app?',
    tagline: 'Your phone asks. A computer far away answers.',
    analogy: 'Ordering at a food counter. You ask, someone behind the counter fetches it and hands it to you. You never walk into the kitchen.',
    body: [
      'The app on your phone does not hold everyone’s photos, messages or prices. Those live on other computers, in buildings full of machines that are often far away.',
      'When you open the app, your phone sends a question to one of those computers and waits. The computer that answers is called a **server**. The one that asks is called the **client**: here, your phone.',
      'A server is a computer that is kept switched on all day so it can answer whenever someone asks. It usually has no screen or keyboard. The word “server” is also used for the program on that computer that does the answering.',
      'Much of this site is about one question: **how do you keep answering quickly when millions of people ask at once?**',
    ],
    terms: [
      { t: 'Client', d: 'The app or web browser that asks for something.' },
      { t: 'Server', d: 'The computer, or program, that waits for questions and answers them.' },
      { t: 'Internet', d: 'The worldwide network that carries the question there and the answer back.' },
    ],
    quiz: {
      q: 'You scroll a photo app and new pictures appear. Where did they most likely come from?',
      options: ['They were inside the app when you installed it', 'Your phone asked a server, and the server sent them', 'Your phone made them up', 'The phone of the person next to you sent them'],
      answer: 1,
      why: 'The app is the client. It asks a server for new pictures and shows what comes back.',
    },
  },
  {
    id: 'requests-responses', icon: '✉️', title: 'Requests and responses',
    tagline: 'Every conversation is one question and one answer.',
    analogy: 'Handing a slip through an office window. The slip says what you want. You get back the thing you asked for, or a stamp that says why not.',
    body: [
      'The question your app sends is a **request**. The answer is a **response**. Liking a post, logging in and searching are each one or more of these pairs.',
      'Both sides must agree on how to write them. The agreed rules are called **HTTP**. **HTTPS** is the same thing with the message locked, so that others along the way cannot read it.',
      'A request says two main things: **what kind** of action (`GET` means “give me”, `POST` means “here is something new”) and **which thing**, for example `/photos/42`.',
      'Every response starts with a **status code**, a three-digit number that says how it went. You may have seen **404**. Codes starting with 2 mean it worked, 4 means something was wrong with the request, and 5 means the server failed.',
    ],
    terms: [
      { t: 'Request', d: 'A message asking a server for something.' },
      { t: 'Response', d: 'The server’s reply to one request.' },
      { t: 'HTTP / HTTPS', d: 'The shared rules for writing requests and responses. The S means secure.' },
      { t: 'Status code', d: 'A number that sums up the result, such as 200 (fine) or 404 (not found).' },
    ],
    quiz: {
      q: 'An app shows “Error 500”. Where is the problem most likely to be?',
      options: ['In what you typed', 'On the server', 'In your screen', 'In your battery'],
      answer: 1,
      why: 'Codes starting with 5 mean the server failed while trying to answer.',
    },
  },
  {
    id: 'api', icon: '📋', title: 'What is an API?',
    tagline: 'The menu of things you are allowed to ask for.',
    analogy: 'A restaurant menu. You can order anything on it. You cannot walk into the kitchen, or order something that is not offered.',
    body: [
      'A server does not accept just any request. The people who build it write down the exact requests it understands, what you must send with each one, and what comes back. That list is its **API** (Application Programming Interface).',
      'The app on your phone is built to use that list. The server still checks every request: anything not on the menu is refused, and some items only work if you are logged in.',
      'APIs are not only for phones. Programs use them to talk to each other. A shopping site can ask a payment company’s API to charge a card without knowing how that company works inside.',
      'So when someone says “our system has an API”, they mean: **other programs have a defined way to ask it for things.**',
    ],
    terms: [
      { t: 'API', d: 'The list of requests a program accepts, and what it sends back for each.' },
      { t: 'Endpoint', d: 'One item on that menu, such as “show my orders”.' },
      { t: 'Third-party service', d: 'Another company’s system that an app asks for help, often for payments or maps.' },
    ],
    quiz: {
      q: 'A weather app shows forecasts made by another company. How does it most likely get them?',
      options: ['Someone copies them in by hand', 'It sends requests to that company’s API', 'It guesses from your location', 'All future forecasts came with the app'],
      answer: 1,
      why: 'The company offers an API. The weather app asks it for the forecast and shows the answer.',
    },
  },
  {
    id: 'database', icon: '🗄️', title: 'What is a database?',
    tagline: 'Where information is kept so it is still there tomorrow.',
    analogy: 'A waiter’s memory and the restaurant’s order book. If the waiter goes home, what was only in their head is gone. What is written in the book stays.',
    body: [
      'A running program can hold things in its **memory**. Memory is very fast, but it is emptied when the program stops or the computer restarts.',
      'Anything that must survive, such as accounts, orders and messages, goes into a **database**. This is a program whose whole job is to store information safely, keep it organised and find it again quickly.',
      'Many databases look like spreadsheets. A **table** holds one kind of thing, each **row** is one item, and each **column** is one detail about it, such as a name or a price. Some databases organise things differently, but the job is the same.',
      'A broken server can often just be replaced. A lost database means lost information. That is why so much of system design is about protecting the database and not overloading it.',
    ],
    terms: [
      { t: 'Memory (RAM)', d: 'Fast, temporary space. Cleared on restart.' },
      { t: 'Database', d: 'A program that keeps information safely and finds it quickly.' },
      { t: 'Table, row, column', d: 'A grid: the whole list, one item in it, and one detail about each item.' },
      { t: 'Backup', d: 'A spare copy, in case the original is lost.' },
    ],
    quiz: {
      q: 'A shop keeps shopping carts only in the server’s memory. The server restarts. What happens?',
      options: ['The carts are safe', 'The carts are emptied', 'The carts move to customers’ phones', 'All prices double'],
      answer: 1,
      why: 'Memory is cleared on restart. Carts that must survive belong in a database or another store that outlives the server.',
    },
  },
  {
    id: 'inside-a-server', icon: '⚙️', title: 'What runs out when a server gets busy?',
    tagline: 'Every computer has a few limits. One is hit first.',
    analogy: 'A kitchen. Cooks do the work, the worktop holds what is being made, the pantry stores ingredients, and the serving hatch limits how many plates can go out each minute.',
    body: [
      'The **processor (CPU)** does the work, like the cooks. Heavy jobs, such as editing photos, keep it busy.',
      '**Memory (RAM)** holds what is being worked on right now, like the worktop. Each person using the app takes a little of it.',
      '**Storage (disk)** keeps things for later, like the pantry. It fills up as people save more.',
      'The **network** carries data in and out, like the serving hatch. It can only pass so much each second, and video needs a lot.',
      'Whichever fills up first slows everything down. It is called the **bottleneck**. Making any other part bigger will not help.',
    ],
    terms: [
      { t: 'CPU', d: 'The processor: the part that does the calculating.' },
      { t: 'RAM', d: 'Memory: the temporary working space.' },
      { t: 'Bandwidth', d: 'How much data the network can carry each second.' },
      { t: 'Bottleneck', d: 'The one part that is full and holding everything else back.' },
    ],
    quiz: {
      q: 'A video site’s network is completely full, but its processor is only 20% busy. What will help?',
      options: ['A faster processor', 'More network capacity, or also sending the videos from somewhere else', 'More storage', 'A new logo'],
      answer: 1,
      why: 'Only the bottleneck matters. Extra processor power would sit unused while the network is full.',
    },
  },
  {
    id: 'scale', icon: '📈', title: 'What does “scale” mean?',
    tagline: 'Staying fast when far more people show up.',
    analogy: 'A tea stall with a sudden queue around the block. You can buy one much bigger kettle, or set up more stalls side by side.',
    body: [
      'A system **scales** well if it can serve many more people by adding computing power, without being built again from the start.',
      'Busyness is usually counted in **requests per second**, written **rps**. One person using an app might send a few requests a minute. A million people doing that at once add up to tens of thousands every second.',
      'There are two basic ways to add power. **Scale up** means using a bigger computer. **Scale out** means using more computers, with a **load balancer** in front that shares the requests between them.',
      'When requests arrive faster than the servers can answer them, people wait and then see errors. You are now ready for the Scaling Playbook, which starts with exactly this choice.',
    ],
    terms: [
      { t: 'Scale', d: 'To handle more load by adding capacity.' },
      { t: 'rps', d: 'Requests per second: how many questions arrive each second.' },
      { t: 'Load balancer', d: 'The part that hands each request to one of several servers.' },
      { t: 'Scale up / scale out', d: 'A bigger computer / more computers.' },
    ],
    quiz: {
      q: 'One server can answer 500 requests per second. 1,800 are arriving. What is the fewest identical servers that can cope?',
      options: ['2', '3', '4', '18'],
      answer: 2,
      why: '1,800 ÷ 500 = 3.6, and you cannot run part of a server, so 4. In real life you would add some spare.',
    },
  },
];
