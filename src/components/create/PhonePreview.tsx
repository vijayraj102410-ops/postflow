"use client";

import * as React from "react";
import { Heart, MessageCircle, Share2, Play } from "lucide-react";
import { InstagramIcon, YouTubeIcon } from "@/components/ui/platform-icons";
import { cn } from "@/lib/utils";

interface Props {
  videoUrl?: string;
  thumbnailUrl?: string;
  title: string;
  caption: string;
  hashtags: string[];
}

export function PhonePreview({ videoUrl, thumbnailUrl, title, caption, hashtags }: Props) {
  const [mode, setMode] = React.useState<"instagram" | "youtube">("instagram");

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 inline-flex rounded-xl border border-border bg-secondary/50 p-1">
        <button
          type="button"
          onClick={() => setMode("instagram")}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
            mode === "instagram" ? "bg-background shadow text-foreground" : "text-muted-foreground"
          )}
        >
          <InstagramIcon className="h-3.5 w-3.5" />
          Reels Preview
        </button>
        <button
          type="button"
          onClick={() => setMode("youtube")}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
            mode === "youtube" ? "bg-background shadow text-foreground" : "text-muted-foreground"
          )}
        >
          <YouTubeIcon className="h-3.5 w-3.5" />
          Shorts Preview
        </button>
      </div>

      {/* 9:16 Phone Shell */}
      <div className="relative aspect-[9/16] w-full max-w-[270px] overflow-hidden rounded-[2rem] border-4 border-zinc-800 bg-zinc-950 shadow-2xl">
        {videoUrl ? (
          <video
            src={videoUrl}
            poster={thumbnailUrl || undefined}
            controls
            playsInline
            loop
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-purple-950/60 via-zinc-950 to-orange-950/40 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
              <Play className="h-5 w-5 text-white/70" />
            </div>
            <p className="mt-3 text-xs font-medium text-zinc-400">9:16 Vertical Preview</p>
            <p className="mt-1 text-[11px] text-zinc-500">Upload a video to preview live framing</p>
          </div>
        )}

        {/* Overlay HUD */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4 pt-12 text-white">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-bold">
                {mode === "youtube" ? "@creatorstudio" : "@creator.reels"}
              </p>
              <p className="line-clamp-2 text-[11px] leading-snug text-white/90">
                {mode === "youtube"
                  ? title || caption || "Your YouTube Shorts title appears here..."
                  : caption || "Your Instagram Reels caption appears here..."}
              </p>
              {mode === "instagram" && hashtags.length > 0 && (
                <p className="line-clamp-1 text-[10px] text-pink-300">{hashtags.join(" ")}</p>
              )}
            </div>
            <div className="flex flex-col items-center gap-3 text-white/90">
              <Heart className="h-4 w-4" />
              <MessageCircle className="h-4 w-4" />
              <Share2 className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
