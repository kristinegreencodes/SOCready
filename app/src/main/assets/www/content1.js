/* SOCready lessons, part 1: foundations, networking, Windows and Linux logs.
   Helpers (the FIRST option is always the correct one; the app shuffles them):
   T(heading, html)          teaching card
   Q(question, opts, why)    multiple choice
   V(question, bool, why)    true / false
   F(question, opts, why)    fill in the blank (question contains ____)
   M([[term, meaning]..])    match the pairs
   O(question, parts, why)   tap the parts in the right order
*/
window.UNITS = [
  { id: "u1", name: "SOC Foundations", short: "Foundations", color: "#3DA9FC", icon: "🧱" },
  { id: "u2", name: "Network Traffic", short: "Network", color: "#119A8B", icon: "🌐" },
  { id: "u3", name: "Windows & Linux Logs", short: "Logs", color: "#7C83FF", icon: "🖥️" },
  { id: "u4", name: "SIEM & Query Writing", short: "SIEM", color: "#C26E17", icon: "🔎" },
  { id: "u5", name: "Attacks & MITRE ATT&CK", short: "Attacks", color: "#E5484D", icon: "⚔️" },
  { id: "u6", name: "Triage & Investigation", short: "Triage", color: "#C2419B", icon: "🚨" },
  { id: "u7", name: "Incident Response", short: "Response", color: "#2E9E5B", icon: "🧯" },
  { id: "u8", name: "Expert Level", short: "Expert", color: "#9B5DE5", icon: "🧠" },
  { id: "i1", name: "SOC Interview Lessons", short: "Interview", color: "#C26E17", icon: "🎤" }
];
window.LESSONS = [];
function L(unit, title, cards) {
  var n = window.LESSONS.filter(function (l) { return l.unit === unit; }).length + 1;
  window.LESSONS.push({ id: unit + "-" + n, unit: unit, title: title, cards: cards });
}
function T(h, b) { return { k: "learn", h: h, b: b }; }
function Q(q, o, x) { return { k: "mc", q: q, o: o, a: 0, x: x }; }
function V(q, a, x) { return { k: "tf", q: q, a: a, x: x }; }
function F(q, o, x) { return { k: "fill", q: q, o: o, a: 0, x: x }; }
function M(p) { return { k: "match", p: p }; }
function O(q, parts, x) { return { k: "order", q: q, parts: parts, x: x }; }
var R = String.raw;

