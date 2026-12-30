/* Core CS, second batch: operating systems. Follow-ups and terms carry their longer text inline (`more`, third item). */
const L = (o) => ({ cat: 'os', level: 'Mid to senior', minutes: 14, terms: [], mistakes: [], related: [], ...o });

export const CS_OS2 = [
  L({
    id: 'syscalls', icon: '🚪', title: 'System calls, kernel mode and context switches', tagline: 'What really happens when your code calls read().',
    intro: "Your program runs in **user mode** and cannot touch hardware. To read a file or send a packet it asks the kernel through a **system call**. Most “why is this slow?” questions about the OS come down to how often you cross that line.",
    points: [
      { t: 'Two CPU modes', d: "In **user mode** the CPU refuses privileged instructions such as talking to a disk. In **kernel mode** everything is allowed. The split means a buggy app crashes itself, not the machine." },
      { t: 'A system call, step by step', d: "Your library puts a call number and arguments in registers and runs a `syscall` instruction. The CPU switches to kernel mode, the kernel checks the arguments, does the work, and returns to user mode." },
      { t: 'A system call is not a context switch', d: "The same thread keeps running, just in kernel mode. A **context switch** happens only if the thread must wait, or its time slice ends, and the scheduler runs a different thread." },
      { t: 'Interrupts', d: "Hardware interrupts the CPU when something is ready: a packet arrived, a disk read finished, a timer fired. The timer interrupt is how the OS takes the CPU back from a thread that never waits." },
      { t: 'Why buffering works', d: "Reading a 1 MB file one byte at a time is about a million system calls. Reading 8 KB at a time is 128. Same data, almost no crossing cost." },
    ],
    table: { title: 'What each crossing costs (rough orders of magnitude)', head: ['Event', 'What is saved or changed', 'Rough cost'], rows: [
      ['Function call', 'A stack frame', 'About a nanosecond'],
      ['System call', 'Registers, CPU mode', 'Around 100 ns, more with security mitigations'],
      ['Thread switch, same process', 'Registers and stack; memory map stays', 'About a microsecond, plus cold caches'],
      ['Process switch', 'Registers, stack and memory map', 'More: address translations may have to be reloaded'],
    ] },
    example: { title: 'See it: count system calls with and without buffering', code: { title: 'terminal (Linux)', lang: 'bash', src: "# 1 byte per read: about 20,000 reads and 20,000 writes. Takes seconds.\nstrace -c dd if=/dev/zero of=/dev/null bs=1 count=20000\n\n# 8 KB per read: more data with 3 of each, plus a few to start the program\nstrace -c dd if=/dev/zero of=/dev/null bs=8192 count=3" } },
    terms: [
      ['Kernel mode', "The privileged CPU mode the operating system runs in.", "Code here can reach all memory and devices, so a bug can take down the whole machine. That is why drivers are risky and why normal apps are kept out of it."],
      ['Context switch', "Saving one thread’s CPU state and loading another’s.", "The direct cost is small. The hidden cost is that the new thread finds the CPU caches full of someone else’s data, so its first memory reads are slow."],
      ['Voluntary vs involuntary switch', "Voluntary: the thread waited for I/O or a lock. Involuntary: the scheduler took the CPU away.", "`pidstat -w` shows both. Many involuntary switches suggest too many runnable threads for the cores you have."],
      ['vDSO', "A small piece of kernel code mapped into every process.", "It lets very frequent calls such as `gettimeofday` run without entering kernel mode, because reading a clock does not need privileges."],
    ],
    mistakes: ["Saying every system call causes a context switch", "Creating thousands of threads for CPU-heavy work and expecting it to go faster", "Writing logs or files without a buffer in a hot path"],
    followups: [
      { q: 'Why is a process switch more expensive than a thread switch?', hint: "Threads share one address space, so the memory map stays. Switching process changes the page table, so cached address translations may be lost.", more: "Modern CPUs tag translations with an address-space id, which avoids a full flush, but the new process still arrives to caches filled with other data. In practice the cache misses after the switch cost more than the switch itself." },
      { q: 'Your service uses 60% system CPU and 20% user CPU. What does that tell you?', hint: "The kernel is doing most of the work, so look for a flood of small system calls, heavy networking, or many context switches.", more: "I would run `strace -c -p <pid>` briefly (it slows the process) or `perf top` to see which calls dominate. Typical causes are unbuffered I/O, opening a new connection per request, or lock contention that keeps putting threads to sleep." },
    ],
    quiz: { q: 'A thread calls `read()` on a file whose data is already in the page cache. What most likely happens?', options: ['The CPU enters kernel mode, copies the data and returns to the same thread', 'The scheduler always runs another thread before the call returns', 'The thread reads the page cache directly without entering the kernel', 'The process is suspended until the disk confirms the data'], answer: 0, why: "The data is already in memory, so there is nothing to wait for: it is a system call without a context switch.", notes: ['', "A switch happens only if the thread has to wait or its time slice ends.", "The page cache belongs to the kernel. Only memory-mapped files can be read without a call each time.", "No disk access is needed when the page is cached."] },
    related: [['cs', 'scheduling-io', 'Scheduling and I/O models'], ['cs', 'linux-troubleshooting', 'Linux troubleshooting']],
  }),
  L({
    id: 'process-lifecycle', icon: '👶', title: 'Process lifecycle: fork, exec, zombies and signals', tagline: 'How processes are born, how they die, and why your container ignores Ctrl+C.',
    intro: "On Linux a process is created by **fork** (copy myself) and usually becomes a new program with **exec**. When it ends, its parent must **wait** for it. Signals are how you ask a process to stop.",
    points: [
      { t: 'fork + exec', d: "`fork()` makes a child with the same memory, shared **copy-on-write**, so nothing is copied until someone writes. `exec()` then replaces the program inside that process. Your shell does this for every command." },
      { t: 'Zombie', d: "A child that has finished but whose parent has not read its exit code yet. It uses no memory or CPU, only a slot in the process table. Thousands of them can use up all process ids." },
      { t: 'Orphan', d: "A child whose parent died first. It keeps running and is adopted by process 1, which reaps it when it ends. Orphans are normal; zombies that pile up are a bug in the parent." },
      { t: 'SIGTERM vs SIGKILL', d: "**SIGTERM** (15) asks politely: your code can finish requests and close connections. **SIGKILL** (9) cannot be caught: the kernel removes the process at once, so nothing is cleaned up." },
      { t: 'Graceful shutdown', d: "On SIGTERM: stop accepting new work, finish what is in progress with a time limit, close the database pool, exit 0. Kubernetes waits 30 seconds by default, then sends SIGKILL." },
    ],
    table: { title: 'Signals worth knowing', head: ['Signal', 'Sent by', 'Can the app handle it?', 'Exit code you will see'], rows: [
      ['SIGINT (2)', 'Ctrl+C', 'Yes', '130'], ['SIGTERM (15)', '`kill`, Docker, Kubernetes', 'Yes', '143'], ['SIGKILL (9)', '`kill -9`, the OOM killer', 'No', '137'], ['SIGSEGV (11)', 'The kernel, on a bad memory access', 'Rarely useful', '139'], ['SIGCHLD (17)', 'The kernel, when a child ends', 'Yes: call `wait()` here', 'none'],
    ] },
    example: { title: 'Make a zombie on purpose', code: { title: 'terminal (Linux)', lang: 'bash', src: "# The child exits at once, but the parent sleeps and never calls wait()\npython3 -c '\nimport os, time\nif os.fork() == 0: os._exit(0)\ntime.sleep(5)' &\nsleep 1\nps -o pid,ppid,stat,comm --ppid $!\n#   PID  PPID STAT COMMAND\n#  4243  4242 Z    python3      <- Z means zombie\n# You cannot kill it: it is already dead. Fix or stop the parent." } },
    terms: [
      ['Copy-on-write', "Parent and child share the same memory pages until one of them writes.", "Only the page being written is copied. Redis relies on this: it forks to save a snapshot while the parent keeps serving, and memory grows only with the pages that change meanwhile."],
      ['Reaping', "Reading a finished child’s exit status with wait().", "Until the parent does this, the kernel must keep the entry, because someone may still ask how the child ended. Reaping is what removes a zombie."],
      ['PID 1', "The first process, which adopts and reaps orphans.", "In a container your app is often PID 1. The kernel does not apply default signal actions to it, so without a handler SIGTERM is ignored and Docker kills it after its timeout."],
      ['Exit code', "A number from 0 to 255 that says how a process ended.", "Zero means success. When a signal ended it, shells report 128 plus the signal number, which is why an out-of-memory kill appears as 137."],
    ],
    mistakes: ["Trying to `kill -9` a zombie", "Using `kill -9` first, so the app never flushes or releases locks", "Starting the app in Docker through a shell (`CMD npm start` as a string), so the shell receives the signal and your app does not"],
    followups: [
      { q: 'Your container takes 10 seconds to stop and then exits with 137. Why?', hint: "It never reacted to SIGTERM, so Docker waited its 10-second default and sent SIGKILL: 128 + 9 = 137.", more: "Usually the app runs behind a shell that does not pass the signal on, or it is PID 1 with no handler. Use the exec form `CMD [\"node\", \"server.js\"]`, add a SIGTERM handler, or run with `--init` to get a tiny proper process 1." },
      { q: 'If fork copies the whole process, why is it fast?', hint: "It copies the page tables, not the memory. Pages are shared and marked read-only until one side writes.", more: "When a write happens, the CPU faults, the kernel copies just that page, and both sides carry on. So fork followed by exec wastes almost nothing. With a very large heap, copying the page tables alone can still pause the parent for a noticeable time." },
      { q: 'What should your service do when it receives SIGTERM?', hint: "Fail its readiness check, stop accepting connections, finish requests in progress within a deadline, close pools and exit 0.", more: "The order matters: if you close the database pool first, running requests fail. The deadline must be shorter than the platform’s grace period (30 seconds by default in Kubernetes), otherwise SIGKILL ends you halfway. Background jobs should be safe to run again." },
    ],
    quiz: { q: '`ps` shows 5,000 processes in state Z with the same parent. What fixes it?', options: ['Send SIGKILL to each zombie process', 'Fix or restart the parent so the children are reaped', 'Add more memory, because zombies hold their heap', 'Raise the CPU limit so the zombies can finish'], answer: 1, why: "A zombie is already dead and only waits for its parent to read the exit code. If the parent ends, process 1 adopts and reaps them.", notes: ["A dead process cannot be killed again.", '', "Zombies release their memory; they only hold a process-table entry.", "They have finished and need no CPU."] },
    related: [['cs', 'process-thread', 'Processes vs threads'], ['docker', null, 'Docker lessons']],
  }),
  L({
    id: 'ipc', icon: '📮', title: 'Inter-process communication', tagline: 'Pipes, sockets, shared memory and queues: which one and why.',
    intro: "Processes cannot see each other’s memory, so they need a channel. The choice is a trade between **speed**, **safety** and **whether the other side may be on another machine**.",
    points: [
      { t: 'Pipes', d: "A one-way stream of bytes between related processes: `cat log | grep ERROR`. The kernel keeps a small buffer (64 KB by default on Linux). A full pipe makes the writer wait, which is free backpressure." },
      { t: 'Unix domain sockets', d: "Two-way, same machine only, no network stack. Commonly used between a proxy and an app, or an app and PostgreSQL on the same host. Access is controlled by file permissions." },
      { t: 'TCP sockets', d: "The same programming model, and the other side can be anywhere. You pay for the network stack and must handle partial failure." },
      { t: 'Shared memory', d: "Both processes map the same physical pages, so data is not copied at all. It is the fastest option and the easiest to get wrong, because you must add your own locking." },
      { t: 'Message queues', d: "Whole messages rather than a stream of bytes. Inside one machine: POSIX queues. Between machines: a broker such as RabbitMQ or Kafka, which also survives a crash of the reader." },
    ],
    table: { title: 'Choosing', head: ['', 'Copies', 'Across machines', 'Message boundaries', 'Typical use'], rows: [
      ['Pipe', '2 (in and out of the kernel)', 'No', 'No', 'Shell pipelines, parent and child'], ['Unix socket', '2', 'No', 'Optional', 'Proxy to app, local database'], ['TCP socket', '2 plus the network', 'Yes', 'No', 'Services'], ['Shared memory', '0', 'No', 'Yours to define', 'Databases, video, trading'], ['Broker queue', 'Several', 'Yes', 'Yes', 'Background jobs, events'],
    ] },
    terms: [
      ['Named pipe (FIFO)', "A pipe with a name in the file system.", "Unrelated processes can open it by path, while an ordinary pipe only works between processes that share an ancestor. It is still one-way and still only on one machine."],
      ['Memory-mapped file', "A file that appears as memory.", "If two processes map the same file as shared, they see each other’s changes. That is a common way to get shared memory that also survives a restart."],
      ['Message framing', "Marking where one message ends and the next begins.", "TCP and pipes deliver bytes, not messages: two writes can arrive as one read. Send the length first or use a separator, or you will parse half a message."],
      ['Broken pipe', "Writing to a pipe or socket whose reader has gone.", "The kernel sends SIGPIPE or returns the error EPIPE. It is normal when a client disconnects early, so servers should handle it quietly instead of crashing."],
    ],
    mistakes: ["Assuming one `send()` equals one `recv()`", "Using shared memory without synchronisation because “it is only one integer”", "Choosing Kafka to connect two processes on the same machine"],
    followups: [
      { q: 'Why is shared memory the fastest form of IPC?', hint: "The data is never copied and the kernel is not involved after the mapping is set up: a write is just a memory write.", more: "With a pipe each message is copied from the sender into the kernel and then into the receiver, with a system call on each side. The price of skipping that is that you need a lock or a lock-free queue, and a crash can leave the data half-written." },
      { q: 'Your app and its proxy run on one host. Unix socket or localhost TCP?', hint: "A Unix socket is a little faster, uses no port and is protected by file permissions. TCP is easier to move to another host later.", more: "The difference rarely matters unless you make very many small requests. A practical benefit of the Unix socket is that you cannot run out of ephemeral ports. In containers, TCP is usually simpler because the two do not share a file system." },
    ],
    quiz: { q: 'Process A writes “HELLO” and then “WORLD” to a TCP socket. What may process B read in one call?', options: ['Always exactly “HELLO”, then “WORLD”', 'Any split, such as “HELLOWOR” and then “LD”', 'Either one whole message or an error', 'Both messages, but possibly in the wrong order'], answer: 1, why: "TCP is an ordered stream of bytes with no message boundaries. The receiver must frame messages itself.", notes: ["This is the usual bug: it works on localhost and fails on a real network.", '', "TCP does not know what a message is, so it cannot promise a whole one.", "TCP does guarantee the order of the bytes."] },
    related: [['cs', 'process-thread', 'Processes vs threads'], ['playbook', 'queues', 'Queues and background jobs']],
  }),
  L({
    id: 'memory-problems', icon: '🧯', title: 'Memory problems: leaks, fragmentation and the OOM killer', tagline: 'Read the graph, name the cause, prove it.',
    intro: "Interviewers love “memory keeps growing, what do you do?”. A good answer separates a **leak** from a **cache**, from **fragmentation**, and from simply **not enough memory**.",
    points: [
      { t: 'Leak', d: "Memory that is still referenced but never needed again. Garbage collectors cannot help: they free what is *unreachable*, not what is *unused*. Usual suspects: a static map, listeners never removed, a `ThreadLocal` in a pool." },
      { t: 'The shape of the graph', d: "Look at memory **after each garbage collection**. Flat is healthy. A rising floor is a leak. A step that then stays flat is usually a cache filling up." },
      { t: 'External fragmentation', d: "Enough free memory in total, but in pieces too small for the request. Compacting garbage collectors fix it by moving objects; C programs cannot move them." },
      { t: 'Internal fragmentation', d: "Memory wasted inside a block because sizes are rounded up. Ask for 33 bytes, get 48. Paging has the same waste in the last page." },
      { t: 'The OOM killer', d: "When Linux or a container limit runs out of memory, the kernel kills a process with SIGKILL. Exit code 137, no stack trace, nothing in your log: look in `dmesg` or the pod’s `OOMKilled` status." },
    ],
    table: { title: 'Which number are you looking at?', head: ['Number', 'What it counts', 'Trap'], rows: [
      ['Virtual size (VSZ)', 'All address space reserved', 'Huge and mostly meaningless'], ['Resident size (RSS)', 'Pages really in RAM', 'Includes shared libraries, so sums count twice'], ['Heap used', 'Live and dead objects in the language heap', 'Only meaningful just after a GC'], ['Container usage', 'What the memory limit is compared with', 'Includes some page cache, not only your heap'],
    ] },
    example: { title: 'A strong spoken answer: “memory grows until the pod restarts”', text: "“First I confirm it is a leak: I look at heap used after full garbage collections over a day. If the floor rises with traffic and never comes down, it is.\n\nThen I check whether the heap is growing or something outside it. If the heap is flat but resident memory grows, I suspect native memory: threads, direct buffers or a native library.\n\nIf it is the heap, I take two heap dumps an hour apart and compare them by retained size. The class that grew leads me to who holds it. In one service it was a map keyed by request id that was only cleaned on success, so every error leaked an entry.\n\nThe fix was removing the entry in a `finally` block, plus a size limit and an alert on memory after GC, so the next one is caught in a day, not a month.”" },
    terms: [
      ['Retained size', "How much memory would be freed if this object disappeared.", "Heap tools sort by it because a tiny map object can keep gigabytes alive. Shallow size counts only the object itself and usually points at harmless byte arrays."],
      ['GC root', "A starting point the collector treats as alive.", "Static fields, running threads and local variables are roots. Anything reachable from a root is kept, so finding a leak means finding the path from a root to the unwanted object."],
      ['Thrashing', "Spending more time moving pages to and from disk than working.", "It happens when active memory is larger than RAM. CPU use looks low while everything is slow, because every thread is waiting for a page."],
      ['Swap', "Disk space used as an overflow for RAM.", "It avoids an immediate kill, but even an SSD is far slower than memory. Many servers turn it off so that a problem is a clear failure rather than a slow death."],
    ],
    mistakes: ["Calling every growing graph a leak: caches and lazy loading grow too", "Raising the memory limit and closing the ticket", "Setting the JVM heap equal to the container limit, leaving nothing for threads and native memory"],
    followups: [
      { q: 'Can a garbage-collected language leak memory?', hint: "Yes. The collector frees only unreachable objects. Anything still referenced stays, needed or not.", more: "The classic cases are a static collection without a limit, event listeners that are added but never removed, closures that hold a large object, and thread-local values in a pool whose threads never end. The fix is always the same: remove the reference or put a bound on it." },
      { q: 'The pod is OOMKilled but the Java heap is only half full. How?', hint: "The limit covers the whole process: heap plus thread stacks, metaspace, direct buffers, code cache and native libraries.", more: "Each thread reserves up to about 1 MB of stack by default, so 500 threads matter. I would leave headroom, for example with `-XX:MaxRAMPercentage=70`, and turn on native memory tracking to see which area is growing before changing anything." },
    ],
    quiz: { q: 'Which observation is the best evidence of a memory leak in a Java service?', options: ['Heap usage rises between garbage collections', 'Heap used after full collections keeps rising day after day', 'Resident memory is higher than the heap size', 'Memory jumped once after a deploy and stayed flat'], answer: 1, why: "What survives a full collection is really referenced. If that floor keeps rising, something is being kept forever.", notes: ["That is normal: dead objects pile up until the next collection.", '', "That is expected, because stacks, metaspace and buffers live outside the heap.", "That looks like a cache or a new feature, not a leak."] },
    related: [['cs', 'memory', 'Virtual memory'], ['cs', 'linux-troubleshooting', 'Linux troubleshooting']],
  }),
  L({
    id: 'linux-troubleshooting', icon: '🩺', title: '“The server is slow”: Linux troubleshooting', tagline: 'A fixed order of checks, so you never guess.',
    intro: "This is an operating-systems question in disguise. Give an **order**: is it CPU, memory, disk, network, or waiting for something else? Name one command for each and say what you would look for.",
    points: [
      { t: '1. What changed, and who is affected?', d: "Ask before typing: one user or all, one server or all, since when, was there a deploy? Half of all incidents end here." },
      { t: '2. Use the USE method', d: "For each resource check **Utilisation** (how busy), **Saturation** (how much is queueing) and **Errors**. A disk at 60% with a long queue is a bigger problem than a CPU at 90% with none." },
      { t: '3. Read load average correctly', d: "Load counts threads running, ready to run, **and on Linux also waiting for disk**. Compare it with the number of cores. Load 16 on 4 cores with idle CPU means threads are stuck on I/O." },
      { t: '4. Then go to the process', d: "Find the top process, then ask what it is doing: a thread dump for Java, a profiler for CPU, `strace` for system calls." },
      { t: '5. If the machine is healthy', d: "Low CPU, free memory, idle disk, slow requests: the app is **waiting**. Look at the database, a downstream call, a connection pool or a lock." },
    ],
    table: { title: 'Symptom, command, what to look for', head: ['Question', 'Command', 'Look for'], rows: [
      ['Is it overloaded at all?', '`uptime`', 'Load compared with `nproc`; 1, 5 and 15 minute trend'], ['CPU: whose and what kind?', '`top`, `mpstat -P ALL 1`', 'us = your code, sy = kernel, wa = waiting for disk, st = stolen by the hypervisor'], ['Memory?', '`free -h`, `vmstat 1`', '“available”, not “free”; si/so above 0 means swapping'], ['Disk?', '`iostat -xz 1`', 'await (delay) and aqu-sz (queue)'], ['Disk full?', '`df -h` and `df -i`', 'Space, and also **inodes**'], ['Network?', '`ss -s`, `ss -tanp`', 'Many CLOSE_WAIT or TIME_WAIT, full Recv-Q'], ['Open files?', '`lsof -p PID | wc -l`', 'Close to `ulimit -n`'], ['Kernel complaints?', '`dmesg -T | tail`', 'OOM kills, disk errors'],
    ] },
    example: { title: 'A strong 60-second answer', text: "“I start with scope: is it one host or all, and what changed. Then I check the host in a fixed order.\n\n`uptime` against the core count tells me whether it is overloaded. If load is high and CPU is high, I find the process with `top` and profile it. If load is high but CPU is idle, threads are stuck on disk, so I check `iostat`.\n\nI check `free` for available memory and `vmstat` for swapping, `df` for space and inodes, and `dmesg` for OOM kills.\n\nIf the host looks healthy, the app is waiting on something else. I would look at database time, pool usage and downstream latency in our traces.\n\nIf users are hurting, I mitigate first, by rolling back or adding capacity, and find the cause afterwards.”" },
    terms: [
      ['Load average', "The average number of threads running or waiting, over 1, 5 and 15 minutes.", "On Linux it includes threads in uninterruptible sleep, normally waiting for disk. So a high load does not always mean a busy CPU, which is the usual trap in this question."],
      ['I/O wait', "Time the CPU was idle while a disk request was pending.", "It is a hint, not proof: a busy CPU hides it because then the CPU is not idle. Confirm with the disk’s own delay and queue figures in `iostat`."],
      ['Steal time', "Time your virtual CPU was ready but the host ran someone else.", "High steal means a noisy neighbour or a burstable cloud instance that has used up its credits. No change in your code will help; move or resize the instance."],
      ['Inode', "The record that stores a file’s metadata.", "A file system has a fixed number of them. Millions of tiny files can use them all up, and then you get “No space left on device” although `df -h` shows free space."],
    ],
    mistakes: ["Starting with a random command, or with “restart it”", "Worrying that “free” memory is low: Linux uses spare RAM as disk cache", "Deleting a big log that a process still has open: the space returns only when that process closes it"],
    followups: [
      { q: 'Load average is 20 on an 8-core machine but CPU is 10%. What is happening?', hint: "About 20 threads are waiting, mostly for disk or a network file system, because Linux counts uninterruptible sleep in the load.", more: "I would run `ps -eo state,pid,comm | grep '^D'` to list the blocked processes, and `iostat -xz 1` to see which device has a high delay and queue. A hung NFS mount gives exactly this picture, and so does a cloud disk that has reached its IOPS limit." },
      { q: '`df -h` shows 30% free, but writes fail with “No space left on device”. Why?', hint: "Probably no inodes left: check `df -i`. Millions of small files use an inode each.", more: "Other causes are a quota, blocks reserved for root, or a different file system mounted at that path. The opposite puzzle is also common: `du` shows little but `df` shows full, because a deleted file is still held open. `lsof +L1` lists those files." },
      { q: 'CPU is at 100% in one Java process. How do you find the line of code?', hint: "`top -H -p PID` gives the hot thread. Convert its id to hex and find that `nid` in a thread dump from `jstack`.", more: "Take three dumps a few seconds apart: if the same stack appears each time, that is the loop. A sampling profiler such as async-profiler or Java Flight Recorder is better if you may install it. If the hot threads are garbage-collection threads, the problem is memory, not a loop." },
    ],
    quiz: { q: 'Load is 24 on 8 cores, CPU is 85% idle and memory is fine. What do you check next?', options: ['Disk or network-storage delay, because threads are blocked on I/O', 'A CPU profiler, because the load says the CPU is overloaded', 'The garbage collector, because load counts paused threads', 'Nothing yet, because the CPU has plenty of room'], answer: 0, why: "Linux load includes threads in uninterruptible I/O sleep. High load with an idle CPU points to storage.", notes: ['', "The CPU is 85% idle, so there is little to profile.", "Garbage collection would show up as busy CPU.", "Idle CPU does not mean healthy: requests are stuck waiting."] },
    related: [['cs', 'scheduling-io', 'Scheduling and I/O models'], ['cs', 'network-troubleshooting', 'Network troubleshooting'], ['incidents', null, 'Incident Lab']],
  }),
];
