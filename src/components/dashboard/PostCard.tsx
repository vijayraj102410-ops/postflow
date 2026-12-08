"use client";

import { ExternalLink, RefreshCw, Clock, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InstagramIcon, YouTubeIcon } from "@/components/ui/platform-icons";
import { formatInTimezone } from "@/lib/utils";
import type { PostRecord } from "@/types";

interface Props {
  post: PostRecord;
  onRetry?: (id: string) => void;
  retrying?: boolean;
}

export function PostCard({ post, onRetry, retrying }: Props) {
  const title = post.youtube_config?.title || post.base_caption?.slice(0, 70) || "Untitled Video";
  const badgeVariant =
    post.status === "published"
      ? "success"
      : post.status === "failed"
      ? "destructive"
      : post.status === "scheduled"
      ? "default"
      : "warning";

  return (
    <div className="glass-card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={badgeVariant} className="capitalize">
            {post.status}
          </Badge>
          <div className="flex items-center gap-1.5">
            {post.platforms.includes("youtube") && <YouTubeIcon />}
            {post.platforms.includes("instagram") && <InstagramIcon />}
          </div>
          {post.scheduled_at && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {formatInTimezone(post.scheduled_at, post.timezone || "Asia/Kolkata")}
            </span>
          )}
        </div>

        <p className="truncate text-sm font-semibold">{title}</p>

        {post.last_error && (
          <p className="flex items-start gap-1.5 text-xs text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            <span>{post.last_error}</span>
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-1">
          {post.platform_statuses?.youtube?.liveUrl && (
            <a
              href={post.platform_statuses.youtube.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-red-400 hover:underline"
            >
              YouTube Live <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {post.platform_statuses?.instagram?.liveUrl && (
            <a
              href={post.platform_statuses.instagram.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-pink-400 hover:underline"
            >
              Instagram Live <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {post.status === "failed" && onRetry && (
        <Button
          size="sm"
          variant="outline"
          disabled={retrying}
          onClick={() => onRetry(post.id)}
          className="shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
          Retry
        </Button>
      )}
    </div>
  );
}
