import { NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { buildYouTubeAuthUrl } from "@/lib/platforms/youtube";
import { getAuthenticatedUser } from "@/lib/api-auth";

export async function GET() {
  const { user, demo } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.redirect(new URL("/auth/login", process.env.NEXT_PUBLIC_APP_URL));
  }
  if (demo || !process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID.includes("your-google-client-id")) {
    return NextResponse.redirect(
      new URL("/accounts?demo_connected=youtube", process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000")
    );
  }

  const state = crypto.randomBytes(24).toString("hex");
  cookies().set("oauth_state_youtube", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/"
  });

  return NextResponse.redirect(buildYouTubeAuthUrl(state));
}
