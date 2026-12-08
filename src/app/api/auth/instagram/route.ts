import { NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { buildInstagramAuthUrl } from "@/lib/platforms/instagram";
import { getAuthenticatedUser } from "@/lib/api-auth";

export async function GET() {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.redirect(new URL("/auth/login", process.env.NEXT_PUBLIC_APP_URL));
  }
  if (demo || !process.env.META_APP_ID || process.env.META_APP_ID.includes("your-meta-app-id")) {
    return NextResponse.redirect(
      new URL("/accounts?demo_connected=instagram", process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000")
    );
  }

  const state = crypto.randomBytes(24).toString("hex");
  cookies().set("oauth_state_instagram", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/"
  });

  return NextResponse.redirect(buildInstagramAuthUrl(state));
}
