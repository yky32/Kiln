# Kiln Web

Frontend dashboard for Kiln.

## Style

Marshal Factory look — dark shell, left nav, Inbox, Jobs board, job drawer, home composer, Spend, Health, and Repositories. Type is Inter.

## Run

The web app is a client of `kiln-core`. Start core first, then:

```bash
cd web
npm install
npm run dev -- -p 3470
```

Open http://localhost:3470. Core allows this origin by default (`CORS_ORIGIN`). Sign in with GitHub when kiln-core has OAuth credentials, or with a local operator name during local development if those credentials are not set. After sign-in, Home polls `GET /runs` with the signed-in session token (`NEXT_PUBLIC_CORE_URL`, default `http://localhost:8787`). Then submit a use case.

If kiln-core is unreachable, the board falls back to mock mode: local name sign-in, then mock factory data. The shell labels that data as mock. When a public core URL is configured and `GET /health` succeeds, the live kiln-core path is used instead.

GitHub sign-in env vars live on kiln-core, not in the web app: `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET`. The web app holds no GitHub credential.

The factory slice walkthrough is in [docs/FACTORY.md](../docs/FACTORY.md).

## Current

- GitHub sign-in, with a local operator fallback only for local development
- When kiln-core is unreachable, local name sign-in and labelled mock factory data
- After sign-in, land on Home with a composer
- Left nav: Home, Inbox, Jobs, Spend, Health, Repositories, Project, Thinking
- Inbox shows jobs that need the signed-in person
- Jobs is a board by stage. Opening a job shows timeline, evidence, and history
- A mid-run question holds the job until a person answers
- A running job can take a short steer or an interrupt
- Repositories shows recipe or setup state for a connected repo
- Spend shows cost. Health shows whether kiln-core, the agent, and GitHub are reachable
- Open pull request opens GitHub. Merge stays on GitHub. Kiln never merges.
