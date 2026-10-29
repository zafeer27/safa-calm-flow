# Remix of Safa Triage 

Create a comprehensive, production-ready full-stack single-page dashboard for "Safa" (a climate disaster emergency triage platform built under the Luxe Voice AI banner).

Design System & Aesthetic:

- Theme: "Low-arousal," ultra-calming, empathetic premium UX designed to reduce cognitive load during a crisis.

- Background: Warm cream/off-white (#FDFBF7) with a clean, spacious layout.

- Colors: Soft muted pastel sage green (#E2EFE0) with deep sage text for "Safe/Routed" indicators. Soft pastel peach (#FCEAE6) with muted terracotta text for "Active Trapped Alert" indicators. Dark text should be a soft charcoal instead of harsh pure black.

- Geometry: Generous padding, heavily rounded corners (rounded-3xl), and smooth micro-interactions.

Layout Architecture:

1. Top Navigation Bar: Displays the "Safa" logo in a premium minimalist serif font, an active pulsing status badge labeled "Luxe Voice AI Core: Connected," a live metrics display showing "Simultaneous Calls: 4", and a digital clock.

2. Main Body (Split Two-Column Grid):

   A. Left Column (60% width) - Interactive Spatial Map: 

      - Build a highly interactive, light-themed abstract geographical map grid natively using stylized SVG shapes/layers to represent urban sectors and water boundaries.

      - Place 5 specific interactive coordinate map pins. 

      - Two pins must be soft peach with a gentle, continuous CSS radar pulse ring animation (representing active, live call streaming data). Three pins must be static, solid sage green (representing resolved/evacuated citizens).

      - Clicking any map pin must dynamically filter and focus the right-hand Care Board on that specific citizen's card.

   B. Right Column (40% width) - Active Care Board:

      - A clean, vertically scrollable container titled "Live AI Triage Stream".

      - Each item must render as a highly polished, independent "Care Card" linked directly to the map coordinates.

Mock Database Schema & Interactive State:

The app must manage a frontend React state array acting as a live database. Each record must include:

- ID (string)

- Location Name (e.g., "Sector G-11, Block 4", "Johar Colony, Lane 3", "Clifton Block 5")

- Latency Status (e.g., "Streaming Live" vs "Archived")

- Urgency Level ("Trapped / Urgent Need" or "Routed / Safe")

- Headcount (e.g., "Family of 4", "Elderly Couple")

- AI Live Extracted Summary: A natural language block summarizing the phone call text (e.g., "Rising groundwater on ground level. Power grid offline. No medical injuries. Needs immediate boat evacuation route.")

Core Interactive Action:

- Each Care Card must feature a prominent, elegantly styled interactive button labeled "Dispatch Safe Route SMS".

- Clicking this button must trigger two explicit events:

  1. A beautifully rendered, modern top-right toast notification stating: "Evacuation routing telemetry successfully transmitted via Safa Voice API."

  2. It must immediately flip that specific record's state in the database array from "Trapped / Urgent Need" (Peach) to "Routed / Safe" (Sage Green), changing the matching card colors and the corresponding map pin color on the left live on the screen.

Make this fully interactive, data-driven, and perfectly optimized for a high-stakes executive pitch screen-share.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://safa-calm-flow.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/55ae0a75-c86e-410b-b605-668195cf150c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