/* ============ UNIT 1: SOC FOUNDATIONS ============ */
L("u1", "What a SOC analyst does", [
  T("Welcome to the SOC", "SOC stands for <b>Security Operations Center</b>. It is the team that watches a company's computers, accounts and network for attacks, usually day and night.<br><br>Think of a security guard watching camera screens. A SOC analyst watches <b>logs and alerts</b> instead."),
  T("The job in one sentence", "A SOC analyst decides, for every alert: <b>is this a real threat, how bad is it, and what happens next?</b><br><br>Everything in this app builds that one skill."),
  Q("What is the core job of a SOC analyst?", ["Review alerts and decide which are real threats", "Break into systems to test the company's defenses", "Write the company's software and fix its bugs", "Repair laptops and reset printers for staff"], "Attacking to test defenses is penetration testing. The SOC detects, investigates and responds."),
  T("The three tiers", "<b>Tier 1</b>: watches the queue, triages alerts, closes false alarms, escalates real ones.<br><br><b>Tier 2</b>: investigates escalated cases in depth and helps contain them.<br><br><b>Tier 3</b>: hunts for hidden threats, builds new detections, handles the hardest cases."),
  M([["Tier 1", "Triage alerts and escalate"], ["Tier 2", "Deep investigation and containment"], ["Tier 3", "Threat hunting and new detections"], ["SOC manager", "Runs the team, reports to leadership"]]),
  V("New analysts usually start in Tier 1.", true, "Tier 1 is the normal entry point. Your first goal is fast, accurate triage with clear notes."),
  T("Where SOCs live", "<b>Internal SOC</b>: protects one company.<br><b>MSSP</b> (Managed Security Service Provider): protects many client companies at once.<br><br>MSSPs hire many beginners because they need people on every shift."),
  F("A company that runs security monitoring for many clients is called an ____.", ["MSSP", "ISP", "EDR", "IOC"], "MSSP = Managed Security Service Provider.")
]);
L("u1", "The language of risk", [
  T("The CIA triad", "Security protects three things:<br><br><b>Confidentiality</b>: only the right people can see it.<br><b>Integrity</b>: nobody changed it without permission.<br><b>Availability</b>: it works when you need it."),
  Q("Ransomware encrypts a hospital's files so staff can't open them. Which part of CIA is hit first?", ["Availability", "Authentication", "Accounting", "Authorization"], "The files can't be used, so availability is lost. If the gang also steals the data, confidentiality is lost too."),
  T("Threat, vulnerability, risk", "Picture a house.<br><br><b>Vulnerability</b>: a window that won't lock.<br><b>Threat</b>: a burglar in the area.<br><b>Risk</b>: how likely the burglar uses that window, and how much you would lose.<br><br>Interviewers ask for these three all the time."),
  M([["Vulnerability", "A weakness"], ["Threat", "Something that could cause harm"], ["Risk", "Likelihood times impact"], ["Exploit", "The method that uses the weakness"]]),
  Q("A server is missing a security patch. The missing patch is a:", ["Vulnerability", "Threat", "Risk score", "Threat actor"], "It is a weakness. It becomes a risk when a threat could realistically use it."),
  T("Encoding, encryption, hashing", "<b>Encoding</b> (Base64): changes format. Anyone can reverse it. No secrecy.<br><br><b>Encryption</b> (AES): hides data. You need a key to reverse it.<br><br><b>Hashing</b> (SHA-256): a one-way fingerprint. Used to identify files."),
  Q("You see a long Base64 string in a PowerShell command. What can you do with it?", ["Decode it, because Base64 needs no key", "Nothing, because it needs the attacker's key", "Reverse it by cracking the hash first", "Ignore it, because Base64 is always safe"], "Base64 is only encoding. Attackers use it to hide commands from a quick glance, and analysts decode it."),
  V("Two identical files always have the same SHA-256 hash.", true, "That is why analysts search a file's hash to learn whether others have seen it.")
]);
L("u1", "Events, alerts, incidents", [
  T("Three words people mix up", "<b>Event</b>: anything that happened, like a login.<br><b>Alert</b>: a tool says an event looks suspicious.<br><b>Incident</b>: a confirmed or likely threat that needs a response.<br><br>Millions of events become hundreds of alerts and a few incidents."),
  O("Put these in order from most common to rarest.", ["Events", "Alerts", "Incidents"], "Each step filters out noise. Triage is the filter between alerts and incidents."),
  T("The four results", "<b>True positive</b>: alert fired, threat is real.<br><b>False positive</b>: alert fired, nothing bad happened.<br><b>True negative</b>: no alert, nothing bad.<br><b>False negative</b>: no alert, but there WAS an attack."),
  Q("Which result is the most dangerous?", ["False negative", "False positive", "True positive", "True negative"], "Nobody knows the attack is happening. A false positive only costs time."),
  T("Benign true positive", "Sometimes the alert is correct, but the activity was <b>allowed</b>.<br><br>Example: a \"port scan detected\" alert. It really was a port scan, run by your own vulnerability scanner.<br><br>That's a <b>benign true positive</b>. Say this in an interview and you sound experienced."),
  Q("An alert says \"new admin account created\". IT created it under an approved change ticket. What is it?", ["Benign true positive", "False negative", "Confirmed incident", "True negative"], "The detection was right, and the activity was authorized. Record the ticket number and close it."),
  V("The best way to cut false positives is to turn off any noisy rule.", false, "Turning it off creates a blind spot. Tune it instead: narrow the rule or exclude the known-safe source."),
  F("An attack that happens with no alert at all is a false ____.", ["negative", "positive", "alarm", "flag"], "Threat hunting exists to find false negatives.")
]);
L("u1", "Your toolbox", [
  T("SIEM", "<b>Security Information and Event Management</b>. It collects logs from everywhere, lets you search them, and fires alerts.<br><br>Examples: Microsoft Sentinel, Splunk, Elastic, IBM QRadar.<br><br>This is your main screen."),
  T("EDR", "<b>Endpoint Detection and Response</b>. It records what runs on laptops and servers, and can <b>isolate</b> an infected one from the network.<br><br>Examples: CrowdStrike Falcon, Microsoft Defender for Endpoint, SentinelOne."),
  Q("You need to see which program launched PowerShell on a laptop. Which tool fits best?", ["EDR", "Firewall", "Email gateway", "Vulnerability scanner"], "EDR shows the process tree: who started what on that machine."),
  T("SOAR", "<b>Security Orchestration, Automation and Response</b>. It runs playbooks automatically.<br><br>Example: a phishing email is reported, and SOAR checks the link, looks up the sender and opens a ticket before you even look."),
  M([["SIEM", "Central log search and alerts"], ["EDR", "Watches and isolates endpoints"], ["SOAR", "Automates playbooks"], ["IDS", "Detects bad traffic, only alerts"], ["IPS", "Detects and blocks bad traffic"]]),
  Q("What is the difference between an IDS and an IPS?", ["An IPS can block traffic; an IDS only alerts", "An IDS can block traffic; an IPS only alerts", "An IPS is hardware; an IDS is software", "An IDS is for cloud; an IPS is for offices"], "P is for prevention. It sits in the path of the traffic so it can stop it."),
  T("Enrichment sites", "<b>VirusTotal</b>: checks files, links, IPs and domains against many engines.<br><b>AbuseIPDB</b>: reports of abusive IPs.<br><b>WHOIS</b>: who registered a domain, and when.<br><b>urlscan.io</b>: visits a link safely for you.<br><br>Look up the <b>hash</b>. Uploading a private company file can expose it to others."),
  V("It's fine to upload a confidential company document to VirusTotal to check it.", false, "Uploaded files can be shared with other users. Search by hash, or use the company's private sandbox.")
]);
L("u1", "A day on shift", [
  T("Start of shift", "You read the <b>handover notes</b>: open cases, systems in maintenance, new threats.<br><br>Then you open the alert queue and work it by <b>priority</b>, not by what looks fun."),
  O("Put a normal shift in order.", ["Read the handover notes", "Check the alert queue by severity", "Triage and document each alert", "Escalate what is real", "Write handover notes for the next shift"], "A shift begins and ends with handover, so nothing gets dropped."),
  Q("Four alerts arrive at once. Which do you open first?", ["Ransomware behavior on a file server", "One failed login for a sales rep", "An outdated browser on a test laptop", "A blocked ad site on a guest phone"], "High severity on an important system wins. Judge impact and urgency, not arrival order."),
  T("Severity vs. priority", "<b>Severity</b> is how bad it could be.<br><b>Priority</b> is how soon to act, after adding context such as who and what is affected.<br><br>A medium alert on the CEO's account or a domain controller may jump the queue."),
  T("Alert fatigue", "Seeing hundreds of false alarms makes people click \"close\" without looking. Attackers count on it.<br><br>Fight it with: checklists, tuning requests, breaks, and one honest question: <b>\"What evidence lets me close this?\"</b>"),
  Q("You closed the same harmless alert 30 times this week. Best next step?", ["Request tuning, with the evidence you collected", "Keep closing it quickly so the queue stays low", "Turn the rule off yourself without telling anyone", "Mark future copies as incidents to get attention"], "Good Tier 1 analysts improve the SOC. Show the pattern and suggest a narrow exclusion."),
  V("If you can't explain why an alert is safe, you should still close it when you are busy.", false, "No evidence, no close. Ask a teammate or escalate.")
]);

