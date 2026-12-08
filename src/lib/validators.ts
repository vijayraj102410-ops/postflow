import { z } from "zod";

export const MEDIA_SPECS = {
  instagram: {
    maxDurationSeconds: 90,
    recommendedAspectRatio: "9:16",
    maxCaptionLength: 2200,
    maxHashtags: 30,
    allowedMimeTypes: ["video/mp4", "video/quicktime"],
    maxFileSizeBytes: 300 * 1024 * 1024 // 300 MB practical Reels limit
  },
  youtube: {
    shortsMaxDurationSeconds: 60,
    maxTitleLength: 100,
    maxDescriptionLength: 5000,
    maxTagsCount: 30,
    allowedMimeTypes: ["video/mp4", "video/quicktime", "video/webm"],
    maxFileSizeBytes: 500 * 1024 * 1024 // 500 MB Supabase bucket cap
  }
} as const;

export const youtubeConfigSchema = z.object({
  title: z.string().trim().min(1, "YouTube title is required").max(100, "Title max 100 chars"),
  description: z.string().max(5000, "Description max 5,000 chars").default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  visibility: z.enum(["public", "unlisted", "private"]).default("public"),
  isShorts: z.boolean().default(true)
});

export const instagramConfigSchema = z.object({
  caption: z.string().max(2200, "Instagram caption max 2,200 chars").default(""),
  hashtags: z
    .array(z.string().trim().regex(/^#?[A-Za-z0-9_]+$/, "Invalid hashtag"))
    .max(30, "Instagram allows up to 30 hashtags")
    .default([]),
  coverUrl: z.string().url().optional().or(z.literal("")),
  shareToFeed: z.boolean().default(true)
});

export const createPostSchema = z
  .object({
    videoUrl: z.string().url("Valid uploaded video URL is required"),
    videoStoragePath: z.string().optional().nullable(),
    thumbnailUrl: z.string().url().optional().nullable().or(z.literal("")),
    durationSeconds: z.number().positive().optional().nullable(),
    aspectRatio: z.string().default("9:16"),
    fileSizeBytes: z.number().nonnegative().optional().nullable(),
    baseCaption: z.string().max(5000).default(""),
    platforms: z.array(z.enum(["youtube", "instagram"])).min(1, "Select at least one platform"),
    youtubeConfig: youtubeConfigSchema.optional(),
    instagramConfig: instagramConfigSchema.optional(),
    mode: z.enum(["publish_now", "schedule"]),
    scheduledAt: z.string().datetime().optional().nullable(),
    timezone: z.string().default("Asia/Kolkata")
  })
  .superRefine((data, ctx) => {
    if (data.mode === "schedule") {
      if (!data.scheduledAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Scheduled date and time are required when scheduling a post",
          path: ["scheduledAt"]
        });
      } else if (new Date(data.scheduledAt).getTime() <= Date.now() + 30_000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Schedule time must be at least 1 minute in the future",
          path: ["scheduledAt"]
        });
      }
    }

    if (data.platforms.includes("instagram") && data.durationSeconds && data.durationSeconds > 90) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Instagram Reels must be 90 seconds or shorter",
        path: ["durationSeconds"]
      });
    }

    if (
      data.platforms.includes("youtube") &&
      data.youtubeConfig?.isShorts &&
      data.durationSeconds &&
      data.durationSeconds > 60
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "YouTube Shorts must be 60 seconds or shorter (disable Shorts toggle for longer videos)",
        path: ["durationSeconds"]
      });
    }
  });

export const reschedulePostSchema = z.object({
  scheduledAt: z.string().datetime(),
  timezone: z.string().optional()
});

export const updateSettingsSchema = z.object({
  default_timezone: z.string().min(2),
  email_on_publish: z.boolean(),
  email_on_failure: z.boolean()
});
