# Development

## Make targets

| Command | What it does |
|---|---|
| `make` | Build the APK |
| `make install` / `start` / `stop` | Install, launch or stop the app |
| `make dev-install` / `dev-start` | Same, for a side-by-side dev build (`com.akb.koda.tv.dev`) |
| `make log` | Show `koda` and `chromium` logs |
| `make devtools` | Forward the WebView's DevTools to `localhost:9222` |
| `make clean` | Remove the build folder |

## Layout

| Path | Contents |
|---|---|
| `src/com/akb/koda/tv/` | Activity, background playback service, on-screen pointer |
| `res/raw/` | Interface scripts injected into the web player |
| `res/` | Icons, banner and strings |
