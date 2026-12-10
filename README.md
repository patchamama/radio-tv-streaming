# Radio TV Streaming

Listen to and watch information in German, British and American English, Spanish (Spain, Mexico, Cuba) and Portuguese (Portugal, Brazil).

## What it is for

Radio TV Streaming gathers radio stations, podcasts, videos and public media libraries (Mediatheken) of many countries so that you can learn languages with real material. Listen or watch, read the transcript that is written as it plays, and keep the words you meet in a vocabulary register with their sentence and the original sound of the channel, the stream or the YouTube video. The register can be exported, practised and tested, and it can live in a GitHub repository of yours so that every device has it.

<p align="center">
  <a href="https://patchamama.github.io/radio-tv-streaming/#radio">
    <img src="docs/demo.gif" width="640" alt="Tour of the app on a phone and then on a desktop: live radio and all headlines, transcription, vocabulary cards, word statistics, news, television and settings, each part announced by a title card">
  </a>
</p>

<p align="center">
  <a href="docs/demo.mp4">Watch the tour with narration (video, 1 min 40 s)</a>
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

## Transcription on the device

The main feature of the app: whatever is playing can be read at the same time, and translated, without the audio ever leaving the device.

- Words appear with their own times and the word being said is highlighted, live and in saved recordings
- The sound is delayed so the text is ready before it is heard; a coloured reserve shows how far ahead the text is (green: room to spare, yellow: running low, red: the text may arrive late)
- The language spoken is taken from the station (German, English, Spanish or Portuguese) and can be changed by hand
- Translation into another of those languages under each line, in smaller italics
- The transcript goes on when the station is changed
- Going to a moment of the transcript jumps there and stops following the last line
- Saving with transcript: sound and text kept together, also on schedule
- Saved recordings can be downloaded as audio, `.srt` subtitles, highlighted words for VLC, or `.mp4` with the channel cover
- A model test measures speed and text quality on the device and picks a model; a smaller one takes over when the chosen one cannot keep up

### Models

