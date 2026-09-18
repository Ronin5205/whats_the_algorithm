import { useEffect, useRef } from "react";
import { useHotkeyGroups, useHotkeys } from "../lib/hotkeys";

/** Renders "g a" as two keycaps, and "Enter" as one. */
function Keys({ keys }: { keys: string }) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      {keys.split(" ").map((key, i) => (
        <kbd
          key={i}
          className="min-w-6 rounded border border-line bg-bg px-1.5 py-0.5 text-center font-mono text-xs text-text"
        >
          {key === " " ? "space" : key}
        </kbd>
      ))}
    </span>
  );
}

/**
 * The `?` sheet. It lists whatever is registered right now rather than a
 * hand-kept table, so what it shows is exactly what the page will respond to.
 */
export function HotkeyHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const groups = useHotkeyGroups();
  const panel = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);

  useHotkeys([
    // whileTyping: Escape has to close the sheet even from the field inside it.
    { keys: "Escape", label: "close this sheet", group: "help", run: onClose, enabled: open, whileTyping: true },
  ]);

  // Move focus in on open and hand it back on close, so the sheet is reachable
  // and dismissable without a mouse.
  useEffect(() => {
    if (!open) return;
    restoreTo.current = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => restoreTo.current?.focus?.();
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-bg/80 p-5 pt-16 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="keyboard shortcuts"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="pop-in w-full max-w-2xl rounded-2xl border border-line bg-surface p-7 shadow-lg shadow-black/40 outline-none"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-medium text-bright">keyboard shortcuts</h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-sm text-sub transition-colors hover:text-text"
          >
            esc
          </button>
        </div>

        <div className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
          {groups.map(({ group, bindings }) => (
            <section key={group} className="space-y-2.5">
              <h3 className="text-xs tracking-widest text-sub uppercase">{group}</h3>
              <ul className="space-y-2">
                {bindings.map((binding) => (
                  <li
                    key={`${binding.keys}-${binding.label}`}
                    className="flex items-baseline justify-between gap-4 text-sm"
                  >
                    <span className="min-w-0 text-text">{binding.label}</span>
                    <Keys keys={binding.keys} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <p className="mt-7 border-t border-line pt-4 text-xs text-sub">
          two-key shortcuts are pressed in order, not together. shortcuts stay out of the way while
          you are typing in a field.
        </p>
      </div>
    </div>
  );
}
