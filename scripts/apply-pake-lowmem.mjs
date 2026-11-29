import fs from 'node:fs';
import path from 'node:path';

const MARKER = '/* messenger-lite-lowmem */';
const srcTauri = path.resolve('node_modules', 'pake-cli', 'src-tauri', 'src');

function patchFile(relPath, replacer) {
  const filePath = path.join(srcTauri, relPath);
  const original = fs.readFileSync(filePath, 'utf8');
  if (original.includes(MARKER)) {
    return false;
  }
  const updated = replacer(original);
  if (updated === original) {
    throw new Error(`Low-memory patch anchor not found in ${relPath}`);
  }
  fs.writeFileSync(filePath, `${MARKER}\n${updated}`, 'utf8');
  return true;
}

export function applyPakeLowMemPatch() {
  if (!fs.existsSync(srcTauri)) {
    throw new Error(`Expected pake-cli src-tauri at ${srcTauri}. Run npm install first.`);
  }

  let changed = false;

  changed =
    patchFile('app/navigation.rs', (src) => {
      const target = 'pub fn set_password_autosave(';
      if (!src.includes(target)) return src;
      const helper = `/// Switch WebView2 between Normal and Low memory usage target levels on Windows.
#[cfg(windows)]
pub fn set_memory_usage_low(window: &tauri::WebviewWindow, low: bool) {
    use webview2_com::Microsoft::Web::WebView2::Win32::{
        ICoreWebView2_19, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW,
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
    };
    use windows_core::Interface;

    let level = if low {
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW
    } else {
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL
    };

    let _ = window.with_webview(move |webview| unsafe {
        if let Ok(core) = webview.controller().CoreWebView2() {
            if let Ok(core19) = core.cast::<ICoreWebView2_19>() {
                let _ = core19.SetMemoryUsageTargetLevel(level);
            }
        }
    });
}

${target}`;
      return src.replace(target, helper);
    }) || changed;

  changed =
    patchFile('app/window.rs', (src) => {
      let out = src;

      const importTarget = 'use crate::app::navigation::set_password_autosave;';
      const importReplacement =
        'use crate::app::navigation::{set_memory_usage_low, set_password_autosave};';
      if (!out.includes(importTarget)) return src;
      out = out.replace(importTarget, importReplacement);

      const argsTarget =
        'let mut windows_browser_args = String::from("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --disable-blink-features=AutomationControlled");';
      const argsReplacement =
        'let mut windows_browser_args = String::from("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,BackForwardCache,Translate,MediaRouter --disable-blink-features=AutomationControlled --disable-gpu --js-flags=--optimize-for-size --renderer-process-limit=1 --disable-background-networking");';
      if (!out.includes(argsTarget)) return src;
      out = out.replace(argsTarget, argsReplacement);

      const hideTarget = `pub fn hide_all_app_windows(app: &AppHandle) {
    for window in app.webview_windows().values() {
        let _ = window.hide();
    }
}`;
      const hideReplacement = `pub fn hide_all_app_windows(app: &AppHandle) {
    for window in app.webview_windows().values() {
        #[cfg(target_os = "windows")]
        set_memory_usage_low(window, true);
        let _ = window.hide();
    }
}`;
      if (!out.includes(hideTarget)) return src;
      out = out.replace(hideTarget, hideReplacement);

      const showTarget = `    for window in windows.values() {
        let _ = window.unminimize();
        let _ = window.show();`;
      const showReplacement = `    for window in windows.values() {
        #[cfg(target_os = "windows")]
        set_memory_usage_low(window, false);
        let _ = window.unminimize();
        let _ = window.show();`;
      if (!out.includes(showTarget)) return src;
      out = out.replace(showTarget, showReplacement);

      return out;
    }) || changed;

  changed =
    patchFile('lib.rs', (src) => {
      let out = src;

      const importTarget = '        open_additional_window_safe, reapply_window_icon, reveal_built_window, save_last_url,';
      const importReplacement = `        open_additional_window_safe, reapply_window_icon, reveal_built_window, save_last_url,`;
      if (!out.includes(importTarget)) return src;

      const singleTarget = `                } else if let Some(window) = app.get_webview_window("pake") {
                    cancel_startup_reveal(&instance_revealed);
                    let _ = window.unminimize();
                    let _ = window.show();`;
      const singleReplacement = `                } else if let Some(window) = app.get_webview_window("pake") {
                    cancel_startup_reveal(&instance_revealed);
                    #[cfg(target_os = "windows")]
                    app::navigation::set_memory_usage_low(&window, false);
                    let _ = window.unminimize();
                    let _ = window.show();`;
      if (!out.includes(singleTarget)) return src;
      out = out.replace(singleTarget, singleReplacement);

      const closeTarget = `                        #[cfg(not(target_os = "macos"))]
                        let _ = window.minimize();
                        let _ = window.hide();`;
      const closeReplacement = `                        #[cfg(target_os = "windows")]
                        if let Some(webview_window) = window.app_handle().get_webview_window(window.label()) {
                            app::navigation::set_memory_usage_low(&webview_window, true);
                        }
                        #[cfg(not(target_os = "macos"))]
                        let _ = window.minimize();
                        let _ = window.hide();`;
      if (!out.includes(closeTarget)) return src;
      out = out.replace(closeTarget, closeReplacement);

      const eventTarget = `        .on_window_event(move |_window, _event| {`;
      const eventReplacement = `        .on_window_event(move |_window, _event| {
            #[cfg(target_os = "windows")]
            match _event {
                tauri::WindowEvent::Resized(_) => {
                    if _window.is_minimized().unwrap_or(false) {
                        if let Some(webview_window) = _window.app_handle().get_webview_window(_window.label()) {
                            app::navigation::set_memory_usage_low(&webview_window, true);
                        }
                    }
                }
                tauri::WindowEvent::Focused(true) => {
                    if let Some(webview_window) = _window.app_handle().get_webview_window(_window.label()) {
                        app::navigation::set_memory_usage_low(&webview_window, false);
                    }
                }
                _ => {}
            }`;
      if (!out.includes(eventTarget)) return src;
      out = out.replace(eventTarget, eventReplacement);

      return out;
    }) || changed;

  if (changed) {
    console.error('✔ Applied Windows WebView2 low-memory optimizations to pake-cli');
  }
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('apply-pake-lowmem.mjs')) {
  applyPakeLowMemPatch();
}
