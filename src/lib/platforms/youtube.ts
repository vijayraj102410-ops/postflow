import { decryptToken, encryptToken } from "@/lib/crypto";
import { withRateLimitBackoff } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import type { YouTubeConfig } from "@/types";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const YOUTUBE_UPLOAD_BASE = "https://www.googleapis.com/upload/youtube/v3";

export const YOUTUBE_SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/userinfo.profile"
];

export function buildYouTubeAuthUrl(state: string): string {
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/youtube/callback`;
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: YOUTUBE_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function exchangeYouTubeCode(code: string) {
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/youtube/callback`;
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code"
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`YouTube OAuth token exchange failed: ${errText}`);
  }
  return res.json() as Promise<{
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope: string;
  }>;
}

export async function fetchYouTubeChannel(accessToken: string) {
  const res = await fetch(`${YOUTUBE_API_BASE}/channels?part=snippet&mine=true`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch YouTube channel: ${await res.text()}`);
  }
  const data = await res.json();
  const channel = data.items?.[0];
  if (!channel) {
    throw new Error("No YouTube channel found on this Google account.");
  }
  return {
    id: channel.id as string,
    title: channel.snippet.title as string,
    customUrl: (channel.snippet.customUrl as string) || null,
    avatarUrl: (channel.snippet.thumbnails?.default?.url as string) || null
  };
}

export async function ensureFreshYouTubeToken(accountRow: any): Promise<string> {
  const expiresAt = accountRow.token_expires_at ? new Date(accountRow.token_expires_at).getTime() : 0;
  const fiveMinBuffer = 5 * 60 * 1000;

  if (expiresAt > Date.now() + fiveMinBuffer) {
    return decryptToken(accountRow.access_token_encrypted);
  }

  if (!accountRow.refresh_token_encrypted) {
    throw new Error("YouTube token expired and no refresh token is stored. Please reconnect YouTube.");
  }

  const refreshToken = decryptToken(accountRow.refresh_token_encrypted);
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: refreshToken,
      grant_type: "refresh_token"
    })
  });

  if (!res.ok) {
    const admin = createAdminClient();
    await admin
      .from("connected_accounts")
      .update({ status: "expired" })
      .eq("id", accountRow.id);
    throw new Error(`YouTube token refresh failed (${res.status}). Please reconnect your YouTube account.`);
  }

  const refreshed = await res.json();
  const newExpiresAt = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();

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
 * Publishes a video to YouTube using the Resumable Upload protocol (videos.insert).
 */
export async function publishToYouTube(params: {
  accountRow: any;
  videoUrl: string;
  thumbnailUrl?: string | null;
  config: YouTubeConfig;
  onProgress?: (stage: "uploading" | "processing", pct: number) => Promise<void>;
}): Promise<{ externalId: string; liveUrl: string }> {
  const accessToken = await ensureFreshYouTubeToken(params.accountRow);

  // Download video buffer from Supabase Storage (stream-friendly chunking)
  const videoRes = await fetch(params.videoUrl);
  if (!videoRes.ok) {
    throw new Error(`Could not fetch source video from storage (${videoRes.status}).`);
  }
  const videoBuffer = Buffer.from(await videoRes.arrayBuffer());
  const contentType = videoRes.headers.get("content-type") || "video/mp4";

  const title = params.config.isShorts && !params.config.title.toLowerCase().includes("#shorts")
    ? `${params.config.title.slice(0, 92)} #Shorts`
    : params.config.title.slice(0, 100);

  const tags = Array.from(
    new Set([
      ...(params.config.tags || []),
      ...(params.config.isShorts ? ["Shorts"] : [])
    ])
  ).slice(0, 30);

  const metadata = {
    snippet: {
      title,
      description: params.config.description || "",
      tags,
      categoryId: "22" // People & Blogs
    },
    status: {
      privacyStatus: params.config.visibility || "public",
      selfDeclaredMadeForKids: false
    }
  };

  // Step 1: Initiate Resumable Upload Session
  const initRes = await withRateLimitBackoff(async () => {
    const r = await fetch(`${YOUTUBE_UPLOAD_BASE}/videos?uploadType=resumable&part=snippet,status`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": String(videoBuffer.byteLength),
        "X-Upload-Content-Type": contentType
      },
      body: JSON.stringify(metadata)
    });
    if (!r.ok) {
      const err: any = new Error(`YouTube resumable init failed (${r.status}): ${await r.text()}`);
      err.status = r.status;
      err.retryAfter = r.headers.get("retry-after");
      throw err;
    }
    return r;
  });

  const uploadUrl = initRes.headers.get("location");
  if (!uploadUrl) {
    throw new Error("YouTube did not return a resumable upload Location header.");
  }

  // Step 2: Upload in 8 MB chunks (resumable protocol)
  const CHUNK_SIZE = 8 * 1024 * 1024;
  const totalBytes = videoBuffer.byteLength;
  let uploadedVideo: any = null;

  for (let start = 0; start < totalBytes; start += CHUNK_SIZE) {
    const end = Math.min(start + CHUNK_SIZE, totalBytes);
    const chunk = videoBuffer.subarray(start, end);
    const pct = Math.min(85, Math.round((end / totalBytes) * 85));
    await params.onProgress?.("uploading", pct);

    const chunkRes = await withRateLimitBackoff(async () => {
      const r = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Length": String(chunk.byteLength),
          "Content-Type": contentType,
          "Content-Range": `bytes ${start}-${end - 1}/${totalBytes}`
        },
        body: chunk
      });
      if (r.status === 308) return r; // Resume Incomplete — expected for intermediate chunks
      if (!r.ok) {
        const err: any = new Error(`YouTube chunk upload failed (${r.status}): ${await r.text()}`);
        err.status = r.status;
        throw err;
      }
      return r;
    });

    if (chunkRes.status === 200 || chunkRes.status === 201) {
      uploadedVideo = await chunkRes.json();
    }
  }

  if (!uploadedVideo?.id) {
    throw new Error("YouTube upload completed without returning a video ID.");
  }

  await params.onProgress?.("processing", 92);

  // Step 3: Optional custom thumbnail upload (for non-Shorts or eligible channels)
  if (params.thumbnailUrl) {
    try {
      const thumbRes = await fetch(params.thumbnailUrl);
      if (thumbRes.ok) {
        const thumbBuf = Buffer.from(await thumbRes.arrayBuffer());
        await fetch(`${YOUTUBE_UPLOAD_BASE}/thumbnails/set?videoId=${uploadedVideo.id}`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": thumbRes.headers.get("content-type") || "image/jpeg"
          },
          body: thumbBuf
        });
      }
    } catch {
      // Custom thumbnail is non-fatal (some channels/Shorts ignore custom thumbnails)
    }
  }

  const externalId = uploadedVideo.id as string;
  const liveUrl = params.config.isShorts
    ? `https://youtube.com/shorts/${externalId}`
    : `https://www.youtube.com/watch?v=${externalId}`;

  return { externalId, liveUrl };
}
