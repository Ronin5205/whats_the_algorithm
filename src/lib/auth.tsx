import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "./supabase";

export type Profile = { id: string; display_name: string; avatar_url: string | null };

type AuthValue = {
  user: User | null;
  profile: Profile | null;
  /** True until the persisted session has been read back from storage. */
  loading: boolean;
  /** Resolves false when the project requires email confirmation (no session yet). */
  signUp: (email: string, password: string, displayName: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  /** Emails a recovery link that lands on /reset-password. */
  requestPasswordReset: (email: string) => Promise<void>;
  /** Only valid while the recovery link's session is active. */
  updatePassword: (password: string) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  removeAvatar: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

/** Mirrors the bucket's allowed_mime_types; the value is the stored extension. */
const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Mirrors the bucket's file_size_limit, so the check fails before the upload. */
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/** Supabase errors are already user-readable; unwrap them into throwables. */
function fail(message: string): never {
  throw new Error(message);
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url")
    .eq("id", userId)
    .maybeSingle();
  if (error) return null; // A missing profile must never lock the user out.
  return data;
}

async function writeAvatarUrl(
  userId: string,
  avatarUrl: string | null,
  setProfile: (profile: Profile) => void,
): Promise<void> {
  const { data, error } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", userId)
    .select("id, display_name, avatar_url")
    .single();
  if (error) fail(error.message);
  setProfile(data);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    fetchProfile(userId).then((next) => {
      if (!cancelled) setProfile(next);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    // `display_name` lands in raw_user_meta_data, which the on_auth_user_created
    // trigger reads to seed public.profiles.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) fail(error.message);
    return data.session !== null;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) fail(error.message);
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) fail(error.message);
  }, []);

  const updateDisplayName = useCallback(
    async (displayName: string) => {
      if (!userId) fail("Not signed in.");
      const { data, error } = await supabase
        .from("profiles")
        .update({ display_name: displayName })
        .eq("id", userId)
        .select("id, display_name, avatar_url")
        .single();
      if (error) fail(error.message);
      setProfile(data);
    },
    [userId],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) fail(error.message);
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) fail(error.message);
  }, []);

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!userId) fail("Not signed in.");
      const extension = EXTENSIONS[file.type];
      if (!extension) fail("Use a PNG, JPEG, WebP or GIF image.");
      if (file.size > MAX_AVATAR_BYTES) fail("That image is over 2 MB.");

      // One object per user, overwritten in place, so an account never
      // accumulates orphaned files.
      const path = `${userId}/avatar.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) fail(uploadError.message);

      // The bucket is public and the path is stable, so the URL would be
      // cached across replacements without this cache-buster.
      const { data: url } = supabase.storage.from("avatars").getPublicUrl(path);
      await writeAvatarUrl(userId, `${url.publicUrl}?v=${Date.now()}`, setProfile);
    },
    [userId],
  );

  const removeAvatar = useCallback(async () => {
    if (!userId) fail("Not signed in.");
    const paths = Object.values(EXTENSIONS).map((ext) => `${userId}/avatar.${ext}`);
    const { error: removeError } = await supabase.storage.from("avatars").remove(paths);
    if (removeError) fail(removeError.message);
    await writeAvatarUrl(userId, null, setProfile);
  }, [userId]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      profile,
      loading,
      signUp,
      signIn,
      signOut,
      updateDisplayName,
      requestPasswordReset,
      updatePassword,
      uploadAvatar,
      removeAvatar,
    }),
    [
      session,
      profile,
      loading,
      signUp,
      signIn,
      signOut,
      updateDisplayName,
      requestPasswordReset,
      updatePassword,
      uploadAvatar,
      removeAvatar,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>.");
  return value;
}
