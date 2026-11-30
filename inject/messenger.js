// Messenger Lite desktop enhancements: Ctrl+K search & compact chat-only mode
(function () {
  "use strict";

  const NARROW_BREAKPOINT = 680;

  // Manual override: null = auto (hide sidebar when narrow <= 680px), true = force hide, false = force show
  let manualHide = null;
  let lastNarrow = window.innerWidth <= NARROW_BREAKPOINT;

  let rafPending = false;
  let lastMainEl = null;

  function isNarrow() {
    return window.innerWidth <= NARROW_BREAKPOINT;
  }

  function findChatMain() {
    if (lastMainEl && lastMainEl.isConnected) {
      return lastMainEl;
    }

    const byRole = document.querySelector('[role="main"]');
    if (byRole instanceof HTMLElement && byRole !== document.body) {
      lastMainEl = byRole;
      return byRole;
    }

    // Fallback: walk up from message composer to its main column
    const composer = document.querySelector('[role="textbox"][contenteditable="true"]');
    if (composer instanceof HTMLElement) {
      let node = composer;
      while (node.parentElement && node.parentElement !== document.body) {
        const parent = node.parentElement;
        const rect = node.getBoundingClientRect();
        const pRect = parent.getBoundingClientRect();
        if (parent.children.length > 1 && pRect.width - rect.width > 120) {
          lastMainEl = node;
          return node;
        }
        node = parent;
      }
    }

    return null;
  }

  function clearLayoutTags() {
    document.documentElement.removeAttribute("data-ml-layout");
    document.querySelectorAll("[data-ml-sidebar]").forEach((el) => el.removeAttribute("data-ml-sidebar"));
    document.querySelectorAll("[data-ml-main]").forEach((el) => el.removeAttribute("data-ml-main"));
    document.querySelectorAll("[data-ml-main-path]").forEach((el) => el.removeAttribute("data-ml-main-path"));
  }

  function tagLayoutNodes(mainEl) {
    // Temporarily clear layout mode only if we have no sidebar nodes tagged yet,
    // so bounding rects of sidebars are measurable.
    const hasTaggedSidebar = document.querySelector("[data-ml-sidebar]") !== null;
    if (!hasTaggedSidebar) {
      document.documentElement.removeAttribute("data-ml-layout");
    }

    mainEl.setAttribute("data-ml-main", "1");

    const minColHeight = Math.max(240, window.innerHeight * 0.45);
    let cursor = mainEl;

    while (cursor && cursor !== document.body && cursor.parentElement) {
      cursor.setAttribute("data-ml-main-path", "1");
      const parent = cursor.parentElement;
      const cursorRect = cursor.getBoundingClientRect();

      if (cursorRect.width > 0 && cursorRect.height > 0) {
        for (const child of parent.children) {
          if (!(child instanceof HTMLElement)) continue;
          if (child === cursor || child.contains(cursor)) continue;
          if (child.id === "ml-sidebar-toggle") continue;
          if (child.getAttribute("role") === "dialog") continue;

          // If already tagged from an earlier pass, keep it
          if (child.getAttribute("data-ml-sidebar") === "1") continue;

          const rect = child.getBoundingClientRect();
          // Column strictly to the left of the main chat container
          if (
            rect.width >= 40 &&
            rect.height >= minColHeight &&
            rect.right <= cursorRect.left + 16
          ) {
            child.setAttribute("data-ml-sidebar", "1");
          }
        }
      }

      cursor = parent;
    }

    return document.querySelector("[data-ml-sidebar]") !== null;
  }

  function ensureToggleButton() {
    let btn = document.getElementById("ml-sidebar-toggle");
    if (!btn && document.body) {
      btn = document.createElement("button");
      btn.id = "ml-sidebar-toggle";
      btn.type = "button";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSidebar();
      });
      document.body.appendChild(btn);
    }
    return btn;
  }

  function updateToggleButton(mode) {
    const btn = ensureToggleButton();
    if (!btn) return;
    const isHidden = mode === "chat-only";
    btn.textContent = isHidden ? "›" : "‹";
    btn.title = isHidden ? "Show chats list (Ctrl+B)" : "Hide chats list (Ctrl+B)";
    btn.setAttribute("aria-label", btn.title);
  }

  function applyLayout() {
    rafPending = false;
    const mainEl = findChatMain();
    if (!mainEl) {
      clearLayoutTags();
      const btn = document.getElementById("ml-sidebar-toggle");
      if (btn) btn.style.display = "none";
      return;
    }

    const hasSidebar = tagLayoutNodes(mainEl);
    if (!hasSidebar) {
      const btn = document.getElementById("ml-sidebar-toggle");
      if (btn) btn.style.display = "none";
      return;
    }

    const narrow = isNarrow();
    const shouldHideSidebar = manualHide !== null ? manualHide : narrow;

    let mode = "split";
    if (shouldHideSidebar) {
      mode = "chat-only";
    } else if (narrow) {
      // On narrow screens, showing the thread list hides the chat pane so the list is usable
      mode = "threads-only";
    }

    if (mode === "split") {
      document.documentElement.removeAttribute("data-ml-layout");
    } else {
      document.documentElement.setAttribute("data-ml-layout", mode);
    }

    const btn = ensureToggleButton();
    if (btn) {
      btn.style.display = "flex";
      updateToggleButton(mode);
    }
  }

  function scheduleLayout() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(applyLayout);
  }

  function toggleSidebar() {
    const currentLayout = document.documentElement.getAttribute("data-ml-layout");
    const currentlyHidden = currentLayout === "chat-only";
    manualHide = !currentlyHidden;
    scheduleLayout();
  }

  // On narrow screens, clicking a thread in "threads-only" mode switches right back to chat-only view
  document.addEventListener(
    "click",
    (event) => {
      try {
        if (!isNarrow()) return;
        if (document.documentElement.getAttribute("data-ml-layout") !== "threads-only") return;
        const target = event.target;
        if (!(target instanceof Element)) return;
        const sidebar = target.closest('[data-ml-sidebar="1"]');
        if (!sidebar) return;

        // Ignore clicks in the search input itself
        if (target.closest('input, textarea, [contenteditable="true"]')) return;

        const threadRow = target.closest('a[href*="/t/"], a[href*="/e2ee/"], [role="row"], [role="listitem"]');
        if (threadRow) {
          manualHide = null;
          setTimeout(scheduleLayout, 80);
        }
      } catch (_) {}
    },
    true
  );

  window.addEventListener("resize", () => {
    const nowNarrow = isNarrow();
    if (nowNarrow !== lastNarrow) {
      lastNarrow = nowNarrow;
      manualHide = null;
    }
    scheduleLayout();
  });

  // Keyboard shortcuts:
  // - Ctrl+K: focus Messenger search
  // - Ctrl+B: toggle chat-only / threads list
  window.addEventListener("keydown", (event) => {
    try {
      if (event.defaultPrevented || event.repeat) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;

      const key = event.key.toLowerCase();
      if (key === "b") {
        event.preventDefault();
        toggleSidebar();
        return;
      }

      if (key === "k") {
        // If sidebar is currently hidden, show it first so the search bar is accessible
        if (document.documentElement.getAttribute("data-ml-layout") === "chat-only") {
          manualHide = false;
          applyLayout();
        }
        const searchInput =
          document.querySelector('input[aria-label*="Search" i]') ||
          document.querySelector('input[placeholder*="Search" i]') ||
          document.querySelector('input[aria-label*="Tìm kiếm" i]') ||
          document.querySelector('input[placeholder*="Tìm kiếm" i]') ||
          document.querySelector('input[type="search"]');

        if (searchInput instanceof HTMLElement) {
          event.preventDefault();
          searchInput.focus();
        }
      }
    } catch (_) {}
  });

  const observer = new MutationObserver(() => {
    scheduleLayout();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      observer.observe(document.body, { childList: true, subtree: true });
      scheduleLayout();
    });
  } else {
    observer.observe(document.body, { childList: true, subtree: true });
    scheduleLayout();
  }
})();
