import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { reschedulePostSchema } from "@/lib/validators";
import { cancelScheduledJob, enqueuePostJob } from "@/lib/queue";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = reschedulePostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid schedule" }, { status: 400 });
  }

  if (demo) {
    return NextResponse.json({
      demo: true,
      id: params.id,
      scheduled_at: parsed.data.scheduledAt
    });
  }

  const supabase = createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("posts")
    .select("id, bullmq_job_id")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (!existing) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  await cancelScheduledJob(existing.bullmq_job_id);
  const newJobId = await enqueuePostJob(params.id, parsed.data.scheduledAt);

  const { data: updated, error } = await supabase
    .from("posts")
    .update({
      scheduled_at: parsed.data.scheduledAt,
      ...(parsed.data.timezone ? { timezone: parsed.data.timezone } : {}),
      status: "scheduled",
      bullmq_job_id: newJobId
    })
    .eq("id", params.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ post: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (demo) return NextResponse.json({ deleted: true, demo: true });

  const supabase = createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("posts")
    .select("bullmq_job_id")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single();

  if (existing?.bullmq_job_id) {
    await cancelScheduledJob(existing.bullmq_job_id);
  }

  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", params.id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}
