This autumn I built a handful of products on my own time, next to a full-time frontend job: Seek to Know, a 3D game for learning English, Chinese and Vietnamese; Song Duyên, a platform for wedding invitations; MiniClass, a small learning space for secondary-school classes; BatchFrame Studio, a tool that frames product photos for online sellers; and Tracking Guard, a checker for ad pixels. They are live, and people use them. None of that would have fit into evenings and weekends with one AI agent in one chat window.

For a while that is how I worked, and it stopped scaling quickly. The agent that wrote the code also judged it. A long task filled its context until it forgot the beginning. And when the account hit its usage limit, everything stopped.

What I run now is closer to a small team, with written roles and one rule book they all follow. This post describes that setup as a method you can copy, not as a list of tools. It follows on from [Write the rules once, and four AI agents follow them](/en/writing/ai-agent-setup), which was about one repository; this one is about a whole workspace. Everything here is accurate as of December 2026.

## A rule book above the repositories

Each repository already has its own `AGENTS.md` and `CLAUDE.md`, and those still rule its code. What was missing was a layer above them: how work moves between agents, whichever project it is in. That layer is one file, `CLAUDE.md`, in the folder that holds all my personal projects. It is not a repository and never gets committed. Every Claude Code session opened anywhere below it reads it automatically.

It is short, and most of it is a split of roles:

| Role | Who | Does | Does not |
| --- | --- | --- | --- |
| Coordinator | Claude | Plans, writes briefs, reviews last, commits, updates progress files | Write product code or QA in the coder's place |
| Coder and QA | Codex, two accounts | Implements a brief in its own worktree, runs every check, writes a report | Commit, change dependencies unless told |
| UI | Antigravity (Gemini) | Layout, styling, components, visual polish, 3D look and feel | Touch business logic |
| Owner | Me | Approvals, releases, credentials, anything public or paid | Read every log line |

Two reasons sit behind the split. First, a reviewer that did not write the code catches more. The author has grown used to its own diff; the reviewer sees it fresh, with the brief open next to it. Second, models are good at different things. Since early December, every UI task goes to Antigravity. Claude and Codex only check that nothing the product did before was lost, and that the main flows still pass end to end. A UI defect they find goes into the next Antigravity brief, not into a Codex fix.

The human role is short on purpose. I am not in the loop for every step, only where a step needs something an agent must not have: a password, a payment, a release, a public post.

## The loop, one step at a time

Every step of a plan goes through the same loop:

1. **Claude writes a brief** as a file: scope, files allowed, constraints, the checks to run, and where to write the report.
2. **Codex implements it** in its own worktree and branch. No commit. No dependency changes unless the brief says so.
3. **Codex checks its own work** against every gate the repository defines: type checks, lint, unit tests, build, budgets, end-to-end tests, screenshots, accessibility. Then it writes the report.
4. **Claude reviews last**: the diff, then the log against the report, then the screenshots.
5. **Defects go back** to Codex, which fixes and re-tests, until the review is clean.
6. **Claude commits by path**, updates the repository's progress files, and moves on to the next step without asking me. It stops only for what only I can do, notes it, and keeps going on other steps.

The brief is where the real work happens. A trimmed one looks like this:

```md
# Brief: offline mode for level select

Worktree: ~/Code/seek-to-know-wt-offline (branch feat/offline-levels)
Do not commit. No dependency or lockfile changes.

Scope: level select works with no network after first load.
Files: src/levels/*, src/sw/*, e2e/offline.spec.ts (new)
Out of scope: anything under src/ui/ (UI goes to Antigravity)

Checks, all required:
- typecheck, lint, unit tests
- e2e/offline.spec.ts with --workers=1, own E2E_PORT
- build stays under the JS budget

Report: ~/Code/codex-logs/offline-levels-report.md
  what changed per file, each check with its command and result,
  anything you could not run and why
```

The line I care most about is the last one: *anything you could not run and why*. Step four exists because reports sometimes overclaim. A coder says "all tests pass" when one suite never started, or when it ran against a server left over from another task. So Claude reads the log, not just the report. When the two disagree, the log wins and the step goes back.

## Choosing a model per step

Not every step needs the strongest model. The rule book has a small table, and Claude picks a row for every brief:

| Step | Model | Effort |
| --- | --- | --- |
| New features, architecture, 3D and rendering, migrations, hard bugs | Strongest | High, very high for core pieces |
| Fixes from review, test suites | Faster, cheaper | High |
| QA re-runs, design critique, accessibility, screenshots | Faster, cheaper | Medium |
| Mechanical runs: re-run E2E, measure budgets | Faster, cheaper | Low |

One escalation rule goes with it: if the cheaper model fails the same step twice, the step moves up to the strongest one. That keeps the cheap path cheap without letting it loop forever.

