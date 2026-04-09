/**
 * ═══════════════════════════════════════════════════════════
 *  NEXUSFORGE ORGANISM — Supervisor (The Heart)
 * ═══════════════════════════════════════════════════════════
 * 
 * The supervisor is the organism itself. It:
 *   1. Creates and manages all organs
 *   2. Controls lifecycle transitions (configure → activate → ...)
 *   3. Monitors organ health
 *   4. Coordinates inter-organ communication
 *   5. Provides the API for the outside world (chat UI, CLI, etc.)
 * 
 * Inspired by:
 *   - ROS 2 launch system (manages node lifecycle)
 *   - Industrial DCS supervisory control
 *   - Biological organism homeostasis
 */

import { getNervousSystem, NervousSystem } from "../nervous-system/event-bus";
import { Organ, type OrganState } from "./organ";
import { KnowledgeEngine } from "../knowledge/engine";
import { MemorySystem } from "../memory/system";
import { ImmuneSystem } from "../immune-system/defender";
import { FileWatcher } from "../nervous-system/file-watcher";

export interface OrganismStatus {
  state: "booting" | "alive" | "degraded" | "dying" | "dead";
  organs: Array<{
    name: string;
    state: OrganState;
    uptime: number;
    metrics: Record<string, number>;
  }>;
  memoryCount: number;
  healthScore: number;
  uptime: number;
}

export class Organism {
  private nervousSystem: NervousSystem;
  private organs: Map<string, Organ> = new Map();
  private state: OrganismStatus["state"] = "dead";
  private startTime: number = 0;

  // Direct organ access
  readonly knowledge: KnowledgeEngine;
  readonly memory: MemorySystem;
  readonly immune: ImmuneSystem;
  readonly watcher: FileWatcher;

  constructor() {
    this.nervousSystem = getNervousSystem();

    // Create organs
    this.knowledge = new KnowledgeEngine();
    this.memory = new MemorySystem();
    this.immune = new ImmuneSystem();
    this.watcher = new FileWatcher();

    // Register them
    this.organs.set(this.knowledge.config.name, this.knowledge);
    this.organs.set(this.memory.config.name, this.memory);
    this.organs.set(this.immune.config.name, this.immune);
    this.organs.set(this.watcher.config.name, this.watcher);
  }

  // ── Boot the Organism ──────────────────────────────

  async boot(projectRoot?: string): Promise<void> {
    this.state = "booting";
    this.startTime = Date.now();

    this.nervousSystem.emit({
      type: "organism:wake",
      source: "supervisor",
      timestamp: Date.now(),
      payload: { projectRoot },
      priority: "high",
    });

    // Configure all organs
    for (const [name, organ] of this.organs) {
      const ok = await organ.transition("configure");
      if (!ok) {
        console.error(`[Organism] Failed to configure ${name}`);
        this.state = "degraded";
      }
    }

    // Activate all organs
    for (const [name, organ] of this.organs) {
      if (organ.getState() === "inactive") {
        const ok = await organ.transition("activate");
        if (!ok) {
          console.error(`[Organism] Failed to activate ${name}`);
          this.state = "degraded";
        }
      }
    }

    // If we have a project root, index it and watch it
    if (projectRoot) {
      try {
        await this.knowledge.indexProject(projectRoot);
        await this.watcher.watchProject(projectRoot);
        this.immune.setProjectRoot(projectRoot);
      } catch (err) {
        console.error("[Organism] Failed to initialize project:", err);
        this.state = "degraded";
      }
    }

    if (this.state !== "degraded") {
      this.state = "alive";
    }

    // Listen for organ errors
    this.nervousSystem.on("health:critical", () => {
      if (this.state === "alive") this.state = "degraded";
    });
  }

  // ── Shutdown the Organism ──────────────────────────

  async shutdown(): Promise<void> {
    this.state = "dying";

    // Deactivate organs in reverse order
    const organList = [...this.organs.values()].reverse();
    for (const organ of organList) {
      await organ.transition("shutdown").catch(() => {});
    }

    this.nervousSystem.emit({
      type: "organism:sleep",
      source: "supervisor",
      timestamp: Date.now(),
      payload: {},
      priority: "high",
    });

    this.state = "dead";
    this.nervousSystem.shutdown();
  }

