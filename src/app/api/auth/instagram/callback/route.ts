import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  discoverInstagramBusinessAccount,
  exchangeInstagramCode,
  INSTAGRAM_SCOPES
} from "@/lib/platforms/instagram";
import { encryptToken } from "@/lib/crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const errorParam = searchParams.get("error_description") || searchParams.get("error");

  if (errorParam) {
    return NextResponse.redirect(`${appUrl}/accounts?error=${encodeURIComponent(errorParam)}`);
  }

  const savedState = cookies().get("oauth_state_instagram")?.value;
  cookies().delete("oauth_state_instagram");

  if (!code || !state || state !== savedState) {
    return NextResponse.redirect(`${appUrl}/accounts?error=invalid_oauth_state`);
  }

  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.redirect(`${appUrl}/auth/login`);
  }

  try {
    const { accessToken, expiresIn } = await exchangeInstagramCode(code);
    const ig = await discoverInstagramBusinessAccount(accessToken);
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    const admin = createAdminClient();
    await admin.from("connected_accounts").upsert(
      {
        user_id: user.id,
        platform: "instagram",
        platform_account_id: ig.igUserId,
        account_name: ig.name,
        account_handle: `@${ig.username}`,
        avatar_url: ig.avatarUrl,
        access_token_encrypted: encryptToken(accessToken),
        refresh_token_encrypted: null,
        token_expires_at: expiresAt,
        scopes: INSTAGRAM_SCOPES,
        status: "connected",
        metadata: { facebookPageId: ig.facebookPageId }
      },
      { onConflict: "user_id,platform,platform_account_id" }
    );

    return NextResponse.redirect(`${appUrl}/accounts?connected=instagram`);
  } catch (err: any) {
    return NextResponse.redirect(
      `${appUrl}/accounts?error=${encodeURIComponent(err.message || "instagram_connect_failed")}`
    );
  }
}
