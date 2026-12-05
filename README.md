# Radio TV Streaming

Listen to and watch information in German, British and American English, Spanish (Spain, Mexico, Cuba) and Portuguese (Portugal, Brazil).

<p align="center">
  <a href="https://patchamama.github.io/radio-tv-streaming/#radio">
    <img src="docs/listen.gif" width="320" alt="A live radio station playing, with headlines moving under the player">
  </a>
</p>

<p align="center">
  <a href="https://patchamama.github.io/radio-tv-streaming/#radio"><img src="https://img.shields.io/badge/%E2%96%B6_Listen_live-now-7e22ce?style=for-the-badge" alt="Listen live now"></a>
  <a href="https://patchamama.github.io/radio-tv-streaming/#tv"><img src="https://img.shields.io/badge/Watch_TV-live-4338ca?style=for-the-badge" alt="Watch live TV"></a>
  <a href="https://github.com/patchamama/radio-tv-streaming/releases/latest"><img src="https://img.shields.io/badge/Download-apps-0f766e?style=for-the-badge" alt="Download the apps"></a>
</p>

## Download

Open [the web app](https://patchamama.github.io/radio-tv-streaming/), or take a package from the [latest release](https://github.com/patchamama/radio-tv-streaming/releases/latest):

| System | Package |
|---|---|
| macOS | `.dmg` for Apple silicon or Intel (not notarized: allow it in Privacy & Security) |
| Windows | setup or portable `.exe` (not signed: SmartScreen asks first) |
| Linux | `.AppImage` or `.deb` |
| Android | `.apk` (debug signed; remove the former version before installing a new one) |
| iPhone and iPad | [home screen profile](https://patchamama.github.io/radio-tv-streaming/radio-tv-streaming.mobileconfig), opened in Safari, then Settings > Profile Downloaded |

The Android and iPhone packages open the published web app. The desktop apps bundle it and take the latest feeds when online.

![License: MIT](https://img.shields.io/badge/License-MIT-green)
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
- Offline listening: a download icon on the cards that can be kept, a menu page with everything saved, and a warning while there is no internet
- What is played is kept automatically (the last 10, up to 300 MB each); pinned copies stay until removed
- Every podcast episode opens its channel with up to 500 episodes
- Programmable gestures in the settings: swipe left, swipe right and double tap or double click can change section, play the next or previous channel, episode or story, pause, jump or pick at random (by default swipes change section and a double tap plays the next entry of the channel being heard)
- Cards can be shared with the apps of the phone (or copied): the link opens the published app on that content, and offers to add its source when the app does not have it
- On tablets and desktops the player can be moved from itself; the button of the playing card pauses and resumes it, with turning rings while it sounds
- When the player sits above or below the page, videos take its full height on the left, with texts and controls on the right
- Optionally (Settings) the player is shown inside the playing card instead of apart
- Several alarms, each repeating or ringing once, with a station or a song of the device; time left shown in Settings and a clock on its icon
- My music: files or a folder of the device are copied into the app and played from the end of the radio page
- The menu marks, with a line and a play sign, the section whose content is in the player
- Locked screen and headset buttons move to the next or previous episode of the channel, or station while listening live
- Radio alarm in the settings: opens a station every day at the chosen time while the app stays open
- Transcription in the browser with a selectable Whisper model, on the GPU through WebGPU when available; audio never leaves the device
  - Simultaneous: captures the sound the player is producing, live or on demand
  - Going back live: touch the time of a line; television jumps back inside the window of the channel, radio replays the sound kept since transcription started (last ten minutes)
  - Following the last line can be switched off; the text ends where the player ends
  - The model is downloaded once and kept; it stays ready in memory for a while after use
  - Phones use the graphics processor with lighter weights, and fall back to the processor if that closed the page
- Saving with transcript, from any card whose audio has an address of its own (radio, television, episodes, files)
  - A running timer shows how long is being recorded
  - With nothing sounding, night mode starts by itself after 30 seconds untouched or once the screen is locked
  - Broadcasts are saved for up to one hour by default (15 minutes to 4 hours, chosen in the settings, next to the transcription model)
  - A recording can be played after three minutes while saving goes on
  - Pausing, going back or closing a broadcast being transcribed goes on saving it in the background
  - Saved recordings have their own colour, play with the text in step, and are listed with the offline copies
- Beside a wide player, a narrow page lays out its menu as on a phone
- While transcribing, the sound is delayed so the text arrives in time, and the delay grows by itself until it keeps up; recordings wait for their text instead. The delay is shown on screen and can be lengthened by hand
- Transcripts and subtitles can be enlarged, and the settings around a transcript folded away
- One loaded transcription model serves every station, also while another one is saved in the background
- Night mode starts by itself for a waiting alarm only while the phone is plugged in (can be switched off)
- Favourites that can be heard or watched (YouTube, ARTE, RTVE, ARD, Spotify, audiobooks) play in the player
- Every video, also YouTube, media libraries and Spotify embeds, plays in the player, so browsing goes on while it runs
- Lists load more by themselves when their end comes near
- Night mode: silence played until the alarm hour, so it can sound with the phone locked
- An interrupted night mode is retried at once, warns with a notification that leads back to the app, and ignores pause buttons of headsets and of the locked screen
- Scheduled recordings: a station or channel saved with its transcript at a time of the day, once or daily, for 15 minutes to 4 hours; night mode keeps the app awake until it is saved and written
- Headlines in motion show their full title: as a note above the mouse, or in a small window on a phone
- Das Erste and ZDF with their media libraries
  - Complete file: downloads the audio and transcribes it with a progress bar while playback continues
- Audiobooks from LibriVox by language and genre, plus links to other audiobook sites and graded readers
- News and episode cards with source, picture, summary, date and a play button where audio or video exists
- Wide screens use the full width, with the player docked as a side panel
- QR code in Settings to open the site on a phone
- Six color palettes with light, dark and system modes
- The last played item and its position are restored when you come back
- Menus, categories and sections as icons, text or both; flag buttons for the language; search and settings at the top right
- Speed, download, bookmarks and transcription live in a player panel that stays folded until opened
- Cards with a minimal play button for audio and video, and a text button that opens the article in the browser
- Language selector with flags in a drop-down menu
- Content Security Policy and validation of imported or synchronized data
- Creates your private data repository on GitHub from Settings and optionally copies the default sources into it, so you can edit or remove them
- Installable on phones as a progressive web app, with lock screen and headset controls
- Channel logos on every card and a view that shows every source at once
- Favorite button in the top right corner of every card, including articles, videos and sources
- Filters folded behind a filter icon; search and settings close with the same icon that opens them
- Several GitHub repositories, each with its own address and token: synchronize your data or only read the sources they publish
- Spotify Premium podcasts: pick an episode from the search results or from a show and play it inside the app
- Export and import sources and settings
- Player on the right, left, top or bottom on tablets and desktops
- On air titles for stations that publish them to browsers (ARD channels through the ARD programme guide, WDR 5, ORF Ö1), with a live indicator
- Long titles slide when they do not fit, pause on hover and stay still with reduced motion
- Latest entry of each news, podcast and video source, showing only the time when it is from today
- Random channel button that chooses within the source language and the filters in force
- Source language selector in the header; interface language in Settings
- On phones, sections show icons only by default; the header menu can be unfolded (default) or folded into one line that slides sideways; filter chips always slide, with arrows pointing to hidden options
- Opening the settings checks the published version
- Source repositories can be added by scanning a QR code (camera or picture), and shared the same way, with the token only if asked
- Repositories can publish video lists; every media library shows how many entries it found
- Media libraries of the television channels (phoenix, tagesschau24, ARTE, RTVE, DW documentaries) as cards with cover and description
- The interface opens in the language of the system until another one is chosen
- Videos whose description has times show an index; choosing an entry plays from there
- phoenix, tagesschau24, ARTE and RTVE programmes play inside the app, and still open in a new tab
- A playing video can fill the window, return to its size, float in a corner or be closed
- On wide screens the line between the player and the cards can be moved, and the player maximized, restored or minimized
- "Update sources" in settings downloads the catalog, the headlines and the connected repositories again
- History of what was watched and listened to, by day and hour; choosing a line continues where it was left
- YouTube videos carry the YouTube sign; their chosen subtitles are kept when the video changes size
- YouTube videos have a playback bar with the time, and a subtitle selector when the video has subtitles
- Levels, categories and channel icons appear only when something is behind them
- Installers for macOS, Windows, Linux, Android and iPhone with every release
- The latest headlines in the language of what is playing move on two lines under the player (switch and speed in settings)
- An "Update!" button appears beside the version when a newer one is published
- The card of what is playing is highlighted and labelled
- Importing skips sources, favorites and bookmarks that are already there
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

## Roadmap

| Phase | Version | Status |
|---|---|---|
| App shell, three interface languages, live radio | 0.1.0 | Done |
| Feed aggregator, news, podcasts, TV, channel videos | 0.2.0 | Done |
| Unified search (media libraries, podcasts, radio, archive) | 0.3.0 | Done |
| Language-learning podcasts and more directories | 0.4.0 | Done |
| Favorites and timestamped bookmarks with notes | 0.5.0 | Done |
| Settings, encrypted accounts, GitHub sync, Spotify, Podcast Index, local cache | 0.6.0 | Done |
| Offline mode, mobile layout, downloads, build and start scripts | 0.7.0 | Done |
| Local transcription with selectable Whisper models | 0.8.0 | Done |
| Live and complete-file transcription, audiobooks | 0.9.0 | Done |
| Cards with play buttons, desktop layout, QR code | 0.10.0 | Done |
| Color themes and resume of the last played item | 0.11.0 | Done |
| Icon and text menus, flags, compact mobile player | 0.12.0 | Done |
| Foldable player options | 0.13.0 | Done |
| Article buttons, language menu, accessibility and security hardening | 1.0.0 | Done |
| Data repository creation and personal copy of the default sources | 1.1.0 | Done |
| Lock screen and headset controls, single set of player buttons | 1.1.1 | Done |
| MIT license, installable app, channel logos, show-all view, transcription fallback | 1.2.0 | Done |
| Favorites on every card, folded filters, language inside settings | 1.3.0 | Done |
| Several repositories, Spotify Premium playback, backup, player position | 1.4.0 | Done |
| On air titles, moving titles, latest entry time | 1.5.0 | Done |
| Random channel, source language selector, one-line sections, icons on phones | 1.6.0 | Done |
| Whole menu, source language, search and settings on one sliding line | 1.7.0 | Done |
| Playing card highlighted, import that never duplicates, button to unfold the menu over two lines or fold it into one, unfolded by default; add-to-phone button with steps for Android and iPhone, and reopening in Safari from other iPhone browsers | 1.8.0 | Done |
| "Update!" button beside the version when a newer one is published | 1.9.0 | Done |
| Moving headlines under the player; a GitHub release for every version | 1.10.0 | Done |
| Version 2: installers for five systems, grape colors by default, empty choices hidden | 2.0.0 | Done |
| Media libraries of the television channels | 2.1.0 | Done |
| Add and share source repositories by QR code, video lists, entry counts | 2.2.0 | Done |
| Video index from the description, with jumps to each time | 2.3.0 | Done |
| Playback bar with time and subtitles for YouTube videos | 2.3.0 | Done |
| ARTE and RTVE playback in the app, history, video sizes, resizable player | 2.4.0 | Done |
| YouTube sign; subtitles kept in large and full screen video | 2.5.0 | Done |
| Saved positions in the history, continued when chosen | 2.5.0 | Done |
| Update sources button | 2.6.0 | Done |
| Transcription works in Safari; stale repository lists removed | 2.6.1 | Done |
| Offline listening: saved audio, save icon on cards, connection warning | 2.7.0 | Done |
| Spinner while saving for offline | 2.7.1 | Done |
| Automatic and pinned offline copies; full channel view for podcasts | 2.8.0 | Done |
| Swipe between menu sections on touch screens | 2.9.0 | Done |
| Radio alarm; 3sat (audio) and ZIB 2 added | 2.10.0 | Done |
| 3sat added to TV with picture | 2.10.1 | Done |
| Programmable gestures: swipes and double tap | 2.11.0 | Done |
| Radio Enciclopedia; classic jazz, Latin jazz and Brazilian music channels | 2.12.0 | Done |
| Double tap shows the next entry of the channel by default; salsa, forró and zouk stations | 2.13.0 | Done |
| Double tap plays the next entry of the active channel by default | 2.14.0 | Done |
| Next and previous buttons on the locked screen | 2.15.0 | Done |
| Menu entry marked where something is playing | 2.16.0 | Done |
| Share cards through the share sheet with a link that opens the content | 2.17.0 | Done |
| Play or pause on the minimized player and floating video | 2.18.0 | Done |
| Add to personal sources what a shared link brings and the app does not have | 2.19.0 | Done |
| Player position from the player; spinning play and pause on the playing card | 2.20.0 | Done |
| Optional player inside the playing card | 2.21.0 | Done |
| Large video viewer on tablets and desktops | 2.22.0 | Done |
| Large viewer only above or below; last cards reachable under the player | 2.23.0 | Done |
| Several alarms, music of the device, time left and alarm mark | 2.24.0 | Done |
| My music folded while empty, after the stations | 2.24.1 | Done |
| Transcript word by word, following the current line; fewer scroll bars in the player | 2.25.0 | Done |
| Official page when a channel fails; German DW channel offered through its videos | 2.26.0 | Done |
| Going back in live transcripts, on television and radio | 2.27.0 | Done |
| Option to follow the last line; even cards; fresh start and no empty sections on language change | 2.28.0 | Done |
| Saving audio with its transcript; automatic paging; headline notes; Das Erste and ZDF; the speech model kept ready | 2.29.0 | Done |
| Night mode, so the alarm can sound with the phone locked | 2.30.0 | Done |
| Running timer while something is being saved with its transcript | 2.31.0 | Done |
| Settings for the longest recording and the transcription model | 2.32.0 | Done |
| Recordings with transcript scheduled at a time of the day | 2.33.0 | Done |
| Night mode resumes after an interruption and warns with a notification | 2.34.0 | Done |
| Night mode starts by itself while recording in silence | 2.35.0 | Done |
| The menu follows the room it has, also beside a wide player | 2.36.0 | Done |
| Delayed sound so the transcript keeps up; night mode for alarms only when plugged in; play for saved ARTE and RTVE programmes | 2.37.0 | Done |
| Saved videos and sound, and every YouTube video, play in the player instead of inside their card | 2.38.0 | Done |
| Media library programmes, history, shared links and Spotify embeds play in the player too | 2.39.0 | Done |
| Synced sound also where the player cannot be copied, manual extra delay, delay on screen, text zoom, foldable transcript settings, play button, shared model | 2.40.0 | Done |
| One-way model download progress bar, restyled player and transcript controls, headlines in alternating colors and lettering, light/dark button in the menu | 2.41.0 | Done |
| Live television with transcript: the picture waits while the sound already loaded ahead of it is written down | 2.42.0 | Done |
| Tests no longer leave a background save running, which could fail the scheduled build | 2.42.1 | Done |
| Model test on the device, automatic change to a smaller model, low battery ends night mode, player buttons always visible, model choice in the player, sound 2 s after its text by default | 2.43.0 | Done |
| Player keeps its height while transcribing, subtitles on one line, repeated punctuation and words in transcripts become three dots | 2.44.0 | Done |
| Drawing during waits (can be switched off), transcription follows when changing station, coloured text reserve | 2.45.0 | Done |
| Word by word timing from the model, highlighted and saved with recordings; the sound margin is automatic | 2.46.0 | Done |
| Automatic model test with progress, text comparison and choice; the screen stays on while transcribing (and while playing, if chosen) | 2.47.0 | Done |
| What is new after an update, change history in Settings, update icon with the latest version, transcribe button beside play | 2.48.0 | Done |
| Portuguese editions with radio, news and podcasts, martial arts and music history podcasts, transcript in the language of the station | 2.49.0 | Done |
| Translation of the transcript on the device, under each line, with a lighter transcription model | 2.50.0 | Done |
| Download of saved audio, .srt subtitles, highlighted words for VLC and .mp4 with the channel cover | 2.51.0 | Done |

## Pending

- [ ] Play a Spotify episode with a real Premium account (the player is only tested against a simulated Spotify)
- [ ] On air titles for more radios: most streams reject the browser request for their metadata
- [ ] FM tuning with an external USB receiver (RTL-SDR) through WebUSB; the phone's own FM chip is not reachable from the web
- [ ] Sign and notarize the desktop packages; a stable signing key for Android
- [ ] Verify the Android address bar disappears (needs assetlinks.json at the domain root)
- [ ] Check on a real iPhone that "Open in Safari" works: it relies on an address scheme Apple does not document
- [ ] Test installation, offline use and transcription on real iPhone, iPad and Safari on macOS
- [ ] Run `build.bat` on Windows and `build.sh` on Linux
- [ ] Verify GitHub synchronization and Spotify, Podcast Index and YouTube search with real accounts

## Ideas for the future

- [ ] Import and export of subscriptions as OPML
- [ ] Play queue, continue listening and sleep timer
- [ ] Read news aloud with the device voices
- [ ] Lock screen and headset controls (Media Session)
- [ ] Translation of transcripts and click-to-look-up vocabulary
- [ ] Export of bookmarks and notes to Anki or Markdown
- [ ] Program guide for radio and TV
- [ ] Notifications for new episodes of favorite shows
- [ ] More editions and languages (Austria and Switzerland, Argentina, Colombia, French)
- [ ] Scheduled health check that hides broken streams
- [ ] Transcription of HLS streams without using the microphone

## Known limitations

- Battery level and charging are only told by some browsers (Chromium, Android); iPhone does not, so night mode cannot react there. A web app cannot wake or open itself.
- Holding live television for its text works where the player uses hls.js (Chromium, Firefox, Android). Safari and iPhone play television natively, and there the text still arrives after the picture.
- The delay works where the sound of the player can be copied: not for television pictures, nor for addresses that refuse it. Detecting the charger needs the Battery Status API, which Safari and Firefox lack.
- Alarms and scheduled recordings need the app open. Night mode keeps it awake behind a locked screen by playing silence, which is not guaranteed: a call, another audio app or the system may stop it, and it uses battery.
- Saving with transcript goes on only while the app is open. A web app cannot keep recording once the system suspends it, which phones do when it is hidden and silent; a service worker cannot do this work either.
- Web players (YouTube, Spotify, embedded pages), stations that forbid copying and locked channels cannot be saved.
- Single files of containers such as MP4 or M4A can be saved up to 60 MB.

- Capturing the player or reading a file needs a source that allows CORS; otherwise use the microphone input.
- Safari and iOS capture player audio differently from Chrome and still need testing on real devices.
- The model is downloaded from Hugging Face on first use and cached for offline use afterwards.
- Play counts appear only where the source publishes them (YouTube, archive.org, radio-browser).
- Feeds you add yourself work only if their server allows CORS.
- Live streams need a connection; offline mode covers saved data and downloaded episodes.
- Some TV streams are restricted by region.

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
| GitHub | User or repository, and a token | Fine-grained token with Contents read and write is enough to synchronize; a classic token with the `repo` scope can also create the private data repository |
| Spotify | Client ID of your own app | Sign-in happens on Spotify (PKCE); the app never asks for your password. Development mode requires Premium |
| Podcast Index | API key and secret | Free at podcastindex.org |
| YouTube | Data API key | Enables global video search with view counts |

Audible and iVoox offer no public API that a web page can use, so the app links to their own search instead.

## Sources

The catalog lives in `public/data/sources.json`. All streams and feeds belong to their respective publishers.

## Source repositories

A repository used only for reading publishes a `sources.json` file at its root: a list of objects with `id`, `name`, `kind`, `edition`, `category`, `url`, `homepage` and optionally `logo` and `levels`. The "Export sources" button in Settings produces a file in that format.

## Spotify

Playback needs a Premium account, your own Client ID from the Spotify developer dashboard with this page as redirect address, and a new sign-in if the account was connected before version 1.4.0. Spotify audio is protected, so it cannot be downloaded or transcribed.

## License

Released under the [MIT License](LICENSE). Third-party channels, feeds, logos and audio belong to their respective owners.
