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
- Podcast search through Apple Podcasts, fyyd, gPodder and, with your credentials, Podcast Index, Spotify and YouTube
- Several accounts per platform, each searched separately
- Local IndexedDB cache of fetched contents, searchable offline
- Credentials encrypted with a master password (PBKDF2 and AES-GCM)
- Optional synchronization of favorites, bookmarks and custom sources to a GitHub repository
- Favorites and timestamped bookmarks with notes, resume where you left off
- Responsive layout for phones, installable as an app, works offline (shell, catalog, last feeds and downloaded episodes)
- Interface in Spanish, English and German
- Source catalog filtered by edition, category and CEFR level

## Getting started

| System | Build and open | Open the latest build |
|---|---|---|
| macOS, Linux | `./build.sh` | `./start.sh` |
| Windows | `build.bat` | `start.bat` |

The scripts install Node.js when it is missing (Homebrew, apt, dnf, pacman or winget; some ask for administrator rights).

For development:

```bash
npm install
npm run dev
```

## Deployment

Every push to `main` runs the tests and publishes the site to GitHub Pages: https://patchamama.github.io/radio-tv-streaming/

## Scripts

| Command | Purpose |
|---|---|
| `npm test` | Unit and component tests |
| `npm run build` | Type check and production build |
| `npm run aggregate` | Fetch all feeds into `public/data/feeds` |
| `npm run check-sources` | Report unreachable sources |
| `npm run lint` | Static analysis |
| `npm run check-version` | Verify that the git tag matches `package.json` |

## Settings

| Platform | What you provide | Notes |
|---|---|---|
| GitHub | Repository and fine-grained token | Contents read and write on one data repository; private recommended |
| Spotify | Client ID of your own app | Sign-in happens on Spotify (PKCE); the app never asks for your password. Development mode requires Premium |
| Podcast Index | API key and secret | Free at podcastindex.org |
| YouTube | Data API key | Enables global video search with view counts |

Audible and iVoox offer no public API that a web page can use, so the app links to their own search instead.

## Sources

The catalog lives in `public/data/sources.json`. All streams and feeds belong to their respective publishers.
