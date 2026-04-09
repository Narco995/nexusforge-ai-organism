/**
 * ═══════════════════════════════════════════════════════════
 *  NEXUSFORGE ORGANISM — Memory System (The Soul)
 * ═══════════════════════════════════════════════════════════
 * 
 * The organism remembers. Every session builds on the last.
 * 
 * Three memory types (inspired by human cognition):
 *   1. Episodic  — what happened (events, decisions, outcomes)
 *   2. Semantic  — what we know (patterns, preferences, facts)
 *   3. Procedural — how we do things (effective strategies)
 * 
 * Memories decay over time (like humans). Frequently accessed
 * memories strengthen. Forgotten ones fade.
 */

import { Organ } from "../core/organ";

// ── Types ────────────────────────────────────────────

export type MemoryType = "episodic" | "semantic" | "procedural";

export interface Memory {
  id: string;
  type: MemoryType;
  content: string;
  tags: string[];
  importance: number;     // 0-1, how critical is this memory
  confidence: number;     // 0-1, how sure are we
  accessCount: number;    // How many times retrieved
  strength: number;       // 0-1, decays over time, boosts on access
  createdAt: number;
  lastAccessed: number;
  expiresAt?: number;     // Optional TTL
  source: string;         // Where this memory came from
  metadata: Record<string, unknown>;
}

export interface MemoryQuery {
  type?: MemoryType;
  tags?: string[];
  search?: string;        // Simple text search
  minConfidence?: number;
  minStrength?: number;
  limit?: number;
  sortBy?: "importance" | "recency" | "strength" | "relevance";
}

export interface MemoryStats {
  total: number;
  byType: Record<MemoryType, number>;
  avgStrength: number;
  avgConfidence: number;
  oldestMemory: number;
  newestMemory: number;
}

// ── Memory System Organ ──────────────────────────────

export class MemorySystem extends Organ {
  private memories: Map<string, Memory> = new Map();
  private decayIntervalMs = 300_000; // 5 minutes
  private decayTimer: ReturnType<typeof setInterval> | null = null;
  private minStrengthThreshold = 0.05; // Below this, memory is forgotten

  constructor() {
    super({
      name: "memory-system",
      version: "1.0.0",
      description: "Persistent memory that learns and grows across sessions",
      heartbeatIntervalMs: 60_000,
    });
  }

  // ── Lifecycle ──

  protected async onConfigure(): Promise<string | null> {
    return null;
  }

  protected async onActivate(): Promise<string | null> {
    // Start memory decay cycle
    this.decayTimer = setInterval(() => this.decay(), this.decayIntervalMs);

    // Listen for significant events and store memories
    this.subscribe("agent:decision-made", (event) => {
      this.remember({
        type: "episodic",
        content: `Decision: ${JSON.stringify(event.payload)}`,
        tags: ["decision", "agent"],
        importance: 0.6,
        source: event.source,
      });
    });

    this.subscribe("agent:task-completed", (event) => {
      this.remember({
        type: "episodic",
        content: `Task completed: ${JSON.stringify(event.payload)}`,
        tags: ["task", "success"],
        importance: 0.5,
        source: event.source,
      });
    });

    this.subscribe("agent:task-failed", (event) => {
      this.remember({
        type: "episodic",
        content: `Task failed: ${JSON.stringify(event.payload)}`,
        tags: ["task", "failure", "important"],
        importance: 0.8,
        source: event.source,
      });
    });

    this.subscribe("code:dependency-changed", (event) => {
      this.remember({
        type: "semantic",
        content: `Dependency changed: ${JSON.stringify(event.payload)}`,
        tags: ["dependency", "architecture"],
        importance: 0.4,
        source: event.source,
      });
    });

    this.subscribe("health:critical", (event) => {
      this.remember({
        type: "episodic",
        content: `Critical health event: ${JSON.stringify(event.payload)}`,
        tags: ["health", "critical"],
        importance: 0.9,
        source: event.source,
      });
    });

    return null;
  }

  protected async onDeactivate(): Promise<string | null> {
    if (this.decayTimer) {
      clearInterval(this.decayTimer);
      this.decayTimer = null;
    }
    return null;
  }

  protected async onCleanup(): Promise<string | null> {
    this.memories.clear();
    return null;
  }

