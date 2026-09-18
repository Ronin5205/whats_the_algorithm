import { useEffect } from "react";

/**
 * Sends the window back to the top whenever `key` changes. Screens that swap
 * their whole content in place — the next question, the next article, the
 * result — are a new page as far as the reader is concerned, but the browser
 * has no navigation to reset the scroll for, so they must do it themselves.
 */
export function useScrollTop(key: unknown): void {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [key]);
}
