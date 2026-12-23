# Kiln

<p align="center">
  <img src="https://raw.githubusercontent.com/yky32/Kiln/main/assets/kiln-logo.jpg" alt="Kiln Logo" width="480">
</p>

<p align="center">
  <strong>Code, refined until green.</strong>
</p>

<p align="center">
  <a href="https://github.com/yky32/Kiln/stargazers"><img src="https://img.shields.io/github/stars/yky32/Kiln?style=flat-square" alt="Stars"></a>
  <a href="https://github.com/yky32/Kiln/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License"></a>
  <a href="https://github.com/yky32/Kiln"><img src="https://img.shields.io/badge/status-early%20stage-orange?style=flat-square" alt="Status"></a>
</p>

Kiln is a purpose-built **visualization and control system** for AI Software Factories.

It combines factory-style delivery loops with **harness engineering** — the practice of constraining, guiding, and safely directing AI agents.

Kiln is designed around agent roles, review loops, isolation, and human final approval.

## What is Kiln?

Kiln treats software delivery like a controlled refining process.

Instead of generic tickets and statuses, every piece of work moves through a clear **factory loop**, under a harness that limits what agents can do:

```
Building → CI Checks → AI Review → Agent Fixes → (repeat) → Green → Human Merge
```

**Nothing ships until the loop is green.** Every step is visible. Agents stay within defined boundaries.

## Harness Engineering

A harness is the system that keeps agent power useful and safe.

In Kiln, the harness includes:

- **Isolation** — Agents work in sandboxes / worktrees, not directly on main
- **Approval gates** — Dangerous or irreversible actions require human `/approve`
- **Role boundaries** — Builder can write; QA can review; only Human can merge
- **Evidence loops** — CI results and AI reviews must pass before progress
- **Visibility** — Every action, loop count, and blocker is shown on the board
- **Least privilege** — Agents only get the tools and access they need for the current task

The factory moves fast. The harness keeps it from going off the rails.

## Core Concepts

### Roles
- **Builder** — Writes and revises code (usually an AI agent)
- **QA / Reviewer** — Reviews quality, patterns, and risks (AI or human-assisted)
- **Human** — Final decision maker. Only humans can merge or approve high-risk actions.

### The PR Review Loop
Every pull request stays in a loop until it passes all checks:
1. Agent pushes a revision (inside the harness)
2. CI runs (tests, build, lint, security)
3. AI code review runs
4. Issues are sent back to the agent for fixes
5. Loop repeats until green
6. Human reviews and merges

### Visibility
Kiln shows:
- Current stage of every task
- How many loops a PR has gone through
- CI status and AI review results
- Who (or which agent) is responsible for the next action
- Which harness constraints are active

## Why Kiln?

Traditional tools were built for human teams writing tickets.  
Kiln is built for mixed human + agent teams that ship through repeated, evidence-based loops — under a harness.

It keeps the factory fast while keeping humans in control of what actually gets merged.

## Status

Early stage.  
Currently focused on the PR Review Loop and basic harness visibility.

## Contributing

This project is in early development. Issues and discussions are welcome.

---

<p align="center">
  <em>Kiln — refined until green.</em>
</p>
