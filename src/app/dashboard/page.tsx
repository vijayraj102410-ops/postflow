"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { StatsGrid } from "@/components/dashboard/StatsGrid";
import { PostCard } from "@/components/dashboard/PostCard";
import type { PostRecord } from "@/types";

export default function DashboardPage() {
  const [posts, setPosts] = React.useState<PostRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<"upcoming" | "published" | "failed">("upcoming");

  const loadPosts = React.useCallback(async () => {
    try {
      const res = await fetch("/api/posts");
      const data = await res.json();
      setPosts(data.posts || []);
    } catch {
      toast.error("Failed to load posts.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleRetry = async (id: string) => {
    setRetryingId(id);
    try {
      const res = await fetch(`/api/posts/${id}/retry`, { method: "POST" });
      if (!res.ok) throw new Error("Retry failed");
      toast.success("Post queued for immediate retry!");
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: "published", last_error: null } : p))
      );
    } catch (err: any) {
      toast.error(err.message || "Could not retry post");
    } finally {
      setRetryingId(null);
    }
  };

  const upcoming = posts.filter((p) => p.status === "scheduled" || p.status === "uploading" || p.status === "processing");
  const published = posts.filter((p) => p.status === "published" || p.status === "partial");
  const failed = posts.filter((p) => p.status === "failed");

  const activeList = tab === "upcoming" ? upcoming : tab === "published" ? published : failed;

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Track scheduled Reels & Shorts, published history, and instant retries.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/create">
              <Plus className="h-4 w-4" /> Create Post
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : (
          <StatsGrid posts={posts} />
        )}

        <div className="flex items-center gap-2 border-b border-border/60 pb-3">
          {[
            { id: "upcoming", label: `Upcoming (${upcoming.length})` },
            { id: "published", label: `Published (${published.length})` },
            { id: "failed", label: `Failed (${failed.length})` }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                tab === t.id
                  ? "bg-brand-gradient text-white shadow"
                  : "bg-secondary/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : activeList.length === 0 ? (
          <EmptyState
            title={`No ${tab} posts yet`}
            description="Upload a 9:16 vertical video to publish to YouTube Shorts and Instagram Reels in one click."
            action={
              <Button asChild>
                <Link href="/create">
                  <Sparkles className="h-4 w-4" /> Create Your First Post
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {activeList.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onRetry={handleRetry}
                retrying={retryingId === post.id}
              />
            ))}
          </div>
        )}
      </motion.div>
    </AppShell>
  );
}
