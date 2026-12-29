# Design System

**Chosen style:** Line Map

## Principles

- Paper base (`#f4f1ea`)
- Navy station-board chrome (`#102033`)
- Route red, blue, green, and gold for progress and status
- Outfit as the only typeface
- White panels with 2px navy rules
- Circular stations and thick route bars
- High contrast navy text on paper

## Tokens

```css
--paper: #f4f1ea;
--navy: #102033;
--route-red: #c81d25;
--route-blue: #1a6dcc;
--route-green: #1f8a4c;
--route-gold: #c9a227;
--panel: #ffffff;
```

## Usage

- Headers are solid navy, with a four-color route strip underneath
- A signed-in header shows a circular profile avatar at the top right; clicking it opens a menu with logout
- Panels and cards use the `.panel` class
- Primary actions use navy buttons
- Factory progress reads as a line of stations when the board already shows a run
- Avoid frosted glass, glow, and dark charcoal surfaces

## Reference

See `web/src/app/globals.css` and the sign-in, control room, jobs, health, project setup, Git repos setup, use-case, and factory-run views. Factory progress still reads as a line of stations. After sign-in, the header shows the person's circular avatar; GitHub sign-in uses the GitHub photo, and name sign-in uses initials from the name. The Control room, Jobs, Project, Git repos, Thinking, and Health tabs stay on the signed-in pages. On the control room, the train waiting on the signed-in person comes first: title, one status, the ask, the next action, request, CI, AI reviewer, and Open pull request. Merge stays on GitHub. Below that, one project is a quieter Factory line: each run is a train, and each train has one label. Opening a train shows a paper drawer with timeline, evidence, and history. A running train can take a short steer or an interrupt. A held question can take an answer. Jobs lists the same runs by stage. A single field queues the next use case, with project and repo choice when needed. Acceptance examples stay optional. Git repos shows recipe or setup state for a connected repo. Health shows spend and whether kiln-core, the agent, and GitHub are reachable.

**Do not switch design system without updating this file.**
