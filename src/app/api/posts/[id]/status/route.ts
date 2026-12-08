import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (demo) {
    return NextResponse.json({
      id: params.id,
      status: "published",
      platform_statuses: {
        youtube: {
          status: "published",
          progress: 100,
          externalId: "demo_yt_live",
          liveUrl: "https://youtube.com/shorts/demo_yt_live"
        },
        instagram: {
          status: "published",
          progress: 100,
          externalId: "demo_ig_live",
          liveUrl: "https://www.instagram.com/reel/demo_ig_live/"
        }
      }
    });
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("posts")
    .select("id, status, platform_statuses, last_error, published_at")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  return NextResponse.json(data);
}
