# Kiln Web

Frontend dashboard for Kiln.

## Style

Line Map — paper background, navy station-board chrome, white panels with 2px navy rules, circular stations, and thick route bars. Type is Outfit.

## Run

The board is a client of `kiln-core`. Start core first, then:

```bash
cd web
npm install
npm run dev -- -p 3470
```

Open http://localhost:3470. Core allows this origin by default (`CORS_ORIGIN`). Sign in with a local operator name, then submit a use case. The board polls `GET /boards` (`NEXT_PUBLIC_CORE_URL`, default `http://localhost:8787`).

The factory slice walkthrough is in [docs/FACTORY.md](../docs/FACTORY.md).

## Current

- Local operator sign-in
- Submit a use case and start the factory
- Factory runs on the board before a pull request exists
- Live work items from kiln-core: status, loop count, events, metrics
- Links to the GitHub pull request
- Human merge stays on GitHub
