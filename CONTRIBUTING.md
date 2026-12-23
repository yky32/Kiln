# Contributing

## Branch Naming

```
feature/<short-description>
fix/<short-description>
docs/<short-description>
```

## Commit Messages

Use clear, full words. Avoid abbreviations like feat/fix.

Examples:
- `Add factory loop state visualization`
- `Fix role boundary check on merge button`
- `Document harness approval gates`

## Pull Requests

- One logical change per PR
- Keep diffs focused
- Describe what the loop stage is and what evidence you added
- Do not merge your own PR if you are acting as Builder

## Review Expectations

- Reviewers check for role boundary violations
- CI must be green before review approval
- Human merge only after the loop is green

## Local Setup (when code exists)

```bash
pnpm install
pnpm dev
```
