import { useState } from "react";
import { useAuth } from "../lib/auth";

/** The display name shown as a heading until you click it, then an input. */
export function DisplayNameField() {
  const { profile, updateDisplayName } = useAuth();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!profile) return <p className="text-xl text-sub">&hellip;</p>;

  async function save() {
    const name = draft.trim();
    setEditing(false);
    if (!name || name === profile?.display_name) return;
    try {
      await updateDisplayName(name);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  if (editing) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <label htmlFor="display-name" className="sr-only">
          display name
        </label>
        <input
          id="display-name"
          autoFocus
          value={draft}
          maxLength={40}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void save()}
          className="w-full rounded bg-surface px-2 py-1 text-xl text-bright outline-none"
        />
      </form>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDraft(profile.display_name);
          setEditing(true);
        }}
        title="Click to rename"
        className="cursor-pointer truncate rounded px-2 py-1 -ml-2 text-xl text-bright transition-colors hover:bg-surface"
      >
        {profile.display_name}
      </button>
      {error && (
        <p role="alert" className="text-sm text-err">
          {error}
        </p>
      )}
    </>
  );
}