The same idea applies inside Claude. When Claude hands part of its own job to a subagent, it first judges the task, then sets the model and effort to fit, instead of inheriting its own. Reading code and logs goes to Haiku at low effort. Coding from a clear brief or writing tests goes to Sonnet. Design, hard bugs and security reviews go to Opus at high effort. All subagents share the same account limit, so the lightest model that does the job well is the right one.

## When quota runs out

Usage limits are not an edge case in this setup; they are a normal Tuesday. So the rule book says what happens:

- One Codex account out of quota: its work moves to the other account.
- Both out, with the reset more than a few minutes away: Claude does that step itself, code and the same checks the brief asked for. It first stops any wait-and-resume chain on that step, so Codex never wakes up later inside a worktree someone else has changed.
- Claude reviews its own diff against the brief before committing, and the commit message says plainly that Claude wrote and checked it because both coders were out of quota.
- The next step goes back to Codex as soon as either account has quota again.

Short waits are simply waited out. And when Codex stopped in the middle of a large step it had mostly written, resuming its session costs less than taking it over, so Claude schedules the resume instead.

This article is itself an example. The portfolio update it belongs to started on one Codex account, which turned out not to have the credentials the step needed, and moved to the other. By the time this article came up, both were out of quota, so a Claude subagent wrote it under the same brief, with the same checks and the same report.

## A shared machine has shared limits

Everything runs on one laptop. Agents are happy to code in parallel; the machine is less happy to run five browser test suites at once. Memory is the first thing to run out, and the first rule I wrote here allowed one test run at a time on the whole machine. That was too strict, and it became two.

The rule book now sets **at most two test runs at once**, counted across every session and every subagent, each run with a single worker. A third run waits for a free slot. The wait is a small shell loop that counts test runners, and it taught me two lessons.

The first version of the pattern also matched a dev server whose install path happened to contain the test framework's name, so runs waited on a server that never ended. The second version did not anchor the pattern on `node`. It then matched the command line of every other shell running the same wait loop, so two waiters each saw the other as a running test, and both waited for a long time. The fix was one anchor in a regular expression. Finding it took far longer than writing it.

The second rule came from a quieter bug: **two end-to-end runs need two ports**. Outside CI, the test configs reuse a server already listening on the port. If two worktrees use the same one, the second run silently tests the first worktree's code, and passes. Each run now gets its own port in its brief.

Smaller traps are written down once so no agent rediscovers them: the sandboxed browser needs a single-process launch to survive, and a full build starts only after a look at the machine load.

## More Claude accounts: claude-orchestra

Recently I added a third pool of workers: several Claude CLI accounts running non-interactively in the background. More accounts means more ways to step on each other, so they go through one small tool, `orch`, and a shared folder that is the single source of truth:

- **Profiles** with leases: a coordinator claims a free account for a job, and it is not handed to anyone else until released or expired.
- **A quota ledger**: one row per finished run or limit hit. When a job stops on a usage limit, the tool reads the reset time from the message and puts the account in cooldown until then. A login error marks it logged out until someone signs in again.
- **Machine-wide slots** for test runs, the local database container and ports, so these jobs respect the same two-test-run limit as everyone else.
- **One coordinator**: always the desktop session. If the desktop app is signed in to an account that is also a background profile, the tool notices and stops handing that profile out.

The rules match those for Codex: own worktree, progress file, report path, no production work, no commits unless allowed. And I am asked before any new job starts.

## What it costs and what it buys

The honest part first: **writing briefs is the job now**. A vague brief produces a confident report about the wrong thing. The time I used to spend typing code now goes into scope, constraints, and checks that prove the work is done. That is not a loss; it is where the engineering judgment lives.

Review costs time too, and it is not optional. Most defects that reach me are not wrong code but wrong claims: a test that did not run, a check against the wrong server, a file touched outside scope. Reading logs against reports is dull, and it catches more than anything else in the loop.

What it buys is throughput without losing control. Several products moved forward in parallel, each step with its own worktree, its own checks and a commit I reviewed. Work survives a dead session, because state lives in progress files, not in anyone's context. And a usage limit on one account is now a routing decision, not a stopped day.

Some things I do not delegate: anything that touches money, credentials, releases or public posts; the decision about what to build next; and the final read of a diff before it is committed.

## The workspace is the prompt

In the earlier article, the repository was the most durable prompt. This is the same idea one level up. Roles, the loop, model choice, quota rules and machine limits are written once, in a file every session reads, so a new agent on a new account behaves like the last one without anyone repeating themselves.

If you want to start small: write down who reviews and who commits; make every step a brief file with a report path; and put a hard limit on parallel test runs before your machine sets one for you. Tools like [an MCP server for the tracker your team uses](/en/writing/taiga-mcp) slot in later, once the loop itself is solid.
