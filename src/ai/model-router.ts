import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createXai } from "@ai-sdk/xai";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { createMistral } from "@ai-sdk/mistral";
import { createGroq } from "@ai-sdk/groq";
import type { LanguageModel } from "ai";
import type { LLMProvider } from "@/types";
import { decrypt } from "@/lib/encryption";

// Provider factory cache
const providerCache = new Map<string, ReturnType<typeof createOpenAI>>();

function getProviderKey(provider: LLMProvider, userKeys?: Record<string, string>): string | undefined {
  if (userKeys?.[provider]) return decrypt(userKeys[provider]!);

  const envKeyMap: Record<LLMProvider, string | undefined> = {
    openai: process.env.OPENAI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
    google: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    xai: process.env.XAI_API_KEY,
    deepseek: process.env.DEEPSEEK_API_KEY,
    mistral: process.env.MISTRAL_API_KEY,
    groq: process.env.GROQ_API_KEY,
    ollama: process.env.OLLAMA_BASE_URL ? "ollama" : undefined,
  };
  return envKeyMap[provider];
}

export function getModel(modelId: string, userKeys?: Record<string, string>): any {
  const parts = modelId.split("/");
  const provider = (parts.length > 1 ? parts[0] : inferProvider(modelId)) as LLMProvider;
  const actualModelId = parts.length > 1 ? parts.slice(1).join("/") : modelId;
  const apiKey = getProviderKey(provider, userKeys);

  if (!apiKey) {
    throw new Error(`No API key configured for provider: ${provider}. Add it in Settings > API Keys.`);
  }

  const cacheKey = `${provider}:${apiKey.slice(0, 8)}`;
  if (providerCache.has(cacheKey)) {
    return providerCache.get(cacheKey)!(actualModelId);
  }

  let factory: (model: string) => any;

  switch (provider) {
    case "openai": {
      const f = createOpenAI({ apiKey });
      factory = (m) => f(m);
      break;
    }
    case "anthropic": {
      const f = createAnthropic({ apiKey });
      factory = (m) => f(m);
      break;
    }
    case "google": {
      const f = createGoogleGenerativeAI({ apiKey });
      factory = (m) => f(m);
      break;
    }
    case "xai": {
      const f = createXai({ apiKey });
      factory = (m) => f(m);
      break;
    }
    case "deepseek": {
      const f = createDeepSeek({ apiKey });
      factory = (m) => f(m);
      break;
    }
    case "mistral": {
      const f = createMistral({ apiKey });
      factory = (m) => f(m);
      break;
    }
    case "groq": {
      const f = createGroq({ apiKey });
      factory = (m) => f(m);
      break;
    }
    case "ollama": {
      const f = createOpenAI({
        baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
        apiKey: "ollama",
      });
      factory = (m) => f(m);
      break;
    }
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }

  providerCache.set(cacheKey, factory as any);
  return factory(actualModelId);
}

function inferProvider(modelId: string): LLMProvider {
  if (modelId.startsWith("claude")) return "anthropic";
  if (modelId.startsWith("gpt") || modelId.startsWith("o1") || modelId.startsWith("o3")) return "openai";
  if (modelId.startsWith("gemini")) return "google";
  if (modelId.startsWith("grok")) return "xai";
  if (modelId.startsWith("deepseek")) return "deepseek";
  if (modelId.startsWith("mistral")) return "mistral";
  if (modelId.startsWith("llama")) return "groq";
  return "openai";
}

// ── Intelligent Model Router ─────────────────────────
export interface RouteRequest {
  task: "reasoning" | "coding" | "creative" | "fast" | "vision" | "tool_use" | "chat";
  complexity: "low" | "medium" | "high" | "extreme";
  userPreference?: string;
  budgetConstraint?: "economy" | "balanced" | "unlimited";
}

