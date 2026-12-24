# Using Koda

## Remote controls

| Button | Action |
|---|---|
| Arrows | Move around the interface |
| OK | Open or play |
| Hold OK, or Menu | More options |
| Back | Go back |
| Play/Pause, Next, Previous | Control playback |
| Fast forward, Rewind | Skip 15 seconds |

## Automation

Other apps or scripts can control Koda with Android intents.

```sh
# control playback: next, prev, pause, play, toggle, favorite, unfavorite
adb shell am start -n com.akb.koda.tv/.MusicTvActivity --es cmd toggle

# play a station, playlist or album by its Apple Music ID
adb shell am start -n com.akb.koda.tv/.MusicTvActivity --es play <id>
```
