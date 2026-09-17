import { useRef, useState } from "react";
import { useAuth } from "../lib/auth";
import { Avatar } from "./Avatar";

/** The profile avatar, with the controls to replace or clear it. */
export function AvatarField() {
  const { user, profile, uploadAvatar, removeAvatar } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user || !profile) return null;

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar id={user.id} name={profile.display_name} url={profile.avatar_url} size={56} />

      <div className="space-y-1">
        <div className="flex items-center gap-3 text-sm">
          {/* The native picker is opened by the button; a bare file input can't
              be styled and reads badly beside the rest of the page. */}
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = ""; // so picking the same file twice still fires
              if (file) void run(() => uploadAvatar(file));
            }}
          />
          <button
            type="button"
            disabled={pending}
            onClick={() => input.current?.click()}
            className="cursor-pointer text-sub transition-colors hover:text-text disabled:cursor-wait disabled:opacity-50"
          >
            {pending ? "uploading…" : profile.avatar_url ? "change photo" : "add a photo"}
          </button>
          {profile.avatar_url && !pending && (
            <button
              type="button"
              onClick={() => void run(removeAvatar)}
              className="cursor-pointer text-sub transition-colors hover:text-err"
            >
              remove
            </button>
          )}
        </div>
        {error ? (
          <p role="alert" className="text-sm text-err">
            {error}
          </p>
        ) : (
          <p className="text-xs text-sub/70">png, jpeg, webp or gif &middot; up to 2 MB</p>
        )}
      </div>
    </div>
  );
}
