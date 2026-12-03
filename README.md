# Radio TV Streaming

Listen to and watch information in German, British and American English, and Spanish (Spain, Mexico, Cuba).

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-5-443E38)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-5-FF4154?logo=reactquery&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white)

## Features

- Live radio from public broadcasters, with a persistent player
- Live TV, news, podcasts and channel videos with dates, durations and view counts when published
- Feed aggregation through GitHub Actions for sources without CORS
- Unified search across the German media libraries, podcasts, world radio, archive.org and optionally YouTube
- Language-learning podcasts (Easy German, Slow German, Coffee Break, Easy Spanish, All Ears English and more)
- Podcast search through Apple Podcasts, fyyd and gPodder
- Favorites and timestamped bookmarks with notes, resume where you left off
- Interface in Spanish, English and German
- Source catalog filtered by edition, category and CEFR level

## Getting started

```bash
npm install
npm run dev
```

## Scripts

| Command | Purpose |
|---|---|
| `npm test` | Unit and component tests |
| `npm run build` | Type check and production build |
| `npm run aggregate` | Fetch all feeds into `public/data/feeds` |
| `npm run check-sources` | Report unreachable sources |
| `npm run lint` | Static analysis |
| `npm run check-version` | Verify that the git tag matches `package.json` |

## Sources

The catalog lives in `public/data/sources.json`. All streams and feeds belong to their respective publishers.
