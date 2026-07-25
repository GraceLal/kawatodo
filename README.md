# Kawatodo

A cute pixel-art, voice-enabled desktop to-do widget for macOS.

Frameless soft-pink window, typed + spoken tasks, a bunny progress meter, streaks, a completed-today list, and a lifetime bunny collection — all stored locally on your Mac. No accounts, no cloud, no backend. Lives in the menu bar (no Dock icon) and can start at login.

![Kawatodo](docs/screenshot.jpg)

---

## Features

- **Voice + typed tasks** — speak or type; “and” / commas split into multiple tasks
- **Bunny progress meter** — fills with today’s completion % (`completed ÷ added`)
- **Streaks & collection** — perfect days award bunnies and keep your streak going
- **Daily reset at local midnight** — fresh list & meter each day; streak/collection persist
- **Completed today** — collapsible soft list of everything you checked off
- **Menu-bar tray** — Show/Hide, Start at login, Simulate next day (test reset), Quit

---

## Stack

- **Electron** — desktop shell (accessory / `LSUIElement`, hidden from Dock)
- **React + Vite + TypeScript** — UI
- **Local JSON** — `~/Library/Application Support/Kawatodo/kawatodo-data.json` (never in this repo)
- **whisper.cpp** — on-device speech-to-text (Metal on Apple Silicon)

---

## Prerequisites (voice)

```bash
xcode-select --install          # if needed
brew install whisper-cpp ffmpeg
npm run setup:whisper           # downloads models/ggml-base.en.bin (~140 MB)
```

> Override the CLI path with `KAWATODO_WHISPER_CLI=/path/to/whisper-cli` if needed.

---

## Dev

```bash
npm install
npm run setup:whisper   # first time only
npm run dev
```

A floating **Kawatodo** widget appears. Drag by the title bar. Use the **menu-bar icon** for Show/Hide, Start at login, and Quit.

**Voice:** tap mic → `listening…` until you tap again → `thinking…` while local whisper runs → tasks appear.

---

## Build & install (macOS arm64)

One-shot rebuild + install to `/Applications`:

```bash
npm run rebuild
# or: ./rebuild.sh
```

That runs `npm run dist`, replaces `/Applications/Kawatodo.app`, and clears Gatekeeper quarantine.

### Manual build

```bash
npm run setup:whisper   # model is bundled into the app
npm run dist
```

| Artifact | Path |
|----------|------|
| **`.app`** | `release/mac-arm64/Kawatodo.app` |
| **`.dmg`** | `release/Kawatodo-1.0.0-arm64.dmg` |

```bash
cp -R "release/mac-arm64/Kawatodo.app" /Applications/
xattr -cr /Applications/Kawatodo.app
```

Then open from Spotlight (`⌘Space` → **Kawatodo**).

> First launch may warn (unsigned local build). Right-click → **Open**, or use `xattr -cr` as above.

---

## Quitting

Menu bar → **Quit Kawatodo**. The title-bar **X** only **hides** the widget.

---

## Screenshot for README

App capture lives at [`docs/screenshot.jpg`](docs/screenshot.jpg).

---

## Tweaking

| File | What |
|------|------|
| [`src/theme.ts`](src/theme.ts) | Colors, copy, affirmations, scoring |
| [`src/App.css`](src/App.css) | CSS variables |
| [`build/icon.icns`](build/icon.icns) | App icon |

---

## Project layout

```
electron/     Main process, tray, store, whisper
src/          React UI
models/       ggml-*.bin (gitignored; download via setup:whisper)
build/        icon + tray art
docs/         README screenshot
scripts/      dev launcher + whisper setup
release/      Packaged output (gitignored)
```

Stay hydrated
