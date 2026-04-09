import { NextRequest, NextResponse } from "next/server";
import { runOrganismAgent } from "@/agents/organism-orchestrator";
import { runAgent } from "@/agents/orchestrator";
import { getOrganism } from "@/organism";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 min for full agent runs

const AgentRequestSchema = z.object({
  prompt: z.string().min(1).max(50_000),
  projectId: z.string().optional(),
  maxIterations: z.number().min(1).max(10).default(3),
  framework: z.enum([
    "nextjs", "remix", "sveltekit", "astro", "express",
    "fastapi", "nestjs", "tauri", "expo",
  ]).default("nextjs"),
  useOrganism: z.boolean().default(true), // Use organism by default
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = AgentRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { prompt, projectId, maxIterations, framework, useOrganism } = parsed.data;

    // Enhance prompt with framework context
    const enhancedPrompt = `${prompt}

Target framework: ${framework}
Generate production-ready, complete files with proper TypeScript types.
Use latest best practices and patterns.`;

    // Use organism-enhanced agent if available
    if (useOrganism) {
      try {
        const organism = getOrganism();

        // Log the task to organism memory
        organism.memory.remember({
          type: "episodic",
          content: `Agent task: ${prompt.substring(0, 200)}`,
          tags: ["agent", "task", framework],
          importance: 0.6,
          source: "agent-api",
        });

        const result = await runOrganismAgent(enhancedPrompt, {
          projectId,
          maxIterations,
        });

        return NextResponse.json({
          success: true,
          messages: result.messages,
          artifacts: result.artifacts,
          steps: result.steps,
          filesGenerated: Object.keys(result.artifacts).length,
          organismActive: true,
        });
      } catch (organismError) {
        // Fall back to original agent
        console.warn("[NexusForge] Organism agent failed, falling back:", organismError);
      }
    }

    // Fallback: original agent
    const result = await runAgent(enhancedPrompt, {
      projectId,
      maxIterations,
    });

    return NextResponse.json({
      success: true,
      messages: result.messages,
      artifacts: result.artifacts,
      steps: result.steps,
      filesGenerated: Object.keys(result.artifacts).length,
      organismActive: false,
    });
  } catch (error) {
    console.error("[NexusForge Agent Error]", error);
    const message = error instanceof Error ? error.message : "Agent execution failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
