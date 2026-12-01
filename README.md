# Saturn Timer

A cube timer for Android and iOS. The app is a WebView around the files in `app/src/main/assets/`.
Push to GitHub and Actions builds the APK (Actions tab, latest run, Artifacts, SaturnTimer).
Local build: `gradle assembleDebug` (JDK 17 and the Android SDK).
iOS: `ios/App.swift` wraps the same assets; the "Build IPA" workflow uploads an unsigned IPA (artifact SaturnTimer-iOS) to sign at install.
Web: the "Deploy web app" workflow publishes the assets to GitHub Pages with offline support (`tools/build_web.py`).

## Layout
- `saturn.css` is the single stylesheet. Tokens sit at the top: void background, pale gold and light blue (dark mode), dark gold and navy (light mode), six sticker colours.
- `sky.js` draws Saturn on one WebGL canvas behind every screen, always centred. It is backlit: thin lit crescent, glowing rings, drifting debris. Textures live in `assets/sat/`. Per-screen opacity is a CSS variable at the end of `saturn.css`.
- `sfx.js` synthesises every sound. Each recipe stacks tick, glass, sub, air and tail layers, and `TRIM` holds the measured peak trim per sound.
- Fonts are bundled in `assets/fonts/` (Archivo Black, DM Sans, Anonymous Pro, all OFL). The app works offline.
- The native bridge is `SaturnNative` (haptics, theme colour, lite-mode check).

## Tools
`tools/make_assets.py` rebuilds the Saturn textures, the still image, the logo mark and the launcher icons. The pictures are screenshots of the live shader (`SaturnSky.snap`), so the icon always matches the backdrop. Needs numpy, Pillow and playwright with Chromium.
`tools/sfx-check.py` renders every sound offline in headless Chromium and prints peak levels.

## Custom background
A background you pick replaces Saturn on the timer screen only. Every other screen keeps Saturn.
