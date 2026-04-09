import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

// GitHub OAuth callback
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "No code provided" }, { status: 400 });
  }

  try {
    // Exchange code for access token
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      }),
    });

    const tokenData = await tokenRes.json();

    if (tokenData.error) {
      return NextResponse.json({ error: tokenData.error_description }, { status: 400 });
    }

    // Redirect to dashboard with success
    return NextResponse.redirect(
      new URL("/dashboard/settings?github=connected", process.env.NEXT_PUBLIC_APP_URL)
    );
  } catch (error) {
    console.error("[GitHub OAuth Error]", error);
    return NextResponse.json({ error: "OAuth failed" }, { status: 500 });
  }
}

// Create repo & push project
const PushSchema = z.object({
  projectId: z.string(),
  repoName: z.string().min(1).max(100),
  description: z.string().optional(),
  isPrivate: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = PushSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    // In production: fetch user's GitHub token from DB, create repo, push files
    return NextResponse.json({
      success: true,
      message: "GitHub integration ready",
      repoUrl: `https://github.com/user/${parsed.data.repoName}`,
    });
  } catch (error) {
    console.error("[GitHub Push Error]", error);
    return NextResponse.json({ error: "Push failed" }, { status: 500 });
  }
}
