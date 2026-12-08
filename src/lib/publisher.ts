import { createAdminClient } from "@/lib/supabase/admin";
import { publishToYouTube } from "@/lib/platforms/youtube";
import { publishToInstagram } from "@/lib/platforms/instagram";
import { sendPostNotificationEmail } from "@/lib/notifications/email";
import type { InstagramConfig, Platform, PlatformPublishState, YouTubeConfig } from "@/types";

export async function executePostPublish(postId: string) {
  const admin = createAdminClient();

  const { data: post, error: postErr } = await admin
    .from("posts")
    .select("*")
    .eq("id", postId)
    .single();

  if (postErr || !post) {
    throw new Error(`Post ${postId} not found.`);
  }

  const platforms: Platform[] = post.platforms || [];
  const platformStatuses: Record<string, PlatformPublishState> = {
    ...(post.platform_statuses || {})
  };

  await admin.from("posts").update({ status: "uploading", last_error: null }).eq("id", postId);

  const { data: accounts } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("user_id", post.user_id)
    .in("platform", platforms);

  const accountByPlatform = new Map<string, any>();
  for (const acc of accounts || []) {
    accountByPlatform.set(acc.platform, acc);
  }

  const updatePlatformState = async (platform: Platform, patch: Partial<PlatformPublishState>) => {
    platformStatuses[platform] = {
      ...(platformStatuses[platform] || { status: "uploading", progress: 10 }),
      ...patch,
      updatedAt: new Date().toISOString()
    };
    await admin.from("posts").update({ platform_statuses: platformStatuses }).eq("id", postId);
  };

  const results = await Promise.allSettled(
    platforms.map(async (platform) => {
      const account = accountByPlatform.get(platform);
      if (!account || account.status !== "connected") {
        throw new Error(`${platform} account is not connected or token has expired.`);
      }

      await updatePlatformState(platform, { status: "uploading", progress: 15, error: undefined });

      if (platform === "youtube") {
        const ytConfig: YouTubeConfig = {
          title: post.youtube_config?.title || post.base_caption?.slice(0, 95) || "Untitled Short",
          description: post.youtube_config?.description || post.base_caption || "",
          tags: post.youtube_config?.tags || [],
          visibility: post.youtube_config?.visibility || "public",
          isShorts: post.youtube_config?.isShorts ?? true
        };

        const published = await publishToYouTube({
          accountRow: account,
          videoUrl: post.video_url,
          thumbnailUrl: post.thumbnail_url,
          config: ytConfig,
          onProgress: async (stage, pct) => {
            await updatePlatformState("youtube", { status: stage, progress: pct });
          }
        });

        await updatePlatformState("youtube", {
          status: "published",
          progress: 100,
          externalId: published.externalId,
          liveUrl: published.liveUrl
        });
        return { platform: "YouTube", url: published.liveUrl };
      }

      const igConfig: InstagramConfig = {
        caption: post.instagram_config?.caption || post.base_caption || "",
        hashtags: post.instagram_config?.hashtags || [],
        coverUrl: post.instagram_config?.coverUrl || post.thumbnail_url || undefined,
        shareToFeed: post.instagram_config?.shareToFeed ?? true
      };

      const published = await publishToInstagram({
        accountRow: account,
        videoUrl: post.video_url,
        thumbnailUrl: post.thumbnail_url,
        config: igConfig,
        onProgress: async (stage, pct) => {
          await updatePlatformState("instagram", { status: stage, progress: pct });
        }
      });

      await updatePlatformState("instagram", {
        status: "published",
        progress: 100,
        externalId: published.externalId,
        liveUrl: published.liveUrl
      });
      return { platform: "Instagram", url: published.liveUrl };
    })
  );

  const liveLinks: { platform: string; url: string }[] = [];
  const errors: string[] = [];

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const platform = platforms[i];
    if (r.status === "fulfilled") {
      liveLinks.push(r.value);
      await admin.from("publish_logs").insert({
        post_id: postId,
        user_id: post.user_id,
        platform,
        level: "success",
        message: `Published successfully to ${platform}`,
        details: { url: r.value.url }
      });
    } else {
      const msg = r.reason instanceof Error ? r.reason.message : String(r.reason);
      errors.push(`${platform}: ${msg}`);
      await updatePlatformState(platform, { status: "failed", error: msg });
      await admin.from("publish_logs").insert({
        post_id: postId,
        user_id: post.user_id,
        platform,
        level: "error",
        message: msg
      });
    }
  }

  const finalStatus =
    errors.length === 0
      ? "published"
      : liveLinks.length > 0
      ? "partial"
      : "failed";

  await admin
    .from("posts")
    .update({
      status: finalStatus,
      published_at: liveLinks.length > 0 ? new Date().toISOString() : null,
      last_error: errors.length > 0 ? errors.join(" | ") : null,
      retry_count: errors.length > 0 ? (post.retry_count || 0) + 1 : post.retry_count,
      platform_statuses: platformStatuses
    })
    .eq("id", postId);

  // Send email notification according to user preferences
  const { data: profile } = await admin
    .from("profiles")
    .select("email, email_on_publish, email_on_failure")
    .eq("id", post.user_id)
    .single();

  const title = post.youtube_config?.title || post.base_caption?.slice(0, 60) || "PostFlow Video";
  if (profile?.email) {
    if (finalStatus === "published" && profile.email_on_publish) {
      await sendPostNotificationEmail({
        to: profile.email,
        type: "published",
        postTitle: title,
        links: liveLinks
      });
    } else if (finalStatus !== "published" && profile.email_on_failure) {
      await sendPostNotificationEmail({
        to: profile.email,
        type: "failed",
        postTitle: title,
        errorMessage: errors.join(" | ")
      });
    }
  }

  if (finalStatus === "failed") {
    throw new Error(errors.join(" | "));
  }

  return { status: finalStatus, liveLinks, errors };
}
