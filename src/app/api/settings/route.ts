import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateSettingsSchema } from "@/lib/validators";
import { DEMO_SETTINGS } from "@/lib/demo-data";

export async function GET() {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (demo) return NextResponse.json({ settings: DEMO_SETTINGS, demo: true });

  const supabase = createServerSupabaseClient();
  const { data } = await supabase
    .from("profiles")
    .select("email, full_name, default_timezone, email_on_publish, email_on_failure")
    .eq("id", user.id)
    .single();

  return NextResponse.json({
    settings: data || {
      email: user.email || "",
      full_name: null,
      default_timezone: "Asia/Kolkata",
      email_on_publish: true,
      email_on_failure: true
    }
  });
}

export async function PATCH(request: NextRequest) {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid settings" }, { status: 400 });
  }

  if (demo) return NextResponse.json({ settings: { ...DEMO_SETTINGS, ...parsed.data }, demo: true });

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("profiles")
    .upsert({
      id: user.id,
      email: user.email || "",
      ...parsed.data
    })
    .select("email, full_name, default_timezone, email_on_publish, email_on_failure")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ settings: data });
}
