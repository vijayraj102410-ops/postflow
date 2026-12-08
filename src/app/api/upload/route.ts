import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";

const uploadReqSchema = z.object({
  fileName: z.string().min(1).max(200),
  contentType: z.string().min(3),
  fileSize: z.number().positive().max(500 * 1024 * 1024, "Max file size is 500 MB"),
  kind: z.enum(["video", "thumbnail"]).default("video")
});

export async function POST(request: NextRequest) {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`upload:${user.id}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many uploads. Please wait a minute." }, { status: 429 });
  }

  const body = await request.json();
  const parsed = uploadReqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid upload request" },
      { status: 400 }
    );
  }

  const safeName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${user.id}/${parsed.data.kind}s/${Date.now()}-${safeName}`;

  if (demo) {
    return NextResponse.json({
      demo: true,
      storagePath,
      signedUrl: null,
      publicUrl:
        parsed.data.kind === "video"
          ? "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4"
          : ""
    });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.storage.from("media").createSignedUploadUrl(storagePath);
  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to create signed upload URL" },
      { status: 500 }
    );
  }

  const { data: pub } = admin.storage.from("media").getPublicUrl(storagePath);

  return NextResponse.json({
    storagePath,
    signedUrl: data.signedUrl,
    token: data.token,
    publicUrl: pub.publicUrl
  });
}