  // ── Core: Remember ─────────────────────────────────

  remember(params: {
    type: MemoryType;
    content: string;
    tags?: string[];
    importance?: number;
    confidence?: number;
    expiresInMs?: number;
    source?: string;
    metadata?: Record<string, unknown>;
  }): Memory {
    // Check for duplicate memories
    const existing = this.findSimilar(params.content, params.type);
    if (existing.length > 0) {
      // Strengthen existing memory instead of creating duplicate
      const mem = existing[0]!;
      mem.strength = Math.min(1, mem.strength + 0.15);
      mem.accessCount++;
      mem.lastAccessed = Date.now();
      mem.importance = Math.max(mem.importance, params.importance ?? 0.5);
      this.emit("memory:stored", { id: mem.id, action: "strengthened" });
      return mem;
    }

    const memory: Memory = {
      id: this.generateId(),
      type: params.type,
      content: params.content,
      tags: params.tags ?? [],
      importance: params.importance ?? 0.5,
      confidence: params.confidence ?? 0.8,
      accessCount: 0,
      strength: 0.8, // New memories start strong
      createdAt: Date.now(),
      lastAccessed: Date.now(),
      expiresAt: params.expiresInMs ? Date.now() + params.expiresInMs : undefined,
      source: params.source ?? "manual",
      metadata: params.metadata ?? {},
    };

    this.memories.set(memory.id, memory);
    this.setMetric("totalMemories", this.memories.size);
    this.emit("memory:stored", { id: memory.id, type: memory.type });

    return memory;
  }

  // ── Core: Recall ───────────────────────────────────

  recall(query: MemoryQuery): Memory[] {
    let results = [...this.memories.values()];

    // Filter by type
    if (query.type) {
      results = results.filter(m => m.type === query.type);
    }

    // Filter by tags
    if (query.tags && query.tags.length > 0) {
      results = results.filter(m =>
        query.tags!.some(tag => m.tags.includes(tag))
      );
    }

    // Filter by text search
    if (query.search) {
      const searchLower = query.search.toLowerCase();
      results = results.filter(m =>
        m.content.toLowerCase().includes(searchLower) ||
        m.tags.some(t => t.toLowerCase().includes(searchLower))
      );
    }

    // Filter by confidence
    if (query.minConfidence) {
      results = results.filter(m => m.confidence >= query.minConfidence!);
    }

    // Filter by strength
    if (query.minStrength) {
      results = results.filter(m => m.strength >= query.minStrength!);
    }

    // Remove expired memories
    const now = Date.now();
    results = results.filter(m => !m.expiresAt || m.expiresAt > now);

    // Sort
    switch (query.sortBy) {
      case "importance":
        results.sort((a, b) => b.importance - a.importance);
        break;
      case "recency":
        results.sort((a, b) => b.lastAccessed - a.lastAccessed);
        break;
      case "strength":
        results.sort((a, b) => b.strength - a.strength);
        break;
      default:
        // Composite score: importance * strength * confidence
        results.sort((a, b) => {
          const scoreA = a.importance * a.strength * a.confidence;
          const scoreB = b.importance * b.strength * b.confidence;
          return scoreB - scoreA;
        });
    }

    // Boost accessed memories
    for (const mem of results.slice(0, query.limit ?? results.length)) {
      mem.accessCount++;
      mem.lastAccessed = now;
      mem.strength = Math.min(1, mem.strength + 0.05); // Strengthen on access
    }

    if (results.length > 0) {
      this.emit("memory:retrieved", { count: results.length, query: query.search });
    }

    return query.limit ? results.slice(0, query.limit) : results;
  }

  // ── Convenience: Remember a Pattern ────────────────

  learnPattern(pattern: string, context: string, confidence = 0.7) {
    return this.remember({
      type: "procedural",
      content: pattern,
      tags: ["pattern", "strategy"],
      importance: 0.7,
      confidence,
      metadata: { context },
      source: "learned",
    });
  }

  // ── Convenience: Remember User Preference ──────────

  learnPreference(key: string, value: string) {
    return this.remember({
      type: "semantic",
      content: `User prefers ${key}: ${value}`,
      tags: ["preference", key],
      importance: 0.6,
      confidence: 0.9,
      source: "user",
      metadata: { key, value },
    });
  }

