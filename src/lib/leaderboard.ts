import { supabase } from "./supabase";

/**
 * One row of the board. `rank` is dense enough to share: two players on the
 * same Elo get the same rank, and the next one down skips.
 */
export type LeaderboardRow = {
  rank: number;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  elo: number;
  answered: number;
  correct: number;
};

/**
 * The top `limit` players. Elo is folded server-side (see the leaderboard
 * migration) because RLS gives a caller no profile rows but their own — this
 * RPC is the one place other people's display names and avatars are readable,
 * and it is granted to `authenticated` only.
 */
export async function fetchLeaderboard(limit = 100): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase.rpc("leaderboard", { n: limit });
  if (error) throw new Error(`Could not load the leaderboard: ${error.message}`);
  return (data ?? []) as LeaderboardRow[];
}