/* ============ UNIT 2: NETWORK ============ */
L("u2", "IP addresses and ports", [
  T("IP addresses", "An IP address is a device's address on a network.<br><br><b>Private</b> (inside): 10.x.x.x, 172.16–31.x.x, 192.168.x.x<br><b>Public</b> (internet): nearly everything else.<br><br>First question on any alert: is this address <b>inside or outside</b>?"),
  Q("Which address is INSIDE a company network?", ["10.20.4.17", "203.0.113.9", "198.51.100.40", "8.8.8.8"], "10.x.x.x is a private range."),
  Q("Is 172.32.5.5 private?", ["No, the private range stops at 172.31", "Yes, every 172 address is private", "Yes, because it starts with 172.3", "No, only 10.x addresses are private"], "Private is 172.16.0.0 through 172.31.255.255. This is a classic trick question."),
  T("Ports are doors", "An IP is the building. A <b>port</b> is the door to one service.<br><br>22 SSH · 25 SMTP (mail) · 53 DNS · 80 HTTP · 88 Kerberos · 135 RPC · 389 LDAP · 443 HTTPS · 445 SMB (file sharing) · 1433 SQL Server · 3389 RDP (remote desktop)"),
  M([["22", "SSH"], ["53", "DNS"], ["443", "HTTPS"], ["445", "SMB file sharing"], ["3389", "RDP remote desktop"]]),
  Q("Your firewall shows the internet reaching an internal PC on port 3389. Why worry?", ["RDP open to the internet is a favorite way in", "Port 3389 is only used by malware", "It means the PC is sending spam email", "It means DNS on the PC is broken"], "Attackers guess RDP passwords all day. RDP belongs behind a VPN with MFA."),
  F("File sharing between Windows computers uses port ____.", ["445", "53", "22", "25"], "SMB on 445. Lots of 445 traffic between workstations can mean an attacker is spreading."),
  V("Traffic on port 443 is always safe because it is encrypted.", false, "Malware uses 443 too, because it blends in. Encrypted means private, not trustworthy.")
]);
L("u2", "TCP, UDP and the handshake", [
  T("Two ways to send", "<b>TCP</b>: reliable. Checks that everything arrived. Web, email, SSH.<br><br><b>UDP</b>: fast, no checking. DNS lookups, video calls.<br><br>TCP is a phone call. UDP is dropping a postcard in the mail."),
  O("Put the TCP three-way handshake in order.", ["SYN", "SYN-ACK", "ACK"], "\"Can we talk?\" \"Yes, can you hear me?\" \"Yes.\" Then data flows."),
  T("What flags tell you", "<b>SYN</b> start · <b>ACK</b> got it · <b>FIN</b> polite goodbye · <b>RST</b> slammed door.<br><br>Many SYNs to many ports, with no completed connections, is a <b>port scan</b>."),
  Q("One host sends SYN packets to 1,000 ports on a server in 5 seconds. What is it?", ["A port scan", "A normal web visit", "A software update", "A DNS lookup"], "Nobody opens 1,000 ports by hand. Check whether the source is your own approved scanner."),
  V("An approved vulnerability scanner can trigger port scan alerts.", true, "Yes, and it's a benign true positive. Confirm the source IP and the scan schedule."),
  Q("Thousands of SYNs hit one web server and the handshakes never finish. The site goes down. What is it?", ["SYN flood", "Port scan", "ARP spoofing", "DNS tunneling"], "One port, huge volume, aim is to exhaust the server. That is a denial of service."),
  F("UDP is faster than TCP because it does not check ____.", ["delivery", "passwords", "encryption", "malware"], "No handshake and no delivery check.")
]);
L("u2", "DNS: the attacker's favorite", [
  T("What DNS does", "DNS turns names into IP addresses, like a contacts list for the internet.<br><br><b>A</b>: name to IPv4 · <b>AAAA</b>: name to IPv6 · <b>MX</b>: mail server · <b>TXT</b>: text, such as SPF records · <b>CNAME</b>: alias"),
  T("Why attackers love it", "Almost every network allows DNS out, so attackers hide in it.<br><br><b>DNS tunneling</b>: stolen data is packed into the name being looked up.<pre>a9f3k2l0qz8.data.bad-site.example\nb7d1m4x9wp2.data.bad-site.example</pre>Long, random, constant, all to one domain."),
  Q("A PC makes 9,000 DNS queries an hour for long random names under one domain. What do you suspect?", ["DNS tunneling", "A slow internet connection", "A normal software update", "Password spraying"], "Long random subdomains at high volume are the signature."),
  T("DGA", "<b>Domain Generation Algorithm</b>: malware invents hundreds of random domains daily and tries each one until it finds its boss.<br><br>Clue: many <b>NXDOMAIN</b> answers (name doesn't exist) for <b>many different</b> random domains."),
  Q("A laptop gets hundreds of NXDOMAIN answers for different nonsense domains. Likely cause?", ["Malware using a DGA", "DNS tunneling to one domain", "The user typing addresses badly", "An expired website certificate"], "Tunneling goes to one domain. DGA tries many that don't exist."),
  M([["A record", "Name to IPv4 address"], ["MX record", "Where email is delivered"], ["TXT record", "Text such as SPF"], ["NXDOMAIN", "That name does not exist"]]),
  V("A domain registered two days ago deserves extra suspicion.", true, "Attackers use fresh domains. Check the age with WHOIS. It is a clue, not proof.")
]);
L("u2", "Web traffic and proxies", [
  T("Reading a web request", "<pre>GET /invoice.zip HTTP/1.1\nHost: files.example\nUser-Agent: curl/8.4</pre><b>GET</b> asks for data. <b>POST</b> sends data.<br><b>User-Agent</b> says which program asked. <code>curl</code> or <code>python-requests</code> from a receptionist's PC is odd."),
  T("Status codes", "<b>200</b> OK · <b>301/302</b> redirect · <b>401</b> log in first · <b>403</b> forbidden · <b>404</b> not found · <b>500</b> server error"),
  M([["200", "Success"], ["302", "Redirected"], ["403", "Forbidden"], ["404", "Not found"], ["500", "Server error"]]),
  Q("An IP requests 3,000 different pages on your site. Nearly all return 404. What is happening?", ["Someone is scanning for hidden pages", "A customer is shopping for many items", "The server was taken over by malware", "The website's certificate has expired"], "Guessing page names is directory brute forcing. Then check: did any request return 200?"),
  Q("After 3,000 tries, ONE request to /backup.zip returned 200 with 40 MB. What does that mean?", ["The attacker found and downloaded a file", "The attacker was blocked by the firewall", "The server refused the request politely", "The file does not exist on the server"], "200 means success, and 40 MB left the building. Escalate."),
  T("The proxy", "A <b>web proxy</b> sits between staff and the internet, logging every site. It answers two big questions:<br><br>1. Did the user <b>actually click</b> the link?<br>2. Was it <b>allowed or blocked</b>?"),
  V("If the proxy blocked the phishing page, no password was typed into it.", true, "If that is the only path out. Still check that the user didn't open it on a phone or at home."),
  F("The header that shows which browser or program made a request is the User-____.", ["Agent", "Name", "Token", "Proxy"], "Attackers can fake it, so treat it as a clue.")
]);
L("u2", "Spotting beacons and data theft", [
  T("Command and control (C2)", "After infection, malware \"phones home\" for orders. That is <b>beaconing</b>.<br><br>Clues: <b>regular timing</b>, <b>similar small sizes</b>, one destination, and it continues at night."),
  Q("<pre>02:00:01  10.1.5.9 -> 203.0.113.44:443  412 bytes\n02:01:01  10.1.5.9 -> 203.0.113.44:443  409 bytes\n02:02:02  10.1.5.9 -> 203.0.113.44:443  411 bytes</pre>What does this look like?", ["Beaconing to a C2 server", "A large data upload", "A port scan", "A failed login attack"], "Every 60 seconds, same size, 2 a.m. People browse in bursts. Machines keep rhythm."),
  T("Jitter", "Smart malware adds <b>jitter</b>: random changes to its timing, like 60 seconds give or take 20%. So look at the overall pattern, not exact seconds."),
  V("Regular, repeated connections always mean malware.", false, "Updaters, chat apps and monitoring tools beacon too. Identify the process and the destination before deciding."),
  T("Data exfiltration", "<b>Exfiltration</b> means data leaving. Most PCs <b>download</b> more than they upload.<br><br>Clue: a machine suddenly <b>uploads</b> many gigabytes, at an odd hour, to a place it never used."),
  Q("Which one looks like exfiltration?", ["38 GB uploaded at 3 a.m. to an unknown host", "2 GB downloaded from Windows Update at noon", "300 MB video call with a client at 10 a.m.", "40 KB DNS traffic to the company server"], "Direction, size, time and destination all look wrong."),
  Q("You suspect a beacon. What should you find out FIRST on the PC?", ["Which process makes the connection", "How fast the internet connection is", "Whether the screen saver is locked", "How old the keyboard driver is"], "The process and its parent tell you whether it's a browser, an updater or malware.")
]);

