# Kiln — env

| Var | Required | Scope |
|-----|----------|-------|
| `GITHUB_TOKEN` | yes | Fine-grained PAT: `pull_request: read`, `checks: read`, `contents: read`. **Read-only.** Kiln never writes to GitHub. |
| `GITHUB_WEBHOOK_SECRET` | yes (webhook) | Shared secret configured on the GitHub webhook. Any string for reconcile-only use. |
| `GITHUB_REPOS` | yes | Comma-separated `owner/repo` list to track. Example: `yky32/Kiln,yky32/clipval-app` |
| `KILN_DB_PATH` | no | SQLite file path. Default `.kiln/kiln.db` |
| `CRON_SECRET` | no | If set, `POST /api/reconcile` requires `Authorization: Bearer <secret>` |

## Running locally

```bash
cd web
GITHUB_TOKEN=$(gh auth token) \
GITHUB_WEBHOOK_SECRET=dev \
GITHUB_REPOS=owner/repo \
npm run start
```

Then cold-start the board:

```bash
curl -X POST localhost:3000/api/reconcile
```

## Webhook (for real-time)

GitHub → repo Settings → Webhooks → add:
- Payload URL: `https://<deploy>/api/webhook/github`
- Content type: `application/json`
- Secret: `GITHUB_WEBHOOK_SECRET`
- Events: Pull requests, Pull request reviews, Check runs

Reconcile is still required — webhooks can drop or arrive out of order. Run it on a 5-minute cron.
