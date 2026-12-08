"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Film, ImagePlus, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn, formatBytes, formatDuration } from "@/lib/utils";
import { MEDIA_SPECS } from "@/lib/validators";

export interface UploadedMediaState {
  localPreviewUrl: string;
  remoteVideoUrl: string;
  storagePath: string | null;
  fileName: string;
  fileSize: number;
  durationSeconds: number;
  aspectRatio: string;
  thumbnailUrl: string;
  extractedFrames: string[];
}

interface Props {
  media: UploadedMediaState | null;
  onChange: (media: UploadedMediaState | null) => void;
}

export function VideoUploader({ media, onChange }: Props) {
  const [dragging, setDragging] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploading, setUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const thumbInputRef = React.useRef<HTMLInputElement>(null);

  const extractFramesFromVideo = async (videoUrl: string, duration: number): Promise<string[]> => {
    return new Promise((resolve) => {
      const video = document.createElement("video");
      video.src = videoUrl;
      video.muted = true;
      video.playsInline = true;
      video.crossOrigin = "anonymous";

      const frames: string[] = [];
      const count = 6;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      video.onloadeddata = async () => {
        canvas.width = 270;
        canvas.height = 480;
        for (let i = 0; i < count; i++) {
          const targetTime = Math.min(duration - 0.1, Math.max(0.1, (duration / (count + 1)) * (i + 1)));
          await new Promise<void>((res) => {
            video.currentTime = targetTime;
            video.onseeked = () => {
              if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                frames.push(canvas.toDataURL("image/jpeg", 0.78));
              }
              res();
            };
          });
        }
        resolve(frames);
      };
      video.onerror = () => resolve([]);
    });
  };

  const inspectVideo = (url: string): Promise<{ duration: number; width: number; height: number }> =>
    new Promise((resolve, reject) => {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.src = url;
      v.onloadedmetadata = () =>
        resolve({ duration: v.duration || 0, width: v.videoWidth || 1080, height: v.videoHeight || 1920 });
      v.onerror = () => reject(new Error("Could not read video metadata. Ensure it is MP4/H.264."));
    });

  const handleVideoFile = async (file: File) => {
    if (!file.type.startsWith("video/")) {
      toast.error("Please upload an MP4 or MOV video file.");
      return;
    }
    if (file.size > MEDIA_SPECS.youtube.maxFileSizeBytes) {
      toast.error("File exceeds 500 MB upload limit.");
      return;
    }

    const localUrl = URL.createObjectURL(file);
    setUploading(true);
    setUploadProgress(8);

    try {
      const meta = await inspectVideo(localUrl);
      const ratio = meta.width / meta.height;
      const aspectRatio = Math.abs(ratio - 9 / 16) < 0.12 ? "9:16" : `${meta.width}:${meta.height}`;

      const frames = await extractFramesFromVideo(localUrl, meta.duration);
      setUploadProgress(30);

      // Request signed upload URL from API
      const signRes = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          fileSize: file.size,
          kind: "video"
        })
      });
      const signData = await signRes.json();
      if (!signRes.ok) throw new Error(signData.error || "Failed to initialize upload");

      // Upload via XMLHttpRequest for real progress events (supports large files)
      if (signData.signedUrl && !signData.demo) {
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", signData.signedUrl, true);
          xhr.setRequestHeader("Content-Type", file.type);
          xhr.upload.onprogress = (ev) => {
            if (ev.lengthComputable) {
              setUploadProgress(Math.round(30 + (ev.loaded / ev.total) * 70));
            }
          };
          xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed")));
          xhr.onerror = () => reject(new Error("Network error during upload"));
          xhr.send(file);
        });
      } else {
        // Smooth simulated progress in Demo Mode
        for (const step of [55, 80, 100]) {
          await new Promise((r) => setTimeout(r, 180));
          setUploadProgress(step);
        }
      }

      onChange({
        localPreviewUrl: localUrl,
        remoteVideoUrl: signData.publicUrl,
        storagePath: signData.storagePath,
        fileName: file.name,
        fileSize: file.size,
        durationSeconds: Math.round(meta.duration),
        aspectRatio,
        thumbnailUrl: frames[0] || "",
        extractedFrames: frames
      });

      toast.success("Video uploaded and thumbnail frames extracted!");
    } catch (err: any) {
      toast.error(err.message || "Video upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleCustomThumb = (file: File) => {
    if (!media) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ ...media, thumbnailUrl: reader.result });
        toast.success("Custom cover image selected.");
      }
    };
    reader.readAsDataURL(file);
  };

  const warnings: string[] = [];
  if (media) {
    if (media.aspectRatio !== "9:16") {
      warnings.push(`Detected ${media.aspectRatio} aspect ratio — 9:16 vertical is recommended for Reels & Shorts.`);
    }
    if (media.durationSeconds > 90) {
      warnings.push("Video exceeds 90s Instagram Reels maximum duration.");
    } else if (media.durationSeconds > 60) {
      warnings.push("Video exceeds 60s YouTube Shorts limit (turn off Shorts toggle for standard YouTube upload).");
    }
  }

  return (
    <div className="space-y-4">
      {!media ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleVideoFile(file);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "glass-card cursor-pointer border-2 border-dashed p-8 text-center transition-all",
            dragging
              ? "border-pink-500 bg-pink-500/10 scale-[1.01]"
              : "border-border hover:border-purple-500/60"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleVideoFile(f);
            }}
          />
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-subtle text-pink-500">
            <UploadCloud className="h-7 w-7" />
          </div>
          <p className="text-base font-semibold">Drag & drop your vertical video</p>
          <p className="mt-1 text-xs text-muted-foreground">
            MP4 (H.264) or MOV • 9:16 vertical • Up to 90s for Reels / 60s for Shorts
          </p>
          <Button type="button" variant="secondary" size="sm" className="mt-4">
            Browse Files
          </Button>

          {uploading && (
            <div className="mt-5 space-y-2 text-left">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Uploading & extracting frames...</span>
                <span>{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} />
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card p-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-purple-400">
                <Film className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{media.fileName}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{formatBytes(media.fileSize)}</span>
                  <span>•</span>
                  <span>{formatDuration(media.durationSeconds)}</span>
                  <Badge variant={media.aspectRatio === "9:16" ? "success" : "warning"}>
                    {media.aspectRatio}
                  </Badge>
                </div>
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={() => onChange(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {warnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1">
              {warnings.map((w) => (
                <p key={w} className="flex items-center gap-2 text-xs text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {w}
                </p>
              ))}
            </div>
          )}

          {/* Auto-extracted Thumbnail Picker + Custom Upload */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Cover / Thumbnail Frame
              </span>
              <button
                type="button"
                onClick={() => thumbInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-medium text-pink-400 hover:text-pink-300"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Upload Custom
              </button>
              <input
                ref={thumbInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleCustomThumb(f);
                }}
              />
            </div>

            <div className="grid grid-cols-6 gap-2">
              {media.extractedFrames.map((frame, idx) => {
                const selected = media.thumbnailUrl === frame;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onChange({ ...media, thumbnailUrl: frame })}
                    className={cn(
                      "relative aspect-[9/16] overflow-hidden rounded-lg border-2 transition-all",
                      selected ? "border-pink-500 ring-2 ring-pink-500/40" : "border-transparent opacity-75 hover:opacity-100"
                    )}
                  >
                    <img src={frame} alt={`Frame ${idx + 1}`} className="h-full w-full object-cover" />
                    {selected && (
                      <CheckCircle2 className="absolute right-1 top-1 h-4 w-4 text-pink-500 drop-shadow" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
