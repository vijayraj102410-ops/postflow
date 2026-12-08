import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { enqueuePostJob } from "@/lib/queue";
import { executePostPublish } from "@/lib/publisher";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (demo) {
    return NextResponse.json({ retried: true, status: "published", demo: true });
  }

  const supabase = createServerSupabaseClient();
  const { data: post, error } = await supabase
    .from("posts")
    .select("*")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (error || !post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  await supabase
    .from("posts")
    .update({ status: "uploading", last_error: null })
    .eq("id", params.id);

  const jobId = await enqueuePostJob(params.id, null);
  if (!jobId) {
    void executePostPublish(params.id).catch((err) =>
      console.error("[PostFlow] Retry execution failed:", err)
    );
  }

  return NextResponse.json({ retried: true, jobId });
}
