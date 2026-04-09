import { z } from "zod";

// ── LLM Providers ───────────────────────────────────
export const LLMProviderSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "xai",
  "deepseek",
  "mistral",
  "groq",
  "ollama",
]);
export type LLMProvider = z.infer<typeof LLMProviderSchema>;

export const ModelConfigSchema = z.object({
  id: z.string(),
  provider: LLMProviderSchema,
  name: z.string(),
  displayName: z.string(),
  description: z.string().optional(),
  maxTokens: z.number(),
  inputCostPer1k: z.number(), // USD
  outputCostPer1k: z.number(),
  capabilities: z.array(z.enum([
    "reasoning",
    "coding",
    "creative",
    "fast",
    "vision",
    "tool_use",
    "long_context",
    "json_mode",
  ])),
  contextWindow: z.number(),
  tier: z.enum(["flagship", "balanced", "economy"]),
  deprecated: z.boolean().default(false),
});
export type ModelConfig = z.infer<typeof ModelConfigSchema>;

// ── Agent System ─────────────────────────────────────
export const AgentRoleSchema = z.enum([
  "orchestrator",
  "planner",
  "architect",
  "coder",
  "reviewer",
  "tester",
  "designer",
  "deployer",
  "researcher",
]);
export type AgentRole = z.infer<typeof AgentRoleSchema>;

export const AgentStepSchema = z.object({
  id: z.string(),
  role: AgentRoleSchema,
  model: z.string(),
  prompt: z.string(),
  status: z.enum(["pending", "running", "completed", "failed", "skipped"]),
  output: z.string().optional(),
  tokensUsed: z.number().default(0),
  latencyMs: z.number().optional(),
  startedAt: z.date().optional(),
  completedAt: z.date().optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type AgentStep = z.infer<typeof AgentStepSchema>;

export const AgentRunSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  userId: z.string(),
  prompt: z.string(),
  status: z.enum(["queued", "running", "completed", "failed", "cancelled"]),
  steps: z.array(AgentStepSchema),
  totalTokensUsed: z.number().default(0),
  totalCostUsd: z.number().default(0),
  createdAt: z.date(),
  completedAt: z.date().optional(),
});
export type AgentRun = z.infer<typeof AgentRunSchema>;

// ── Project System ───────────────────────────────────
export const ProjectSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  description: z.string().optional(),
  framework: z.enum([
    "nextjs", "remix", "sveltekit", "astro", "express",
    "fastapi", "nestjs", "tauri", "expo", "custom",
  ]),
  status: z.enum(["draft", "generating", "active", "deployed", "archived"]),
  files: z.array(z.object({
    path: z.string(),
    content: z.string(),
    language: z.string(),
  })).default([]),
  deployedUrl: z.string().optional(),
  githubRepo: z.string().optional(),
  settings: z.record(z.unknown()).default({}),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type Project = z.infer<typeof ProjectSchema>;

// ── Chat / Message System ────────────────────────────
export const MessageRoleSchema = z.enum(["user", "assistant", "system", "tool"]);
export type MessageRole = z.infer<typeof MessageRoleSchema>;

export const ChatMessageSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  role: MessageRoleSchema,
  content: z.string(),
  model: z.string().optional(),
  tokensUsed: z.number().default(0),
  toolCalls: z.array(z.object({
    id: z.string(),
    name: z.string(),
    args: z.record(z.unknown()),
    result: z.unknown().optional(),
  })).optional(),
  annotations: z.array(z.unknown()).optional(),
  createdAt: z.date(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

// ── Ensemble / Multi-LLM ─────────────────────────────
export const EnsembleStrategySchema = z.enum([
  "majority_vote",
  "llm_judge",
  "self_critique",
  "chain_of_thought_merge",
  "best_of_n",
]);
export type EnsembleStrategy = z.infer<typeof EnsembleStrategySchema>;

export const EnsembleConfigSchema = z.object({
  models: z.array(z.string()).min(2).max(5),
  strategy: EnsembleStrategySchema,
  judgeModel: z.string().optional(),
  temperature: z.number().min(0).max(2).default(0.7),
  maxTokens: z.number().default(4096),
});
export type EnsembleConfig = z.infer<typeof EnsembleConfigSchema>;

// ── Usage & Billing ──────────────────────────────────
export const UsageRecordSchema = z.object({
  id: z.string(),
  userId: z.string(),
  model: z.string(),
  provider: LLMProviderSchema,
  inputTokens: z.number(),
  outputTokens: z.number(),
  costUsd: z.number(),
  feature: z.enum(["chat", "agent", "ensemble", "tool", "deploy"]),
  timestamp: z.date(),
});
export type UsageRecord = z.infer<typeof UsageRecordSchema>;

export const SubscriptionTierSchema = z.enum(["free", "pro", "team", "enterprise"]);
export type SubscriptionTier = z.infer<typeof SubscriptionTierSchema>;

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  avatarUrl: z.string().optional(),
  tier: SubscriptionTierSchema.default("free"),
  apiKeys: z.record(z.string()).default({}),
  preferences: z.record(z.unknown()).default({}),
  usageThisMonth: z.number().default(0),
  createdAt: z.date(),
});
export type User = z.infer<typeof UserSchema>;

// ── Knowledge Base ───────────────────────────────────
export const KnowledgeEntrySchema = z.object({
  id: z.string(),
  projectId: z.string(),
  type: z.enum(["document", "code", "url", "note"]),
  content: z.string(),
  embedding: z.array(z.number()).optional(),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.date(),
});
export type KnowledgeEntry = z.infer<typeof KnowledgeEntrySchema>;
