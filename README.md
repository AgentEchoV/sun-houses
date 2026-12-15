# Sun houses

A concept website for an invented architects' studio, Vane & Sorrel. Drag the sun through a day in May and watch the light in the house change.

**Live: https://agentechov.github.io/sun-houses/**

![The home page at four hours of the day](images/2-same-page-four-hours.png)

## What it does

- **The sun is calculated, not animated.** Its position comes from the hour, the date and a latitude of 52° north (`src/sun.ts`).
- **Shadows follow from geometry.** Each house is a set of simple volumes. Their shadows are projected on the ground, the walls and the roofs, then clipped to each face (`src/geometry.ts`).
- **The text reads the drawing.** A room is listed as sunny only when a line from its window to the sun is not blocked by another volume.
- **The whole page shares one hour.** The four houses further down use the hour picked at the top.
- **The plot form draws while you type** and explains wrong input in plain words.

It works with a keyboard, on phones from 320 px wide, and starts still for people who turn off animation.

![Phones](images/3-phones.png)

## Run it

```
npm install
npm run dev
```

`npm run build` writes the site to `dist/`. Add `?hour=19.5` to the address to open the page at a fixed hour.

Built with React, TypeScript, SVG, CSS and Vite, with Claude Code as a coding assistant. The font is Albert Sans from Google Fonts. The studio and the houses are invented; there was no client.
