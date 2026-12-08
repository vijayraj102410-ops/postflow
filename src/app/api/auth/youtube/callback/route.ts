import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeYouTubeCode, fetchYouTubeChannel, YOUTUBE_SCOPES } from "@/lib/platforms/youtube";
import { encryptToken } from "@/lib/crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const errorParam = searchParams.get("error");

  if (errorParam) {
    return NextResponse.redirect(`${appUrl}/accounts?error=${encodeURIComponent(errorParam)}`);
  }

  const savedState = cookies().get("oauth_state_youtube")?.value;
  cookies().delete("oauth_state_youtube");

  if (!code || !state || state !== savedState) {
    return NextResponse.redirect(`${appUrl}/accounts?error=invalid_oauth_state`);
  }

  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.redirect(`${appUrl}/auth/login`);
  }

  try {
    const tokens = await exchangeYouTubeCode(code);
    const channel = await fetchYouTubeChannel(tokens.access_token);
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();

    const admin = createAdminClient();
    await admin.from("connected_accounts").upsert(
      {
        user_id: user.id,
        platform: "youtube",
        platform_account_id: channel.id,
        account_name: channel.title,
        account_handle: channel.customUrl,
        avatar_url: channel.avatarUrl,
        access_token_encrypted: encryptToken(tokens.access_token),
        refresh_token_encrypted: tokens.refresh_token ? encryptToken(tokens.refresh_token) : null,
        token_expires_at: expiresAt,
        scopes: tokens.scope ? tokens.scope.split(" ") : YOUTUBE_SCOPES,
        status: "connected"
      },
      { onConflict: "user_id,platform,platform_account_id" }
    );

    return NextResponse.redirect(`${appUrl}/accounts?connected=youtube`);
  } catch (err: any) {
    return NextResponse.redirect(
      `${appUrl}/accounts?error=${encodeURIComponent(err.message || "youtube_connect_failed")}`
    );
  }
}
