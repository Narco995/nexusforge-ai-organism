import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

const DeploySchema = z.object({
  projectId: z.string(),
  provider: z.enum(["vercel", "netlify", "cloudflare"]),
  projectName: z.string().min(1).max(100),
  envVars: z.record(z.string()).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = DeploySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { projectId, provider, projectName, envVars } = parsed.data;

    // In production: actual deployment logic per provider
    // For now, return deployment info
    const deployUrl = `https://${projectName}.vercel.app`;

    return NextResponse.json({
      success: true,
      deployment: {
        provider,
        url: deployUrl,
        status: "building",
        projectId,
        projectName,
      },
      message: `Deploying to ${provider}...`,
    });
  } catch (error) {
    console.error("[Deploy Error]", error);
    return NextResponse.json({ error: "Deployment failed" }, { status: 500 });
  }
}
