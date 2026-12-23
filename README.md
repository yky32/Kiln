# Kiln

<p align="center">
  <img src="https://raw.githubusercontent.com/yky32/Kiln/main/assets/kiln-logo.png?v=2" alt="Kiln" width="280">
</p>

<p align="center">
  <strong>Code, refined until green.</strong>
</p>

<p align="center">
  <a href="https://github.com/yky32/Kiln/stargazers"><img src="https://img.shields.io/github/stars/yky32/Kiln?style=flat-square" alt="Stars"></a>
  <a href="https://github.com/yky32/Kiln/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License"></a>
  <a href="https://github.com/yky32/Kiln"><img src="https://img.shields.io/badge/status-early%20stage-orange?style=flat-square" alt="Status"></a>
</p>

---

Kiln is a purpose-built **visualization and control system** for AI Software Factories.

It combines factory-style delivery loops with **harness engineering** — the practice of constraining, guiding, and safely directing AI agents.

## The Factory Loop

<p align="center">
  <img src="https://raw.githubusercontent.com/yky32/Kiln/main/assets/kiln-loop.gif" alt="Factory Loop Animation" width="800">
</p>

Every piece of work moves through a clear **factory loop**, under a harness that limits what agents can do.

**Nothing ships until the loop is green.** Every step is visible. Agents stay within defined boundaries.

## Roles

<p align="center">
  <img src="https://raw.githubusercontent.com/yky32/Kiln/main/assets/roles-diagram.jpg" alt="Roles" width="800">
</p>

- **Builder** — Writes and revises code (usually an AI agent)
- **QA / Reviewer** — Reviews quality, patterns, and risks. First pass is AI; a human reviews when the item escalates.
- **Human** — Final decision maker. Only humans can merge or approve high-risk actions. During a build, humans decide **decision cards** — structured questions with 2–4 options raised by the builder or reviewer when the spec is ambiguous. Asked questions, not diffs.

## Harness Engineering

A harness keeps agent power useful and safe.

In Kiln, the harness includes:

- **Isolation** — Agents work in sandboxes / worktrees, not directly on main
- **Approval gates** — Dangerous or irreversible actions require human `/approve`
- **Role boundaries** — Builder can write; QA can review; only Human can merge
- **Evidence loops** — CI results and AI reviews must pass before progress
- **Visibility** — Every action, loop count, and blocker is shown on the board
- **Least privilege** — Agents only get the tools and access they need for the current task

The factory moves fast. The harness keeps it from going off the rails.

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
