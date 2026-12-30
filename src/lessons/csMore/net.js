/* Core CS, second batch: networking. */
const L = (o) => ({ cat: 'net', level: 'Mid to senior', minutes: 14, terms: [], mistakes: [], related: [], ...o });

export const CS_NET2 = [
  L({
    id: 'network-layers', icon: '🍰', title: 'The network layers: OSI and TCP/IP', tagline: 'What each layer adds, and how to use layers to find a fault.',
    intro: "Layers let each part do one job. Your HTTP request is wrapped by TCP, then IP, then Ethernet, sent, and unwrapped in the opposite order. You need the **job of each layer**, one example, and what breaks there.",
    points: [
      { t: 'Encapsulation', d: "Each layer adds its own header around the data from above. A web request on the wire is Ethernet [ IP [ TCP [ TLS [ HTTP ] ] ] ]." },
      { t: 'Two addresses, two jobs', d: "The **IP address** says where the packet finally goes and normally stays the same end to end. The **MAC address** says which device on *this* link gets it next, and changes at every router." },
      { t: 'Ports pick the program', d: "IP gets the packet to a machine. The TCP or UDP **port** picks the process. A connection is identified by four values: source IP and port, destination IP and port." },
      { t: 'The model is a map, not the law', d: "The internet uses the four-layer TCP/IP model. OSI has seven and is the shared vocabulary: “a layer 4 load balancer”, “a layer 7 firewall”. TLS does not fit neatly anywhere, and saying so is fine." },
    ],
    table: { title: 'The seven layers, with something real in each', head: ['OSI layer', 'TCP/IP layer', 'Job', 'Unit', 'Examples', 'Typical fault'], rows: [
      ['7 Application', 'Application', 'What the program means', 'Message', 'HTTP, DNS, SMTP', '500 error, wrong header'], ['6 Presentation', 'Application', 'Format and encryption', 'Message', 'JSON, TLS (roughly)', 'Expired certificate'], ['5 Session', 'Application', 'Keep a conversation', 'Message', 'Sessions, sockets (roughly)', 'Session dropped'], ['4 Transport', 'Transport', 'Program to program', 'Segment', 'TCP, UDP', 'Connection refused'], ['3 Network', 'Internet', 'Machine to machine, across networks', 'Packet', 'IP, ICMP, routers', 'No route, wrong subnet'], ['2 Data link', 'Link', 'Next device on this link', 'Frame', 'Ethernet, Wi-Fi, switches', 'Duplicate MAC, wrong VLAN'], ['1 Physical', 'Link', 'Bits as signals', 'Bit', 'Cable, fibre, radio', 'Unplugged cable'],
    ] },
    example: { title: 'Say it in 40 seconds', text: "“Layers split the work. At the bottom, the physical and link layers move frames to the next device using MAC addresses. The network layer, IP, gets packets across networks to the right machine. The transport layer, TCP or UDP, gets data to the right program by port, and TCP adds ordering and retransmission. On top, the application layer gives the bytes meaning, for example HTTP.\n\nI find it most useful for debugging. If ping works but the port is refused, layers 1 to 3 are fine and the problem is at 4 or above. If the TCP connection opens but TLS fails, I look at certificates, not routing.”" },
    terms: [
      ['MTU', "The largest packet a link will carry, usually 1,500 bytes on Ethernet.", "TCP therefore puts about 1,460 bytes of data in each segment, after 40 bytes of headers. VPNs add headers and lower the limit, which can make large transfers hang while small ones work."],
      ['ARP', "Finds the MAC address for an IP address on the local network.", "The sender broadcasts “who has 10.0.0.5?” and the owner answers. If the destination is in another network, the sender asks for the MAC of its gateway instead."],
      ['ICMP', "Messages about the network itself, used by ping and traceroute.", "It also carries “packet too big”. Firewalls that block all ICMP break path MTU discovery, and they make ping fail even though the server is up."],
      ['Router vs switch', "A switch forwards frames inside one network; a router forwards packets between networks.", "The switch looks at MAC addresses (layer 2) and the router at IP addresses (layer 3). Many home and cloud devices do both jobs in one box."],
    ],
    mistakes: ["Reciting seven names with no example", "Saying ping works on a port: it uses ICMP, which has no ports", "Thinking the MAC address of the web server reaches your laptop"],
    followups: [
      { q: 'Ping fails but the website loads. How?', hint: "Ping uses ICMP and the website uses TCP. A firewall may drop ICMP and still allow port 443.", more: "So a failed ping does not prove a server is down. I would test the port that matters with `curl -v https://host` or `nc -vz host 443`. The opposite also happens: ping succeeds because the machine is up, but the application on it has crashed." },
      { q: 'What changes in a packet as it passes a router?', hint: "The router removes the frame, lowers the TTL, looks up the route and wraps the packet in a new frame with new MAC addresses.", more: "The source and destination IP stay the same, unless the device also does NAT, as a home router does: then it rewrites the source address and port. When TTL reaches zero, the packet is dropped and an ICMP message is returned, which is how traceroute discovers each hop." },
    ],
    quiz: { q: 'Your laptop sends a packet to a server in another country. Which destination MAC address is in the frame that leaves the laptop?', options: ['The MAC address of the server', 'The MAC address of your default gateway', 'The MAC address of the nearest DNS server', 'No MAC address, because the server is remote'], answer: 1, why: "MAC addresses only matter on the local link. The frame goes to the router, which creates a new frame for the next hop.", notes: ["You never learn it: ARP works only inside your own network.", '', "DNS translates names and does not forward your packets.", "Every Ethernet frame needs a destination MAC address."] },
    related: [['cs', 'load-balancing-l4-l7', 'L4 vs L7'], ['cs', 'url-to-page', 'URL to page']],
  }),
  L({
    id: 'subnets-nat', widget: 'subnet', widgetTitle: 'Subnet calculator: change the prefix and watch the range', icon: '🧮', title: 'IP addresses, subnets and NAT', tagline: 'Do the CIDR maths in your head and explain how private machines reach the internet.',
    intro: "An IPv4 address is 32 bits. The **prefix** (`/24`) says how many bits name the network; the rest name the machine. With that and NAT you can answer most cloud networking questions.",
    points: [
      { t: 'Size of a block', d: "A `/n` block has 2^(32−n) addresses. `/24` = 256, `/26` = 64, `/28` = 16. Each step up in the prefix **halves** the block." },
      { t: 'Find the block in your head', d: "For `10.0.5.200/26`: blocks are 64 wide, so they start at 0, 64, 128, 192. 200 falls in the one from 192 to 255. Network `10.0.5.192`, broadcast `10.0.5.255`, usable 193 to 254." },
      { t: 'Local or gateway?', d: "A machine compares the destination with its own network. Same network: deliver directly (ARP). Different: send to the **default gateway**." },
      { t: 'Private ranges', d: "`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`. They are not routed on the internet, so everyone can reuse them." },
      { t: 'NAT', d: "The gateway replaces the private source address and port with its own public address and a free port, and remembers the pair to route the reply back. Connections *from outside* find no entry, so they are dropped." },
    ],
    table: { title: 'Prefixes worth memorising', head: ['Prefix', 'Addresses', 'Usable in a normal network', 'Usable in an AWS subnet (5 reserved)', 'Typical use'], rows: [
      ['/16', '65,536', '65,534', 'Largest VPC size', 'A whole VPC'], ['/20', '4,096', '4,094', '4,091', 'A large app subnet'], ['/24', '256', '254', '251', 'A normal subnet'], ['/26', '64', '62', '59', 'A small tier'], ['/28', '16', '14', '11', 'Smallest AWS subnet'], ['/32', '1', '1', 'not a subnet', 'One address in a firewall rule'],
    ] },
    terms: [
      ['CIDR', "The notation address/prefix, such as 10.0.0.0/16.", "It replaced the old class A, B and C networks. Any prefix length is allowed, so you can cut a block to the size you need and routers can merge neighbours into one route."],
      ['Longest prefix match', "Routers use the most specific route that matches.", "With routes for 10.0.0.0/16 and 10.0.5.0/24, a packet for 10.0.5.9 takes the /24. The default route 0.0.0.0/0 matches everything and therefore wins only when nothing else does."],
      ['DHCP', "Gives a machine its address, gateway and DNS servers automatically.", "The machine broadcasts a request, a server offers a lease for a limited time, and the machine renews it. In a cloud network the provider does this for you."],
      ['Broadcast address', "The last address of a subnet, which reaches every machine in it.", "The first address names the network itself, so an ordinary subnet loses two addresses. AWS keeps five and does not support broadcast at all."],
    ],
    mistakes: ["Giving two VPCs the same range and discovering later that they cannot be peered", "Forgetting that the cloud reserves addresses", "Calling NAT a firewall: it hides machines as a side effect, but you still need rules"],
    followups: [
      { q: 'How does a server in a private subnet download updates?', hint: "Its route table sends internet traffic to a NAT gateway in a public subnet, which rewrites the source address and forwards it.", more: "Replies come back because the gateway remembers the connection. Nobody outside can start a connection inwards. For services such as S3, a gateway endpoint avoids the NAT gateway completely, which is safer and removes its per-gigabyte charge." },
      { q: 'You need subnets for 100, 50 and 20 machines from 10.0.0.0/24. How do you split it?', hint: "100 needs a /25 (126 usable), 50 needs a /26 (62), 20 needs a /27 (30). Give out the largest first.", more: "That gives 10.0.0.0/25, 10.0.0.128/26 and 10.0.0.192/27, with 10.0.0.224/27 left for growth. Allocating the largest first keeps every block aligned to its own size. In AWS I would subtract five addresses instead of two and check again." },
      { q: 'What happens when a NAT gateway runs out of ports?', hint: "New connections to that destination fail or time out, although the servers and the network look healthy.", more: "Each public address has about 64,000 ports per destination address and port. Many short connections to one API use them up quickly. Reuse connections with keep-alive, add public addresses to the gateway, or use a private endpoint so the traffic does not pass NAT." },
    ],
    quiz: { q: 'Which network contains 172.20.10.77/28?', options: ['172.20.10.64, up to 172.20.10.79', '172.20.10.0, up to 172.20.10.127', '172.20.10.72, up to 172.20.10.87', '172.20.10.70, up to 172.20.10.85'], answer: 0, why: "A /28 has 16 addresses, so blocks start at multiples of 16: 64 is the last one not above 77, and it ends at 79.", notes: ['', "That is a /25: 128 addresses.", "A /28 must start at a multiple of 16, and 72 is not one.", "70 is not a multiple of 16, so it cannot start a block."] },
    related: [['playbook', 'ip-addresses', 'IP addresses and ports'], ['aws', 'vpc', 'AWS VPC']],
  }),
  L({
    id: 'tcp-lifecycle', icon: '🤝', title: 'The life of a TCP connection', tagline: 'Handshake, close, TIME_WAIT, CLOSE_WAIT and running out of ports.',
    intro: "Most production networking bugs are about connections being **opened too often** or **never closed**. If you can name the state a connection is stuck in, you can name the side with the bug.",
    points: [
      { t: 'Open: three steps', d: "SYN, SYN-ACK, ACK. Both sides tell each other their starting sequence number and confirm the other’s. Two steps would not prove to the server that the client heard its number." },
      { t: 'Close: four steps', d: "FIN, ACK, FIN, ACK. Each direction closes on its own, because one side may still have data to send." },
      { t: 'TIME_WAIT', d: "The side that closes **first** waits (60 seconds on Linux) before the same address and port pair may be used again, so late packets cannot confuse a new connection. It is normal." },
      { t: 'CLOSE_WAIT', d: "The other side closed and **your program has not called close()**. It does not time out by itself. Many of these means a leak in your code." },
      { t: 'Refused or timeout?', d: "**Refused** is a fast answer (RST): the machine is there, nothing listens on that port. **Timeout** is silence: a firewall drops packets, the host is down, or the route is wrong." },
    ],
    table: { title: 'Stuck states and who is to blame', head: ['Many connections in…', 'Meaning', 'Who fixes it'], rows: [
      ['SYN_SENT', 'We called, nobody answers', 'Firewall, route or dead host'], ['SYN_RECV', 'Half-open; possibly a SYN flood', 'SYN cookies, filtering'], ['ESTABLISHED and idle', 'Pool larger than needed, or a peer that vanished', 'Idle timeout, keepalive'], ['CLOSE_WAIT', 'Peer finished, our app did not close', '**Our code**'], ['TIME_WAIT', 'We closed first, many times', 'Reuse connections'],
    ] },
    example: { title: 'The port-exhaustion sum (say this in an interview)', text: "“Each outgoing connection needs a local port. Linux uses 32768 to 60999 by default, which is about 28,000 ports. After closing, a port waits 60 seconds in TIME_WAIT for the same destination.\n\nSo to one address and port I can open about 28,000 / 60, roughly **470 new connections a second**. Above that I get “cannot assign requested address”.\n\nThe right fix is to keep connections open and reuse them through a pool. Then one connection serves thousands of requests and I also save a round trip or two each time. Changing kernel settings only moves the limit.”" },
    terms: [
      ['Ephemeral port', "The temporary local port the system picks for an outgoing connection.", "A connection is identified by both addresses and both ports, so the same local port can be used for different destinations at once. The limit is therefore per destination."],
      ['Backlog', "The queue of finished handshakes waiting for accept().", "If the app accepts too slowly the queue fills and new clients time out, even though the CPU may look idle. `ss -ltn` shows its length as Recv-Q on the listening socket."],
      ['RST', "An immediate “this connection does not exist”.", "You get it from a closed port, from an app that crashed, or when a load balancer’s idle timeout closed a connection your pool still believes is open."],
      ['Keepalive', "TCP keepalive finds dead peers; HTTP keep-alive reuses a connection.", "They only share a name. TCP keepalive on Linux starts after two hours by default, which is far too late behind a cloud load balancer, so set it much lower."],
    ],
    mistakes: ["Treating TIME_WAIT as a leak", "Creating a new HTTP client for every request", "A server keep-alive timeout shorter than the load balancer’s, which causes occasional 502 errors"],
    followups: [
      { q: 'Why three messages to open and four to close?', hint: "Opening combines the server’s ACK and SYN in one packet. Closing cannot always combine them, because the server may still have data to send.", more: "After receiving a FIN, the server acknowledges it at once but sends its own FIN only when its application closes. If it has nothing left, the two are often combined, so a real trace may show three packets. The important idea is that each direction closes independently." },
      { q: 'You see 20,000 sockets in CLOSE_WAIT. What do you do?', hint: "It is our bug: the remote side closed and our code never did. Find the code path that does not close the response or connection.", more: "`ss -tanp state close-wait` shows the process and the remote address, which tells you which client library is involved. Usually an error path returns without closing the response body. Restarting frees them, but use try-with-resources or `finally`, and set timeouts." },
      { q: 'Why do users see a random 502 every few thousand requests behind a load balancer?', hint: "The app closes idle connections sooner than the load balancer does, so a request is occasionally sent on a connection that is just closing.", more: "An AWS Application Load Balancer keeps idle connections for 60 seconds by default, while Node.js closes them after only 5. Set the application’s keep-alive timeout above the balancer’s, for example 65 seconds, so the balancer is always the side that closes." },
    ],
    quiz: { q: 'A client gets “connection refused” within 2 ms. What is the most likely cause?', options: ['A firewall silently drops the packets', 'The host is reachable, but nothing is listening on that port', 'The DNS name does not exist', 'The server accepted the connection but is overloaded'], answer: 1, why: "A fast refusal is a real answer (RST) from the machine: it is up and reachable, but no program has that port open.", notes: ["Dropped packets give silence and then a timeout, not a fast answer.", '', "That fails earlier, with a name-resolution error.", "Then the connection would open and be slow, or time out."] },
    related: [['cs', 'tcp-udp', 'TCP vs UDP'], ['playbook', 'connection-pooling', 'Connection pooling']],
  }),
  L({
    id: 'tcp-congestion', widget: 'tcp', widgetTitle: 'Watch the congestion window grow', icon: '🚦', title: 'TCP reliability, flow control and congestion control', tagline: 'Why a 1 Gbit/s link can still be slow.',
    intro: "TCP must not overwhelm the **receiver** (flow control) or the **network** (congestion control). Both limit how much may be sent before an acknowledgement returns, so **round-trip time**, not bandwidth, often decides speed.",
    points: [
      { t: 'Reliability', d: "Every byte has a number. The receiver acknowledges what it has in order. Missing data is sent again after a timeout, or sooner when **three duplicate ACKs** show that later packets arrived." },
      { t: 'Flow control', d: "The receiver advertises a **window**: the free space in its buffer. If the application reads slowly, the window shrinks to zero and the sender stops." },
      { t: 'Slow start', d: "The sender does not know the network’s capacity, so it starts with about 10 packets and doubles every round trip until it sees loss or reaches a threshold. A new connection is therefore slow." },
      { t: 'Reacting to loss', d: "CUBIC, the usual default, treats loss as congestion: it cuts the window and grows back. BBR instead estimates bandwidth and delay, so random loss on Wi-Fi hurts it less." },
      { t: 'Bandwidth-delay product', d: "Data that must be in flight to fill a link = bandwidth × round-trip time. For 100 Mbit/s and 200 ms: 2.5 MB. If the window is 64 KB, you get about 2.6 Mbit/s, whatever you pay for." },
    ],
    table: { title: 'Two windows that people mix up', head: ['', 'Receive window', 'Congestion window'], rows: [
      ['Protects', 'The receiver’s buffer', 'The network in between'], ['Set by', 'The receiver, sent in each ACK', 'The sender, by its own estimate'], ['Shrinks when', 'The application reads slowly', 'Packets are lost (CUBIC)'], ['Visible in a trace?', 'Yes, in the header', 'No, only inside the sender (`ss -ti`)'], ['The sender may send', 'The **smaller** of the two', 'The **smaller** of the two'],
    ] },
    terms: [
      ['Slow start', "Exponential growth of the sending window at the start of a connection.", "Despite the name it grows fast, but from a small base. A 100 KB page needs several round trips, which is why reusing a warm connection beats opening a new one."],
      ['Fast retransmit', "Sending a lost segment again after three duplicate ACKs.", "It avoids waiting for the retransmission timer, which is at least 200 ms on Linux. A loss at the very end of a transfer produces no duplicates, so it still waits."],
      ['Head-of-line blocking', "Later data waits because an earlier piece is missing.", "TCP must deliver bytes in order, so one lost packet stops every HTTP/2 stream on that connection. QUIC tracks each stream separately and avoids this."],
      ['Nagle’s algorithm', "Holds back small packets until earlier data is acknowledged.", "It saves bandwidth, but together with delayed ACKs it can add 40 ms or more to small requests. Interactive software switches it off with TCP_NODELAY."],
    ],
    mistakes: ["Confusing flow control with congestion control", "Expecting more bandwidth to fix a problem caused by distance", "Benchmarking with one short transfer, which only measures slow start"],
    followups: [
      { q: 'A file copies at 500 Mbit/s inside one region and at 5 Mbit/s to another continent. Why?', hint: "Throughput on one connection is roughly window ÷ round-trip time. The round trip went from 1 ms to 200 ms, so the same window carries far less.", more: "Loss makes it worse, because recovery takes round trips too. Options: larger socket buffers with window scaling, several connections in parallel (as S3 multipart upload does), BBR, or a copy closer to the user. More bandwidth alone changes nothing." },
      { q: 'What happens when the receiving application stops reading?', hint: "Its buffer fills, the advertised window drops to zero and the sender must stop. The sender’s own buffer fills next and its write blocks.", more: "That is backpressure carried by TCP all the way to the producer. The sender probes from time to time to learn when the window opens again. In a non-blocking server you see it as `write()` returning false, and ignoring that makes your memory grow." },
    ],
    quiz: { q: 'One connection has a 64 KB window and a 100 ms round trip on a 1 Gbit/s link. What limits it?', options: ['The link: it will reach about 1 Gbit/s', 'The window: about 5 Mbit/s', 'The CPU: encryption is the limit', 'Slow start: it can never leave it'], answer: 1, why: "64 KB per 100 ms is 640 KB a second, about 5 Mbit/s. The link is idle most of the time, waiting for acknowledgements.", notes: ["It would need about 12.5 MB in flight to fill that link.", '', "A normal CPU encrypts far more than this.", "Slow start ends once the window limit or a loss is reached."] },
    related: [['cs', 'http-evolution', 'HTTP/1.1, 2 and 3'], ['cs', 'tcp-udp', 'TCP vs UDP']],
  }),
  L({
    id: 'network-troubleshooting', icon: '🔦', title: '“Service A cannot reach service B”', tagline: 'Debug from name to route to port to TLS to HTTP, and read 502, 503 and 504 correctly.',
    intro: "Walk **up the layers in order** and stop at the first failure. Each step has one command and rules out everything below it.",
    points: [
      { t: '1. Name', d: "`dig +short api.example.com`. No answer or an old address: DNS. Run it **from the failing machine or container**, because it may use another resolver." },
      { t: '2. Port', d: "`nc -vz host 443`. Refused: nothing listens there. Timeout: firewall, security group or route. Connected: layers 1 to 4 are fine." },
      { t: '3. TLS', d: "`openssl s_client -connect host:443 -servername host`. Check the expiry date, the names on the certificate, and whether the chain is complete." },
      { t: '4. HTTP', d: "`curl -v https://host/health`. Now you see redirects, status codes and headers. Use `-w` to see where the time goes." },
      { t: '5. Packets, only if needed', d: "`tcpdump -i any host 10.0.5.9 and port 443` on both sides. If the SYN leaves A and never arrives at B, the fault is between them." },
    ],
    table: { title: 'What the gateway is telling you', head: ['Status', 'Who produced it', 'Meaning', 'Look at'], rows: [
      ['500', 'The app', 'Your code failed', 'App logs'], ['502 Bad Gateway', 'The proxy', 'The app’s answer was invalid, or it closed the connection', 'Crashes, keep-alive timeouts, wrong port'], ['503 Service Unavailable', 'Proxy or app', 'No healthy instance, or overloaded on purpose', 'Health checks, scaling, rate limits'], ['504 Gateway Timeout', 'The proxy', 'The app did not answer in time', 'Slow queries, slow dependencies, pool waits'],
    ] },
    example: { title: 'Where do the milliseconds go?', code: { title: 'terminal', lang: 'bash', src: "curl -s -o /dev/null https://example.com -w 'dns    %{time_namelookup}\ntcp    %{time_connect}\ntls    %{time_appconnect}\nfirst  %{time_starttransfer}\ntotal  %{time_total}\n'\n\n# The values are cumulative, in seconds:\n#   tcp - dns     = one round trip to the server\n#   first - tls   = one round trip + the server's own thinking time\n#   total - first = downloading the body" } },
    terms: [
      ['traceroute', "Lists the routers between you and a host by raising the TTL one hop at a time.", "Stars mean a router does not answer the probes, not that it drops your traffic. Judge by whether the final hop is reached, and look for a jump in delay that continues to the end."],
      ['Security group', "A cloud firewall attached to a machine or network interface.", "It is stateful, so replies to allowed traffic are allowed too. Blocked packets are dropped silently, which you see as a timeout and never as “refused”."],
      ['SNI', "The host name a client sends in clear text when TLS starts.", "One address can serve many certificates because of it. Testing by IP address, or without `-servername`, may show you the wrong certificate and send you in the wrong direction."],
      ['Split-horizon DNS', "The same name gives different answers inside and outside a network.", "It explains “it works on my laptop but not in the pod”. Always repeat the lookup from the place that fails."],
    ],
    mistakes: ["Testing from your laptop when the failure is inside the cluster", "Changing three things at once", "Assuming a 504 means the network is slow: usually the application is"],
    followups: [
      { q: 'It works from your laptop but not from the pod. What do you compare?', hint: "Name resolution, route and identity: which address each resolves, which network path each uses, and which firewall rules or policies apply.", more: "I would open a shell in the pod and repeat `dig`, `nc` and `curl` there. Usual causes are a network policy, a security group that allows the office address but not the cluster, a proxy variable that is set in only one place, or a private DNS zone." },
      { q: 'How would you tell a slow network from a slow server using curl?', hint: "Compare `time_connect` minus `time_namelookup` (one round trip) with `time_starttransfer` minus `time_appconnect` (a round trip plus server work).", more: "If connecting takes 20 ms and the first byte comes 900 ms after TLS, the server spent about 880 ms thinking. If connecting itself takes 300 ms, it is distance or loss. Repeat it a few times, because the first request may include cold caches." },
      { q: 'What is the difference between 502 and 504?', hint: "502: the proxy got a bad answer or the connection was closed. 504: the proxy got no answer before its timeout.", more: "For a 502 I look for crashes, restarts and keep-alive mismatches. For a 504 I look for slowness: a long query, a full connection pool, or a dependency with no timeout. Note that after a 504 the application may still finish the work, so retries must be idempotent." },
    ],
    quiz: { q: '`nc -vz db 5432` hangs and then times out, while `dig db` returns the right address. What do you check first?', options: ['Whether the database process has crashed', 'Firewall or security-group rules between the two', 'The database password', 'The certificate on the database'], answer: 1, why: "The name is fine and the packets get no reply at all. Silent drops are typical of a firewall or a missing route.", notes: ["If only the process had died, the machine would answer “refused” quickly.", '', "A password is checked only after the connection opens.", "TLS also starts only after the connection opens."] },
    related: [['cs', 'tcp-lifecycle', 'Life of a TCP connection'], ['cs', 'dns', 'DNS in depth'], ['cs', 'tls', 'TLS']],
  }),
];
