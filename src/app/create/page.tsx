"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { CalendarClock, Check, Rocket } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { VideoUploader, type UploadedMediaState } from "@/components/create/VideoUploader";
import { PhonePreview } from "@/components/create/PhonePreview";
import { PostComposer } from "@/components/create/PostComposer";
import { SchedulePicker } from "@/components/create/SchedulePicker";
import { PublishStatusModal } from "@/components/create/PublishStatusModal";
import { InstagramIcon, YouTubeIcon } from "@/components/ui/platform-icons";
import { cn, isDemoMode } from "@/lib/utils";
import type { InstagramConfig, Platform, YouTubeConfig } from "@/types";

export default function CreatePage() {
  const [media, setMedia] = React.useState<UploadedMediaState | null>(null);
  const [baseCaption, setBaseCaption] = React.useState("");
  const [platforms, setPlatforms] = React.useState<Platform[]>(["youtube", "instagram"]);
  const [ytConfig, setYtConfig] = React.useState<YouTubeConfig>({
    title: "",
    description: "",
    tags: ["shorts"],
    visibility: "public",
    isShorts: true
  });
  const [igConfig, setIgConfig] = React.useState<InstagramConfig>({
    caption: "",
    hashtags: ["#reels", "#shorts"],
    shareToFeed: true
  });
  const [mode, setMode] = React.useState<"publish_now" | "schedule">("publish_now");
  const [scheduledLocal, setScheduledLocal] = React.useState("");
  const [timezone, setTimezone] = React.useState("Asia/Kolkata");
  const [submitting, setSubmitting] = React.useState(false);

  const [statusModalOpen, setStatusModalOpen] = React.useState(false);
  const [activePostId, setActivePostId] = React.useState<string | null>(null);

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const handleSubmit = async () => {
    if (!media) {
      toast.error("Please upload a video first.");
      return;
    }
    if (platforms.length === 0) {
      toast.error("Select YouTube, Instagram, or Both.");
      return;
    }
    if (mode === "schedule" && !scheduledLocal) {
      toast.error("Choose a schedule date & time.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: media.remoteVideoUrl,
          videoStoragePath: media.storagePath,
          thumbnailUrl: media.thumbnailUrl.startsWith("http") ? media.thumbnailUrl : "",
          durationSeconds: media.durationSeconds,
          aspectRatio: media.aspectRatio,
          fileSizeBytes: media.fileSize,
          baseCaption,
          platforms,
          youtubeConfig: platforms.includes("youtube")
            ? {
                ...ytConfig,
                title: ytConfig.title || baseCaption.slice(0, 95) || media.fileName.replace(/\.[^.]+$/, "")
              }
            : undefined,
          instagramConfig: platforms.includes("instagram")
            ? {
                ...igConfig,
                caption: igConfig.caption || baseCaption
              }
            : undefined,
          mode,
          scheduledAt: mode === "schedule" ? new Date(scheduledLocal).toISOString() : null,
          timezone
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit post");
      }

      if (mode === "schedule") {
        toast.success("Post scheduled! Background worker will publish automatically.");
      } else {
        setActivePostId(data.post.id);
        setStatusModalOpen(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Publish failed");
    } finally {
      setSubmitting(false);
    }
  };

  const bothSelected = platforms.includes("youtube") && platforms.includes("instagram");

  return (
    <AppShell>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Create & Publish</h1>
          <p className="text-sm text-muted-foreground">
            Upload once, customize per platform, and publish or schedule to YouTube & Instagram.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Upload + Composer + Platforms + Schedule */}
          <div className="space-y-5 lg:col-span-8">
            <VideoUploader media={media} onChange={setMedia} />

            {/* Platform Selection Checkboxes + Both toggle */}
            <div className="glass-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Destination Platforms</h2>
                <button
                  type="button"
                  onClick={() => setPlatforms(bothSelected ? [] : ["youtube", "instagram"])}
                  className="text-xs font-semibold text-pink-400 hover:underline"
                >
                  {bothSelected ? "Clear All" : "Select Both"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "youtube" as Platform, label: "YouTube Shorts", icon: YouTubeIcon },
                  { id: "instagram" as Platform, label: "Instagram Reels", icon: InstagramIcon }
                ].map((item) => {
                  const selected = platforms.includes(item.id);
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => togglePlatform(item.id)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border p-3.5 text-left transition-all",
                        selected
                          ? "border-pink-500 bg-brand-subtle"
                          : "border-border bg-secondary/30 opacity-75 hover:opacity-100"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-5 w-5" />
                        <span className="text-sm font-semibold">{item.label}</span>
                      </div>
                      <div
                        className={cn(
                          "flex h-5 w-5 items-center justify-center rounded-md border",
                          selected ? "border-pink-500 bg-pink-500 text-white" : "border-muted-foreground/40"
                        )}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <PostComposer
              baseCaption={baseCaption}
              onBaseCaptionChange={setBaseCaption}
              ytConfig={ytConfig}
              onYtChange={setYtConfig}
              igConfig={igConfig}
              onIgChange={setIgConfig}
            />

            {/* Publish Mode Toggle */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode("publish_now")}
                className={cn(
                  "rounded-2xl border p-4 text-left transition-all",
                  mode === "publish_now"
                    ? "border-pink-500 bg-brand-subtle"
                    : "border-border bg-secondary/30"
                )}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Rocket className="h-4 w-4 text-pink-400" />
                  Publish Now
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Instant one-click cross-posting</p>
              </button>
              <button
                type="button"
                onClick={() => setMode("schedule")}
                className={cn(
                  "rounded-2xl border p-4 text-left transition-all",
                  mode === "schedule"
                    ? "border-purple-500 bg-brand-subtle"
                    : "border-border bg-secondary/30"
                )}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <CalendarClock className="h-4 w-4 text-purple-400" />
                  Schedule Later
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Auto-publish at peak time (IST)</p>
              </button>
            </div>

            {mode === "schedule" && (
              <SchedulePicker
                scheduledLocal={scheduledLocal}
                onScheduledLocalChange={setScheduledLocal}
                timezone={timezone}
                onTimezoneChange={setTimezone}
              />
            )}

            <Button
              size="lg"
              className="w-full h-14 text-base font-bold rounded-2xl"
              disabled={submitting}
              onClick={handleSubmit}
            >
              {mode === "publish_now" ? (
                <>
                  <Rocket className="h-5 w-5" />
                  {submitting ? "Starting Publish..." : "Publish Now"}
                </>
              ) : (
                <>
                  <CalendarClock className="h-5 w-5" />
                  {submitting ? "Scheduling..." : "Schedule Post"}
                </>
              )}
            </Button>
          </div>

          {/* Right Column: Sticky 9:16 Preview */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-6 glass-card p-5">
              <PhonePreview
                videoUrl={media?.localPreviewUrl}
                thumbnailUrl={media?.thumbnailUrl}
                title={ytConfig.title || baseCaption}
                caption={igConfig.caption || baseCaption}
                hashtags={igConfig.hashtags}
              />
            </div>
          </div>
        </div>
      </motion.div>

      <PublishStatusModal
        open={statusModalOpen}
        postId={activePostId}
        platforms={platforms}
        demoMode={isDemoMode()}
        onClose={() => setStatusModalOpen(false)}
      />
    </AppShell>
  );
}
