# Factory slice (v0)

One thin end-to-end loop. Limited on purpose: one target repo, z.ai only, current kiln-agent tools, no auto-merge.

**Issue with acceptance examples → kiln-agent job in its own worktree → pull request → board shows building / CI / review / green → human merges by hand.**

## What you need

Three clones side by side:

- `Kiln` — this repo, including `web/`
- `kiln-core` — board API
- `kiln-agent` — worker

Also: Bun, Node 22+, `gh` logged in, and a z.ai key.

The first target is **`yky32/kiln-core`**. It already has CI, so a PR can move past `building`. `kiln-agent` has no CI yet, so its own PRs cannot turn green.

## 1. Start the board

```bash
# Terminal 1 — record
cd kiln-core
bun install
GITHUB_TOKEN=$(gh auth token) GITHUB_WEBHOOK_SECRET=dev \
GITHUB_REPOS=yky32/kiln-core bun run src/server.ts

# Terminal 2 — window. Port 3470 is required by core CORS.
cd Kiln/web
npm install
npm run dev -- -p 3470
```

Open http://localhost:3470. The board stays empty until a tracked repo has an open PR.

## 2. Write the job as a GitHub issue

On `yky32/kiln-core`, open an issue that includes:

- the problem
- **Acceptance examples** — a heading plus 1–5 list items
- what is out of scope

`kiln-agent` refuses to start without those examples.

## 3. Run the job

```bash
cd kiln-agent
npm install
export ZAI_API_KEY=your-key
npm run job -- --issue 12 --dir ../kiln-core
```

The command reads the issue, adds a worktree on `agent/issue-12`, runs the builder, runs tests, pushes, and opens a PR. It never merges.

Default `--repo` is `yky32/kiln-core`. Chat (`npm run chat`) is still there for trying the worker; it is not the factory path.

## 4. Watch the board, then merge by hand

After the PR opens:

```bash
curl -X POST http://localhost:8787/api/reconcile
```

Or wait for the next reconcile (5 minutes by default).

| Board status | Meaning |
|---|---|
| `building` | PR is open and checks have not started, or CI/review sent it back |
| `ci` | Checks are running |
| `review` | Checks passed; waiting for an approving review |
| `green` | Checks passed and review approved |
| `merged` | A human merged after green |

Green needs an approving review from someone who did **not** author the PR. If `kiln-agent` opens the PR as the same GitHub user who would approve it, GitHub blocks self-approval and the board cannot turn green. Give the agent its own GitHub identity for that step. Until then, the rest of the loop is still visible.

You merge on GitHub. Kiln does not merge.

## Still missing after this slice

- Agent progress on the board **before** a PR exists
- Automatic fix loops when CI fails or review requests changes
- Starting a job from the board
- Business request / acceptance as its own object
- Compact, MCP, permissions, RAG, a second model provider