/* ============ UNIT 3: LOGS ============ */
L("u3", "Windows event IDs you must know", [
  T("Every event has a number", "Windows numbers its events. Memorize these first:<br><br><b>4624</b> successful logon<br><b>4625</b> failed logon<br><b>4740</b> account locked out<br><b>4720</b> account created<br><b>4732</b> added to a local group<br><b>4728</b> added to a domain global group"),
  Q("Which event ID is a FAILED logon?", ["4625", "4624", "4720", "1102"], "4624 success, 4625 fail. This is asked in nearly every SOC interview."),
  T("More must-knows", "<b>4688</b> a process started<br><b>4672</b> admin-level rights given at logon<br><b>4698</b> scheduled task created<br><b>7045</b> new service installed (System log)<br><b>4104</b> PowerShell script content<br><b>1102</b> Security log was <b>cleared</b>"),
  M([["4624", "Successful logon"], ["4688", "Process started"], ["4698", "Scheduled task created"], ["7045", "New service installed"], ["1102", "Security log cleared"]]),
  Q("You see event 1102 at 3:12 a.m. on a server. Why is it serious?", ["Someone may be erasing evidence", "The disk is nearly out of space", "A user locked their own account", "Windows finished an update"], "Attackers clear logs to hide. ATT&CK lists it as Clear Windows Event Logs (T1685.005, formerly T1070.001)."),
  O("Build the story of a break-in.", ["4625 many times", "4624 from the same IP", "4672 admin rights", "4720 new account created", "1102 log cleared"], "Guessing, getting in, having power, leaving a back door, wiping tracks. Analysts tell stories with event IDs."),
  F("Event ID ____ means a user account was created.", ["4720", "4625", "4688", "4740"], "Compare it with HR and IT tickets.")
]);
L("u3", "Logon types", [
  T("HOW did they log on?", "Events 4624 and 4625 include a <b>logon type</b>:<br><br><b>2</b> interactive, at the keyboard<br><b>3</b> network, such as a shared folder<br><b>4</b> batch, a scheduled task<br><b>5</b> service<br><b>7</b> unlock<br><b>10</b> remote desktop (RDP)<br><b>11</b> cached credentials, offline"),
  M([["Type 2", "At the keyboard"], ["Type 3", "Over the network"], ["Type 5", "Service start"], ["Type 7", "Screen unlock"], ["Type 10", "Remote desktop"]]),
  Q("A 4624 shows logon type 10 from a foreign public IP. What happened?", ["Someone logged on through remote desktop", "Someone unlocked the screen in the office", "A Windows service started by itself", "A scheduled task ran in the background"], "Type 10 is RDP. From a public IP, that's urgent to verify."),
  Q("A service account logs on with type 2 at midnight. Why is that strange?", ["Service accounts shouldn't sit at a keyboard", "Type 2 only happens on Linux servers", "Service accounts can't log on at midnight", "Type 2 means that the password is wrong"], "Service accounts normally show type 5 or 3. Interactive use suggests stolen credentials."),
  T("Why did it fail?", "4625 includes a reason code:<br><br><code>0xC000006A</code> right user, <b>wrong password</b><br><code>0xC0000064</code> user <b>doesn't exist</b><br><code>0xC0000234</code> account <b>locked</b><br><br>Many \"doesn't exist\" codes mean someone is guessing usernames."),
  Q("Hundreds of 4625 events show 0xC0000064 from one IP. What is the attacker doing?", ["Guessing usernames that may not exist", "Using one correct stolen password", "Encrypting files on the file server", "Turning off the antivirus remotely"], "0xC0000064 means no such user. This is username enumeration."),
  V("Logon type 3 is always an attack.", false, "It's the most common type: opening shared folders and printers. Context decides.")
]);
L("u3", "Process trees", [
  T("Parents and children", "Every program is started by another. That family line is the <b>process tree</b>.<pre>explorer.exe\n └ outlook.exe\n    └ winword.exe\n       └ powershell.exe   &lt;-- !!</pre>Word has no good reason to start PowerShell. That is a malicious document."),
  Q("Which process tree is the most suspicious?", ["winword.exe starts powershell.exe", "explorer.exe starts chrome.exe", "services.exe starts svchost.exe", "explorer.exe starts winword.exe"], "Office apps launching a command tool is a top sign of a malicious file."),
  T("Right name, wrong home", "Malware copies trusted names. Check the <b>path</b>.<br><br>Real: <code>C:\\Windows\\System32\\svchost.exe</code><br>Fake: <code>C:\\Users\\Public\\svchost.exe</code><br>Fake: <code>scvhost.exe</code> (look closely)<br><br>The real svchost.exe is started by services.exe."),
  Q("Which svchost.exe is suspicious?", [R`C:\Users\Amy\AppData\svchost.exe`, R`C:\Windows\System32\svchost.exe`, "The one started by services.exe", "The one running ten times at once"], "Wrong folder. Many copies of the real svchost.exe at once is normal."),
  T("Sysmon", "<b>Sysmon</b> is a free Microsoft tool that logs much more detail:<br><br><b>1</b> process created, with hash and command line<br><b>3</b> network connection<br><b>10</b> process opened another process<br><b>11</b> file created<br><b>13</b> registry value set<br><b>22</b> DNS query"),
  M([["Sysmon 1", "Process created"], ["Sysmon 3", "Network connection"], ["Sysmon 10", "Process accessed another"], ["Sysmon 11", "File created"], ["Sysmon 22", "DNS query"]]),
  Q("Sysmon 10 shows an unknown program opening lsass.exe. What is the fear?", ["It is stealing passwords from memory", "It is updating the display driver", "It is freeing up space on the disk", "It is scanning the network for printers"], "LSASS holds logon secrets. Tools such as Mimikatz read it (T1003.001)."),
  V("svchost.exe running from System32 is normally legitimate.", true, "Right path and right parent. Attackers can still abuse real processes, so keep the whole picture in mind.")
]);
L("u3", "Reading PowerShell", [
  T("Good tool, bad hands", "PowerShell is a normal admin tool. Attackers like it because it's already installed. Using built-in tools is called <b>living off the land</b>.<br><br>Learn to read the red flags."),
  T("Red flags", "<code>-enc</code> hides the command in Base64<br><code>-w hidden</code> hides the window<br><code>-nop</code> skips the profile<br><code>-ep bypass</code> ignores the script policy<br><code>IEX</code> runs text as code<br><code>DownloadString</code> fetches from the internet"),
  Q("<pre>powershell -nop -w hidden -enc SQBFAFgA...</pre>What makes this suspicious?", ["A hidden window and an encoded command", "It uses lowercase letters in the command", "PowerShell is never used by companies", "The command is too short to be useful"], "Normal admin scripts rarely hide themselves. Decode the Base64 next."),
  M([["-enc", "Base64 encoded command"], ["-w hidden", "No visible window"], ["IEX", "Runs text as code"], ["DownloadString", "Fetches code from the web"]]),
  Q("Where can you read what an encoded PowerShell script really did?", ["Event 4104, script block logging", "Event 4625, failed logon", "The user's browser history", "The DHCP server's lease list"], "4104 records the script after decoding, if script block logging is on."),
  T("Other borrowed tools", "<b>certutil</b> downloads files<br><b>rundll32</b>, <b>regsvr32</b>, <b>mshta</b> run attacker code<br><b>wmic</b>, <b>schtasks</b> run things or persist<br><b>vssadmin delete shadows</b> destroys backups: a <b>ransomware</b> alarm"),
  Q("EDR shows <code>vssadmin delete shadows /all /quiet</code>. How urgent is it?", ["Very urgent: ransomware often does this first", "Low: it is routine disk cleanup by Windows", "Low: shadows are only display settings", "Medium: check it at the end of the week"], "Deleting shadow copies stops recovery. Isolate the machine right away."),
  V("Encoded PowerShell is always malicious.", false, "Some management tools use it. Decode it, check the parent process, then decide.")
]);
L("u3", "How attackers stay in", [
  T("Persistence", "Attackers want to survive a reboot. That's <b>persistence</b>.<br><br>Common hiding places on Windows:<br>• <b>Run keys</b> in the registry<br>• <b>Scheduled tasks</b> (4698)<br>• <b>Services</b> (7045)<br>• <b>Startup folder</b><br>• <b>New accounts</b> (4720)"),
  Q(R`A new registry value appears under <code>HKCU\Software\Microsoft\Windows\CurrentVersion\Run</code>. What does it do?`, ["Starts a program each time the user logs on", "Deletes the user's files at every shutdown", "Blocks the user from opening any website", "Speeds up the computer's network adapter"], "Run keys are T1547.001. Look at which file it points to."),
  M([["Run key", "Starts at user logon"], ["Scheduled task", "Runs on a timer"], ["Service", "Runs in the background at boot"], ["New account", "A spare key to the door"]]),
  Q(R`Which scheduled task is suspicious?`, [R`"Updater" runs C:\Users\Public\a.ps1 every 10 min`, R`"GoogleUpdater" runs from Program Files daily`, R`"Defrag" runs defrag.exe from System32 weekly`, R`"Backup" runs the company backup agent nightly`], "A vague name, a public folder, a script, and a fast timer."),
  T("Finding it all", "If you remove the malware but miss the scheduled task, it comes back. So before cleanup, list <b>every</b> persistence method.<br><br>Microsoft's free <b>Autoruns</b> tool shows them."),
  V("Deleting the malware file is enough to end the incident.", false, "Persistence and stolen passwords may remain. Scope first, then remove everything."),
  F("Surviving a reboot or password change is called ____.", ["persistence", "phishing", "pivoting", "parsing"], "It is also the name of an ATT&CK tactic.")
]);
L("u3", "Linux logs", [
  T("Where Linux writes", "<code>/var/log/auth.log</code> logins on Ubuntu and Debian<br><code>/var/log/secure</code> logins on Red Hat<br><code>/var/log/syslog</code> general messages<br><code>/var/log/apache2/access.log</code> web visits<br><br>On newer systems, <code>journalctl</code> reads them too."),
  Q("Where do you look for SSH logins on Ubuntu?", ["/var/log/auth.log", "/etc/passwd", "/home/user/.ssh", "/var/log/secure"], "auth.log on Debian and Ubuntu. /var/log/secure is the Red Hat version."),
  Q("<pre>Failed password for root from 203.0.113.8 (x 812)\nAccepted password for root from 203.0.113.8</pre>What happened?", ["A brute force attack succeeded", "A brute force attack was blocked", "The root user changed passwords", "The server restarted normally"], "812 failures and then Accepted from the same IP. Escalate now."),
  T("Search commands", "<code>grep</code> finds lines · <code>tail -f</code> watches live · <code>less</code> reads pages · <code>awk</code> picks columns · <code>sort | uniq -c</code> counts repeats"),
  O("Build the command that counts failed logins per IP.", ["grep \"Failed password\" auth.log", "| awk '{print $(NF-3)}'", "| sort", "| uniq -c", "| sort -nr"], "Find, pick the IP column, group, count, biggest first. uniq needs sorted input."),
  T("Linux persistence", "• <b>cron jobs</b>: <code>crontab -l</code>, <code>/etc/cron*</code><br>• <b>SSH keys</b>: <code>~/.ssh/authorized_keys</code><br>• <b>systemd services</b><br>• changes in <code>.bashrc</code><br><br>Useful checks: <code>last</code>, <code>who</code>, <code>ps aux</code>, <code>ss -tulpn</code>"),
  M([["crontab", "Scheduled jobs"], ["authorized_keys", "SSH keys allowed in"], ["last", "Recent logins"], ["ss -tulpn", "Listening ports"]]),
  Q("An unknown key appears in root's authorized_keys file. What does it mean?", ["Someone can log in as root with no password", "The root password must be changed today", "The server's disk encryption was enabled", "SSH has been turned off on this server"], "It's a back door that survives a password change.")
]);
