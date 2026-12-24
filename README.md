# Koda

**An unofficial Android TV remote interface for the Apple Music web player.**

![Platform](https://img.shields.io/badge/platform-Android%20TV%20%7C%20Google%20TV-3ddc84)
![Android](https://img.shields.io/badge/Android-9%2B-blue)
[![License: MIT](https://img.shields.io/badge/license-MIT-333)](LICENSE)

Apple Music doesn't have an Android TV app, and using the web player with a mouse emulator is painful. Koda wraps `music.apple.com` in a WebView and puts a D-pad interface over it using MusicKit.

## Features

- Remote-friendly interface for Home, Browse, Radio, Library and Search
- Full-screen Now Playing view with synced lyrics
- Optional background playback (off by default, turn it on in Settings)
- Apple's sign-in page adapted for the remote
- Interface in English, German, Spanish, French, Portuguese, Russian, Hindi, Japanese and Simplified Chinese

## Requirements

- An Android TV or Google TV device with Android 9 or newer
- An Apple Music subscription

## Getting started

Building needs the Android SDK (`platforms/android-34`, `build-tools/36.0.0`), JDK 17+, `make` and `adb`.

```sh
make            # builds build/koda.apk, signed with your debug key
make install    # installs it on the connected device
make start      # launches it
```

The `Makefile` defaults are for macOS. To change them, create a `local.mk`:

```make
SDK       = /path/to/Android/sdk
JAVA_HOME = /path/to/jdk
TV        = 192.168.1.50:5555
```

## Documentation

- [Remote controls and automation](docs/usage.md)
- [Development](docs/development.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## Credits

Built on [AMTV](https://github.com/megarohas/apple-music-android-tv) by megarohas, used under the MIT License. A large part of the code comes from it, with changes and additions made here.

## License

[MIT](LICENSE). Third-party notices are in [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt).

## Disclaimer

Apple and Apple Music are trademarks of Apple Inc. This project is not affiliated with or endorsed by Apple.
