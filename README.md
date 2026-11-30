# Messenger Lite Desktop
<img width="1158" height="816" alt="image" src="https://github.com/user-attachments/assets/748cb242-865c-4d29-bea3-ae46650636b9" />

[![Latest Release](https://img.shields.io/github/v/release/andang2208/messenger-lite)](https://github.com/andang2208/messenger-lite/releases)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](./LICENSE)

A lightweight Windows desktop wrapper for [https://www.messenger.com/](https://www.messenger.com/) built with [tw93/pake](https://github.com/tw93/pake) (`pake-cli` v3.21.0, Rust + Tauri + WebView2).

## Download (Releases)

Pre-built Windows x64 binaries are available on the **[Releases](https://github.com/andang2208/messenger-lite/releases)** tab ([Latest Release](https://github.com/andang2208/messenger-lite/releases/latest)):

- **`Messenger.Lite.msi`** — Windows MSI installer
- **`Messenger-Lite-1.0.2-win-x64-portable.zip`** — Standalone portable bundle (extract and keep `Messenger Lite.exe` and `WebView2Loader.dll` in the same folder)

## Features & Configuration ([pake.config.json](./pake.config.json))

- **Window:** `1000x760` default size (`320x380` minimum, resizable down to a slim chat strip)
- **Compact Chat-Only Mode:** Automatically hides the left navigation rail and chat thread list when window width is `<= 680px` so only the active chat box fills the window; use the left-edge `›`/`‹` toggle handle or press `Ctrl+B` at any time to switch between chat-only and the thread list
- **System Tray:** Enabled (`showSystemTray: true`, `hideOnClose: true` so closing the window minimizes to tray; use `Ctrl+Q` or the tray menu to quit)
- **Auth & Link Routing:** Keeps `messenger.com` and `facebook.com` login/account flows (`www`, `m`, `web`, `auth`, `accountscenter`) inside the app while opening external links (including `l.messenger.com` / `l.facebook.com` redirects) in your default browser
- **Convenience:** Native Windows password autosave (`passwordAutosave: true`), `Ctrl+F` find-in-page (`enableFind: true`), popup/auth window support (`newWindow: true`)
- **Custom Injections:**
  - [inject/messenger.css](./inject/messenger.css): Slim WebView2 scrollbars and antialiased text rendering
  - [inject/messenger.js](./inject/messenger.js): `Ctrl+K` search focus and compact chat-only layout / `Ctrl+B` sidebar toggle
- **Windows Low-Memory Optimizations ([scripts/apply-pake-lowmem.mjs](./scripts/apply-pake-lowmem.mjs)):**
  - Passes `--disable-gpu`, `--js-flags=--optimize-for-size`, `--renderer-process-limit=1`, `--disable-background-networking`, and disables `BackForwardCache`/`Translate`/`MediaRouter` to reduce WebView2 memory footprint
  - Switches WebView2 to `COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW` via `ICoreWebView2_19::SetMemoryUsageTargetLevel` when minimized or hidden to tray, restoring `NORMAL` when focused/shown

## Rebuilding

```bash
npm install
npm run build
```

Other scripts in [package.json](./package.json):

- `npm run build:json` — same build with machine-readable JSON output
- `npm run build:fast` — rapid iterative build without creating the `.msi` installer

> **Note for Windows MinGW (`gnu`) builds:** [scripts/build.mjs](./scripts/build.mjs) automatically sets `CARGO_TARGET_DIR` to `%LOCALAPPDATA%\pake-messenger-lite-target` (a path without spaces) so MinGW `windres.exe` does not fail on the space in `Messenger Lite`.

## License

This project is licensed under the **GNU General Public License v3.0 or later** ([LICENSE](./LICENSE)), matching upstream [tw93/pake](https://github.com/tw93/pake) (`GPL-3.0-or-later`).
