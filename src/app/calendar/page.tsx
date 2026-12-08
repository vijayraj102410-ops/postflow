"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { ContentCalendar } from "@/components/calendar/ContentCalendar";
import { PostCard } from "@/components/dashboard/PostCard";
import { Skeleton } from "@/components/ui/skeleton";
import type { PostRecord } from "@/types";

export default function CalendarPage() {
  const [posts, setPosts] = React.useState<PostRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/posts")
      .then((r) => r.json())
      .then((d) => setPosts(d.posts || []))
      .catch(() => toast.error("Failed to load schedule"))
      .finally(() => setLoading(false));
  }, []);

  const handleReschedule = async (postId: string, newIso: string) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, scheduled_at: newIso } : p)));
    const res = await fetch(`/api/posts/${postId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledAt: newIso })
    });
    if (!res.ok) {
      toast.error("Failed to persist reschedule");
    }
  };

  const queue = posts
    .filter((p) => p.status === "scheduled" && p.scheduled_at)
    .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime());

  return (
    <AppShell>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Content Calendar</h1>
          <p className="text-sm text-muted-foreground">
            Drag and drop scheduled posts to reschedule across days (Asia/Kolkata default).
          </p>
        </div>

        {loading ? (
          <Skeleton className="h-[460px] rounded-2xl" />
        ) : (
          <ContentCalendar posts={posts} onReschedule={handleReschedule} />
        )}

        <div className="space-y-3">
          <h2 className="text-base font-bold">Publishing Queue ({queue.length})</h2>
          {queue.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </motion.div>
    </AppShell>
  );
}
