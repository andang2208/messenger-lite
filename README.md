# Messenger Lite Desktop
<img width="1158" height="816" alt="image" src="https://github.com/user-attachments/assets/748cb242-865c-4d29-bea3-ae46650636b9" />

A lightweight Windows desktop wrapper for [https://www.messenger.com/](https://www.messenger.com/) built with [tw93/pake](https://github.com/tw93/pake) (`pake-cli` v3.21.0, Rust + Tauri + WebView2).

## Generated Outputs

Running the build produces both an installer and a portable binary in the project root:

- `Messenger Lite.msi` (~3.95 MiB) — Windows MSI installer
- `Messenger Lite.exe` (~9.25 MiB) + `WebView2Loader.dll` — standalone portable executable (keep `Messenger Lite.exe` and `WebView2Loader.dll` in the same folder when running the portable binary)

## Features & Configuration ([pake.config.json](file:///d:/Working/Messenger%20Lite/pake.config.json))

- **Window:** `1160x780` default size (`720x540` minimum)
- **System Tray:** Enabled (`showSystemTray: true`, `hideOnClose: true` so closing the window minimizes to tray; use `Ctrl+Q` or the tray menu to quit)
- **Auth & Link Routing:** Keeps `messenger.com` and `facebook.com` login/account flows (`www`, `m`, `web`, `auth`, `accountscenter`) inside the app while opening external links (including `l.messenger.com` / `l.facebook.com` redirects) in your default browser
- **Convenience:** Native Windows password autosave (`passwordAutosave: true`), `Ctrl+F` find-in-page (`enableFind: true`), popup/auth window support (`newWindow: true`)
- **Custom Injections:**
  - [inject/messenger.css](file:///d:/Working/Messenger%20Lite/inject/messenger.css): Slim WebView2 scrollbars and antialiased text rendering
  - [inject/messenger.js](file:///d:/Working/Messenger%20Lite/inject/messenger.js): `Ctrl+K` fallback shortcut to focus the Messenger search input
- **Windows Low-Memory Optimizations ([scripts/apply-pake-lowmem.mjs](file:///d:/Working/Messenger%20Lite/scripts/apply-pake-lowmem.mjs)):**
  - Passes `--disable-gpu`, `--js-flags=--optimize-for-size`, `--renderer-process-limit=1`, `--disable-background-networking`, and disables `BackForwardCache`/`Translate`/`MediaRouter` to reduce WebView2 memory footprint
  - Switches WebView2 to `COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW` via `ICoreWebView2_19::SetMemoryUsageTargetLevel` when minimized or hidden to tray, restoring `NORMAL` when focused/shown

## Rebuilding

```bash
npm install
npm run build
```

Other scripts in [package.json](file:///d:/Working/Messenger%20Lite/package.json):

- `npm run build:json` — same build with machine-readable JSON output
- `npm run build:fast` — rapid iterative build without creating the `.msi` installer

> **Note for Windows MinGW (`gnu`) builds:** [scripts/build.mjs](file:///d:/Working/Messenger%20Lite/scripts/build.mjs) automatically sets `CARGO_TARGET_DIR` to `%LOCALAPPDATA%\pake-messenger-lite-target` (a path without spaces) so MinGW `windres.exe` does not fail on the space in `Messenger Lite`.
