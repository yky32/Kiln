# Design System

**Chosen style:** Marshal Factory look

## Principles

- Dark shell (`#0b0b0c`)
- Left nav with Work, Insight, and Configure
- Dark panels, 1px rules, Inter type
- Blue primary actions
- Inbox, Jobs board, job drawer, home composer, Spend, Health, and Repositories

## Tokens

```css
--paper: #0b0b0c;
--navy: #f4f4f5;
--route-red: #f07178;
--route-blue: #3b82f6;
--route-green: #34d399;
--route-gold: #fbbf24;
--panel: #141416;
```

## Usage

- Signed-in pages use a dark left nav: Home, Inbox, Jobs, Spend, Health, Repositories, Project, Thinking
- Inbox holds jobs that need a person, including mid-run questions
- Jobs is a board by stage. Opening a job shows a right drawer with timeline, evidence, history, steer, and interrupt
- Home is a greeting and a composer. A person queues a change, with project and repo choice when needed
- Repositories shows recipe or setup state for a connected repo
- Spend and Health are separate Insight pages
- Where a pull request is ready, Kiln shows Open pull request. Merge stays on GitHub. Kiln never merges.

## Reference

See `web/src/app/globals.css` and the sign-in, Home, Inbox, Jobs, Spend, Health, Repositories, Project, and Thinking views.

**Do not switch design system without updating this file.**
