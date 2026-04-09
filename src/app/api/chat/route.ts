import { NextRequest, NextResponse } from "next/server";
import { streamText, generateText, type CoreMessage } from "ai";
import { getModel, routeModel } from "@/ai/model-router";
import { runEnsemble } from "@/ai/ensemble";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 120;

const RequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant", "system", "tool"]),
    content: z.string(),
  })),
  models: z.array(z.string()).optional(),
  ensemble: z.boolean().default(false),
  ensembleStrategy: z.enum([
    "majority_vote", "llm_judge", "self_critique",
    "chain_of_thought_merge", "best_of_n",
  ]).default("llm_judge"),
  task: z.enum(["reasoning", "coding", "creative", "fast", "chat"]).default("chat"),
  complexity: z.enum(["low", "medium", "high", "extreme"]).default("medium"),
  projectId: z.string().optional(),
  temperature: z.number().min(0).max(2).default(0.7),
  maxTokens: z.number().default(4096),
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

    const { messages, models, ensemble, ensembleStrategy, task, complexity, temperature, maxTokens } = parsed.data;

    const coreMessages: CoreMessage[] = messages.map(m => ({
      role: m.role as "user" | "assistant" | "system",
      content: m.content,
    })) as CoreMessage[];

    // System prompt for NexusForge
    const systemMessage: CoreMessage = {
      role: "system",
      content: `You are NexusForge AI, the world's most powerful AI software engineering agent. You can:
- Build complete full-stack applications from any description
- Write production-grade TypeScript, React, Next.js, and more
- Design beautiful UIs with Tailwind CSS
- Set up databases, auth, payments, and deployments
- Analyze, refactor, and optimize code

Always provide complete, working code. Use latest best practices (2025-2026).
When writing code files, format them as:
\`\`\`typescript:src/path/to/file.ts
// complete file content
\`\`\`

Be concise but thorough. No fluff — just results.`,
    };

    const allMessages = [systemMessage, ...coreMessages];

    // ── Ensemble mode: run multiple models in parallel ──
    if (ensemble && models && models.length >= 2) {
      const result = await runEnsemble(allMessages, {
        models: models.slice(0, 5),
        strategy: ensembleStrategy,
        judgeModel: models[0],
        temperature,
        maxTokens,
      });

      return NextResponse.json({
        response: result.winningResponse,
        allResponses: result.allResponses,
        strategy: result.strategy,
        judgeReasoning: result.judgeReasoning,
        confidence: result.confidence,
        totalTokensUsed: result.totalTokensUsed,
        totalCostUsd: result.totalCostUsd,
      });
    }

    // ── Single model streaming ──
    const modelId = models?.[0] ?? routeModel({ task, complexity });
    const model = getModel(modelId);

    const result = streamText({
      model,
      messages: allMessages,
      temperature,
      maxTokens,
      onFinish: async (event) => {
        // Log usage (would go to DB in production)
        console.log(`[NexusForge] ${modelId} — ${event.usage?.totalTokens ?? 0} tokens`);
      },
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error("[NexusForge Chat Error]", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
