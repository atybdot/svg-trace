export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";
export const THEME_COLORS: Record<Theme, string> = {
  light: "#fff3e8",
  dark: "#160d12",
};

export const THEME_EVENT = "svg-trace:theme";

let initialized = false;

function readStoredTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch {
    // Storage can be blocked. Fall through to the system preference.
  }
  return null;
}

export function currentTheme(): Theme {
  if (typeof document === "undefined") {
    return "light";
  }
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function preferredTheme(): Theme {
  const stored = typeof window === "undefined" ? null : readStoredTheme();
  if (stored) {
    return stored;
  }
  if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

export function applyTheme(theme: Theme, options: { persist?: boolean } = {}): void {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  const dark = theme === "dark";
  root.classList.toggle("dark", dark);
  root.style.colorScheme = theme;
  root.style.backgroundColor = THEME_COLORS[theme];
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", THEME_COLORS[theme]);
  }
  if (options.persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Private mode can refuse storage. The class still applies.
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
  }
}

function syncTheme(): void {
  applyTheme(preferredTheme());
}

/**
 * Keep the theme on the root element across ClientRouter swaps. Astro replaces
 * every root attribute from the fetched document, so the server-rendered class
 * drops the `dark` class after a navigation unless we put it back.
 */
export function initTheme(): void {
  if (initialized || typeof window === "undefined" || typeof document === "undefined") {
    return;
  }
  initialized = true;

  syncTheme();

  document.addEventListener("astro:after-swap", syncTheme);
  window.addEventListener("pageshow", syncTheme);
  window.addEventListener("storage", (event) => {
    if (event.key === THEME_STORAGE_KEY) {
      syncTheme();
    }
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (!readStoredTheme()) {
      syncTheme();
    }
  });
}
