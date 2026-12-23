# Design System

**Chosen style:** Glassmorphism

## Principles

- Dark charcoal base (`#0a0a0c`)
- Frosted glass cards (`backdrop-filter: blur`, semi-transparent white)
- Soft orange accent and glow (`#f97316`)
- Subtle emerald for green / success states
- Clean sans-serif typography
- High contrast text on dark
- Rounded corners (16px on cards)

## Tokens

```css
--background: #0a0a0c;
--foreground: #f4f4f5;
--glass: rgba(255, 255, 255, 0.06);
--glass-border: rgba(255, 255, 255, 0.12);
--accent: #f97316;
--accent-glow: rgba(249, 115, 22, 0.35);
--green: #22c55e;
```

## Usage

- All panels and cards use the `.glass` class
- Active or primary surfaces may use `.glow`
- Status badges use low-opacity colored backgrounds with matching borders
- Avoid solid light backgrounds or sharp brutalist edges

## Reference

See `web/src/app/globals.css` and `web/src/app/page.tsx` for the current implementation.

**Do not switch design system without updating this file.**
