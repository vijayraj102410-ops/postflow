import { decryptToken, encryptToken } from "@/lib/crypto";
import { withRateLimitBackoff } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import type { InstagramConfig } from "@/types";

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v21.0";
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

export const INSTAGRAM_SCOPES = [
  "instagram_basic",
  "instagram_content_publish",
  "pages_show_list",
  "pages_read_engagement",
  "business_management"
];

export function buildInstagramAuthUrl(state: string): string {
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/instagram/callback`;
  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: INSTAGRAM_SCOPES.join(","),
    state
  });
  return `https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth?${params.toString()}`;
}

export async function exchangeInstagramCode(code: string) {
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/instagram/callback`;

  // 1. Exchange code for short-lived user token
  const shortRes = await fetch(
    `${GRAPH_BASE}/oauth/access_token?` +
      new URLSearchParams({
        client_id: process.env.META_APP_ID!,
        client_secret: process.env.META_APP_SECRET!,
        redirect_uri: redirectUri,
        code
      })
  );
  if (!shortRes.ok) {
    throw new Error(`Meta OAuth exchange failed: ${await shortRes.text()}`);
  }
  const shortData = await shortRes.json();

  // 2. Upgrade to 60-day long-lived token
  const longRes = await fetch(
    `${GRAPH_BASE}/oauth/access_token?` +
      new URLSearchParams({
        grant_type: "fb_exchange_token",
        client_id: process.env.META_APP_ID!,
        client_secret: process.env.META_APP_SECRET!,
        fb_exchange_token: shortData.access_token
      })
  );
  if (!longRes.ok) {
    throw new Error(`Meta long-lived token exchange failed: ${await longRes.text()}`);
  }
  const longData = await longRes.json();

  return {
    accessToken: longData.access_token as string,
    expiresIn: (longData.expires_in as number) || 5184000 // ~60 days
  };
}

export async function discoverInstagramBusinessAccount(accessToken: string) {
  const pagesRes = await fetch(
    `${GRAPH_BASE}/me/accounts?fields=id,name,instagram_business_account{id,username,name,profile_picture_url}&access_token=${encodeURIComponent(
      accessToken
    )}`
  );
  if (!pagesRes.ok) {
    throw new Error(`Failed to list Facebook Pages: ${await pagesRes.text()}`);
  }
  const pagesData = await pagesRes.json();
  const match = (pagesData.data || []).find((p: any) => p.instagram_business_account?.id);

  if (!match?.instagram_business_account) {
    throw new Error(
      "No Instagram Business or Creator account linked to your Facebook Pages. Link your IG account to a Facebook Page first."
    );
  }

  const ig = match.instagram_business_account;
  return {
    igUserId: ig.id as string,
    username: ig.username as string,
    name: (ig.name as string) || (ig.username as string),
    avatarUrl: (ig.profile_picture_url as string) || null,
    facebookPageId: match.id as string
  };
}

export async function ensureFreshInstagramToken(accountRow: any): Promise<string> {
  const token = decryptToken(accountRow.access_token_encrypted);
  const expiresAt = accountRow.token_expires_at ? new Date(accountRow.token_expires_at).getTime() : 0;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  if (expiresAt > Date.now() + sevenDaysMs) {
    return token;
  }

  // Refresh long-lived token before expiry
  const res = await fetch(
    `${GRAPH_BASE}/oauth/access_token?` +
      new URLSearchParams({
        grant_type: "fb_exchange_token",
        client_id: process.env.META_APP_ID!,
        client_secret: process.env.META_APP_SECRET!,
        fb_exchange_token: token
      })
  );

  if (!res.ok) {
    if (expiresAt <= Date.now()) {
      const admin = createAdminClient();
      await admin.from("connected_accounts").update({ status: "expired" }).eq("id", accountRow.id);
      throw new Error("Instagram token expired. Please reconnect your Instagram account.");
    }
    return token;
  }

  const refreshed = await res.json();
  const newExpiresAt = new Date(
    Date.now() + ((refreshed.expires_in as number) || 5184000) * 1000
  ).toISOString();

  const admin = createAdminClient();
  await admin
    .from("connected_accounts")
    .update({
      access_token_encrypted: encryptToken(refreshed.access_token),
      token_expires_at: newExpiresAt,
      status: "connected"
    })
    .eq("id", accountRow.id);

  return refreshed.access_token as string;
}

