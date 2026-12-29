# Kiln Web

Frontend dashboard for Kiln.

## Style

Line Map — paper background, navy station-board chrome, white panels with 2px navy rules, circular stations, and thick route bars. Type is Outfit.

## Run

The control room is a client of `kiln-core`. Start core first, then:

```bash
cd web
npm install
npm run dev -- -p 3470
```

Open http://localhost:3470. Core allows this origin by default (`CORS_ORIGIN`). Sign in with GitHub when kiln-core has OAuth credentials, or with a local operator name during local development if those credentials are not set. After sign-in, the control room polls `GET /runs` with the signed-in session token (`NEXT_PUBLIC_CORE_URL`, default `http://localhost:8787`). Then submit a use case.

If kiln-core is unreachable, the board falls back to mock mode: local name sign-in, then a mock control room with Factory-line trains. The room labels that data as mock. When a public core URL is configured and `GET /health` succeeds, the live kiln-core path is used instead.

GitHub sign-in env vars live on kiln-core, not in the web app: `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET`. The web app holds no GitHub credential.

The factory slice walkthrough is in [docs/FACTORY.md](../docs/FACTORY.md).

## Current

- GitHub sign-in, with a local operator fallback only for local development
- When kiln-core is unreachable, local name sign-in and a labelled mock control room
- After sign-in, land on the live control room (or the mock room while the backend is missing)
- The signed-in header shows a profile avatar; clicking it opens a menu with logout
- Project setup: a signed-in person can create a project and name it
- Git repos setup: that project can connect GitHub repos the signed-in person can reach
- Quiet line: the train waiting on the signed-in person comes first, then a quieter Factory line with one label per train, then one field to queue the next use case
- The waiting item shows the ask and the next action
- Jobs lists runs by stage. The Factory line stays the control room
- Opening a train shows timeline, evidence, and history
- The home composer keeps one field, with project and repo choice when needed
- A mid-run question holds the train until a person answers. The agent asks only when a decision cannot be undone or the request is unclear
- A running train can take a short steer or an interrupt
- Git repos shows recipe or setup state for a connected repo
- Health shows spend and whether kiln-core, the agent, and GitHub are reachable
- Every visible run is a train on its project's line. Until a person creates another project, the seeded Factory project keeps the current single-factory path
- Held trains: check failed, review open, or a person must act
- Runs waiting on the signed-in person show the title, one status, the ask, the next action, the request, CI, AI reviewer, and Open pull request
- Submit a use case and start the factory
- Human merge stays on GitHub. Kiln never merges.
