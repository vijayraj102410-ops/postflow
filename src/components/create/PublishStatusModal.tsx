"use client";

import * as React from "react";
import confetti from "canvas-confetti";
import { CheckCircle2, ExternalLink, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { InstagramIcon, YouTubeIcon } from "@/components/ui/platform-icons";
import type { Platform, PlatformPublishState } from "@/types";

interface Props {
  open: boolean;
  postId: string | null;
  platforms: Platform[];
  demoMode: boolean;
  onClose: () => void;
}

export function PublishStatusModal({ open, postId, platforms, demoMode, onClose }: Props) {
  const [statuses, setStatuses] = React.useState<Partial<Record<Platform, PlatformPublishState>>>({});
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    if (!open || !postId) return;
    setDone(false);

    if (demoMode) {
      // Realistic multi-stage live simulation in Demo Mode
      const init: Partial<Record<Platform, PlatformPublishState>> = {};
      platforms.forEach((p) => (init[p] = { status: "uploading", progress: 25 }));
      setStatuses(init);

      const t1 = setTimeout(() => {
        const proc: Partial<Record<Platform, PlatformPublishState>> = {};
        platforms.forEach((p) => (proc[p] = { status: "processing", progress: 70 }));
        setStatuses(proc);
      }, 1100);

      const t2 = setTimeout(() => {
        const pub: Partial<Record<Platform, PlatformPublishState>> = {};
        platforms.forEach((p) => {
          pub[p] = {
            status: "published",
            progress: 100,
            liveUrl:
              p === "youtube"
                ? "https://youtube.com/shorts/demo_live_post"
                : "https://www.instagram.com/reel/demo_live_post/"
          };
        });
        setStatuses(pub);
        setDone(true);
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      }, 2400);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }

    // Live polling against /api/posts/[id]/status
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/posts/${postId}/status`);
        if (!res.ok) return;
        const data = await res.json();
        setStatuses(data.platform_statuses || {});
        if (["published", "partial", "failed"].includes(data.status)) {
          clearInterval(interval);
          setDone(true);
          if (data.status === "published" || data.status === "partial") {
            confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
          }
        }
      } catch {
        // ignore transient poll error
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [open, postId, platforms, demoMode]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-card w-full max-w-md p-6 space-y-5">
        <div>
          <h3 className="text-lg font-bold">{done ? "Publish Complete!" : "Publishing Your Video..."}</h3>
          <p className="text-xs text-muted-foreground">
            Live status per platform (uploading → processing → published)
          </p>
        </div>

        <div className="space-y-3">
          {platforms.map((platform) => {
            const st = statuses[platform] || { status: "uploading", progress: 15 };
            return (
              <div key={platform} className="rounded-xl border border-border/70 bg-secondary/40 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold text-sm capitalize">
                    {platform === "youtube" ? <YouTubeIcon /> : <InstagramIcon />}
                    {platform}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium capitalize">
                    {st.status === "published" && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                    {st.status === "failed" && <XCircle className="h-4 w-4 text-rose-400" />}
                    {["uploading", "processing"].includes(st.status) && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-pink-400" />
                    )}
                    <span>{st.status}</span>
                  </div>
                </div>

                <Progress value={st.progress} />

                {st.liveUrl && (
                  <a
                    href={st.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-pink-400 hover:underline"
                  >
                    Open Live Post <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {st.error && <p className="text-xs text-rose-400">{st.error}</p>}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <Button onClick={onClose} disabled={!done}>
            {done ? "Done" : "Working..."}
          </Button>
        </div>
      </div>
    </div>
  );
}
