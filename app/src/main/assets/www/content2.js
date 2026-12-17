/* SOCready lessons, part 2: SIEM and queries, attacks, triage. Helpers are in content1.js. */

/* ============ UNIT 4: SIEM & QUERIES ============ */
L("u4", "How a SIEM works", [
  T("From log to alert", "1. <b>Collect</b> logs from everywhere<br>2. <b>Normalize</b> them, so \"src\", \"source\" and \"client_ip\" mean the same field<br>3. <b>Correlate</b>: connect events<br>4. <b>Alert</b> when a rule matches"),
  O("Put the SIEM pipeline in order.", ["Collect logs", "Normalize fields", "Correlate events", "Fire an alert", "Analyst triages it"], "You're the last step, and the one with judgment."),
  Q("Why does a SIEM normalize logs?", ["So one search works across different log sources", "So the logs use less space on the disk", "So attackers are unable to read the logs", "So old logs are deleted automatically"], "Every vendor names fields differently. Normalizing gives them common names."),
  T("Correlation", "One failed login is nothing. Correlation connects the dots:<br><br><b>50 failed logins</b> + <b>1 success</b> + <b>new inbox rule</b>, all in ten minutes = a likely account takeover."),
  Q("Which is a correlation rule?", ["20 failed logons, then a success from the same IP", "Show all the logs from the last 24 hours", "Delete log records that are older than a year", "Send the manager a report every Monday"], "It links several events into one meaningful pattern."),
  T("When logs go quiet", "A server that stops sending logs is an alert too. Maybe the agent crashed. Maybe an attacker turned it off.<br><br>Also check <b>time zones</b>. SIEMs usually store time in UTC."),
  V("A log source that suddenly stops reporting should be investigated.", true, "Silence is a blind spot. Attackers may cause it on purpose."),
  F("Connecting several events into one pattern is called ____.", ["correlation", "encryption", "compression", "isolation"], "It is the main strength of a SIEM.")
]);
L("u4", "Splunk SPL from zero", [
  T("Read it left to right", "SPL is Splunk's search language. Each <b>|</b> (pipe) passes results to the next step.<pre>index=windows EventCode=4625\n| stats count by src_ip</pre>\"Find failed logons, then count them per IP.\""),
  Q("What does this search do?<pre>index=windows EventCode=4625\n| stats count by user</pre>", ["Counts failed logons for each user", "Deletes users who failed to log on", "Lists only the successful logons", "Creates a new account per failure"], "4625 is a failure, and stats count by user gives one row per user."),
  T("Your core commands", "<b>stats</b> count and group<br><b>where</b> filter results<br><b>sort -count</b> biggest first<br><b>table</b> choose columns<br><b>timechart</b> graph over time<br><b>eval</b> make a new field<br><b>dedup</b> remove repeats"),
  M([["stats", "Count and group"], ["where", "Filter results"], ["table", "Pick columns to show"], ["timechart", "Graph over time"], ["dedup", "Remove repeats"]]),
  O("Build it: IPs with more than 20 failed logons, biggest first.", ["index=windows EventCode=4625", "| stats count by src_ip", "| where count > 20", "| sort -count"], "Find, count, filter, sort. This one pattern solves many interview tasks."),
  Q("You want password SPRAYING: one IP, many different users. Which line finds it?", ["| stats dc(user) as users by src_ip", "| stats count by user", "| sort -user", "| table src_ip, user"], "dc means distinct count: how many different users each IP tried."),
  F("In SPL, dc(user) counts how many ____ users there are.", ["different", "locked", "deleted", "admin"], "dc = distinct count."),
  V("Searching \"All time\" across every index is a good habit.", false, "It's slow and can burden the whole system. Set a tight time range and name the index.")
]);
L("u4", "KQL from zero", [
  T("Microsoft's language", "<b>KQL</b> (Kusto Query Language) is used in Microsoft Sentinel and Defender. Start with a <b>table</b>, then pipe.<pre>SecurityEvent\n| where TimeGenerated > ago(24h)\n| where EventID == 4625\n| summarize count() by Account</pre>"),
  Q("What does <code>ago(24h)</code> do?", ["Looks at only the last 24 hours", "Waits 24 hours before it runs", "Deletes data older than 24 hours", "Repeats the search for 24 hours"], "Filter by time first. It makes the query faster."),
  T("SPL vs. KQL", "<b>stats</b> → <b>summarize</b><br><b>dc()</b> → <b>dcount()</b><br><b>table</b> → <b>project</b><br><b>eval</b> → <b>extend</b><br><b>sort -x</b> → <b>order by x desc</b><br><br>Same ideas, different words. Learn one well and the other comes quickly."),
  M([["summarize", "Count and group"], ["project", "Choose columns"], ["extend", "Add a new column"], ["dcount()", "Count distinct values"], ["where", "Filter rows"]]),
  O("Build it: IPs with more than 20 failed logons today.", ["SecurityEvent", "| where TimeGenerated > ago(1d)", "| where EventID == 4625", "| summarize Fails = count() by IpAddress", "| where Fails > 20", "| order by Fails desc"], "Table, time, filter, group, threshold, sort."),
  Q("Which operator picks the columns to show?", ["project", "extend", "summarize", "where"], "extend adds a column. project chooses what's displayed."),
  T("Useful tables", "<b>SecurityEvent</b> Windows security log<br><b>SigninLogs</b> Entra ID cloud logins<br><b>DeviceProcessEvents</b> Defender processes<br><b>DeviceNetworkEvents</b> Defender connections<br><b>EmailEvents</b> mail flow<br><b>OfficeActivity</b> Microsoft 365 actions"),
  Q("You need to check a cloud login from another country. Which table?", ["SigninLogs", "DeviceProcessEvents", "EmailEvents", "SecurityEvent"], "SigninLogs has the user, IP, location, app and MFA result."),
  V("In KQL, == is case-sensitive for text and =~ ignores case.", true, "Use =~ for names, so \"Admin\" and \"admin\" both match.")
]);
L("u4", "Queries that catch attackers", [
  T("Office starting PowerShell", "<pre>DeviceProcessEvents\n| where TimeGenerated > ago(7d)\n| where InitiatingProcessFileName in~\n   (\"winword.exe\",\"excel.exe\",\"outlook.exe\")\n| where FileName in~\n   (\"powershell.exe\",\"cmd.exe\",\"mshta.exe\")\n| project TimeGenerated, DeviceName,\n   AccountName, ProcessCommandLine</pre>"),
  Q("In that query, what is InitiatingProcessFileName?", ["The parent that started the process", "The file that the process deleted", "The user who owns the computer", "The antivirus engine that found it"], "Parent = initiating process. Child = FileName."),
  T("Password spraying", "<pre>SigninLogs\n| where TimeGenerated > ago(1h)\n| where ResultType == \"50126\"\n| summarize Users = dcount(UserPrincipalName)\n   by IPAddress\n| where Users > 10</pre><code>50126</code> means a wrong username or password."),
  Q("Why does that query use dcount and not count?", ["Spraying means many different users, not many tries", "dcount runs faster because it skips the time filter", "count only works in Splunk and never in KQL", "dcount removes the attacker's IP from the results"], "One user failing 50 times isn't spraying. Fifty users failing once from one IP is."),
  T("Encoded PowerShell", "<pre>DeviceProcessEvents\n| where FileName =~ \"powershell.exe\"\n| where ProcessCommandLine has_any\n   (\"-enc\",\"-EncodedCommand\",\"FromBase64\")</pre>Expect some safe results from management tools. Check who and what started it."),
  O("Put your approach to any query task in order.", ["Say what behavior you are looking for", "Choose the log source or table", "Limit the time range", "Filter, then group or count", "Check results and adjust"], "Interviewers care about this thinking more than perfect syntax. Say it out loud."),
  Q("Your query returns 40,000 rows. Best next move?", ["Add filters or group the results", "Read all the rows from the top", "Export them and escalate at once", "Conclude that the SIEM is broken"], "Narrow by time, host or user, or summarize to see outliers.")
]);
L("u4", "Tuning and Sigma", [
  T("Tuning", "A noisy rule hides real attacks. Tune it by:<br><br>• raising a <b>threshold</b> (5 to 20 failures)<br>• <b>excluding</b> one known-safe source<br>• adding <b>context</b> (only admins, only servers)<br><br>Always write down <b>why</b>, and review exclusions later."),
  Q("The backup server triggers \"mass file access\" nightly. Best tuning?", ["Exclude that one server and account for that rule", "Exclude every server in the company from the rule", "Turn the rule off until the backups are finished", "Lower the severity of all file alerts to info"], "Make exclusions as narrow as possible. Broad ones become hiding places."),
  T("Sigma rules", "<b>Sigma</b> is a shared format for detections. Write once, convert to SPL, KQL and others.<pre>title: Office spawns PowerShell\nlogsource:\n  category: process_creation\n  product: windows\ndetection:\n  selection:\n    ParentImage|endswith: '\\winword.exe'\n    Image|endswith: '\\powershell.exe'\n  condition: selection\nlevel: high</pre>"),
  Q("What is the main benefit of Sigma?", ["One rule can be converted for many SIEMs", "It blocks malware directly on the laptop", "It encrypts the logs before they are sent", "It replaces the need for human analysts"], "It's the common language for detection rules."),
  M([["Sigma", "Log detection rules"], ["YARA", "File and malware patterns"], ["Snort / Suricata", "Network traffic rules"], ["Threshold", "How many before it alerts"]]),
  V("YARA rules are mainly for matching patterns inside files.", true, "Sigma for logs, YARA for files, Snort for network. A favorite interview question."),
  F("A rule exclusion should be as ____ as possible.", ["narrow", "broad", "secret", "permanent"], "One host, one account, one rule.")
]);

