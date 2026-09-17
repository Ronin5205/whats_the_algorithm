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

export type Profile = { id: string; display_name: string };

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
};

const AuthContext = createContext<AuthValue | null>(null);

/** Supabase errors are already user-readable; unwrap them into throwables. */
function fail(message: string): never {
  throw new Error(message);
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", userId)
    .maybeSingle();
  if (error) return null; // A missing profile must never lock the user out.
  return data;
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
        .select("id, display_name")
        .single();
      if (error) fail(error.message);
      setProfile(data);
    },
    [userId],
  );

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      profile,
      loading,
      signUp,
      signIn,
      signOut,
      updateDisplayName,
    }),
    [session, profile, loading, signUp, signIn, signOut, updateDisplayName],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>.");
  return value;
}
