# Factory slice

The factory starts from a signed-in person on the web app. Human merge stays on GitHub. Kiln never merges.

**Sign in → land on Home → create a project and connect GitHub repos if needed → set the thinking process on Thinking → submit a use case from the Home composer, with an optional API spec → factory drafts architecture, data design, and a task split → a person approves or sends the plan back → only then the builder writes code → Jobs shows the run before a PR exists → PR is linked when it opens → human merges by hand.**

This slice is thin on purpose: one repo per use case, z.ai only, current kiln-agent tools. A project can connect one or more GitHub repos. Sign in with GitHub when OAuth credentials are set. Local operator sign-in remains only for local development when those credentials are missing.

## What you need

Three clones side by side:

- `Kiln` — this repo, including `web/`
- `kiln-core` — board API and factory start
- `kiln-agent` — worker

Also: Bun, Node 22+, `gh` logged in, and a z.ai key.

The first target is **`yky32/kiln-core`**. It already has CI, so a PR can move past `building`. `kiln-agent` has no CI yet, so its own PRs cannot turn green.

## 1. Start core and the board

```bash
# Terminal 1 — record and factory start
cd kiln-core
bun install
GITHUB_TOKEN=$(gh auth token) GITHUB_WEBHOOK_SECRET=dev \
GITHUB_REPOS=yky32/kiln-core \
KILN_AGENT_DIR=../kiln-agent KILN_REPO_DIR=../kiln-core \
ZAI_API_KEY=your-key \
bun run src/server.ts

# Terminal 2 — window. Port 3470 is required by core CORS.
cd Kiln/web
npm install
npm run dev -- -p 3470
```

Open http://localhost:3470. If kiln-core has `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET`, sign in with GitHub. If those are unset, local development still accepts a local operator name. After sign-in, Home shows the composer. Jobs shows factory runs before any pull request exists. Core seeds one default project named Factory from `GITHUB_REPOS`, so the current path keeps working. A signed-in person can open Project to create and name a project, then Repositories to connect GitHub repos that person can reach. If kiln-core is unreachable, the web app falls back to local name sign-in and labelled mock factory data until a public core URL is reachable.

GitHub OAuth App settings for local development:

- Homepage URL: `http://localhost:3470`
- Authorization callback URL: `http://localhost:8787/github-callbacks`

Required kiln-core env vars for GitHub sign-in:

| Var | Notes |
|---|---|
| `GITHUB_OAUTH_CLIENT_ID` | GitHub OAuth App client id |
| `GITHUB_OAUTH_CLIENT_SECRET` | GitHub OAuth App client secret. Never commit this. |
| `GITHUB_OAUTH_CALLBACK_URL` | Optional. Defaults to `{KILN_CORE_URL}/github-callbacks`. |
| `KILN_CORE_URL` | Public core URL. Default `http://localhost:8787`. |
| `CORS_ORIGIN` | Web origin allowed to start sign-in. Default `http://localhost:3470`. |

When a host exists, the public API shape is `https://api.<domain>/...` with callback `https://api.<domain>/github-callbacks`. This step does not buy or configure www.kiln.ai.

`KILN_AGENT_DIR` defaults to `../kiln-agent` next to the core process. `KILN_REPO_DIR` is the clone the agent will work in.

## 2. Submit a use case

On Project, create and name the project if the factory should build something other than the default Factory project. On Repositories, connect the GitHub repos the signed-in person can reach. On Thinking, set the playbook, principle groups, reasoning budget, owner notes, whether the agent decides reversible choices, and whether proof on the real artifact is required. Then on Home, enter a request such as:

> I want to build a user registration referencing an Uber-like app

Acceptance examples are optional. If you leave them empty, the factory writes defaults so the builder can start. An API spec is optional: OpenAPI, Swagger, or plain notes about an existing system.

The web app posts `POST /use-cases` to kiln-core with the project and, when the project has more than one repo, the target repo. Core records the use case and starts kiln-agent on a planning run. The planner writes architecture, data design, and an ordered task split. It does not write product code. Jobs shows the run immediately. Inbox holds the plan until a person approves it or sends it back with a note. `POST /runs/:id/architecture-approvals` records that decision. Send-back starts planning again. Approval starts the builder.

## 3. Watch the run, then the pull request

After architecture approval, kiln-agent:

1. Reads the use case from core
2. Opens a GitHub issue for that request
3. Works in its own worktree
4. Reports stage events to core
5. Commits, pushes, and opens a pull request
6. Stops. It never merges.

The agent follows the project's thinking process: restate the request, match a playbook, apply the enabled principle groups, decide reversible choices, prove the change, open a pull request, and stop when a person must decide. The factory owner sets that process on Thinking.

Inbox leads with the job waiting on the signed-in person: the ask, the next action, and Open pull request when a PR exists. Jobs is a board by stage. Opening a job shows timeline, evidence, and history. When the pull request opens, the run links it. After reconcile, the pull request also appears as a work item. After CI passes, an AI reviewer examines the change. If CI fails or review asks for changes, core restarts the builder on the same branch with the failure notes, until the loop limit of 3. After that limit the job is held for a person.

The agent asks a person only when a decision cannot be undone, or when the request is unclear. That job holds until the person answers. On a running job, the person can send a short steer or interrupt. Repositories shows recipe or setup state for a connected repo. Spend shows cost. Health shows whether kiln-core, the agent, and GitHub are reachable.

Open pull request opens the GitHub pull request. Merge stays on GitHub. Kiln never merges.

| Use case status | Meaning |
|---|---|
| `queued` | Waiting for the current factory run to finish |
| `starting` | Core is starting kiln-agent |
| `building` | The builder is writing the change |
| `testing` | Local tests are running |
| `opening_pr` | The job is pushing and opening the pull request |
| `pr_open` | The pull request is linked |
| `waiting_human` | A person must decide. Before code, that is the architecture plan. |
| `failed` | The run stopped; the board shows the error |

| Board status | Meaning |
|---|---|
| `building` | PR is open and checks have not started, or CI/review sent it back |
| `ci` | Checks are running |
| `review` | Checks passed; waiting for an approving review |
| `green` | Checks passed and review approved |
| `merged` | A human merged after green |

Green needs an approving review from someone who did **not** author the PR. If `kiln-agent` opens the PR as the same GitHub user who would approve it, GitHub blocks self-approval and the board cannot turn green. Give the agent its own GitHub identity for that step. Until then, the rest of the loop is still visible.

You merge on GitHub. Kiln does not merge.

The older path still works: write a GitHub issue with acceptance examples, then `npm run job -- --issue N` from kiln-agent.

## Still missing after this slice

- Live kiln-core routes for mid-run answers, steers, recorded cost, and a stored repo recipe. The web shows those pieces from the current board, and from mock data while core is offline.