  // ── Status ─────────────────────────────────────────

  getStatus(): OrganismStatus {
    const organStatuses = [...this.organs.values()].map(organ => {
      const health = organ.getHealth();
      return {
        name: organ.config.name,
        state: health.state,
        uptime: health.uptime,
        metrics: health.metrics,
      };
    });

    const memoryStats = this.memory.getStats();
    const allHealthy = organStatuses.every(o => o.state === "active");

    return {
      state: this.state === "alive" && !allHealthy ? "degraded" : this.state,
      organs: organStatuses,
      memoryCount: memoryStats.total,
      healthScore: allHealthy ? 100 : 60,
      uptime: Date.now() - this.startTime,
    };
  }

  // ── Agent Context Builder ──────────────────────────
  /**
   * Builds a rich context string for the LLM agent.
   * This is what makes the organism SMARTER than competitors.
   * The agent gets: codebase knowledge + memory + health status.
   */
  async buildAgentContext(projectRoot?: string): Promise<string> {
    const parts: string[] = [];

    // 1. Codebase knowledge
    const summary = this.knowledge.getCodebaseSummary();
    if (summary.totalFiles > 0) {
      parts.push(`## Codebase Overview
- ${summary.totalFiles} files, ${summary.totalSymbols} symbols, ${summary.dependencyEdges} dependencies
- Languages: ${Object.entries(summary.fileTypes).map(([lang, count]) => `${lang} (${count})`).join(", ")}
- Most connected files: ${summary.mostConnected.slice(0, 5).map((f: { file: string }) => f.file).join(", ")}`);
    }

    // 2. Memory context
    const memoryContext = this.memory.getAgentContext();
    if (memoryContext) {
      parts.push(memoryContext);
    }

    // 3. Health status
    const threats = this.immune.getActiveThreats();
    if (threats.length > 0) {
      parts.push(`## Active Issues
${threats.map((t: { level: string; message: string; suggestion: string }) => `- [${t.level.toUpperCase()}] ${t.message} → ${t.suggestion}`).join("\n")}`);
    }

    // 4. If we have a project root, find relevant symbols for the context
    if (projectRoot) {
      const symbols = this.knowledge.searchSymbols(/^(use|create|build|setup|config)/);
      if (symbols.length > 0) {
        parts.push(`## Key Entry Points
${symbols.slice(0, 10).map((s: { name: string; kind: string; file: string; line: number; exported: boolean }) => `- ${s.name} (${s.kind}) in ${s.file}:${s.line}`).join("\n")}`);
      }
    }

    return parts.join("\n\n");
  }

  // ── Query Helpers ──────────────────────────────────

  /** Ask the organism a question about the codebase */
  async query(question: string): Promise<string> {
    const parts: string[] = [];

    // Search for relevant symbols
    const symbols = this.knowledge.searchSymbols(question);
    if (symbols.length > 0) {
      parts.push(`Found ${symbols.length} matching symbols:\n${
        symbols.slice(0, 10).map((s: { name: string; kind: string; file: string; line: number; exported: boolean }) =>
          `- ${s.name} (${s.kind}) at ${s.file}:${s.line}${s.exported ? " [exported]" : ""}`
        ).join("\n")
      }`);
    }

    // Search memory
    const memories = this.memory.recall({ search: question, limit: 5 });
    if (memories.length > 0) {
      parts.push(`Relevant memories:\n${
        memories.map((m: { type: string; content: string }) => `- [${m.type}] ${m.content}`).join("\n")
      }`);
    }

    if (parts.length === 0) {
      return "No relevant information found. Try indexing the project first.";
    }

    this.nervousSystem.emit({
      type: "knowledge:query",
      source: "supervisor",
      timestamp: Date.now(),
      payload: { question, resultsFound: parts.length },
      priority: "low",
    });

    return parts.join("\n\n");
  }

  getNervousSystem(): NervousSystem {
    return this.nervousSystem;
  }
}

// ── Singleton ────────────────────────────────────────

let _organism: Organism | null = null;

export function getOrganism(): Organism {
  if (!_organism) {
    _organism = new Organism();
  }
  return _organism;
}
