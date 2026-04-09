/**
 * ═══════════════════════════════════════════════════════════
 *  NexusForge Organism — API Route
 * ═══════════════════════════════════════════════════════════
 * 
 * Connects the living organism to the chat interface.
 * The organism enriches every conversation with:
 *   - Codebase knowledge (what files exist, what they do)
 *   - Memory (what we learned in past sessions)
 *   - Health status (any active issues)
 */

import { NextRequest, NextResponse } from "next/server";
import { streamText, type CoreMessage } from "ai";
import { getModel, routeModel } from "@/ai/model-router";
import { getOrganism } from "@/organism";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 120;

const RequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant", "system", "tool"]),
    content: z.string(),
  })),
  model: z.string().optional(),
  projectRoot: z.string().optional(),
  task: z.enum(["reasoning", "coding", "creative", "fast", "chat"]).default("chat"),
  complexity: z.enum(["low", "medium", "high", "extreme"]).default("medium"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { messages, model, projectRoot, task, complexity } = parsed.data;
    const organism = getOrganism();

    // Build rich context from the organism
    const organismContext = await organism.buildAgentContext(projectRoot);

    // Build system prompt with organism knowledge
    const systemContent = `You are NexusForge AI, a living software engineering organism.

You don't just generate code — you UNDERSTAND codebases. You have:
- A knowledge engine that maps every function, class, and dependency
- Persistent memory that grows across sessions
- A self-healing immune system that monitors code health
- A nervous system that feels real-time changes

${organismContext ? `## Current Knowledge\n${organismContext}` : ""}

When writing code:
- Output complete files as: \`\`\`typescript:src/path/to/file.ts
- Use TypeScript strict mode, no 'any'
- Include proper error handling
- Follow existing codebase patterns

Be concise. No fluff. Just results.`;

    const coreMessages: CoreMessage[] = [
      { role: "system", content: systemContent },
      ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
    ];

    const modelId = model ?? routeModel({ task, complexity });
    const aiModel = getModel(modelId);

    // Store user message in memory
    const lastUserMsg = messages.filter(m => m.role === "user").pop();
    if (lastUserMsg) {
      organism.memory.remember({
        type: "episodic",
        content: `User asked: ${lastUserMsg.content.substring(0, 200)}`,
        tags: ["conversation", "user"],
        importance: 0.4,
        source: "chat",
      });
    }

    const result = streamText({
      model: aiModel,
      messages: coreMessages,
      temperature: 0.7,
      maxTokens: 8192,
      onFinish: async (event) => {
        // Store assistant response in memory
        organism.memory.remember({
          type: "episodic",
          content: `Responded with ${event.usage?.totalTokens ?? 0} tokens`,
          tags: ["conversation", "response"],
          importance: 0.3,
          source: "chat",
          metadata: { model: modelId, tokens: event.usage?.totalTokens },
        });
      },
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error("[Organism Chat Error]", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ── Organism Status Endpoint ─────────────────────────

export async function GET() {
  try {
    const organism = getOrganism();
    const status = organism.getStatus();

    return NextResponse.json({
      ...status,
      uptimeFormatted: formatUptime(status.uptime),
    });
  } catch (error) {
    return NextResponse.json({ error: "Organism not initialized" }, { status: 503 });
  }
}

function formatUptime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}
