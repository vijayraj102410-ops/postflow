import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { executePostPublish } from "@/lib/publisher";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  if (!process.env.CRON_SECRET || authHeader !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  // Fetch due scheduled posts OR failed posts eligible for retry (< max_retries)
  const { data: duePosts, error } = await admin
    .from("posts")
    .select("id, status, retry_count, max_retries")
    .or(`and(status.eq.scheduled,scheduled_at.lte.${nowIso}),and(status.eq.failed,retry_count.lt.3)`)
    .limit(10);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const processed: { id: string; ok: boolean; error?: string }[] = [];
  for (const row of duePosts || []) {
    try {
      await executePostPublish(row.id);
      processed.push({ id: row.id, ok: true });
    } catch (err: any) {
      processed.push({ id: row.id, ok: false, error: err.message });
    }
  }

  return NextResponse.json({ count: processed.length, processed });
}