const ROUTING_TABLE: Record<string, Record<string, string[]>> = {
  reasoning: {
    extreme: ["o1", "claude-3-5-sonnet-20241022", "grok-3"],
    high: ["o3-mini", "claude-3-5-sonnet-20241022", "deepseek-reasoner"],
    medium: ["o3-mini", "gpt-4o", "gemini-2.0-pro-exp"],
    low: ["gpt-4o-mini", "claude-3-5-haiku-20241022", "gemini-2.0-flash-exp"],
  },
  coding: {
    extreme: ["claude-3-5-sonnet-20241022", "o1", "grok-3"],
    high: ["claude-3-5-sonnet-20241022", "deepseek-reasoner", "o3-mini"],
    medium: ["claude-3-5-sonnet-20241022", "gpt-4o", "deepseek-chat"],
    low: ["claude-3-5-haiku-20241022", "gpt-4o-mini", "deepseek-chat"],
  },
  creative: {
    extreme: ["gpt-4o", "claude-3-5-sonnet-20241022", "grok-3"],
    high: ["gpt-4o", "gemini-2.0-pro-exp", "grok-3"],
    medium: ["gpt-4o", "gemini-2.0-flash-exp", "claude-3-5-haiku-20241022"],
    low: ["gpt-4o-mini", "gemini-2.0-flash-exp", "claude-3-5-haiku-20241022"],
  },
  fast: {
    extreme: ["gemini-2.0-flash-exp", "grok-3-mini", "llama-3.3-70b-versatile"],
    high: ["gemini-2.0-flash-exp", "claude-3-5-haiku-20241022", "gpt-4o-mini"],
    medium: ["gemini-2.0-flash-exp", "gpt-4o-mini", "deepseek-chat"],
    low: ["gpt-4o-mini", "gemini-2.0-flash-exp", "llama-3.3-70b-versatile"],
  },
  chat: {
    extreme: ["claude-3-5-sonnet-20241022", "gpt-4o", "grok-3"],
    high: ["gpt-4o", "claude-3-5-sonnet-20241022", "gemini-2.0-pro-exp"],
    medium: ["gpt-4o", "claude-3-5-haiku-20241022", "gemini-2.0-flash-exp"],
    low: ["gpt-4o-mini", "claude-3-5-haiku-20241022", "gemini-2.0-flash-exp"],
  },
  vision: {
    extreme: ["gpt-4o", "claude-3-5-sonnet-20241022", "gemini-2.0-pro-exp"],
    high: ["gpt-4o", "gemini-2.0-pro-exp", "claude-3-5-sonnet-20241022"],
    medium: ["gpt-4o", "gemini-2.0-flash-exp", "claude-3-5-haiku-20241022"],
    low: ["gemini-2.0-flash-exp", "gpt-4o-mini", "claude-3-5-haiku-20241022"],
  },
  tool_use: {
    extreme: ["claude-3-5-sonnet-20241022", "gpt-4o", "grok-3"],
    high: ["claude-3-5-sonnet-20241022", "gpt-4o", "gemini-2.0-pro-exp"],
    medium: ["gpt-4o", "claude-3-5-sonnet-20241022", "mistral-large-latest"],
    low: ["gpt-4o-mini", "claude-3-5-haiku-20241022", "gemini-2.0-flash-exp"],
  },
};

export function routeModel(request: RouteRequest): string {
  if (request.userPreference) return request.userPreference;

  const candidates = ROUTING_TABLE[request.task]?.[request.complexity]
    ?? ROUTING_TABLE.chat.medium;

  if (request.budgetConstraint === "economy") {
    const { getModelById } = require("@/config/models");
    const economy = candidates.find(id => getModelById(id)?.tier === "economy");
    if (economy) return economy;
  }

  return candidates[0]!;
}

export function routeModels(request: RouteRequest, count = 3): string[] {
  const candidates = ROUTING_TABLE[request.task]?.[request.complexity]
    ?? ROUTING_TABLE.chat.medium;
  return candidates.slice(0, count);
}
