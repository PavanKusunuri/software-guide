/* Harder follow-ups for the DevOps questions, keyed by question id (see content/index.js) */
export const FOLLOW_DEVOPS = {
  'crashloopbackoff': [
    { q: '`kubectl logs --previous` is empty too. Where do you look?', a: 'The process probably died before it could log: a wrong start command, a missing file or an image built for another processor. The exit code and events in `describe` help, and I run the same image with the same variables myself.' },
    { q: 'You run `rollout undo`, and the old version crashes as well. What does that tell you?', a: 'The cause is not only the code. A ConfigMap or Secret may have changed, which the undo does not bring back, or a database migration ran, or something the app needs is down.' },
    { q: 'How do you stop a broken release by itself next time?', a: 'A readiness check with `maxUnavailable: 0` keeps the old pods serving. The pipeline waits with `kubectl rollout status` and a timeout, and runs the undo if it fails.' },
  ],
  'docker-localhost': [
    { q: '`depends_on` with `service_healthy` is set. Does the app still need to retry?', a: 'Yes. It only helps at the start. The database can restart later, and the app has to get a new connection by itself, without being restarted.' },
    { q: 'On a Linux server, `host.docker.internal` is not found. What do you do?', a: 'Docker Desktop provides that name, plain Docker on Linux does not. I add `extra_hosts: ["host.docker.internal:host-gateway"]` to the service.' },
    { q: 'You publish the database port for debugging. What is the risk?', a: '`5432:5432` listens on all network interfaces, so others may be able to reach it. I write `127.0.0.1:5432:5432`, and a simple password stays acceptable only for a throwaway local database.' },
  ],
  'slow-ci-pipeline': [
    { q: 'You split the tests into four parts, and one takes twice as long as the others. What do you do?', a: 'Splitting by number of files is not splitting by time. I look for the very slow files, divide them, or use a tool that balances by the measured duration of earlier runs.' },
    { q: 'How do you make a matrix of jobs a required check?', a: 'I add one last job that needs all the others and require only that one. It must run with `if: always()` and look at their results, because a skipped job counts as passed.' },
    { q: 'How do you keep it under ten minutes a year from now?', a: 'I show the duration over time, agree on a limit and treat going over it like a bug with an owner. Without that it creeps back a minute at a time.' },
  ],
  'flaky-tests': [
    { q: 'How do you find flaky tests without waiting for complaints?', a: 'CI stores the result of each test. One that passes and fails on the same commit is flaky. A nightly job that runs the suite several times finds them before developers do.' },
    { q: 'How do you tell a bad test from a real race condition in the product?', a: 'I look at the trace of the failed run and ask whether a user could do the same: a quick double click, a slow network. If so, the product has the bug and the test did its work.' },
    { q: 'The button is visible, the test clicks it, and now and then nothing happens. Why?', a: 'With server rendering the button can be visible before JavaScript is attached to it. I wait for a sign that the page is ready to be used, not only drawn.' },
  ],
  'huge-docker-image': [
    { q: 'You move to an image without a shell. How do you look inside a running container?', a: 'With a temporary debug container next to it: `kubectl debug -it <pod> --image=busybox --target=api`. The tools are there only while I need them.' },
    { q: 'You changed one line, and CI installs all packages again. Why?', a: 'Something before the install step changed, such as `COPY . .` placed too early or a new version number in `package.json`. Or the runner starts empty and has no layer cache.' },
    { q: 'How do you know that production runs exactly the image you built and scanned?', a: 'I deploy it by its digest, not by a tag that can move. For more certainty the image is signed in the pipeline, and the cluster refuses unsigned ones.' },
  ],
  'bad-commit-on-main': [
    { q: 'The faulty commit contained a database migration. Is `git revert` enough?', a: 'No. It takes back the file, not the change in the database. I write a new migration that repairs it, and check first that no data gets lost on the way.' },
    { q: 'How do you find out which releases contain the faulty commit?', a: '`git tag --contains a1b2c3d` lists them, if every release is tagged. Then I know which environments and customers to check.' },
    { q: 'A colleague’s branch was built on the faulty commit. What happens after your revert?', a: 'They merge or rebase main as usual and get the revert too. If their work needs the removed code, it fails now, and we fix the original change properly first.' },
  ],
  'liveness-kills-everything': [
    { q: 'Why is a `startupProbe` better than a large `initialDelaySeconds`?', a: 'It ends as soon as the app is up, so a fast start is not delayed and a slow one still gets its time. A fixed delay is either too short or wasted.' },
    { q: 'One endpoint hangs in one pod, but `/livez` still answers. What now?', a: 'Liveness will not see that, and I do not make it call the endpoint. I watch errors and response time per pod, so that the alert names the one to restart and examine.' },
    { q: 'How do you test these settings before the next incident?', a: 'In staging I slow the database down on purpose and put load on the service. No pod may restart. Then I block one process and check that it **is** restarted.' },
  ],
  'cpu-throttling': [
    { q: 'You remove the CPU limit. Can this pod now starve its neighbours?', a: 'Their requested share stays theirs, because the request decides who gets what when it is tight. The pod only uses what is free. A neighbour with a far too low request will notice.' },
    { q: 'The autoscaler works with a CPU percentage. A percentage of what?', a: 'Of the **request**, not the limit. So if I change the request, I also change when it scales, and I have to look at both together.' },
    { q: 'A Node service runs your JavaScript on one thread. How much CPU do you request?', a: 'One process rarely uses much more than one core, so I add pods rather than give one pod many cores. I leave some room, because garbage collection and the thread pool run beside the main thread.' },
  ],
  'terraform-wants-to-delete-db': [
    { q: 'The state file is lost. What does the next plan show?', a: 'Terraform believes that nothing exists and wants to create everything. I restore an older version from S3, which is why versioning is on. Without one, I bring the resources back with `import` blocks.' },
    { q: 'A run was interrupted and the state stays locked. What do you do?', a: 'First I make sure that nobody is still running it. Then `terraform force-unlock` with the lock ID, and a plan to see what was left half done.' },
    { q: 'Why protect the state file like a secret?', a: 'It can hold passwords and keys in plain text. `sensitive` only hides them on the screen. So few people and jobs may read the bucket, and access is logged.' },
  ],
  'canary-release': [
    { q: 'The new version writes data in a new format, and you roll back. What happens?', a: 'The old code has to read what the new code wrote. So I release the reading part first and the writing part later. Then going back is safe.' },
    { q: 'The analysis query returns no data at all. Should the rollout go on?', a: 'No data is not success. It may mean that nobody can reach the checkout. I decide that explicitly in the tool, so that silence stops the rollout and calls a person.' },
    { q: 'The feature flag service is down. Is the new feature on or off?', a: 'The code keeps the last known value, and without one takes the old, safe path. A problem in the flag service must not switch on something unfinished or stop the shop.' },
  ],
  'alert-fatigue': [
    { q: 'Your error-rate alert stays silent while nobody can order at night. How can that be?', a: 'If requests do not even arrive, there is no error to count. I add a test order from outside, and an alert when orders are far below what is usual at that hour.' },
    { q: 'A small problem uses the error budget a bit too fast for weeks. Does your alert see it?', a: 'Not this one, which is made for fast burns. I add a second rule over several days that creates a ticket, not a phone call.' },
    { q: 'What belongs in the instructions linked from an alert?', a: 'What it means, how to see whether customers are affected, the first safe action and whom to call. Half a page, corrected after every incident where it did not help.' },
  ],
  'certificate-expired': [
    { q: 'The new certificate is on disk, but the server still sends the old one. How do you prevent that?', a: 'The renewal must reload the server, for example with a deploy hook in certbot. And the check from outside reads what is really sent, so a missed reload is noticed weeks early.' },
    { q: 'The private key may have leaked. What do you do?', a: 'I create a **new** key and certificate, put them in place and have the old certificate revoked. Browsers do not check revocation reliably, which is one reason short lifetimes help.' },
    { q: 'Why are shorter lifetimes good, although they create work?', a: 'A stolen key is useful for less time, domain ownership is checked more often, and nobody can keep renewing by hand. It forces the automation that should exist anyway.' },
  ],
  'disk-full': [
    { q: '`du` adds up to 20 GB, but `df` says 100 GB are used. Where is the rest?', a: 'Most likely deleted files that are still open. It can also be data hidden under a folder where another disk was mounted later, or blocks reserved for root.' },
    { q: 'The disk of a PostgreSQL server fills up with WAL files. What do you check?', a: '`pg_replication_slots`: a slot of a replica that is gone makes the server keep everything. Also whether archiving fails. I enlarge the disk first and never delete WAL files by hand.' },
    { q: 'How do you find out which process is writing so much right now?', a: '`iotop -o` shows who writes, and `lsof -p` shows which files that process has open. Looking at the file sizes twice, a minute apart, confirms it.' },
  ],
  'pipeline-has-the-keys': [
    { q: 'Production needs an approval. How could code still get there without a second pair of eyes?', a: 'If one person can push to main and approve their own run, or change the workflow itself. So: protected branch, required review for workflow files, and no self-approval on the environment.' },
    { q: 'Your runners are your own machines. What changes?', a: 'They can keep files and processes from one job to the next. I use runners that are thrown away after each job, and never let pull requests from forks run on them.' },
    { q: 'Why can a shared build cache be a security problem?', a: 'A job with less trust may fill the cache that the deploy job later restores. The deploy job does not use such caches, and it takes the finished image by its digest.' },
  ],
};
