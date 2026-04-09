import { generateText, generateObject, type LanguageModel, type CoreMessage } from "ai";
import { z } from "zod";
import { getModel } from "./model-router";
import type { EnsembleConfig, EnsembleStrategy } from "@/types";
import { MODEL_CATALOG } from "@/config/models";

interface EnsembleResult {
  winningResponse: string;
  allResponses: Array<{ model: string; response: string; latencyMs: number; tokensUsed: number }>;
  strategy: EnsembleStrategy;
  judgeReasoning?: string;
  confidence: number;
  totalTokensUsed: number;
  totalCostUsd: number;
}

// ── Run prompt against multiple models in parallel ───
async function runModelParallel(
  modelId: string,
  messages: CoreMessage[],
  userKeys?: Record<string, string>,
): Promise<{ model: string; response: string; latencyMs: number; tokensUsed: number }> {
  const start = Date.now();
  try {
    const model = getModel(modelId, userKeys);
    const result = await generateText({
      model,
      messages,
      maxTokens: 4096,
      temperature: 0.7,
    });
    return {
      model: modelId,
      response: result.text,
      latencyMs: Date.now() - start,
      tokensUsed: result.usage?.totalTokens ?? 0,
    };
  } catch (error) {
    return {
      model: modelId,
      response: `[Error from ${modelId}: ${(error as Error).message}]`,
      latencyMs: Date.now() - start,
      tokensUsed: 0,
    };
  }
}

// ── Majority Vote: pick most common semantic answer ──
async function majorityVote(
  responses: Array<{ model: string; response: string }>,
  judgeModelId: string,
  userKeys?: Record<string, string>,
): Promise<{ winner: string; reasoning: string; confidence: number }> {
  const judgeModel = getModel(judgeModelId, userKeys);

  const responsesText = responses
    .map((r, i) => `[Response ${i + 1} — ${r.model}]:\n${r.response}`)
    .join("\n\n---\n\n");

  const { object } = await generateObject({
    model: judgeModel,
    schema: z.object({
      winnerIndex: z.number(),
      reasoning: z.string(),
      confidence: z.number().min(0).max(1),
    }),
    prompt: `You are an impartial judge evaluating AI responses. Analyze these ${responses.length} responses to the same prompt and determine the best one.

${responsesText}

Select the response that is most accurate, complete, well-structured, and helpful. Return the 1-based index of the best response, your reasoning, and a confidence score (0-1).`,
  });

  const winner = responses[object.winnerIndex - 1];
  return {
    winner: winner?.response ?? responses[0]!.response,
    reasoning: object.reasoning,
    confidence: object.confidence,
  };
}

// ── Self-Critique: each model critiques others ───────
async function selfCritique(
  responses: Array<{ model: string; response: string }>,
  judgeModelId: string,
  originalPrompt: string,
  userKeys?: Record<string, string>,
): Promise<{ winner: string; reasoning: string; confidence: number }> {
  const judgeModel = getModel(judgeModelId, userKeys);

  const responsesText = responses
    .map((r, i) => `[Response ${i + 1} — ${r.model}]:\n${r.response}`)
    .join("\n\n---\n\n");

  const { object } = await generateObject({
    model: judgeModel,
    schema: z.object({
      bestIndex: z.number(),
      critique: z.string(),
      mergedImprovement: z.string().optional(),
      confidence: z.number().min(0).max(1),
    }),
    prompt: `Original request: "${originalPrompt}"

${responsesText}

As a senior engineer, critically evaluate each response. Identify strengths and weaknesses. Then either:
1. Pick the single best response, OR
2. Provide a merged/improved version that combines the best elements.

Return the best response index, your detailed critique, any merged improvement (optional), and confidence.`,
  });

  const winner = responses[object.bestIndex - 1];
  return {
    winner: object.mergedImprovement ?? winner?.response ?? responses[0]!.response,
    reasoning: object.critique,
    confidence: object.confidence,
  };
}

// ── Chain-of-Thought Merge: combine reasoning chains ─
async function chainOfThoughtMerge(
  responses: Array<{ model: string; response: string }>,
  mergerModelId: string,
  userKeys?: Record<string, string>,
): Promise<{ winner: string; reasoning: string; confidence: number }> {
  const mergerModel = getModel(mergerModelId, userKeys);

  const responsesText = responses
    .map((r) => `— ${r.model}:\n${r.response}`)
    .join("\n\n");

  const { text } = await generateText({
    model: mergerModel,
    maxTokens: 8192,
    prompt: `You are given multiple expert responses. Synthesize the best possible answer by merging their strongest reasoning chains and insights. Eliminate errors, resolve contradictions, and produce a superior final answer.

Expert responses:
${responsesText}

Your synthesized, superior response:`,
  });

  return {
    winner: text,
    reasoning: "Merged from multiple expert chains",
    confidence: 0.85,
  };
}

// ── Main Ensemble Function ───────────────────────────
export async function runEnsemble(
  messages: CoreMessage[],
  config: EnsembleConfig,
  userKeys?: Record<string, string>,
): Promise<EnsembleResult> {
  const originalPrompt = messages[messages.length - 1]?.content ?? "";

  // 1. Run all models in parallel
  const responses = await Promise.all(
    config.models.map(modelId => runModelParallel(modelId, messages, userKeys))
  );

  const validResponses = responses.filter(r => !r.response.startsWith("[Error"));
  if (validResponses.length === 0) {
    throw new Error("All ensemble models failed");
  }

  const totalTokensUsed = responses.reduce((sum, r) => sum + r.tokensUsed, 0);

  // Calculate cost
  let totalCostUsd = 0;
  for (const r of responses) {
    const modelInfo = MODEL_CATALOG.find(m => m.id === r.model);
    if (modelInfo) {
      totalCostUsd += (r.tokensUsed / 1000) * ((modelInfo.inputCostPer1k + modelInfo.outputCostPer1k) / 2);
    }
  }

  // 2. Apply strategy
  const judgeModel = config.judgeModel ?? validResponses[0]!.model;
  let result: { winner: string; reasoning: string; confidence: number };

  switch (config.strategy) {
    case "majority_vote":
      result = await majorityVote(validResponses, judgeModel, userKeys);
      break;
    case "llm_judge":
      result = await majorityVote(validResponses, judgeModel, userKeys);
      break;
    case "self_critique":
      result = await selfCritique(validResponses, judgeModel, originalPrompt as string, userKeys);
      break;
    case "chain_of_thought_merge":
      result = await chainOfThoughtMerge(validResponses, judgeModel, userKeys);
      break;
    case "best_of_n": {
      // Simply pick the longest, most detailed response as heuristic
      const best = validResponses.reduce((a, b) =>
        a.response.length > b.response.length ? a : b
      );
      result = { winner: best.response, reasoning: "Selected longest response", confidence: 0.7 };
      break;
    }
    default:
      result = { winner: validResponses[0]!.response, reasoning: "Default selection", confidence: 0.6 };
  }

  return {
    winningResponse: result.winner,
    allResponses: responses,
    strategy: config.strategy,
    judgeReasoning: result.reasoning,
    confidence: result.confidence,
    totalTokensUsed,
    totalCostUsd,
  };
}
