## Install

| System | File | Notes |
|---|---|---|
| macOS (Apple silicon) | `*-macos-arm64.dmg` | Not notarized: the first time, allow it in System Settings > Privacy & Security > Open Anyway |
| macOS (Intel) | `*-macos-x64.dmg` | Same as above |
| Windows | `*-windows-setup.exe` or `*-windows-portable.exe` | Not signed: SmartScreen asks; choose More info > Run anyway |
| Linux | `*.AppImage` (make it executable) or `*.deb` | |
| Android 7 or later | `*-android.apk` | Allow installing from your browser. Debug signed: remove the former version before installing a new one |
| iPhone and iPad | `radio-tv-streaming.mobileconfig` | Open [this link](https://patchamama.github.io/radio-tv-streaming/radio-tv-streaming.mobileconfig) in Safari, then install it in Settings > Profile Downloaded. It adds a home screen icon; it is an unsigned profile, not an App Store app |
| Any web server | `*.zip` | The built site |

The Android and iOS packages open the published web app, so they are always up to date. Spotify playback is not available in the desktop packages.
