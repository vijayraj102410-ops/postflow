import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createPostSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/rate-limit";
import { enqueuePostJob } from "@/lib/queue";
import { executePostPublish } from "@/lib/publisher";
import { DEMO_POSTS } from "@/lib/demo-data";

export async function GET(request: NextRequest) {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const statusFilter = new URL(request.url).searchParams.get("status");

  if (demo) {
    const filtered = statusFilter ? DEMO_POSTS.filter((p) => p.status === statusFilter) : DEMO_POSTS;
    return NextResponse.json({ posts: filtered, demo: true });
  }

  const supabase = createServerSupabaseClient();
  let query = supabase
    .from("posts")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ posts: data || [] });
}

export async function POST(request: NextRequest) {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`create-post:${user.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Try again shortly." }, { status: 429 });
  }

  const body = await request.json();
  const parsed = createPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const initialStatuses: Record<string, any> = {};
  for (const p of input.platforms) {
    initialStatuses[p] = {
      status: input.mode === "schedule" ? "scheduled" : "uploading",
      progress: input.mode === "schedule" ? 0 : 10,
      updatedAt: new Date().toISOString()
    };
  }

  if (demo) {
    const mockId = `demo-${Date.now()}`;
    return NextResponse.json({
      demo: true,
      post: {
        id: mockId,
        user_id: user.id,
        video_url: input.videoUrl,
        video_storage_path: input.videoStoragePath ?? null,
        thumbnail_url: input.thumbnailUrl || null,
        duration_seconds: input.durationSeconds ?? 30,
        aspect_ratio: input.aspectRatio,
        file_size_bytes: input.fileSizeBytes ?? null,
        base_caption: input.baseCaption,
        platforms: input.platforms,
        youtube_config: input.youtubeConfig || {},
        instagram_config: input.instagramConfig || {},
        status: input.mode === "schedule" ? "scheduled" : "uploading",
        scheduled_at: input.scheduledAt || null,
        timezone: input.timezone,
        published_at: null,
        retry_count: 0,
        max_retries: 3,
        platform_statuses: initialStatuses,
        last_error: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    });
  }

  const supabase = createServerSupabaseClient();
  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      user_id: user.id,
      video_url: input.videoUrl,
      video_storage_path: input.videoStoragePath ?? null,
      thumbnail_url: input.thumbnailUrl || null,
      duration_seconds: input.durationSeconds ?? null,
      aspect_ratio: input.aspectRatio,
      file_size_bytes: input.fileSizeBytes ?? null,
      base_caption: input.baseCaption,
      platforms: input.platforms,
      youtube_config: input.youtubeConfig || {},
      instagram_config: input.instagramConfig || {},
      status: input.mode === "schedule" ? "scheduled" : "uploading",
      scheduled_at: input.mode === "schedule" ? input.scheduledAt : null,
      timezone: input.timezone,
      platform_statuses: initialStatuses
    })
    .select("*")
    .single();

  if (error || !post) {
    return NextResponse.json({ error: error?.message || "Failed to save post" }, { status: 500 });
  }

  if (input.mode === "schedule") {
    const jobId = await enqueuePostJob(post.id, input.scheduledAt);
    if (jobId) {
      await supabase.from("posts").update({ bullmq_job_id: jobId }).eq("id", post.id);
    }
  } else {
    // Publish immediately: enqueue to BullMQ if available, otherwise trigger async in-process
    const jobId = await enqueuePostJob(post.id, null);
    if (jobId) {
      await supabase.from("posts").update({ bullmq_job_id: jobId }).eq("id", post.id);
    } else {
      void executePostPublish(post.id).catch((err) =>
        console.error("[PostFlow] Direct publish error:", err)
      );
    }
  }

  return NextResponse.json({ post }, { status: 201 });
}
