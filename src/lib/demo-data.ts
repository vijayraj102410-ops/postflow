import type { ConnectedAccount, PostRecord, UserSettings } from "@/types";

const now = Date.now();
const hour = 3600 * 1000;
const day = 24 * hour;

export const DEMO_ACCOUNTS: ConnectedAccount[] = [
  {
    id: "acc-yt-demo",
    user_id: "demo-user",
    platform: "youtube",
    platform_account_id: "UC_PostFlowDemo01",
    account_name: "Creator Studio",
    account_handle: "@creatorstudio",
    avatar_url: null,
    token_expires_at: new Date(now + 28 * day).toISOString(),
    scopes: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube.readonly"
    ],
    status: "connected",
    created_at: new Date(now - 14 * day).toISOString(),
    updated_at: new Date(now - 2 * hour).toISOString()
  },
  {
    id: "acc-ig-demo",
    user_id: "demo-user",
    platform: "instagram",
    platform_account_id: "17841400000123456",
    account_name: "Creator Reels",
    account_handle: "@creator.reels",
    avatar_url: null,
    token_expires_at: new Date(now + 45 * day).toISOString(),
    scopes: ["instagram_basic", "instagram_content_publish", "pages_show_list"],
    status: "connected",
    created_at: new Date(now - 10 * day).toISOString(),
    updated_at: new Date(now - 5 * hour).toISOString()
  }
];

export const DEMO_POSTS: PostRecord[] = [
  {
    id: "post-demo-1",
    user_id: "demo-user",
    video_url: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    video_storage_path: null,
    thumbnail_url: null,
    duration_seconds: 34,
    aspect_ratio: "9:16",
    file_size_bytes: 18400000,
    base_caption: "3 editing transitions that double your 9:16 retention in under 10 seconds.",
    platforms: ["youtube", "instagram"],
    youtube_config: {
      title: "3 Transitions That Double Retention #Shorts",
      description: "3 editing transitions that double your 9:16 retention in under 10 seconds.",
      tags: ["shorts", "editing", "retention"],
      visibility: "public",
      isShorts: true
    },
    instagram_config: {
      caption: "3 editing transitions that double your 9:16 retention in under 10 seconds.",
      hashtags: ["#reels", "#videoediting", "#creators", "#shorts"],
      shareToFeed: true
    },
    status: "scheduled",
    scheduled_at: new Date(now + 18 * hour).toISOString(),
    timezone: "Asia/Kolkata",
    published_at: null,
    retry_count: 0,
    max_retries: 3,
    platform_statuses: {
      youtube: { status: "scheduled", progress: 0 },
      instagram: { status: "scheduled", progress: 0 }
    },
    last_error: null,
    created_at: new Date(now - 3 * hour).toISOString(),
    updated_at: new Date(now - 3 * hour).toISOString()
  },
  {
    id: "post-demo-2",
    user_id: "demo-user",
    video_url: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    video_storage_path: null,
    thumbnail_url: null,
    duration_seconds: 48,
    aspect_ratio: "9:16",
    file_size_bytes: 24100000,
    base_caption: "Golden hour lighting setup using a single reflector + phone gimbal.",
    platforms: ["youtube", "instagram"],
    youtube_config: {
      title: "Golden Hour Phone Setup #Shorts",
      description: "Golden hour lighting setup using a single reflector + phone gimbal.",
      tags: ["filmmaking", "lighting", "shorts"],
      visibility: "public",
      isShorts: true
    },
    instagram_config: {
      caption: "Golden hour lighting setup using a single reflector + phone gimbal.",
      hashtags: ["#filmmaking", "#cinematography", "#reelsindia"],
      shareToFeed: true
    },
    status: "scheduled",
    scheduled_at: new Date(now + 3 * day).toISOString(),
    timezone: "Asia/Kolkata",
    published_at: null,
    retry_count: 0,
    max_retries: 3,
    platform_statuses: {
      youtube: { status: "scheduled", progress: 0 },
      instagram: { status: "scheduled", progress: 0 }
    },
    last_error: null,
    created_at: new Date(now - 1 * day).toISOString(),
    updated_at: new Date(now - 1 * day).toISOString()
  },
  {
    id: "post-demo-3",
    user_id: "demo-user",
    video_url: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    video_storage_path: null,
    thumbnail_url: null,
    duration_seconds: 27,
    aspect_ratio: "9:16",
    file_size_bytes: 14200000,
    base_caption: "How I batch-shoot 7 vertical videos in 90 minutes every Sunday.",
    platforms: ["youtube", "instagram"],
    youtube_config: {
      title: "Batch Shoot 7 Shorts in 90 Minutes",
      description: "My complete Sunday filming workflow.",
      tags: ["productivity", "youtube", "shorts"],
      visibility: "public",
      isShorts: true
    },
    instagram_config: {
      caption: "How I batch-shoot 7 vertical videos in 90 minutes every Sunday.",
      hashtags: ["#creatorworkflow", "#contentcreator", "#reels"],
      shareToFeed: true
    },
    status: "published",
    scheduled_at: new Date(now - 2 * day).toISOString(),
    timezone: "Asia/Kolkata",
    published_at: new Date(now - 2 * day).toISOString(),
    retry_count: 0,
    max_retries: 3,
    platform_statuses: {
      youtube: {
        status: "published",
        progress: 100,
        externalId: "demo_yt_901",
        liveUrl: "https://youtube.com/shorts/demo_yt_901"
      },
      instagram: {
        status: "published",
        progress: 100,
        externalId: "demo_ig_901",
        liveUrl: "https://www.instagram.com/reel/demo_ig_901/"
      }
    },
    last_error: null,
    created_at: new Date(now - 3 * day).toISOString(),
    updated_at: new Date(now - 2 * day).toISOString()
  },
  {
    id: "post-demo-4",
    user_id: "demo-user",
    video_url: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    video_storage_path: null,
    thumbnail_url: null,
    duration_seconds: 59,
    aspect_ratio: "9:16",
    file_size_bytes: 31500000,
    base_caption: "Quick audio EQ settings that make voiceovers pop on mobile speakers.",
    platforms: ["instagram"],
    youtube_config: {},
    instagram_config: {
      caption: "Quick audio EQ settings that make voiceovers pop on mobile speakers.",
      hashtags: ["#audioediting", "#voiceover", "#reels"],
      shareToFeed: true
    },
    status: "failed",
    scheduled_at: new Date(now - 5 * hour).toISOString(),
    timezone: "Asia/Kolkata",
    published_at: null,
    retry_count: 3,
    max_retries: 3,
    platform_statuses: {
      instagram: {
        status: "failed",
        progress: 40,
        error: "Instagram Graph API rate limit reached (Code 4). Click Retry to re-publish."
      }
    },
    last_error: "Instagram Graph API rate limit reached (Code 4). Click Retry to re-publish.",
    created_at: new Date(now - 8 * hour).toISOString(),
    updated_at: new Date(now - 5 * hour).toISOString()
  }
];

export const DEMO_SETTINGS: UserSettings = {
  email: "creator@postflow.app",
  full_name: "PostFlow Creator",
  default_timezone: "Asia/Kolkata",
  email_on_publish: true,
  email_on_failure: true
};