/* ============ UNIT 5: ATTACKS ============ */
L("u5", "MITRE ATT&CK", [
  T("The attacker's playbook", "<b>MITRE ATT&CK</b> is a free public list of how real attackers behave.<br><br><b>Tactic</b> = WHY (the goal), like Credential Access<br><b>Technique</b> = HOW, like Brute Force, T1110<br><b>Sub-technique</b> = the detail, like Password Spraying, T1110.003"),
  Q("In ATT&CK, \"Persistence\" is a:", ["Tactic", "Technique", "Threat group", "Malware family"], "It's a goal. Scheduled Task (T1053.005) is one technique used to reach it."),
  T("The 15 tactics", "Reconnaissance → Resource Development → Initial Access → Execution → Persistence → Privilege Escalation → <b>Stealth</b> → <b>Defense Impairment</b> → Credential Access → Discovery → Lateral Movement → Collection → Command and Control → Exfiltration → Impact"),
  T("What changed in 2026", "Older guides list 14 tactics, with one called <b>Defense Evasion</b>. In April 2026 MITRE split it in two:<br><br><b>Stealth</b>: hiding (looking normal)<br><b>Defense Impairment</b>: breaking your defenses (turning off tools, clearing logs)<br><br>Know both. Your interviewer may use the old name."),
  Q("An attacker turns off the antivirus. Which current tactic is that?", ["Defense Impairment", "Stealth", "Discovery", "Collection"], "They broke a defense. Simply hiding would be Stealth. In older guides both were Defense Evasion."),
  O("Put this attack in order by tactic.", ["Initial Access: phishing email", "Execution: macro runs PowerShell", "Persistence: scheduled task", "Lateral Movement: RDP to a server", "Exfiltration: files uploaded"], "Real attacks can skip or repeat steps. The tactics are goals, not a strict timeline."),
  M([["T1566", "Phishing"], ["T1110", "Brute Force"], ["T1059.001", "PowerShell"], ["T1003", "Credential Dumping"], ["T1486", "Data Encrypted for Impact"]]),
  V("Analysts use ATT&CK to describe what an attacker did in a shared language.", true, "Adding the technique ID to a ticket helps everyone understand it.")
]);
L("u5", "Kill Chain and Pyramid of Pain", [
  T("Cyber Kill Chain", "Lockheed Martin's older model has 7 steps. Stop any one, and you stop the attack."),
  O("Put the Cyber Kill Chain in order.", ["Reconnaissance", "Weaponization", "Delivery", "Exploitation", "Installation", "Command & Control", "Actions on Objectives"], "Research, build, send, trigger, settle in, phone home, do the damage."),
  Q("Blocking the phishing email stops which step?", ["Delivery", "Installation", "Reconnaissance", "Command & Control"], "The email is how the weapon gets delivered."),
  T("IOC vs. IOA", "<b>IOC</b> (Indicator of Compromise): evidence left behind, such as a bad hash or IP.<br><b>IOA</b> (Indicator of Attack): behavior happening now, such as Word launching PowerShell.<br><br>IOCs say what happened. IOAs catch it in progress."),
  Q("Which one is an IOA?", ["Word launching an encoded PowerShell command", "The SHA-256 hash of a known malware file", "An IP address on a public threat blocklist", "A domain name used in last month's attack"], "It's behavior. The others are artifacts."),
  T("Pyramid of Pain", "How much does it hurt attackers when you block this?<br><br>Hashes: trivial<br>IP addresses: easy<br>Domains: simple<br>Network and host artifacts: annoying<br>Tools: challenging<br><b>TTPs (behavior): tough!</b>"),
  Q("Why is blocking only a file hash weak?", ["One tiny change to the file gives a new hash", "Hashes can be used only on Linux computers", "Hashes expire after about thirty days", "Antivirus software is unable to read hashes"], "Detect behavior, because attackers can't change that as easily."),
  V("According to the Pyramid of Pain, TTPs are the hardest for attackers to change.", true, "It means retraining how they work.")
]);
L("u5", "Phishing and BEC", [
  T("Kinds of phishing", "<b>Phishing</b>: sent to many<br><b>Spear phishing</b>: aimed at one person<br><b>Whaling</b>: aimed at executives<br><b>Smishing</b>: by text · <b>Vishing</b>: by voice call<br><b>Quishing</b>: by QR code"),
  M([["Spear phishing", "Aimed at one person"], ["Whaling", "Aimed at executives"], ["Smishing", "By text message"], ["Vishing", "By voice call"], ["Quishing", "By QR code"]]),
  T("SPF, DKIM, DMARC", "<b>SPF</b>: is this server allowed to send for this domain?<br><b>DKIM</b>: a digital signature that shows the message wasn't changed.<br><b>DMARC</b>: says what to do if those fail: none, quarantine or reject."),
  Q("Which one tells the receiver to reject mail that fails checks?", ["DMARC", "SPF", "DKIM", "MX"], "DMARC is the policy. It relies on SPF and DKIM results."),
  V("If SPF, DKIM and DMARC all pass, the email is safe.", false, "An attacker can send from their own look-alike domain or a hacked mailbox, and everything passes. Still check the content and links."),
  T("Business email compromise", "<b>BEC</b> often has <b>no malware and no link</b>. Someone pretends to be the boss or a supplier: \"Please pay this invoice to our new bank account.\"<br><br>Clue after a takeover: a new <b>inbox rule</b> that hides or forwards mail."),
  Q("A finance mailbox has a new rule: move mail containing \"invoice\" to RSS Feeds. Why?", ["The attacker is hiding replies from the owner", "The user is organizing the mailbox neatly", "Outlook creates this rule for every user", "The mail server is running low on storage"], "Hiding the conversation lets the attacker run a payment scam (T1564.008)."),
  T("MFA can be beaten", "<b>AiTM phishing</b> (adversary-in-the-middle): a fake page passes your login to the real site and steals the <b>session cookie</b> after MFA.<br><br>So a password reset isn't enough. Also <b>revoke sessions</b>.")
]);
L("u5", "Password attacks", [
  T("Know the difference", "<b>Brute force</b>: many passwords, one account<br><b>Password spraying</b>: one password, many accounts<br><b>Credential stuffing</b>: leaked username and password pairs from another site<br><b>Offline cracking</b>: guessing against stolen hashes, with no failed logins to see"),
  Q("One IP tries \"Winter2026!\" once on 400 accounts. What is it?", ["Password spraying", "Brute force", "Credential stuffing", "Kerberoasting"], "One common password, many users. It avoids account lockout."),
  Q("Why doesn't account lockout stop spraying?", ["Each account sees only one or two tries", "Lockout doesn't work at all in Windows", "Spraying uses the correct password first", "Spraying happens only on Linux servers"], "Lockout counts failures per account. Detect it per source IP instead."),
  M([["Brute force", "Many passwords, one user"], ["Spraying", "One password, many users"], ["Stuffing", "Leaked pairs from other sites"], ["MFA fatigue", "Endless prompts until approved"]]),
  T("MFA fatigue", "The attacker already has the password. They send push prompts again and again, until the tired user taps <b>Approve</b>.<br><br>Fix: number matching, and teach people to report surprise prompts."),
  Q("A user got 25 MFA prompts at 1 a.m. and approved one \"to make it stop\". Your first action?", ["Revoke sessions and reset the password", "Tell the user to ignore the prompts", "Wait to see if it happens tomorrow", "Turn off MFA so the prompts stop"], "The attacker is in. Cut access, then review what the account did."),
  V("MFA prompts the user didn't request mean someone probably knows the password.", true, "In most setups, the prompt comes only after the correct password.")
]);
L("u5", "Malware and ransomware", [
  T("Malware family names", "<b>Virus</b>: attaches to files<br><b>Worm</b>: spreads by itself<br><b>Trojan</b>: pretends to be useful<br><b>Infostealer</b>: steals passwords and cookies<br><b>RAT</b>: remote control<br><b>Loader</b>: brings in other malware<br><b>Ransomware</b>: locks data for money"),
  M([["Worm", "Spreads by itself"], ["Trojan", "Pretends to be useful"], ["Infostealer", "Takes passwords and cookies"], ["RAT", "Remote control"], ["Loader", "Brings in more malware"]]),
  Q("Malware spreads from PC to PC with no clicks. What is it?", ["Worm", "Trojan", "Adware", "Keylogger"], "Self-spreading is what makes a worm. WannaCry is the famous example."),
  T("Signs of ransomware", "BEFORE encryption:<br>• backups and shadow copies deleted<br>• security tools turned off<br>• one admin account on many servers<br>• large uploads<br><br>DURING: thousands of files renamed and ransom notes appear."),
  Q("Which is an EARLY sign, before files are locked?", ["Shadow copies deleted on several servers", "A ransom note on every user's desktop", "All the files have a strange extension", "Staff say that no file will open anymore"], "Catch it here and you can still save the data."),
  T("Double extortion", "Modern gangs <b>steal</b> the data first, then encrypt it. If you restore from backup, they threaten to publish it.<br><br>So always ask: was anything <b>exfiltrated</b>?"),
  V("Good backups fully solve a double extortion attack.", false, "Backups bring back files but can't un-steal data."),
  Q("A tool called \"fileless malware\" runs where?", ["In memory, often through trusted programs", "Only on USB drives plugged into the PC", "Inside the printer's storage memory", "In the recycle bin, until it is emptied"], "With little on disk, antivirus file scans miss it. EDR watches behavior.")
]);
L("u5", "Moving through the network", [
  T("Lateral movement", "The first infected PC is rarely the goal. Attackers hop toward servers and admins.<br><br>They use <b>RDP</b> (3389), <b>SMB and PsExec</b> (445), <b>WMI</b> (135), <b>WinRM</b> (5985)."),
  Q("A receptionist's PC starts RDP sessions to six servers. What do you suspect?", ["Lateral movement", "A DNS problem", "Phishing delivery", "A browser update"], "Wrong user, wrong systems. This PC has no reason to do that."),
  T("Stealing credentials", "<b>LSASS dumping</b>: reads passwords and hashes from memory<br><b>Pass the hash</b>: logs on with the hash, no password needed<br><b>Kerberoasting</b>: asks for service tickets, then cracks them offline<br><b>DCSync</b>: pretends to be a domain controller to copy all hashes"),
  M([["LSASS dumping", "Reads secrets from memory"], ["Pass the hash", "Logs on using a hash"], ["Kerberoasting", "Cracks service tickets offline"], ["DCSync", "Pretends to be a domain controller"]]),
  Q("One user requests 60 service tickets (event 4769) with old RC4 encryption in a minute. What is it?", ["Kerberoasting", "Pass the hash", "Password spraying", "DNS tunneling"], "Many 4769 events with encryption type 0x17 from one user is the classic sign (T1558.003)."),
  T("PsExec footprints", "PsExec runs commands on another machine. Look for:<br>• event <b>7045</b>, a service such as <b>PSEXESVC</b><br>• event 4624 <b>type 3</b> just before<br>• SMB traffic on <b>445</b><br><br>Admins use it too, so verify."),
  Q("You see service PSEXESVC installed on a server. What next?", ["Check which account and host started it, and why", "Close the alert, because PsExec is from Microsoft", "Format the server at once to remove the service", "Ignore it, unless a user complains of slowness"], "It might be IT. Confirm with the admin or a change ticket."),
  F("Moving from one machine to another inside a network is ____ movement.", ["lateral", "vertical", "external", "passive"], "It's an ATT&CK tactic, TA0008.")
]);
L("u5", "Web attacks in logs", [
  T("SQL injection", "Attackers type database commands into a form or link.<pre>/item?id=5' OR '1'='1\n/item?id=5 UNION SELECT user,pass FROM users</pre>Look for <b>' OR 1=1</b>, <b>UNION SELECT</b>, <b>--</b>. In logs, <code>%27</code> is a ' and <code>%20</code> is a space."),
  Q("<pre>GET /item?id=1%20UNION%20SELECT%20card,cvv%20FROM%20pay</pre>Which attack?", ["SQL injection", "Cross-site scripting", "Path traversal", "Brute force"], "UNION SELECT is a database command."),
  T("XSS and traversal", "<b>XSS</b> (cross-site scripting): plants a script that runs in visitors' browsers.<pre>/search?q=&lt;script&gt;...&lt;/script&gt;</pre><b>Path traversal</b>: climbs out of the web folder.<pre>/view?file=../../../../etc/passwd</pre>"),
  M([["UNION SELECT", "SQL injection"], ["&lt;script&gt;".replace("&lt;", "<").replace("&gt;", ">"), "Cross-site scripting"], ["../../etc/passwd", "Path traversal"], ["; whoami", "Command injection"]]),
  Q("An SQL injection attempt got a 403 and 0 bytes. What does that suggest?", ["It was blocked", "It worked and data was stolen", "The database was deleted", "The site has no database"], "403 means forbidden. A 200 with a large response would worry you much more."),
  T("Web shells", "A <b>web shell</b> is a small file left on a web server that gives remote control.<br><br>Signs: a new .php or .aspx file in an upload folder, and the <b>web server process starting cmd.exe</b> or a shell."),
  Q("On a web server, w3wp.exe (IIS) starts cmd.exe, which runs whoami. What do you suspect?", ["A web shell", "A Windows update", "A backup job", "A user logging in"], "Web server software shouldn't open a command prompt. Escalate immediately."),
  V("For web attacks, the response code and size help show whether it worked.", true, "Attempts happen all day. Your job is to find out whether one succeeded.")
]);

