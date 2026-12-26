<div align="center">

# Koda

<img src="docs/screenshots/koda-banner.png" alt="Koda" width="260" />

**An unofficial Apple Music player for Android TV.**

**[Download latest apk](https://github.com/arpankubhandari/Koda/releases/latest)**

![Platform](https://img.shields.io/badge/platform-Android%20TV%20%7C%20Google%20TV-3ddc84)
![Android](https://img.shields.io/badge/Android-9%2B-blue)
[![License: MIT](https://img.shields.io/badge/license-MIT-333)](LICENSE)

</div>

Koda brings Apple Music to Android TV in a D-pad friendly interface by wrapping `music.apple.com` in a WebView.

## Screenshots

<table>
  <tr>
    <th colspan="2" align="center">Home</th>
    <th colspan="2" align="center">Settings</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/home-light.png" alt="Home Light" /><br /><sub>Light</sub></td>
    <td align="center"><img src="docs/screenshots/home-dark.png" alt="Home Dark" /><br /><sub>Dark</sub></td>
    <td align="center"><img src="docs/screenshots/settings-light.png" alt="Settings Light" /><br /><sub>Light</sub></td>
    <td align="center"><img src="docs/screenshots/settings-dark.png" alt="Settings Dark" /><br /><sub>Dark</sub></td>
  </tr>
  <tr>
    <th colspan="2" align="center">Radio</th>
    <th colspan="2" align="center">Artist</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/radio-light.png" alt="Radio Light" /><br /><sub>Light</sub></td>
    <td align="center"><img src="docs/screenshots/radio-dark.png" alt="Radio Dark" /><br /><sub>Dark</sub></td>
    <td align="center"><img src="docs/screenshots/artist-light.png" alt="Artist Light" /><br /><sub>Light</sub></td>
    <td align="center"><img src="docs/screenshots/artist-dark.png" alt="Artist Dark" /><br /><sub>Dark</sub></td>
  </tr>
  <tr>
    <th colspan="2" align="center">Album</th>
    <th colspan="2" align="center">Playlist</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/album-light.png" alt="Album Light" /><br /><sub>Light</sub></td>
    <td align="center"><img src="docs/screenshots/album-dark.png" alt="Album Dark" /><br /><sub>Dark</sub></td>
    <td align="center"><img src="docs/screenshots/playlist-light.png" alt="Playlist Light" /><br /><sub>Light</sub></td>
    <td align="center"><img src="docs/screenshots/playlist-dark.png" alt="Playlist Dark" /><br /><sub>Dark</sub></td>
  </tr>
  <tr>
    <th colspan="2" align="center">Now Playing</th>
    <th colspan="2" align="center"></th>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/nowplaying.png" alt="Now Playing Light" /><br /><sub>Light</sub></td>
    <td align="center"><img src="docs/screenshots/nowplaying.png" alt="Now Playing Dark" /><br /><sub>Dark</sub></td>
    <td colspan="2"></td>
  </tr>
</table>

## Features

- D-pad friendly interface for navigation
- Now playing with synced lyrics
- Background playback 
- English, German, Spanish, French, Italian, Portuguese, Russian, Hindi, Japanese and Simplified Chinese

## Requirements

- Android/Google TV with Android 9+
- Apple Music subscription

## Getting started

Building requires Android SDK, JDK 17+, `make` and `adb`.

```sh
make            
make install
make start
```

The `Makefile` defaults are for macOS. Create a `local.mk` to change them:

```make
SDK       = /path/to/Android/sdk
JAVA_HOME = /path/to/jdk
TV        = 192.168.1.50:5555
```


## Install

1. Download `koda.apk` from he [latest release](https://github.com/arpankubhandari/Koda/releases/latest).
2. On your TV: **Settings → Device Preferences → About** → click **Build** 7 times, then turn on **USB Debugging** in **Developer Options**.
3. On computer:
```sh
adb connect <TV-IP>:5555
adb install koda.apk
```

## Documentation

- [Remote controls](docs/usage.md)
- [Development](docs/development.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## Credits

[AMTV](https://github.com/megarohas/apple-music-android-tv) by megarohas, used under the MIT License.

## License

[MIT](LICENSE). Third-party notices are in [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt).

## Disclaimer

Apple and Apple Music are trademarks of Apple Inc. Koda is not affiliated with or endorsed by Apple.
