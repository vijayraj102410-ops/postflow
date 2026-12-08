export type Platform = "youtube" | "instagram";

export type PostStatus =
  | "draft"
  | "scheduled"
  | "uploading"
  | "processing"
  | "published"
  | "partial"
  | "failed";

export type PlatformStepStatus =
  | "idle"
  | "scheduled"
  | "uploading"
  | "processing"
  | "published"
  | "failed";

export interface PlatformPublishState {
  status: PlatformStepStatus;
  progress: number;
  externalId?: string;
  liveUrl?: string;
  error?: string;
  updatedAt?: string;
}

export interface YouTubeConfig {
  title: string;
  description: string;
  tags: string[];
  visibility: "public" | "unlisted" | "private";
  isShorts: boolean;
}

export interface InstagramConfig {
  caption: string;
  hashtags: string[];
  coverUrl?: string;
  shareToFeed: boolean;
}

export interface ConnectedAccount {
  id: string;
  user_id: string;
  platform: Platform;
  platform_account_id: string;
  account_name: string;
  account_handle: string | null;
  avatar_url: string | null;
  token_expires_at: string | null;
  scopes: string[];
  status: "connected" | "expired" | "revoked";
  created_at: string;
  updated_at: string;
}

export interface PostRecord {
  id: string;
  user_id: string;
  video_url: string;
  video_storage_path: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  aspect_ratio: string | null;
  file_size_bytes: number | null;
  base_caption: string;
  platforms: Platform[];
  youtube_config: Partial<YouTubeConfig>;
  instagram_config: Partial<InstagramConfig>;
  status: PostStatus;
  scheduled_at: string | null;
  timezone: string;
  published_at: string | null;
  retry_count: number;
  max_retries: number;
  platform_statuses: Partial<Record<Platform, PlatformPublishState>>;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  email: string;
  full_name: string | null;
  default_timezone: string;
  email_on_publish: boolean;
  email_on_failure: boolean;
}
