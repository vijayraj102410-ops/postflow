"use client";

import * as React from "react";
import { Hash, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { InstagramIcon, YouTubeIcon } from "@/components/ui/platform-icons";
import { cn } from "@/lib/utils";
import type { InstagramConfig, YouTubeConfig } from "@/types";

const HASHTAG_PACKS: Record<string, string[]> = {
  "Viral Reels": ["#reels", "#reelsindia", "#trending", "#explorepage", "#viralreels"],
  "YouTube Shorts": ["#shorts", "#youtubeshorts", "#shortsvideo", "#creator"],
  "Filmmaking": ["#videoediting", "#filmmaking", "#cinematography", "#colorgrading"],
  "Tech & AI": ["#tech", "#aitools", "#productivity", "#automation"]
};

interface Props {
  baseCaption: string;
  onBaseCaptionChange: (val: string) => void;
  ytConfig: YouTubeConfig;
  onYtChange: (val: YouTubeConfig) => void;
  igConfig: InstagramConfig;
  onIgChange: (val: InstagramConfig) => void;
}

export function PostComposer({
  baseCaption,
  onBaseCaptionChange,
  ytConfig,
  onYtChange,
  igConfig,
  onIgChange
}: Props) {
  const [tab, setTab] = React.useState<"unified" | "youtube" | "instagram">("unified");
  const [tagInput, setTagInput] = React.useState("");

  const syncBaseCaption = (val: string) => {
    onBaseCaptionChange(val);
    // Keep platform overrides synced unless user customized them differently
    if (!ytConfig.title || ytConfig.title === baseCaption.slice(0, 95)) {
      onYtChange({ ...ytConfig, title: val.slice(0, 95), description: val });
    }
    if (!igConfig.caption || igConfig.caption === baseCaption) {
      onIgChange({ ...igConfig, caption: val });
    }
  };

  const addHashtags = (tags: string[]) => {
    const merged = Array.from(new Set([...igConfig.hashtags, ...tags])).slice(0, 30);
    onIgChange({ ...igConfig, hashtags: merged });
  };

  const addYtTag = () => {
    const clean = tagInput.trim().replace(/^#/, "");
    if (!clean) return;
    const next = Array.from(new Set([...ytConfig.tags, clean])).slice(0, 30);
    onYtChange({ ...ytConfig, tags: next });
    setTagInput("");
  };

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Composer & Platform Overrides</h2>
        <div className="inline-flex rounded-xl bg-secondary/60 p-1 text-xs font-medium">
          {[
            { id: "unified", label: "All Platforms" },
            { id: "youtube", label: "YouTube" },
            { id: "instagram", label: "Instagram" }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={cn(
                "rounded-lg px-3 py-1.5 transition-all",
                tab === t.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "unified" && (
        <div className="space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label className="font-medium text-muted-foreground">Master Caption</label>
              <span className={cn(baseCaption.length > 2200 ? "text-rose-400" : "text-muted-foreground")}>
                {baseCaption.length} / 2,200
              </span>
            </div>
            <Textarea
              rows={4}
              placeholder="Write one caption — PostFlow automatically adapts it to YouTube Shorts & Instagram Reels..."
              value={baseCaption}
              onChange={(e) => syncBaseCaption(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-pink-400" />
              One-Click Hashtag Packs
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(HASHTAG_PACKS).map(([packName, tags]) => (
                <button
                  key={packName}
                  type="button"
                  onClick={() => addHashtags(tags)}
                  className="rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-300 hover:bg-purple-500/20 transition-colors"
                >
                  + {packName}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "youtube" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-secondary/40 p-3">
            <div className="flex items-center gap-2">
              <YouTubeIcon className="h-5 w-5" />
              <div>
                <p className="text-sm font-semibold">Publish as YouTube Short</p>
                <p className="text-xs text-muted-foreground">Appends #Shorts and enforces 60s max duration</p>
              </div>
            </div>
            <Switch
              checked={ytConfig.isShorts}
              onCheckedChange={(checked) => onYtChange({ ...ytConfig, isShorts: checked })}
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <label className="font-medium text-muted-foreground">Video Title</label>
              <span className={ytConfig.title.length > 100 ? "text-rose-400" : "text-muted-foreground"}>
                {ytConfig.title.length} / 100
              </span>
            </div>
            <Input
              maxLength={100}
              placeholder="Hook-driven YouTube title..."
              value={ytConfig.title}
              onChange={(e) => onYtChange({ ...ytConfig, title: e.target.value })}
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <label className="font-medium text-muted-foreground">Description</label>
              <span className="text-muted-foreground">{ytConfig.description.length} / 5,000</span>
            </div>
            <Textarea
              rows={3}
              value={ytConfig.description}
              onChange={(e) => onYtChange({ ...ytConfig, description: e.target.value })}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Visibility</label>
              <select
                value={ytConfig.visibility}
                onChange={(e) =>
                  onYtChange({ ...ytConfig, visibility: e.target.value as YouTubeConfig["visibility"] })
                }
                className="flex h-10 w-full rounded-xl border border-input bg-background/60 px-3 text-sm"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Add Tag</label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. filmmaking"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addYtTag();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={addYtTag}
                  className="rounded-xl bg-secondary px-3 text-xs font-semibold hover:bg-secondary/80"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {ytConfig.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {ytConfig.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() =>
                    onYtChange({ ...ytConfig, tags: ytConfig.tags.filter((t) => t !== tag) })
                  }
                >
                  {tag} ×
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "instagram" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-secondary/40 p-3">
            <div className="flex items-center gap-2">
              <InstagramIcon className="h-5 w-5" />
              <div>
                <p className="text-sm font-semibold">Share Reel to Main Feed</p>
                <p className="text-xs text-muted-foreground">Shows on both Reels tab and Profile Grid</p>
              </div>
            </div>
            <Switch
              checked={igConfig.shareToFeed}
              onCheckedChange={(checked) => onIgChange({ ...igConfig, shareToFeed: checked })}
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <label className="font-medium text-muted-foreground">Instagram Caption</label>
              <span className={igConfig.caption.length > 2200 ? "text-rose-400" : "text-muted-foreground"}>
                {igConfig.caption.length} / 2,200
              </span>
            </div>
            <Textarea
              rows={3}
              value={igConfig.caption}
              onChange={(e) => onIgChange({ ...igConfig, caption: e.target.value })}
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="flex items-center gap-1 font-medium text-muted-foreground">
                <Hash className="h-3.5 w-3.5" />
                Hashtags ({igConfig.hashtags.length} / 30)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {igConfig.hashtags.map((h) => (
                <Badge
                  key={h}
                  variant="default"
                  className="cursor-pointer"
                  onClick={() =>
                    onIgChange({ ...igConfig, hashtags: igConfig.hashtags.filter((x) => x !== h) })
                  }
                >
                  {h} ×
                </Badge>
              ))}
              {igConfig.hashtags.length === 0 && (
                <p className="text-xs text-muted-foreground">Click a Hashtag Pack in All Platforms to populate.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
