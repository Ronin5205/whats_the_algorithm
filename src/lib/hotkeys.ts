import { useEffect } from "react";

/**
 * Enter triggers the screen's primary action — answer, advance, play again —
 * so a whole round can be played without reaching for the mouse. Bound to the
 * window rather than the button so it works before anything has been focused.
 */
export function useEnterKey(action: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Enter" || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      action();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [action, enabled]);
}
