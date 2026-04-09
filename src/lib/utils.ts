import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export function formatCost(usd: number): string {
  if (usd < 0.01) return `$${(usd * 1000).toFixed(2)}m`;
  return `$${usd.toFixed(4)}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60_000).toFixed(1)}m`;
}

export function truncate(str: string, len: number): string {
  if (str.length <= len) return str;
  return str.slice(0, len - 3) + "...";
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  ms: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function getLanguageFromPath(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase();
  const map: Record<string, string> = {
    ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript",
    py: "python", rs: "rust", go: "go", rb: "ruby", java: "java",
    css: "css", scss: "scss", html: "html", json: "json", md: "markdown",
    sql: "sql", sh: "bash", yml: "yaml", yaml: "yaml", toml: "toml",
    env: "properties", dockerfile: "dockerfile",
  };
  return map[ext ?? ""] ?? "text";
}

export function getModelColor(modelId: string): string {
  if (modelId.includes("claude")) return "#D97706";
  if (modelId.includes("gpt") || modelId.includes("o1") || modelId.includes("o3")) return "#10B981";
  if (modelId.includes("gemini")) return "#3B82F6";
  if (modelId.includes("grok")) return "#EF4444";
  if (modelId.includes("deepseek")) return "#8B5CF6";
  if (modelId.includes("mistral")) return "#F97316";
  if (modelId.includes("llama")) return "#06B6D4";
  return "#6B7280";
}

export function getModelProvider(modelId: string): string {
  if (modelId.includes("claude")) return "Anthropic";
  if (modelId.includes("gpt") || modelId.includes("o1") || modelId.includes("o3")) return "OpenAI";
  if (modelId.includes("gemini")) return "Google";
  if (modelId.includes("grok")) return "xAI";
  if (modelId.includes("deepseek")) return "DeepSeek";
  if (modelId.includes("mistral")) return "Mistral";
  if (modelId.includes("llama")) return "Meta/Groq";
  return "Unknown";
}