  // ── Convenience: Remember a Mistake ────────────────

  learnFromMistake(mistake: string, correction: string) {
    return this.remember({
      type: "procedural",
      content: `MISTAKE: ${mistake} → CORRECTION: ${correction}`,
      tags: ["mistake", "correction", "important"],
      importance: 0.9,
      confidence: 0.95,
      source: "experience",
    });
  }

  // ── Get Context for Agent (summarized) ─────────────

  getAgentContext(): string {
    const recent = this.recall({ sortBy: "importance", limit: 20, minStrength: 0.2 });
    if (recent.length === 0) return "";

    const lines = ["## Relevant Memories"];

    const preferences = recent.filter(m => m.tags.includes("preference"));
    const patterns = recent.filter(m => m.type === "procedural");
    const mistakes = recent.filter(m => m.tags.includes("mistake"));
    const recentEvents = recent.filter(m => m.type === "episodic").slice(0, 5);

    if (preferences.length > 0) {
      lines.push("\n### User Preferences");
      for (const p of preferences) lines.push(`- ${p.content}`);
    }

    if (patterns.length > 0) {
      lines.push("\n### Learned Patterns");
      for (const p of patterns) lines.push(`- ${p.content}`);
    }

    if (mistakes.length > 0) {
      lines.push("\n### Mistakes to Avoid");
      for (const m of mistakes) lines.push(`- ${m.content}`);
    }

    if (recentEvents.length > 0) {
      lines.push("\n### Recent Context");
      for (const e of recentEvents) lines.push(`- ${e.content}`);
    }

    return lines.join("\n");
  }

  // ── Memory Decay & Consolidation ───────────────────

  private decay() {
    const now = Date.now();
    const decayRate = 0.02; // How much strength is lost per cycle
    const toDelete: string[] = [];

    for (const [id, mem] of this.memories) {
      // Skip recently accessed memories (they resist decay)
      const timeSinceAccess = now - mem.lastAccessed;
      if (timeSinceAccess < this.decayIntervalMs * 2) continue;

      // Important memories decay slower
      const adjustedDecay = decayRate * (1 - mem.importance * 0.5);
      mem.strength = Math.max(0, mem.strength - adjustedDecay);

      // Forget weak memories
      if (mem.strength < this.minStrengthThreshold) {
        toDelete.push(id);
      }
    }

    for (const id of toDelete) {
      this.memories.delete(id);
    }

    if (toDelete.length > 0) {
      this.emit("memory:consolidated", {
        forgotten: toDelete.length,
        remaining: this.memories.size,
      });
    }

    this.setMetric("totalMemories", this.memories.size);
  }

  // ── Stats ──────────────────────────────────────────

  getStats(): MemoryStats {
    const memories = [...this.memories.values()];
    const byType: Record<MemoryType, number> = { episodic: 0, semantic: 0, procedural: 0 };
    let totalStrength = 0;
    let totalConfidence = 0;
    let oldest = Date.now();
    let newest = 0;

    for (const m of memories) {
      byType[m.type]++;
      totalStrength += m.strength;
      totalConfidence += m.confidence;
      if (m.createdAt < oldest) oldest = m.createdAt;
      if (m.createdAt > newest) newest = m.createdAt;
    }

    return {
      total: memories.length,
      byType,
      avgStrength: memories.length > 0 ? totalStrength / memories.length : 0,
      avgConfidence: memories.length > 0 ? totalConfidence / memories.length : 0,
      oldestMemory: oldest,
      newestMemory: newest,
    };
  }

  // ── Utilities ──────────────────────────────────────

  private findSimilar(content: string, type: MemoryType): Memory[] {
    const contentLower = content.toLowerCase().substring(0, 100);
    return [...this.memories.values()].filter(m =>
      m.type === type &&
      m.content.toLowerCase().substring(0, 100) === contentLower
    );
  }

  private generateId(): string {
    return `mem_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }

  // ── Serialization (for persistence) ────────────────

  toJSON(): Memory[] {
    return [...this.memories.values()];
  }

  fromJSON(data: Memory[]) {
    this.memories.clear();
    for (const mem of data) {
      this.memories.set(mem.id, mem);
    }
    this.setMetric("totalMemories", this.memories.size);
  }
}
