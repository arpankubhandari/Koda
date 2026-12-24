# Koda

**An unofficial Apple Music player for Android TV.**

![Platform](https://img.shields.io/badge/platform-Android%20TV%20%7C%20Google%20TV-3ddc84)
![Android](https://img.shields.io/badge/Android-9%2B-blue)
[![License: MIT](https://img.shields.io/badge/license-MIT-333)](LICENSE)

Koda brings Apple Music to Android TV in a D-pad friendly interface by wrapping `music.apple.com` in a WebView.

## Features

- D-pad friendly interface for navigation
- Now playing with synced lyrics
- Background playback 
- English, German, Spanish, French, Portuguese, Russian, Hindi, Japanese and Simplified Chinese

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