/**
 * Publishes an Instagram Reel via the 2-step Graph API flow:
 * 1. POST /{ig-user-id}/media (create REELS container)
 * 2. Poll GET /{container-id}?fields=status_code until FINISHED
 * 3. POST /{ig-user-id}/media_publish
 */
export async function publishToInstagram(params: {
  accountRow: any;
  videoUrl: string;
  thumbnailUrl?: string | null;
  config: InstagramConfig;
  onProgress?: (stage: "uploading" | "processing", pct: number) => Promise<void>;
}): Promise<{ externalId: string; liveUrl: string }> {
  const accessToken = await ensureFreshInstagramToken(params.accountRow);
  const igUserId = params.accountRow.platform_account_id as string;

  const normalizedHashtags = (params.config.hashtags || [])
    .map((h) => (h.startsWith("#") ? h : `#${h}`))
    .slice(0, 30);

  const fullCaption = [params.config.caption?.trim(), normalizedHashtags.join(" ")]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 2200);

  await params.onProgress?.("uploading", 25);

  // Step 1: Create Reels Media Container
  const containerBody = new URLSearchParams({
    media_type: "REELS",
    video_url: params.videoUrl,
    caption: fullCaption,
    share_to_feed: String(params.config.shareToFeed ?? true),
    access_token: accessToken
  });

  const cover = params.config.coverUrl || params.thumbnailUrl;
  if (cover) {
    containerBody.set("cover_url", cover);
  }

  const containerData = await withRateLimitBackoff(async () => {
    const r = await fetch(`${GRAPH_BASE}/${igUserId}/media`, {
      method: "POST",
      body: containerBody
    });
    const json = await r.json();
    if (!r.ok || json.error) {
      const err: any = new Error(
        `Instagram container creation failed: ${json.error?.message || r.statusText}`
      );
      err.status = r.status;
      throw err;
    }
    return json as { id: string };
  });

  const creationId = containerData.id;
  await params.onProgress?.("processing", 50);

  // Step 2: Poll Container Status until FINISHED (up to ~3 minutes)
  const MAX_POLLS = 36;
  let ready = false;
  for (let i = 0; i < MAX_POLLS; i++) {
    await new Promise((res) => setTimeout(res, 5000));
    const statusRes = await fetch(
      `${GRAPH_BASE}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(
        accessToken
      )}`
    );
    const statusJson = await statusRes.json();
    const code = statusJson.status_code as string | undefined;

    if (code === "FINISHED") {
      ready = true;
      break;
    }
    if (code === "ERROR" || code === "EXPIRED") {
      throw new Error(
        `Instagram media processing failed (${code}): ${statusJson.status || "Unsupported codec or aspect ratio"}`
      );
    }
    await params.onProgress?.("processing", Math.min(88, 50 + Math.round((i / MAX_POLLS) * 38)));
  }

  if (!ready) {
    throw new Error("Instagram media container timed out while processing.");
  }

  // Step 3: Publish Container
  const publishData = await withRateLimitBackoff(async () => {
    const r = await fetch(`${GRAPH_BASE}/${igUserId}/media_publish`, {
      method: "POST",
      body: new URLSearchParams({
        creation_id: creationId,
        access_token: accessToken
      })
    });
    const json = await r.json();
    if (!r.ok || json.error) {
      const err: any = new Error(
        `Instagram media_publish failed: ${json.error?.message || r.statusText}`
      );
      err.status = r.status;
      throw err;
    }
    return json as { id: string };
  });

  // Step 4: Fetch Live Permalink
  let liveUrl = `https://www.instagram.com/${params.accountRow.account_handle || ""}`;
  try {
    const mediaRes = await fetch(
      `${GRAPH_BASE}/${publishData.id}?fields=permalink&access_token=${encodeURIComponent(accessToken)}`
    );
    const mediaJson = await mediaRes.json();
    if (mediaJson.permalink) {
      liveUrl = mediaJson.permalink;
    }
  } catch {
    // Fallback to profile URL
  }

  return { externalId: publishData.id, liveUrl };
}
