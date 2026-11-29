// Messenger Lite desktop enhancements
(function () {
  "use strict";

  // Ctrl+K fallback: focus Messenger's conversation search box if Messenger didn't already handle it.
  window.addEventListener("keydown", (event) => {
    try {
      if (event.defaultPrevented || event.repeat) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() !== "k") return;

      const searchInput =
        document.querySelector('input[aria-label*="Search Messenger" i]') ||
        document.querySelector('input[placeholder*="Search Messenger" i]') ||
        document.querySelector('input[aria-label*="Search" i][role="combobox"]') ||
        document.querySelector('input[type="search"]');

      if (searchInput instanceof HTMLElement) {
        event.preventDefault();
        searchInput.focus();
      }
    } catch (_) {
      // Never interfere with Messenger UI
    }
  });
})();
