/* Real-time questions, sixth batch: DevOps and delivery. */
export const DEVOPS6 = [
  {
    id: 'liveness-kills-everything', icon: '💔', short: 'The health check takes down all pods',
    q: 'The database was slow for two minutes. Kubernetes then restarted all 30 pods of your service, and it took 25 minutes until everything was working again. Why did a small problem become a big one?',
    testing: 'Whether you know the difference between “**restart me**” and “**send me no traffic**”.',
    say: "The liveness check probably asked the database. Liveness means: if this fails, restart me. When the database was slow, the check failed in all pods at the same time, and Kubernetes did what it was told. But a restart does not make a database faster. On the contrary: 30 fresh pods open all their connections at once, fill their caches and push it down again. So the rule is: liveness only checks whether *this process* itself is stuck, meaning a simple answer without any dependency. Readiness decides about traffic and may look at more. But be careful there too: if all pods report “not ready” because of the shared database, nobody is left to answer. And for slow starts there is the startup check.",
    plain: 'A nurse checks every patient: “Is your doctor here?” The doctor is stuck in traffic, everyone says no, and the nurse sends all 30 patients to be resuscitated. The question should have been: “Are you breathing?” Only then is resuscitation the right answer.',
    deep: [
      { t: 'Three checks, three consequences', d: '**startup**: still starting, leave me alone. **liveness**: I am stuck, restart me. **readiness**: do not send me anything at the moment.' },
      { t: 'What liveness can find', d: 'A deadlock, a blocked event loop, a process that is alive but no longer reacts. All of these are cured by a restart. If a restart does not cure it, it does not belong in liveness.' },
      { t: 'The timeout is one second', d: 'That is the default. A pod under heavy load answers in 1.2 seconds and is killed, the others get its load, and then they fall too. Set it more generously, with several failures in a row.' },
      { t: 'Readiness with shared dependencies', d: 'If the database is gone, it is gone for everybody. Better to stay ready, give a quick, clear error for affected pages, and keep the rest going.' },
      { t: 'Restart carefully', d: 'Open connections gradually, and wait a random moment before trying again. Otherwise all 30 pods fall on the database at the same second.' },
    ],
    table: { head: ['Check', 'If it fails', 'May ask'], rows: [
      ['startup', 'Waits, later restarts', 'Has the process started?'],
      ['liveness', 'Container is restarted', 'Only itself'],
      ['readiness', 'Gets no traffic', 'Things only *this* pod is missing'],
    ] },
    code: { title: 'Three checks with clear jobs', lang: 'yaml', src: `containers:
  - name: api
    image: registry.example.com/api:1.42.0
    ports:
      - containerPort: 3000
    startupProbe:                # up to 60 seconds for starting
      httpGet: { path: /livez, port: 3000 }
      periodSeconds: 2
      failureThreshold: 30
    livenessProbe:               # answers "ok" without asking anyone
      httpGet: { path: /livez, port: 3000 }
      periodSeconds: 10
      timeoutSeconds: 5
      failureThreshold: 6        # only after a minute without an answer
    readinessProbe:              # configuration loaded, cache warm, not shutting down
      httpGet: { path: /readyz, port: 3000 }
      periodSeconds: 5
      timeoutSeconds: 3
      failureThreshold: 2` },
    weak: '“I increase the timeout of the health check.” It then takes a little longer until the database problem kills all the pods.',
    strong: 'One question decides: **does a restart cure this problem?** If not, it does not belong in liveness.',
    follow: [
      { q: 'Do you need a liveness check at all?', a: 'Not always. If the process ends itself when there is a serious error, Kubernetes restarts it anyway. A bad liveness check does more damage than none. I add one if I know that the process can get stuck without dying.' },
      { q: 'How would you have found this quickly?', a: 'With `kubectl describe pod`: under Events it says “Liveness probe failed” and then “Killing”. If all pods have this at the same time, the reason is something shared and not the pods.' },
    ],
  },
  {
    id: 'cpu-throttling', icon: '🎚️', short: 'Slow, although the CPU is at 30%',
    q: 'Your service in Kubernetes has a response time of 80 ms on average, but 1 in 100 requests takes 900 ms. The dashboard shows only 30% CPU, and the node is almost idle. Where does the time go?',
    testing: 'Whether you know that an **average hides short pauses**, and what a CPU limit really does.',
    say: "I suspect CPU throttling. A limit of 500m does not mean “half as fast”. It means 50 milliseconds of computing time in every window of 100 milliseconds. If the service uses four threads at once, the 50 are used up after about 12 milliseconds. Then Linux stops it completely for the remaining 88, even if the node has nothing to do. A request that hits several of these pauses takes almost a second. The dashboard shows an average over a minute, and there it looks like 30%. I check it in `cpu.stat`: how many windows were throttled? Then I raise the limit or remove it for this service, and set the *request* honestly, because that guarantees its share. I keep a memory limit in any case.",
    plain: 'You may talk on the phone for 5 minutes in every 10. If you use both ears, the time is up after 2.5, and you sit in silence for 7.5, although the line is free. On average over the day it looks as if you hardly use the phone.',
    deep: [
      { t: 'Request and limit', d: '**Request**: what is reserved for you. The scheduler plans with it, and it is your share when things get tight. **Limit**: the hard upper end, even if there is plenty free.' },
      { t: 'CPU and memory behave differently', d: 'With too little CPU you become slow. With too much memory you are killed (OOMKilled). That is why a memory limit makes sense, and a CPU limit is often discussed.' },
      { t: 'The runtime counts wrongly', d: 'The node has 64 cores, your pod may use one. Some programs still start 64 threads, and use up their time in no time. Current versions of Java and Go read the limit. With thread pools in Node or Python, set the number yourself.' },
      { t: 'Remove limits everywhere?', d: 'In your own cluster with honest requests, many teams do that. If other people’s code runs there or customers pay per CPU, keep them. A pod whose request is far too low also suffers without a limit.' },
    ],
    code: { title: 'Prove it, then set it honestly', lang: 'yaml', src: `# Check inside the pod:
#   cat /sys/fs/cgroup/cpu.stat
#   nr_periods 52000      windows of 100 ms
#   nr_throttled 19000    in 36% of them the service was stopped
#
# Or in Prometheus:
#   sum by (pod) (rate(container_cpu_cfs_throttled_periods_total[5m]))
#     / sum by (pod) (rate(container_cpu_cfs_periods_total[5m]))
resources:
  requests:
    cpu: "750m"          # what it really needs under normal load
    memory: "512Mi"
  limits:
    memory: "512Mi"      # memory yes: a leak must not take the node with it
                         # cpu: no limit, the request secures the share` },
    weak: '“CPU is at 30%, so it cannot be the CPU.” The minute is at 30%. The tenth of a second in which your request arrived was not.',
    strong: 'You explain the **100 ms window**, prove it with `cpu.stat`, and separate request from limit.',
    follow: [
      { q: 'How do you find the right request?', a: 'I look at the real consumption over two weeks, take a high value from it, about the 95th percentile, and add some reserve. The Vertical Pod Autoscaler can suggest it without changing anything. Then I look again after a month, because the service changes.' },
      { q: 'If it is not throttling, what else causes 1 slow request in 100?', a: 'Garbage collection, a cold connection, a lock in the database, or a neighbour on the node. I take a trace of exactly one slow request and look for the gap. If there is a pause with no work of ours in it, it is something outside the code.' },
    ],
  },
  {
    id: 'terraform-wants-to-delete-db', icon: '🏗️', short: 'Terraform wants to recreate the database',
    q: 'You change only a tag in Terraform. The plan says: “1 to add, 1 to change, 1 to destroy”, and the one to destroy is the production database. What do you do?',
    testing: 'Whether you **read a plan**, and understand what happens between code, state and reality.',
    say: "Definitely not `apply`. The plan compares three things: my code, the state file and the real world. If it wants more than I have changed, something no longer matches. I look for the line with “forces replacement”, because it names the exact field. Mostly somebody changed something by hand in the console, or a colleague renamed the resource in the code, or a new provider version sees a field differently. Depending on that, I take over the real value into the code, or tell Terraform with a `moved` block that it is the same thing under a new name. I repeat this until the plan shows only my tag. And then I install the safety belts: `prevent_destroy` in the code, deletion protection on the database itself, and a pipeline that stops at any “destroy”.",
    plain: 'You ask a craftsman to paint a door. They come back with an offer: “Demolish the house, rebuild it, paint the door.” You do not sign. You ask what is written in their plans. Maybe someone has moved the front door in the meantime, and nobody updated the drawing.',
    deep: [
      { t: 'Drift', d: 'Someone increased the storage at night by hand. The code still says the old value. `terraform plan -refresh-only` shows such differences, without wanting to change anything.' },
      { t: 'Renaming means deleting, for Terraform', d: '`aws_db_instance.main` becomes `aws_db_instance.orders`: for Terraform, one disappears and a new one appears. A `moved` block solves it, and also works for colleagues and in the pipeline.' },
      { t: 'Apply what you have read', d: 'Save the plan with `-out` and apply exactly this file. Otherwise something else may have changed between reading and applying.' },
      { t: 'The state file', d: 'It lies in S3 with versioning, encrypted, as it can contain passwords. Two people must never apply at the same time. Today, S3 can lock by itself (`use_lockfile`), and the extra DynamoDB table is out of date.' },
      { t: 'Divide it up', d: 'Network, database and application each with their own state. Then a change to a tag in the application cannot even touch the database.' },
    ],
    code: { title: 'Rename without deleting, and three safety belts', lang: 'hcl', src: `terraform {
  required_version = ">= 1.11"
  backend "s3" {
    bucket       = "acme-tf-state-prod"
    key          = "database/terraform.tfstate"
    region       = "eu-central-1"
    encrypt      = true
    use_lockfile = true # nobody can apply at the same time
  }
}

# The resource only has a new name. Without this block: delete and create again
moved {
  from = aws_db_instance.main
  to   = aws_db_instance.orders
}

resource "aws_db_instance" "orders" {
  identifier                  = "orders-prod"
  engine                      = "postgres"
  engine_version              = "17"
  instance_class              = "db.r7g.large"
  allocated_storage           = 200
  max_allocated_storage       = 1000 # RDS may grow by itself
  multi_az                    = true
  storage_encrypted           = true
  username                    = "app_admin"
  manage_master_user_password = true # no password in the code or the variables
  deletion_protection         = true # AWS itself refuses to delete it
  skip_final_snapshot         = false
  final_snapshot_identifier   = "orders-prod-final"

  lifecycle {
    prevent_destroy = true                # Terraform refuses to create such a plan
    ignore_changes  = [allocated_storage] # changed by the automatic growth
  }
}` },
    weak: '“It says 1 to change, that is my tag. The rest will be fine.” That is exactly how databases disappear.',
    strong: 'You **stop at every destroy**, find the field that forces it, and build in several safety belts.',
    follow: [
      { q: 'Does prevent_destroy also help if someone deletes the whole block from the code?', a: 'No, and many do not know that. The protection stands in the block, so it disappears with it. That is why I need deletion protection on the AWS side, which is still there. Belts from different manufacturers, so to speak.' },
      { q: 'A colleague needs to change something by hand in an emergency. Do you forbid it?', a: 'No. At night, the customer matters more than the code. But it goes into the incident notes, and the next day someone brings it into Terraform. A plan that runs every night and reports differences makes sure that nobody forgets.' },
    ],
  },
  {
    id: 'canary-release', icon: '🐤', short: 'A bug hit all customers within one minute',
    q: 'Your last release had a bug in the checkout. All tests were green, but within one minute all customers had it, and it took 40 minutes until the old version was back. How do you change the way you release?',
    testing: 'Whether you accept that bugs get through, and make the **damage small and the way back short**.',
    say: "I cannot prevent every bug, but I can decide how many people see it, and for how long. So I separate two things. *Deploying* means that the code is on the servers. *Releasing* means that customers see it. For risky functions I use a feature flag: the code is there, but off. I turn it on for us, then for 1%, then for 10%, and turning it off takes seconds. For the deployment itself, I use a canary: the new version gets 5% of the traffic, and a tool compares its error rate and response time with the old version. If it is worse, it goes back by itself. The decisive thing is that the metric includes business numbers: completed purchases, and not only status 500.",
    plain: 'Miners used to take a canary into the mine. If something was wrong with the air, they noticed it with one bird and not with fifty people. And a good chef has a new dish tasted by one table, before it goes on the menu for the whole restaurant.',
    deep: [
      { t: 'The usual ways', d: '**Rolling**: replaces pods one by one, simple, but there is no comparison. **Blue/green**: two complete environments, switching back in seconds, but everyone gets it at once. **Canary**: a small part first.' },
      { t: 'What do you compare?', d: 'Old and new *at the same time*, not today with yesterday. And with enough requests: with 20 purchases per hour, 5% tells you nothing, so take longer or go up faster.' },
      { t: 'The database has to fit both', d: 'During a canary, both versions run. So first add a column, and remove the old one only in a later release. Otherwise there is no way back.' },
      { t: 'The same user, the same version', d: 'Otherwise someone sees the new page and then the old one again. Decide by user ID, not at random for each request.' },
      { t: 'Clean up flags', d: 'Every flag doubles the possible states. Give each an owner and an end date. An old flag that someone turns on by accident is a classic for very expensive failures.' },
    ],
    flow: ['Deploy, flag off', '5% canary', 'Compare with old', '25% → 50% → 100%', 'Worse? Back by itself'],
    code: { title: 'Canary that stops itself (Argo Rollouts)', lang: 'yaml', src: `apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: checkout
spec:
  replicas: 20
  selector:
    matchLabels: { app: checkout }
  template:
    metadata:
      labels: { app: checkout }
    spec:
      containers:
        - name: checkout
          image: registry.example.com/checkout:2.8.0
  strategy:
    canary:
      steps:
        - setWeight: 5
        - pause: { duration: 10m }
        - analysis:
            templates:
              - templateName: checkout-success   # fails: back to the old version
        - setWeight: 25
        - pause: { duration: 10m }
        - setWeight: 50
        - pause: { duration: 10m }
---
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: checkout-success
spec:
  metrics:
    - name: paid-orders
      interval: 1m
      count: 10
      failureLimit: 2
      successCondition: result[0] >= 0.97 # new does at least 97% as well as old
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            (sum(rate(checkout_paid_total{version="2.8.0"}[5m]))
              / sum(rate(checkout_started_total{version="2.8.0"}[5m])))
            /
            (sum(rate(checkout_paid_total{version!="2.8.0"}[5m]))
              / sum(rate(checkout_started_total{version!="2.8.0"}[5m])))` },
    weak: '“We need more tests before the release.” More tests are good. But this bug passed all of them, and the next one will too.',
    strong: '**Separate deploying from releasing**, compare small against large, and make the way back automatic.',
    follow: [
      { q: 'You have 200 customers and no Kubernetes. What do you do then?', a: 'Then a canary is too much. A feature flag in a table, first on for our own team, then for five friendly customers. And a rollback that is one command and has been practised. That gives you 80% of the benefit for a day of work.' },
      { q: 'Why did going back take 40 minutes?', a: 'Presumably, the pipeline built the old version again from the beginning. It should only bring back the finished image that ran yesterday. So each image has a fixed name with the version, never `latest`, and rolling back means changing one line.' },
    ],
  },
  {
    id: 'alert-fatigue', icon: '🔕', short: '300 alerts a week, and the real one was missed',
    q: 'The on-call phone receives around 300 alerts per week. Last night, a real outage was overlooked for 50 minutes, because everyone now ignores the messages. How do you clean this up?',
    testing: 'Whether you understand that **every unnecessary alert makes the real one weaker**.',
    say: "The person on call did nothing wrong. The system has trained them to ignore it. So I take the list of the last month and ask one question for each alert: what did somebody do? If the answer is “nothing”, it is deleted, or it becomes a ticket for the day. Usually 10 rules cause 80% of the noise, so that goes fast. Then I turn the thinking around. I do not wake anyone because a CPU is at 90%, but because customers are affected: too many errors, or too slow. For that I set a goal, for example 99.9% successful requests, and alert when we use up our allowed errors too fast. Every alert that wakes someone needs a link to instructions. And we look through the list together every week.",
    plain: 'A smoke alarm that goes off with every piece of toast is soon wrapped in a towel. The next fire then comes without a warning. You do not need a louder alarm. You need one that is silent when you make toast.',
    deep: [
      { t: 'Three drawers', d: '**Wake someone**: customers are suffering now, and a person can do something. **Ticket**: should be done this week. **Dashboard**: interesting only when you are searching. Most belongs in the third.' },
      { t: 'Symptom instead of cause', d: 'There are a hundred causes, but only a few symptoms: errors, slow, unreachable, data too old. If you watch the symptoms, you also find the causes nobody thought of.' },
      { t: 'Error budget', d: '99.9% in 30 days allows about 43 minutes of failure. If we use 2% of that in one hour, at this rate the budget would be gone in two days: wake someone. If it is slower, a ticket is enough.' },
      { t: 'Group them', d: 'If the database fails, 40 services report it. That should be *one* message with 40 lines and not 40 calls.' },
      { t: 'The silence', d: 'What if the monitoring itself is dead? A regular signal to an external service, which calls when it *stops* coming.' },
    ],
    code: { title: 'Alert on the error budget, not on the CPU', lang: 'yaml', src: `groups:
  - name: checkout-slo          # goal: 99.9% of the requests succeed
    rules:
      - alert: CheckoutErrorBudgetBurning
        # 14.4 times too fast = 2% of the monthly budget in one hour.
        # The short window makes the alert end soon after the repair.
        expr: |
          (
            sum(rate(http_requests_total{app="checkout",code=~"5.."}[1h]))
              / sum(rate(http_requests_total{app="checkout"}[1h])) > 14.4 * 0.001
          )
          and
          (
            sum(rate(http_requests_total{app="checkout",code=~"5.."}[5m]))
              / sum(rate(http_requests_total{app="checkout"}[5m])) > 14.4 * 0.001
          )
        labels:
          severity: page
        annotations:
          summary: "Checkout: too many failed requests, customers are affected"
          runbook: "https://wiki.example.com/runbooks/checkout-errors"` },
    weak: '“Everyone has to take the alerts more seriously.” With 300 a week, nobody can do that, and good people leave the team because of it.',
    strong: 'You **delete more than you add**, wake people only for customers’ pain, and measure whether it gets quieter.',
    follow: [
      { q: 'Nobody dares to delete an alert: “What if it is important some day?” What do you do?', a: 'I do not delete it at first, but move it from the phone to a channel for a month. If nobody missed it, it goes. That is a small step anyone can agree to. And I show the price: every false alarm costs attention for the real one.' },
      { q: 'How many alerts per week are acceptable?', a: 'As a rough guide, no more than two per shift that really need work, or there is no time to repair the cause. More important than the number is the share: at least half should have led to an action. I measure both and show them to the team.' },
    ],
  },
  {
    id: 'certificate-expired', icon: '📜', short: 'Certificate expired on a Sunday',
    q: 'On Sunday morning, every browser shows a security warning for your site. The certificate has expired. It was supposed to renew itself automatically. How do you fix it, and why did nobody notice in advance?',
    testing: 'Whether you distinguish between “**renewed**” and “**in use**”, and check from the outside.',
    say: "First I look at what the server really delivers, from the outside, with `openssl`. Then there are two cases. Either the new certificate exists, but the web server never loaded it. Then a reload is enough, and we are back in a minute. Or the renewal itself has been failing for weeks. The usual reasons: someone removed the DNS entry used for checking, a firewall blocks the check, or the job has no more rights. Then I issue one by hand and repair it on Monday. Nobody noticed because we trusted the automatic process, and it failed silently. So a check from outside is needed, which reads the days left on the *delivered* certificate and raises an alarm at 21 days. And this gets more important, as the permitted lifetime is falling step by step.",
    plain: 'You have a new passport, but it is in the drawer at home, and at the airport you show the old one. For the officer, only what you show them counts. So do not check whether the passport was ordered. Check the one in your bag, three weeks before the flight.',
    deep: [
      { t: 'Lifetimes are getting shorter', d: 'Since March 2026, public certificates are valid for at most 200 days. From March 2027 it is 100, and from March 2029 only 47. Whoever still renews by hand will be doing it all the time.' },
      { t: 'The forgotten places', d: 'The main site is usually fine. What expires: the old subdomain, the API for one partner, the mail server, internal services, the certificate inside an app.' },
      { t: 'Prevent renewals from failing', d: 'With AWS ACM, the CNAME entry for the check has to stay for ever. If someone “tidies up” the DNS, the renewal fails months later.' },
      { t: 'Do not tell people to click it away', d: 'With HSTS, they cannot anyway. And whoever has once learned to ignore this warning will also do it with a real attack.' },
      { t: 'The chain', d: 'Works in the browser, but not with `curl` or on an old Android? Then the intermediate certificate is missing. Browsers often fetch it by themselves, other programs do not.' },
    ],
    code: { title: 'Look from the outside: how many days are left?', lang: 'bash', src: `#!/usr/bin/env bash
# Checks the certificate that is really delivered, not the file on the disk
set -euo pipefail
WARN_DAYS=21
status=0

for host in "$@"; do
  name=\${host%%:*}
  if ! end=$(openssl s_client -connect "$host" -servername "$name" </dev/null 2>/dev/null \\
      | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2) || [ -z "$end" ]; then
    echo "FAIL  $host: no certificate received"; status=1; continue
  fi
  days=$(( ($(date -d "$end" +%s) - $(date +%s)) / 86400 ))
  if [ "$days" -lt "$WARN_DAYS" ]; then
    echo "WARN  $host: $days days left"; status=1
  else
    echo "OK    $host: $days days left"
  fi
done
exit $status          # not 0: the monitoring raises an alarm

# ./check-certs.sh www.example.com:443 api.example.com:443` },
    weak: '“I put a reminder in my calendar for next year.” You are on holiday then, or in another company. And soon it would be eight reminders a year.',
    strong: 'You check **what is delivered**, separate “not renewed” from “not loaded”, and know the shorter lifetimes.',
    follow: [
      { q: 'How do you find all the certificates of the company?', a: 'Public certificates are listed in the Certificate Transparency logs. There, I search for our domain and find subdomains that nobody remembers any more. For internal ones, I go through the load balancers and clusters. The list then becomes the input for the check.' },
      { q: 'A mobile app has the certificate built in (pinning). What happens on renewal?', a: 'If the exact certificate is built in, the app stops working, and only an update helps, which many install late. That is why you pin the public key at most, with a second one as a reserve. With lifetimes of 47 days, I advise most apps against pinning.' },
    ],
  },
  {
    id: 'disk-full', icon: '💽', short: '“No space left on device”',
    q: 'A server reports “No space left on device”. You delete a 40 GB log file, but df still shows 100%. What is happening, and how do you free up space safely?',
    testing: 'Whether you know Linux well enough to **stay calm**, and do not delete the wrong thing.',
    say: "The program still has the file open. In Linux, `rm` removes only the name. The space is free only when the last program closes the file. With `lsof +L1` I find such deleted but open files. The cleanest way is to restart that program, or to empty the file through its open handle. That is why, next time, I empty a log file with `truncate` instead of deleting it. If `df` shows free space, but the error is still there, I check `df -i`: millions of tiny files can use up all the inodes. For quick relief, I look in this order: old logs, unused Docker images, package caches. I never delete anything whose purpose I do not know. In the database folder, a “log” is not a log, but the data itself.",
    plain: 'You take the name plate off a storage room, but someone is still working inside. The room is not free just because the plate is gone. They have to come out first. And sometimes there is plenty of room, but no more hooks for key tags: that is the second kind of full.',
    deep: [
      { t: 'Never delete by hand', d: 'In PostgreSQL, `pg_wal` looks like old logs. If you empty it, the database may never start again. Find out why it is growing: usually a replica or an archive job that is no longer collecting.' },
      { t: 'Docker', d: 'Container logs grow without limit by default. Set `max-size` and `max-file`. `docker system df` shows what takes up the space. Be careful with `prune --volumes`: that is where data lives.' },
      { t: 'What else breaks', d: 'With a full disk, databases stop writing, logins fail, and even the tidy-up script cannot create a temporary file. So it is always urgent.' },
      { t: 'Buy yourself time', d: 'In the cloud, enlarge the disk: with EBS, this works while running, then `growpart` and `resize2fs`. It takes minutes, and you can search in peace.' },
      { t: 'Prevention', d: 'Log rotation, logs to a central place, alarm at 80%. Better still: an alarm on “full in 24 hours at this rate”.' },
    ],
    code: { title: 'In this order: look, understand, then free up', lang: 'bash', src: `df -h                                   # which disk is full?
df -i                                   # or are the inodes used up? (many tiny files)

# The largest folders on this disk only
sudo du -xh / --max-depth=2 2>/dev/null | sort -h | tail -15

# Deleted, but still open: this is where the 40 GB are
sudo lsof -nP +L1
# Restart the program, or empty the file through its open handle (PID and FD from lsof):
#   sudo truncate -s 0 /proc/1234/fd/5

# Empty a log file without the program noticing
sudo truncate -s 0 /var/log/app/app.log

# Usually safe
sudo journalctl --vacuum-size=500M      # old system logs
docker image prune -a --filter "until=168h"   # images unused and older than 7 days` },
    weak: '“I restart the server.” The space is then indeed free, and it is full again next week. And perhaps a database on it does not start without free space.',
    strong: 'You explain **name, content and open handle**, know the inodes, and leave the database folder alone.',
    follow: [
      { q: 'The disk is 100% full, but as root you can still write a little. Why?', a: 'ext4 reserves about 5% for root by default, so that you can still log in and tidy up. On a large data disk, that can be a lot of space, and `tune2fs -m 1` reduces it. On the system disk I leave it, as it is exactly the reserve I need today.' },
      { q: 'How would you do this with containers in Kubernetes?', a: 'There I set a limit for `ephemeral-storage`. Then only the pod that writes too much is evicted, and not all the others on the node. The application writes its logs to standard output and never to files in the container, and the platform takes care of rotation.' },
    ],
  },
  {
    id: 'pipeline-has-the-keys', icon: '🗝️', short: 'The pipeline is the most powerful user',
    q: 'Your GitHub Actions pipeline has a permanent AWS key with admin rights and uses 15 actions from strangers, all with tags like @v4. What worries you, and what do you change first?',
    testing: 'Whether you see the pipeline as a **production system** that others can feed with code.',
    say: "Whoever controls the pipeline controls production. And right now that includes 15 strangers. A tag like `@v4` can be moved: if someone takes over one of these projects, their code runs in our next build, next to our admin key. This has really happened, in 2025 with an action used by more than 20,000 projects. So first, the key goes. With OIDC, GitHub proves to AWS who is calling, and AWS gives out rights for one hour, only for this repository and this branch. Second, I pin foreign actions to the full commit number, and Dependabot suggests updates. Third, each job gets only the rights it needs, and the build with foreign packages runs without any cloud access. Only the deploy job can deploy, and only after approval.",
    plain: 'You have given a courier the key to your safe. He passes it on to 15 helpers you have never seen, and any of them may send a substitute tomorrow. Better: nobody gets a key. Whoever comes shows an ID at the door, and the safe opens for one compartment, for ten minutes.',
    deep: [
      { t: 'OIDC', d: 'GitHub signs an ID for each run: which repository, which branch, which environment. AWS checks the signature and the condition in the role. There is no key that could be stolen.' },
      { t: 'The condition is everything', d: 'If `sub` is missing or is too wide, *any* repository on GitHub can take your role. Caution, new in 2026: for newly created repositories, the default `sub` also contains the numeric IDs of owner and repository. Old instructions then no longer fit. Look at the real value before you write the condition.' },
      { t: 'Pull requests from strangers', d: '`pull_request` runs without your secrets, which is right. `pull_request_target` runs with them. Together with the code of the pull request, that hands your secrets to anyone who opens one.' },
      { t: 'Text from outside', d: 'The title of a pull request inserted directly into a `run:` line is executed as a command. Always pass it through an environment variable.' },
      { t: 'What is built is what runs', d: 'Build once, identify the image by its digest, and bring exactly that to staging and production. If you build again for each environment, you test something different from what you deliver.' },
    ],
    code: { title: 'No key, few rights, separate jobs', lang: 'yaml', src: `name: deploy
on:
  push:
    branches: [main]

permissions: {}                    # nothing by default, each job takes what it needs

jobs:
  test:                            # runs foreign packages: no cloud access at all
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@<full-commit-sha>        # with the version as a comment
      - run: npm ci --ignore-scripts
      - run: npm test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    environment: production        # needs an approval, and is part of the ID
    permissions:
      contents: read
      id-token: write              # may ask GitHub for an ID
    steps:
      - uses: actions/checkout@<full-commit-sha>
      - uses: aws-actions/configure-aws-credentials@<full-commit-sha>
        with:
          role-to-assume: arn:aws:iam::111122223333:role/deploy-shop
          aws-region: eu-central-1
      - run: ./deploy.sh

# Condition in the AWS role. Copy "sub" from a real run, and do not guess it:
#   "StringEquals": {
#     "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
#     "token.actions.githubusercontent.com:sub": "<exact value for environment:production>"
#   }` },
    weak: '“The key is in the GitHub Secrets, so it is safe.” It is stored safely. But every step in the job can read it and send it anywhere.',
    strong: '**No permanent keys, pinned actions, separated jobs**, and a condition that is really narrow.',
    follow: [
      { q: 'You find out that one of your actions was compromised yesterday. What do you do?', a: 'I treat every secret that was in a job with it as stolen: replace all of them, and only then investigate. Next, I check the runs in the time window and search in CloudTrail for unusual calls. With OIDC the damage is smaller, because the rights had already expired after an hour.' },
      { q: 'Does pinning to a commit protect you completely?', a: 'No. The action itself can load other code when it runs, for example an image with a movable tag. And a pinned version also gets no security updates by itself. So: few foreign actions, Dependabot for the updates, and for a three-line action I would rather write the three lines myself.' },
    ],
  },
];
