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
- A signed-in header shows a circular profile avatar at the top right; clicking it opens a menu with logout, set below the route strip
- Panels and cards use the `.panel` class
- Primary actions use navy buttons
- Factory progress reads as a line of stations when the board already shows a run
- Avoid frosted glass, glow, and dark charcoal surfaces

## Reference

See `web/src/app/globals.css` and the sign-in, control room, project setup, Git repos setup, use-case, and factory-run views. Factory progress still reads as a line of stations. The Control room, Project, and Git repos tabs each have a Line Map icon beside the label. After sign-in, the header shows the person's circular avatar; GitHub sign-in uses the GitHub photo, and name sign-in uses initials from the name. On the control room, one project is a line: each run is a train on that line, the lane shows that train’s station, motion, and hold reason from the run, and the selected train hangs from its station with the request, the evidence, and the pull request. A pull request graph uses the same circular stations and thick route bar for commits, checks, and review.

**Do not switch design system without updating this file.**
