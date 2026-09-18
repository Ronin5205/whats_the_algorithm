import { useCallback, useEffect, useState } from "react";

export type Theme = "dark" | "light";

/** Shared with the inline script in index.html, which reads it before paint. */
const STORAGE_KEY = "theme";

function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

/**
 * Which theme is on, as the document already has it. The inline script in
 * index.html has run by now and written `data-theme`, so this reads back its
 * decision rather than repeating it — one place decides, and there is no
 * first-paint flash to undo.
 */
function current(): Theme {
  const attribute = document.documentElement.dataset.theme;
  return isTheme(attribute) ? attribute : "dark";
}

/**
 * The page theme, persisted per viewer. localStorage can throw or come back
 * empty in a private window, so a blocked write just means the OS preference
 * is used again next visit.
 */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(current);

  // Mobile browsers paint their chrome from this tag, which is otherwise stuck
  // on whatever colour the document was authored with. Read back from the
  // custom property rather than repeating the hex, so index.css stays the only
  // place a palette is written down.
  useEffect(() => {
    const background = getComputedStyle(document.documentElement)
      .getPropertyValue("--color-bg")
      .trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", background);
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((previous) => {
      const next = previous === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Nothing to do: the choice still applies for this visit.
      }
      return next;
    });
  }, []);

  return [theme, toggle];
}
