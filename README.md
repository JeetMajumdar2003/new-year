# New Year

Single-page countdown to the next **local** midnight on January 1. On New Year’s Day it switches to a quiet “Happy [year]” state, with a one-line intention stored in your browser (`localStorage`). Confetti and background motion respect **prefers-reduced-motion**.

## Scripts

```bash
npm install
npm run dev
```

- `**npm run dev**` — Vite dev server with hot reload  
- `**npm run build**` — TypeScript check + production build to `dist/`  
- `**npm run preview**` — Serve the production build locally

## Stack

Vite 6, TypeScript, vanilla DOM. Countdown logic lives in `[src/countdown.ts](src/countdown.ts)`; UI and effects in `[src/main.ts](src/main.ts)` and `[src/style.css](src/style.css)`.