import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEMO_ACCOUNTS } from "@/lib/demo-data";

export async function GET() {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (demo) {
    return NextResponse.json({ accounts: DEMO_ACCOUNTS, demo: true });
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("connected_accounts")
    .select(
      "id, user_id, platform, platform_account_id, account_name, account_handle, avatar_url, token_expires_at, scopes, status, created_at, updated_at"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ accounts: data || [] });
}
