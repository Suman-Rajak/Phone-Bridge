import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const storageKey = "phonebridge.theme";

/** The theme on screen: the visitor's choice, else the device setting. */
function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  return typeof matchMedia === "function" &&
    matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  // Keep the browser chrome (address bar, status bar) in step.
  const canvas = getComputedStyle(document.documentElement)
    .getPropertyValue("--pb-canvas")
    .trim();
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  ))
    meta.content = canvas;
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // Without storage the choice still holds until the page is closed.
  }
}

/** A sun/moon switch between the light and dark themes. */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    setTheme(currentTheme());
    if (typeof matchMedia !== "function") return;
    // Until the visitor chooses, follow the device as it changes.
    const query = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => setTheme(currentTheme());
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, []);
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="theme-switch"
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={() => {
        applyTheme(next);
        setTheme(next);
      }}
    >
      <Sun aria-hidden="true" data-active={theme === "light"} />
      <Moon aria-hidden="true" data-active={theme === "dark"} />
    </button>
  );
}
