import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/utils";

export async function getAuthenticatedUser() {
  if (isDemoMode()) {
    return {
      user: { id: "demo-user", email: "creator@postflow.app" },
      demo: true
    };
  }
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { user: null, demo: false };
  }
  return { user, demo: false };
}