Everything runs in web workers with [Transformers.js](https://github.com/huggingface/transformers.js), on the GPU through WebGPU when there is one and on the processor (WebAssembly) otherwise. Models are downloaded from Hugging Face once and kept in the browser. Speaker changes are found with [pyannote segmentation 3.0](https://huggingface.co/onnx-community/pyannote-segmentation-3.0) and told apart with [WeSpeaker](https://huggingface.co/onnx-community/wespeaker-voxceleb-resnet34-LM).

| Purpose | Model | Download (processor / GPU) |
|---|---|---|
| Transcription, lightest | `onnx-community/whisper-tiny_timestamped` | about 40 / 118 MB |
| Transcription, middle | `onnx-community/whisper-base_timestamped` | about 76 / 205 MB |
| Transcription, most accurate | `onnx-community/whisper-small_timestamped` | about 248 / 585 MB |
| Translation between German, English and Spanish | `Xenova/opus-mt-{from}-{to}` | about 110 MB per pair |
| Translation from and into Portuguese | `Xenova/opus-mt-ROMANCE-en`, `Xenova/opus-mt-en-ROMANCE` | about 110 MB each, through English |

Measured once on a desktop with a GPU and German news: tiny ran 9.5 times faster than the sound (78 % of the words as the largest model wrote them), base 7.4 times (90 %), small 4.2 times (reference). Phones are much slower: run the test in the settings.

### Algorithms

| Step | How it works |
|---|---|
| Reading the sound | The player's own output is captured; where the browser cannot (Safari, files), the address is read over a second connection |
| Cutting | MP3 and AAC are split at frame boundaries without re-encoding: 10 s pieces live, about 29 s for whole files and recordings; each is decoded to mono 16 kHz |
| Silence | Pieces without any signal are skipped, so the model is not asked to invent text |
| Word times | Whisper is asked for word timestamps; words are gathered into lines at sentence ends, pauses longer than 1.5 s or 14 words |
| Stuck model | Runs of repeated words, letters or punctuation are replaced by three dots |
| Sound delay | A delay line (Web Audio) starts the sound late; when a line arrives after its sound, the delay grows by the shortfall plus a margin, up to 60 s |
| Holding instead of delaying | Recordings and hls.js television pause until the text is far enough ahead |
| Keeping up | Slow pieces and a reserve that keeps running out switch to the next smaller model; a slow broadcast alone does not |
| Choosing a model | Each model writes the same 20 s sample; quality is one minus the word error rate against the largest model, and the best text at twice real time or faster wins |
| Memory on phones | Lighter weights, one model on the GPU at a time, and a fallback to the processor if trying the GPU closed the page |
| Translation | Each finished line goes through a Marian (opus-mt) model on the processor, leaving the GPU to Whisper, which meanwhile uses the next smaller size |

### Ideas for transcription

- [ ] Voice activity detection (for example Silero VAD) to cut at pauses instead of fixed lengths, so no word is split
- [ ] Overlapping windows with agreement between two passes, to show text earlier and correct it
- [ ] Larger distilled models (such as Whisper large v3 turbo) on desktops with enough GPU memory
- [ ] Spaced repetition for the saved vocabulary
- [ ] Searching all saved transcripts, and jumping to the sound from a result
- [ ] Short summaries and headlines of a saved programme, made on the device
- [ ] Reading the translation aloud with the device voices
- [ ] Subtitles embedded in the downloaded video

## Keeping the alarm and recordings alive

A web app is suspended by the system when it is neither seen nor heard. What the app does today:

- Night mode plays almost silent sound until the alarm hour, so it can sound behind a locked screen
- It starts by itself while something is saved, and for waiting alarms while the phone is plugged in; a low battery ends it
- The screen is kept on while transcribing or saving where the browser offers a wake lock (on by default on iPhone and iPad)
- An interrupted night mode is retried and warns with a notification

Ideas, none of them built yet:

- [ ] A native wrapper (Capacitor) with the system alarm and background audio permissions: the only dependable way on iPhone and iPad
- [ ] An Android app of its own using AlarmManager and a foreground service, in place of the web wrapper
- [ ] Web Push from a small server or a scheduled workflow at the alarm hour: it notifies, but cannot start sound by itself
- [ ] A calendar file (`.ics`) for each alarm, so the system calendar reminds with a link that opens the station
- [ ] Opening the app at a set time through iOS Shortcuts automations
- [ ] An installable desktop alarm that wakes the computer from sleep

## Features

- Playback goes on after the app updates itself; where the browser blocks sound without a touch, one button takes it up again
- Night mode shown in the banner beside the version while it is on
- Speaker change detection on the device (pyannote segmentation 3.0 and WeSpeaker, about 8 MB): the transcript reads as a dialogue, each change of voice opening a paragraph with its own time; voices are upright, italic, bold and then coloured; on by default, can be switched off
- Words added by hand from an empty card at the end of the vocabulary: looked up in the saved transcripts, saved with their sentence, sound and translation
- Vocabulary download as one ZIP: JSON naming the files, CSV, the sound of each word and an .srt subtitle with the spoken word highlighted
- Hearing a vocabulary card pauses the player until it ends, offers a stop button, and only one card sounds at a time
- All headlines window from the moving ticker: search, summary on unfold, keyboard navigation, link to the article
- Vocabulary review and learn modes, sound with highlighted words on every card, one-card refresh and improve-all with a language model
- Transcripts write a repeated line once and translate sentence by sentence
- Vocabulary updated from a GitHub repository of yours, words and sound: every device writes only its own file (`vocabulary/<device>.json`) and reads those of the others, so devices never overwrite each other; the token is asked for on the spot and the name of the data repository is set in Settings; a public repository is only written after a second confirmation
- Radio stations show the title of what is playing when they publish it inside their stream (Icecast and Shoutcast text) or in the playlist of their server; the browser can only ask for it where the station allows it, so some stations, such as Deutschlandfunk, publish only a programme title or nothing readable
- The vocabulary has three views: cards, a table with every meaning, and a practice that asks for the meaning among five options, from the word in its sentence or from its sound (a beep marks where the word begins and ends while the sentence goes on); words can be marked as known so they are no longer asked, selected in groups to delete them or add them to categories, and carry an English translation when neither language of the pair is English; the AI model (OpenAI, Anthropic, Ollama or a compatible server) is set in a foldable panel that lists the models and tests that it answers
- The vocabulary table shows the sentence with the word and its meaning highlighted and a button to hear it; a sound icon after each word (table and cards) plays the word alone, cut out of the original audio; favourites can be marked and filtered, and practice can be limited to them; a card can change its word, turn it into a phrase and choose the sentence from the saved transcripts
- A German verb heard in its first part (rufe) is kept as rufe...an when its particle ends the clause or the sentence, with both parts highlighted; the word is translated as the two together
- A learning audio view builds the audio to study by ear: each word as it was heard, a wait you set, a beep and its meaning with a voice, in one direction or both (the second at the end); it can be heard at once with the voices of the browser, or kept as an MP3 with a progress bar when the language model can speak (OpenAI or a server with the same speech interface); the voices can be tried and chosen in Settings
- Practice marks the word a little before and after it so it is never cut, plays a tune and says "Super!" or "Schade!" when an answer is checked, shows now and then an animated owl with a graduation cap and a word of encouragement (Spanish, English or German), lists the last words seen with their result and right answer, and switches Start to Repeat after the first round; sound, owl and GIF each have an option in Settings
- A study view takes the transcript to the whole screen, keeping the vocabulary bar to save words while it is written; practice can show a GIF of the word (Giphy, with your own key, looked up in English when the word has an English meaning); the beep of practice can be changed or removed in Settings, and the sounds kept in the data repository also have a copy with the beeps; the vocabulary exports to Excel, Word, Markdown and PDF
- The moving headlines of the player are those of the country and language of the channel that plays, not of the language of the interface; the Spotify and YouTube search buttons for what is on air sit with the play, record, share and transcription buttons
- Stations and channels marked as favourites are listed first, and the cards of the lists can be moved with buttons (the order is remembered on the device)
- An app update never cuts what is playing: the new version is installed in the background and the page reloads once the sound has stopped
- Updating the vocabulary also sends the channels imported from other repositories to the data repository, and Settings has a section that updates vocabulary, channels, favourites, bookmarks and sources with one button
- An example data repository, [radio-tv-streaming-data-example](https://github.com/patchamama/radio-tv-streaming-data-example), holds sample words with sound and transcripts, and a [viewer](https://patchamama.github.io/radio-tv-streaming-data-example/) to review them; from the vocabulary options you can load it into the app to practise (read only, no token), or open your own repository in the same viewer
- Programmes shown in the frame of another publisher (ARTE) can be transcribed through the microphone; hiding and stopping the transcript sit beside the Vocabulary button
- Playback that stops by itself is resumed: unexpected pauses, broadcasts that end, fail or stop moving are retried; a pause you ask for is respected
- Every saved word keeps the sound of its sentence: MP3 copied out of saved recordings, or encoded from the audio just transcribed; replay with word highlighting and download
- Word cards from an outside language model if wanted (OpenAI, Claude, or any OpenAI-compatible server such as Ollama): translation in context, the three most frequent ones, five examples and the English translation, with an editable prompt; keys stay in the encrypted vault, and the device translates when the model cannot be reached
- Word statistics for saved transcripts: most used words without articles, prepositions or fillers (German, English, Spanish, Portuguese), as bars or slices, with each occurrence playable and addable to the vocabulary
- Vocabulary from transcripts: touch or select a word to keep it with its sentence and source, translated on the device between two chosen languages; cards, a learning mode that shows one language, and CSV or JSON download
- Channels of no interest can be hidden on the device, and brought back from Settings
- Settings begin with quick links to every section and can fill the screen on tablets and desktops
- Text from every station and publisher goes through one decoding step: byte order marks, the declared alphabet, Latin text claiming to be UTF-8, double encoding and HTML entities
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
- While transcribing, the sound is delayed so the text arrives in time, and the delay grows by itself until it keeps up; recordings wait for their text instead. The delay is shown on screen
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
- Portuguese editions (Portugal and Brazil), and podcasts about martial arts and music history in several languages
- After an update, what is new since the former version is shown; Settings keeps the whole history of changes
- A drawing keeps company during long waits (can be switched off)
- Source catalog filtered by edition, category and CEFR level

## Your data and sync

By default the app reads the channels published by `patchamama`. To keep your own vocabulary, sounds, channels and settings, and have them on every device, use your own GitHub user:

1. Create a private repository in your account (by default it is called `radio-tv-streaming-data`; the name can be changed in Settings).
2. Create a fine-grained token with read and write permission on the contents of that repository only.
3. In Settings, add the token as a GitHub account (use: sync) or open the connection options of the vocabulary, then press Update.

Every device writes its own file (`vocabulary/<device>.json`) and reads the others, so devices never overwrite each other. Sounds go to `vocabulary-audio/`, and when beeps are on, a copy of each sound with a beep as the word begins and another as it ends goes to `vocabulary-audio-beep/`.

With the master password unlocked, the keys (Giphy, the language model, YouTube, Spotify, channels), the language model settings, the settings of the app and the vocabulary options travel, each part optional in Settings (all by default), to the data repository **sealed** (AES-GCM with a key derived from the master password) in `secrets.sealed.json`; without the master password nothing is sent or read. Another device with the same master password receives them on its next update. The token that writes the data repository is never sent.

Publish the repository with GitHub Pages and copy the [viewer](https://github.com/patchamama/radio-tv-streaming-data-example/blob/main/index.html) into it to read the words and hear the sounds from any browser; the exports of the vocabulary (Excel, Word, Markdown, PDF) start with the link to that page and give a link to the sound of each word with its beeps.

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
| Readable letters from every station and publisher | 2.51.3 | Done |
| Quick links in Settings, full-screen settings, hiding channels | 2.53.0 | Done |
| Vocabulary from transcripts with translation, cards and download | 2.54.0 | Done |
| Word statistics of saved transcripts with chart and audio examples | 2.55.0 | Done |
| Word cards from an outside language model | 2.56.0 | Done |
| The sound of each saved word, with highlight | 2.57.0 | Done |
| Playback that stops by itself is resumed | 2.58.0 | Done |
| Vocabulary and its sound saved in a GitHub repository | 2.59.0 | Done |
| Review and learn modes, sound on every card, repeated lines once, labelled stop button | 2.60.0 | Done |
| All headlines window from the moving ticker | 2.61.0 | Done |
| Vocabulary card sound: stop button, player waits, one card at a time | 2.62.0 | Done |
| Vocabulary ZIP download with sound and subtitles | 2.63.0 | Done |
| New vocabulary card design | 2.64.0 | Done |
| Words added by hand, found in saved transcripts | 2.65.0 | Done |
| Speaker change detection and dialogue format | 2.66.0 | Done |
| Paragraphs per voice within a block, styles for further voices, night mode in the banner | 2.67.0 | Done |
| Playback goes on after an update | 2.68.0 | Done |
| ARTE transcription, hide and stop beside Vocabulary, vocabulary updated from GitHub with one file per device | 2.69.0 | Done |
| Next-round button, browser voices fixed for iPad, both sources for the word sound, separable German verbs (rufe...an) | 2.80.0 | Done |
| Vocabulary tab always shown, also with no words | 2.81.0 | Done |
| Word sound icon, learning audio (MP3), favourites, edit word or phrase, synced settings by section | 2.79.0 | Done |
| Spoken praise in the language of the word, configurable | 2.78.0 | Done |
| Practice without cut words, Super/Schade sounds, scholar owl, last-seen list | 2.77.0 | Done |
| Study view of the transcript, Giphy in practice, sealed sync of keys and tokens, Excel/Word/Markdown/PDF export with beeped sounds, beep sound setting | 2.76.0 | Done |
| Modern vocabulary views, table export, practice with visible options and paused beeps, headlines of the channel's country, viewer updated | 2.75.0 | Done |
| Favourites first, movable cards, automatic English translation, update everything section, updates that do not cut the sound | 2.74.0 | Done |
| Spotify and YouTube search icons for what is on air, in the player options | 2.73.0 | Done |
| Player: title and what is on air take the whole row on wide screens | 2.72.0 | Done |
| Vocabulary table, meaning practice (context and sound with beeps), known words, categories, English field, AI model options with tests | 2.71.0 | Done |
| radioeins, TED and TEDx channels, Diana Uribe and Aprender de Grandes, titles of what radios are playing, example data repository | 2.70.0 | Done |

## Pending

- [ ] Confirm on a real iPad that playback stopped by the system resumes
- [ ] Try the word cards with real OpenAI and Claude keys, and a local Ollama server
- [ ] Save the vocabulary to a real GitHub repository from a phone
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
- Translation is made line by line without context, and into or from Portuguese through English: expect mistakes with names and long sentences.
- The `.mp4` download needs WebCodecs with an H.264 encoder (Chromium, recent Safari); the audio is copied into it as received. Audio and subtitles download everywhere.
- Vocabulary sound is kept in the browser of one device; it travels only when saved to a GitHub repository. For live sound it exists for the last ten minutes of transcription.
- Word cards from an outside model send the word and its sentence to that service, which may charge for it. A local Ollama server must allow the page through `OLLAMA_ORIGINS`.
- Resuming playback by itself depends on the browser allowing it; a locked or suspended page may need a touch.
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
