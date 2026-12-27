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

GitHub sign-in env vars live on kiln-core, not in the web app: `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET`. The web app holds no GitHub credential.

The factory slice walkthrough is in [docs/FACTORY.md](../docs/FACTORY.md).

## Current

- GitHub sign-in, with a local operator fallback only for local development
- After sign-in, land on the live control room
- Every visible run is a train on the Factory line
- Held trains: check failed, review open, or a person must act
- Runs waiting on the signed-in person are highlighted, with a link to the GitHub pull request
- Submit a use case and start the factory
- Human merge stays on GitHub