/* ============ UNIT 6: TRIAGE ============ */
L("u6", "The 6-step triage method", [
  T("Use this every time", "1. <b>Read</b> the alert: what rule fired, and why?<br>2. <b>Who and what</b>: user, host, how important?<br>3. <b>Gather</b> evidence around that time<br>4. <b>Enrich</b>: check IPs, hashes, domains<br>5. <b>Decide</b>: true, false or benign?<br>6. <b>Act and write it down</b>"),
  O("Put the triage method in order.", ["Read the alert and why it fired", "Identify the user and host", "Gather logs around that time", "Enrich IPs, hashes and domains", "Decide the verdict", "Act and document"], "Say these steps when an interviewer asks, \"How do you triage an alert?\""),
  Q("What is the first thing to understand about an alert?", ["What the rule detects and why it fired", "Who will be blamed if it turns out real", "How to close it as fast as possible", "Whether the attacker's country is known"], "If you don't know what the rule looks for, you can't judge the evidence."),
  T("Ask: is this normal?", "Compare with a <b>baseline</b>:<br><br>• Has this user done it before?<br>• Do other people in that team do it?<br>• Is the time normal for them?<br>• Is there a change ticket?"),
  Q("A developer runs an encoded PowerShell script daily at 9:00 as part of a documented tool. Today it alerts. Most likely verdict?", ["Benign true positive, after you confirm the script", "Confirmed ransomware, so wipe the laptop now", "False negative, so there was no alert", "Insider threat, so call the police first"], "The history and documentation explain it. Confirm that the script itself is unchanged."),
  T("When you aren't sure", "Escalate with what you know. Not sure + important system = <b>escalate</b>.<br><br>Nobody is fired for escalating something reasonable. Closing a real attack silently is the costly mistake."),
  V("Saying \"I'm not sure, here's the evidence, I'd like a second look\" is good SOC practice.", true, "Clear and honest beats confident and wrong."),
  F("What is normal for a user or system is called the ____.", ["baseline", "backlog", "blocklist", "playbook"], "Without a baseline, you can't see what's unusual.")
]);
L("u6", "Enriching safely", [
  T("What you look up", "<b>File hash</b>: known malware?<br><b>IP</b>: reported? Hosting company or home user? VPN?<br><b>Domain</b>: how old? Look-alike?<br><b>URL</b>: where does it really lead?"),
  Q("VirusTotal shows 0 detections for a file hash. What can you say?", ["It isn't proven safe; it may be new", "It is safe, so close the alert now", "It is malicious, since none is strange", "The hash must have been typed wrong"], "New or targeted malware has no detections yet. Keep looking at behavior."),
  Q("An IP has 1 bad report out of 90 engines. Best reading?", ["A weak signal; look for more evidence", "Strong proof of an attack; block it now", "Proof that the IP address is harmless", "A sign that VirusTotal is not working"], "One engine can be wrong, and shared IPs host both good and bad sites."),
  T("Defanging", "Never put a live bad link in a ticket. Someone might click. <b>Defang</b> it:<br><br><code>http://evil.example</code><br>becomes <code>hxxp://evil[.]example</code>"),
  Q("Which one is correctly defanged?", ["hxxp://evil[.]example/login", "http://evil.example/login", "https://evil.example/safe", "www.evil.example/login"], "hxxp and [.] stop it from being clickable."),
  T("Don't tip them off", "• Don't visit the link from your own PC; use a sandbox<br>• Don't ping the attacker's server<br>• Don't upload private files to public sites<br><br>This is <b>OPSEC</b>: protecting your own investigation."),
  V("You should open a suspicious link on your work computer to see if it is bad.", false, "Use a sandbox or urlscan.io. If the link has a victim's email or token inside, a scan could expose it, so remove that first."),
  M([["VirusTotal", "Hash, URL, IP, domain checks"], ["AbuseIPDB", "Reported abusive IPs"], ["WHOIS", "Domain owner and age"], ["CyberChef", "Decode Base64 and more"]])
]);
L("u6", "Investigate a phishing report", [
  T("The big three questions", "1. Is the email malicious?<br>2. <b>Who else</b> got it?<br>3. Did anyone <b>click, type a password, or open the file</b>?"),
  O("Put the phishing investigation in order.", ["Check the sender and headers", "Check links and attachments safely", "Find everyone who received it", "Find who clicked or logged in", "Remove the email and block the domain", "Secure affected accounts", "Document and reply to the reporter"], "Memorize this. It's the most common SOC interview scenario."),
  Q("The email is confirmed as phishing. Why search all mailboxes?", ["Other people probably received it too", "To find out who to discipline for it", "Because the law requires reading mail", "To make the mailbox load more quickly"], "One report usually means many recipients."),
  Q("A user clicked and typed their password. What do you do for the account?", ["Reset password, revoke sessions, check MFA and inbox rules", "Ask the user to be more careful next time, then close it", "Delete the user's account and create a new one tomorrow", "Run a disk cleanup on the laptop and restart the machine"], "Reset alone leaves stolen sessions alive. Rules and new MFA devices keep attackers in."),
  T("The user opened a file?", "Then it's also an <b>endpoint</b> case. In EDR, look at what the file started, connections it made, and new tasks or Run keys. If malware ran, <b>isolate</b> the host."),
  Q("The proxy log shows the click was BLOCKED. Does the user still need a password reset?", ["Not from this evidence, but confirm with the user", "Yes, a click always reveals the password", "Yes, and the laptop must also be wiped", "No, and there's no need to write anything"], "The page never loaded. Ask about a phone or home PC, then document."),
  V("Thank the person who reported the phishing email.", true, "People who feel appreciated keep reporting. They're your best sensors.")
]);
L("u6", "Cloud and identity alerts", [
  T("Identity is the new front door", "Attackers log in more than they break in. The cloud sign-in log shows:<br><br><b>user, IP, location, device, app, MFA result, success or failure</b>"),
  T("Impossible travel", "Login from Iowa at 9:00. Login from Romania at 9:40. Nobody flies that fast.<br><br>But check first: a <b>VPN</b>, a phone network, or a company proxy can make it look that way."),
  Q("Impossible travel alert. What do you check first?", ["Whether the second IP is the company VPN", "Whether the user's laptop is fully charged", "Whether the second country is dangerous", "Whether the user has ever traveled abroad"], "VPN exits cause many of these alerts. Then check device, MFA and activity."),
  Q("The second login is a new device, not a VPN, and it made an inbox rule. Verdict?", ["True positive: account takeover", "False positive: the VPN explains it", "Benign: people often change laptops", "Not enough information to escalate"], "New device, impossible location and a hiding rule. Contain it now."),
  O("Contain a stolen cloud account.", ["Disable sign-in or revoke sessions", "Reset the password", "Remove the attacker's MFA devices and inbox rules", "Review what the account accessed", "Re-enable access and tell the user"], "Cut access first, then clean, then scope."),
  T("OAuth consent phishing", "The user clicks <b>Accept</b> for a fake app that can read their mail. No password stolen, and a password reset <b>doesn't</b> remove it.<br><br>Fix: revoke the app's permission."),
  Q("A password reset did not stop mail theft. A strange app has \"read all mail\" permission. What now?", ["Revoke the app's consent", "Reset the password once more", "Buy the user another laptop", "Change the user's office phone"], "The app has its own access token."),
  V("A successful login with MFA can still be an attacker.", true, "AiTM phishing, MFA fatigue and stolen cookies all get past it.")
]);
L("u6", "Write tickets people love", [
  T("Why notes matter", "If it isn't written down, it didn't happen. The next analyst, the manager and maybe a court will read your notes.<br><br>Clear writing is one of the easiest ways to stand out in Tier 1."),
  T("The ticket formula", "<b>Summary</b>: one sentence<br><b>Who / what / when / where</b>: user, host, time with time zone, IPs<br><b>Evidence</b>: what you checked and what you found<br><b>Verdict and why</b><br><b>Action taken</b><br><b>Next step</b>"),
  Q("Which is the best ticket summary?", ["FIN-LT-22: Word doc launched encoded PowerShell at 14:03 UTC; host isolated", "Something weird on a laptop in finance, please take a look when possible", "Virus alert. I looked at it and I think that it is probably fine. Closed.", "URGENT!!! We are being HACKED, everyone needs to come and look at this"], "Host, behavior, time and action, in one calm line."),
  O("Put the ticket sections in order.", ["One-sentence summary", "Who, what, when, where", "Evidence you checked", "Verdict and why", "Action taken and next step"], "The reader gets the point first and the proof after."),
  Q("What is missing here? \"Alert was a false positive. Closed.\"", ["The evidence that supports the verdict", "The name of the analyst's manager", "A longer and more technical title", "A screenshot of the analyst's desk"], "\"False positive because...\" is the part that matters."),
  T("Facts, not guesses", "Write \"EDR shows powershell.exe connected to 203.0.113.7\", not \"the hacker got in\".<br><br>If you're guessing, label it: <b>\"Likely\"</b> or <b>\"Not confirmed\"</b>."),
  V("Times in a ticket should include the time zone.", true, "SIEM times are often UTC while users talk in local time. Mixing them ruins a timeline.")
]);
