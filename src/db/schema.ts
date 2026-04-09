import {
  pgTable, text, timestamp, jsonb, uuid, integer,
  real, boolean, vector, index, uniqueIndex,
} from "drizzle-orm/pg-core";

// ── Users (synced from Clerk/Supabase) ───────────────
export const users = pgTable("users", {
  id: text("id").primaryKey(), // Clerk user ID
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  tier: text("tier").notNull().default("free"),
  apiKeys: jsonb("api_keys").$type<Record<string, string>>().default({}),
  preferences: jsonb("preferences").$type<Record<string, unknown>>().default({}),
  usageThisMonth: integer("usage_this_month").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ── Projects ─────────────────────────────────────────
export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  description: text("description"),
  framework: text("framework").notNull().default("nextjs"),
  status: text("status").notNull().default("draft"),
  files: jsonb("files").$type<Array<{ path: string; content: string; language: string }>>().default([]),
  deployedUrl: text("deployed_url"),
  githubRepo: text("github_repo"),
  settings: jsonb("settings").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("projects_user_idx").on(t.userId),
  index("projects_status_idx").on(t.status),
]);

// ── Conversations ────────────────────────────────────
export const conversations = pgTable("conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  projectId: uuid("project_id").references(() => projects.id),
  title: text("title").notNull().default("New Conversation"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("conversations_user_idx").on(t.userId),
]);

// ── Messages ─────────────────────────────────────────
export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id),
  role: text("role").notNull(), // user | assistant | system | tool
  content: text("content").notNull(),
  model: text("model"),
  tokensUsed: integer("tokens_used").default(0),
  toolCalls: jsonb("tool_calls").$type<Array<{
    id: string; name: string; args: Record<string, unknown>; result?: unknown;
  }>>(),
  annotations: jsonb("annotations").$type<Array<unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("messages_conversation_idx").on(t.conversationId),
  index("messages_created_idx").on(t.createdAt),
]);

// ── Agent Runs ───────────────────────────────────────
export const agentRuns = pgTable("agent_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id").references(() => projects.id),
  userId: text("user_id").notNull().references(() => users.id),
  prompt: text("prompt").notNull(),
  status: text("status").notNull().default("queued"),
  steps: jsonb("steps").$type<Array<{
    id: string; role: string; model: string; prompt: string;
    status: string; output?: string; tokensUsed: number;
    latencyMs?: number; startedAt?: string; completedAt?: string;
    metadata?: Record<string, unknown>;
  }>>().default([]),
  totalTokensUsed: integer("total_tokens_used").default(0),
  totalCostUsd: real("total_cost_usd").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [
  index("agent_runs_user_idx").on(t.userId),
  index("agent_runs_project_idx").on(t.projectId),
  index("agent_runs_status_idx").on(t.status),
]);

// ── Usage Records ────────────────────────────────────
export const usageRecords = pgTable("usage_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  model: text("model").notNull(),
  provider: text("provider").notNull(),
  inputTokens: integer("input_tokens").notNull(),
  outputTokens: integer("output_tokens").notNull(),
  costUsd: real("cost_usd").notNull(),
  feature: text("feature").notNull(),
  timestamp: timestamp("timestamp", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("usage_user_idx").on(t.userId),
  index("usage_timestamp_idx").on(t.timestamp),
  index("usage_model_idx").on(t.model),
]);

// ── Knowledge Base (with pgvector) ───────────────────
export const knowledgeEntries = pgTable("knowledge_entries", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id").notNull().references(() => projects.id),
  type: text("type").notNull(), // document | code | url | note
  content: text("content").notNull(),
  embedding: vector("embedding", { dimensions: 1536 }),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("knowledge_project_idx").on(t.projectId),
  index("knowledge_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
]);

// ── Model Configs (user overrides) ──────────────────
export const modelConfigs = pgTable("model_configs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  modelId: text("model_id").notNull(),
  enabled: boolean("enabled").default(true),
  priority: integer("priority").default(0),
  customName: text("custom_name"),
  settings: jsonb("settings").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("model_configs_user_model_idx").on(t.userId, t.modelId),
]);

// ── Deployments ──────────────────────────────────────
export const deployments = pgTable("deployments", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id").notNull().references(() => projects.id),
  userId: text("user_id").notNull().references(() => users.id),
  provider: text("provider").notNull(), // vercel | netlify | cloudflare
  status: text("status").notNull().default("pending"),
  url: text("url"),
  commitSha: text("commit_sha"),
  logs: text("logs"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [
  index("deployments_project_idx").on(t.projectId),
]);
