/**
 * ═══════════════════════════════════════════════════════════
 *  NEXUSFORGE ORGANISM — Immune System (Self-Healing)
 * ═══════════════════════════════════════════════════════════
 * 
 * The immune system detects and responds to threats:
 *   - Build failures → auto-diagnose and suggest fixes
 *   - Test failures → analyze and propose patches
 *   - Dependency vulnerabilities → flag and recommend updates
 *   - Code quality degradation → detect and alert
 *   - Performance regressions → measure and warn
 * 
 * Inspired by IBM's Autonomic Computing (self-X properties):
 *   self-healing, self-optimizing, self-configuring, self-protecting
 */

import { Organ } from "../core/organ";
import { readFile } from "fs/promises";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

// ── Types ────────────────────────────────────────────

export type ThreatLevel = "info" | "warning" | "critical";

export interface Threat {
  id: string;
  type: "build" | "test" | "security" | "quality" | "performance" | "dependency";
  level: ThreatLevel;
  message: string;
  file?: string;
  line?: number;
  autoFixable: boolean;
  suggestion: string;
  detectedAt: number;
  resolved: boolean;
  resolvedAt?: number;
}

export interface HealthReport {
  score: number;        // 0-100
  threats: Threat[];
  stats: {
    buildsPassed: number;
    buildsFailed: number;
    testsPassed: number;
    testsFailed: number;
    securityIssues: number;
    lastCheck: number;
  };
  recommendations: string[];
}

// ── Immune System Organ ──────────────────────────────

export class ImmuneSystem extends Organ {
  private threats: Map<string, Threat> = new Map();
  private projectRoot: string = "";
  private healthStats = {
    buildsPassed: 0,
    buildsFailed: 0,
    testsPassed: 0,
    testsFailed: 0,
    securityIssues: 0,
    lastCheck: 0,
  };

  constructor() {
    super({
      name: "immune-system",
      version: "1.0.0",
      description: "Self-healing engine that detects and responds to threats",
      dependencies: ["knowledge-engine", "memory-system"],
      heartbeatIntervalMs: 120_000, // Check every 2 minutes
    });
  }

  // ── Lifecycle ──

  protected async onConfigure(): Promise<string | null> {
    return null;
  }

  protected async onActivate(): Promise<string | null> {
    // React to build events
    this.subscribe("build:failed", async (event) => {
      this.healthStats.buildsFailed++;
      await this.diagnoseBuildFailure(event.payload as { error: string });
    });

    this.subscribe("build:success", () => {
      this.healthStats.buildsPassed++;
    });

    // React to test events
    this.subscribe("test:failed", async (event) => {
      this.healthStats.testsFailed++;
      await this.diagnoseTestFailure(event.payload as { error: string; test: string });
    });

    this.subscribe("test:passed", () => {
      this.healthStats.testsPassed++;
    });

    // React to code changes
    this.subscribe("fs:file-modified", async (event) => {
      const payload = event.payload as { path: string };
      if (payload.path.endsWith("package.json")) {
        await this.checkDependencies();
      }
    });

    return null;
  }

  protected async onDeactivate(): Promise<string | null> {
    return null;
  }

  protected async onCleanup(): Promise<string | null> {
    this.threats.clear();
    return null;
  }

  // ── Set Project Root ───────────────────────────────

  setProjectRoot(root: string) {
    this.projectRoot = root;
  }

  // ── Build Diagnosis ────────────────────────────────

  private async diagnoseBuildFailure(failure: { error: string }) {
    const errorText = failure.error ?? "";
    let suggestion = "Check the build output for details.";
    let file: string | undefined;
    let line: number | undefined;

    // TypeScript errors
    const tsMatch = errorText.match(/(.+?)\((\d+),\d+\): error TS(\d+): (.+)/);
    if (tsMatch) {
      file = tsMatch[1];
      line = parseInt(tsMatch[2]!);
      const code = tsMatch[3];
      const msg = tsMatch[4];
      suggestion = this.getTypeScriptSuggestion(code!, msg!);
    }

    // Import errors
    if (errorText.includes("Cannot find module") || errorText.includes("Module not found")) {
      const modMatch = errorText.match(/Cannot find module ['"]([^'"]+)['"]/);
      if (modMatch) {
        suggestion = `Module '${modMatch[1]}' not found. Run: npm install ${modMatch[1]}`;
      }
    }

    // Syntax errors
    if (errorText.includes("SyntaxError") || errorText.includes("Unexpected token")) {
      suggestion = "Syntax error detected. Check for missing brackets, semicolons, or unclosed strings.";
    }

    this.addThreat({
      type: "build",
      level: "critical",
      message: `Build failed: ${errorText.substring(0, 200)}`,
      file,
      line,
      autoFixable: !!file,
      suggestion,
    });
  }

  private getTypeScriptSuggestion(code: string, message: string): string {
    const suggestions: Record<string, string> = {
      "2304": "Cannot find name. Check imports or variable declarations.",
      "2307": "Cannot find module. Run: npm install <module>",
      "2322": "Type mismatch. Check the expected type vs actual type.",
      "2339": "Property does not exist. Check the type definition.",
      "2345": "Argument type mismatch. Check function signature.",
      "2551": "Did you mean? Check for typos in property/method names.",
      "2769": "No overload matches this call. Check function overloads.",
      "7006": "Parameter implicitly has 'any' type. Add explicit type annotation.",
    };
    return suggestions[code] ?? `TypeScript error TS${code}: ${message}`;
  }

  // ── Test Diagnosis ─────────────────────────────────

  private async diagnoseTestFailure(failure: { error: string; test: string }) {
    const errorText = failure.error ?? "";
    let suggestion = "Review the test output for details.";

    if (errorText.includes("Expected") && errorText.includes("Received")) {
      suggestion = "Assertion mismatch. Check expected vs actual values.";
    } else if (errorText.includes("Timeout")) {
      suggestion = "Test timed out. Check for unresolved promises or increase timeout.";
    } else if (errorText.includes("Cannot read properties of undefined")) {
      suggestion = "Null reference error. Check if the object is properly initialized.";
    } else if (errorText.includes("is not a function")) {
      suggestion = "Method not found. Check if the import is correct or the method exists.";
    }

    this.addThreat({
      type: "test",
      level: "warning",
      message: `Test failed: ${failure.test} — ${errorText.substring(0, 200)}`,
      autoFixable: false,
      suggestion,
    });
  }

  // ── Dependency Security Check ──────────────────────

  async checkDependencies(): Promise<Threat[]> {
    if (!this.projectRoot) return [];

    const threats: Threat[] = [];

    try {
      // Check if package.json exists
      const pkgRaw = await readFile(`${this.projectRoot}/package.json`, "utf-8");
      const pkg = JSON.parse(pkgRaw);

      const allDeps = {
        ...pkg.dependencies,
        ...pkg.devDependencies,
      };

      // Check for known vulnerable patterns
      const knownVulnerable: Record<string, string> = {
        "lodash": "Use lodash-es or individual imports instead",
        "request": "Deprecated. Use fetch or axios instead",
        "node-uuid": "Deprecated. Use crypto.randomUUID() instead",
      };

      for (const [dep, advice] of Object.entries(knownVulnerable)) {
        if (allDeps[dep]) {
          const threat = this.addThreat({
            type: "dependency",
            level: "warning",
            message: `Potentially vulnerable dependency: ${dep}`,
            autoFixable: false,
            suggestion: advice,
          });
          threats.push(threat);
        }
      }

      // Try npm audit if available
      try {
        const { stdout } = await execAsync("npm audit --json 2>/dev/null", {
          cwd: this.projectRoot,
          timeout: 30_000,
        });

        const audit = JSON.parse(stdout);
        if (audit.metadata?.vulnerabilities) {
          const vulns = audit.metadata.vulnerabilities;
          const total = vulns.critical + vulns.high + vulns.moderate;

          if (total > 0) {
            const threat = this.addThreat({
              type: "security",
              level: vulns.critical > 0 ? "critical" : vulns.high > 0 ? "warning" : "info",
              message: `${total} vulnerabilities found (${vulns.critical} critical, ${vulns.high} high)`,
              autoFixable: true,
              suggestion: "Run: npm audit fix",
            });
            threats.push(threat);
            this.healthStats.securityIssues = total;
          }
        }
      } catch {
        // npm audit not available or errored — skip
      }
    } catch {
      // No package.json or parse error
    }

    return threats;
  }

  // ── Run a Health Check ─────────────────────────────

  async runHealthCheck(): Promise<HealthReport> {
    this.healthStats.lastCheck = Date.now();

    // Resolve old threats
    const now = Date.now();
    for (const threat of this.threats.values()) {
      if (!threat.resolved && now - threat.detectedAt > 3600_000) {
        // Auto-resolve threats older than 1 hour
        threat.resolved = true;
        threat.resolvedAt = now;
      }
    }

    const activeThreats = [...this.threats.values()].filter(t => !t.resolved);
    const criticalCount = activeThreats.filter(t => t.level === "critical").length;
    const warningCount = activeThreats.filter(t => t.level === "warning").length;

    // Calculate health score
    const score = Math.max(0, 100 - criticalCount * 30 - warningCount * 10);

    const recommendations: string[] = [];
    if (criticalCount > 0) recommendations.push("Address critical issues immediately");
    if (warningCount > 3) recommendations.push("Review and resolve warnings");
    if (this.healthStats.buildsFailed > this.healthStats.buildsPassed) {
      recommendations.push("Build failure rate is high — investigate root causes");
    }

    this.setMetric("healthScore", score);
    this.setMetric("activeThreats", activeThreats.length);

    if (score < 50) {
      this.emit("health:critical", { score, threats: activeThreats.length });
    } else if (score < 80) {
      this.emit("health:warning", { score, threats: activeThreats.length });
    }

    return {
      score,
      threats: activeThreats,
      stats: { ...this.healthStats },
      recommendations,
    };
  }

  // ── Threat Management ──────────────────────────────

  private addThreat(params: Omit<Threat, "id" | "detectedAt" | "resolved">): Threat {
    const threat: Threat = {
      ...params,
      id: `threat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      detectedAt: Date.now(),
      resolved: false,
    };

    this.threats.set(threat.id, threat);
    this.emit("health:warning", { threat });
    return threat;
  }

  resolveThreat(id: string): boolean {
    const threat = this.threats.get(id);
    if (!threat) return false;

    threat.resolved = true;
    threat.resolvedAt = Date.now();
    this.emit("health:recovered", { threatId: id });
    return true;
  }

  getActiveThreats(): Threat[] {
    return [...this.threats.values()].filter(t => !t.resolved);
  }

  // ── Quick Fixes (auto-healing) ─────────────────────

  async attemptAutoFix(threatId: string): Promise<{ success: boolean; message: string }> {
    const threat = this.threats.get(threatId);
    if (!threat) return { success: false, message: "Threat not found" };
    if (!threat.autoFixable) return { success: false, message: "Not auto-fixable" };

    try {
      switch (threat.type) {
        case "dependency":
          if (threat.suggestion.includes("npm audit fix")) {
            await execAsync("npm audit fix", {
              cwd: this.projectRoot,
              timeout: 60_000,
            });
            threat.resolved = true;
            threat.resolvedAt = Date.now();
            return { success: true, message: "Dependencies fixed via npm audit" };
          }
          break;

        case "build":
          if (threat.suggestion.includes("npm install")) {
            const modMatch = threat.suggestion.match(/npm install (\S+)/);
            if (modMatch) {
              await execAsync(`npm install ${modMatch[1]}`, {
                cwd: this.projectRoot,
                timeout: 60_000,
              });
              threat.resolved = true;
              threat.resolvedAt = Date.now();
              return { success: true, message: `Installed missing module: ${modMatch[1]}` };
            }
          }
          break;
      }

      return { success: false, message: "No auto-fix available for this threat type" };
    } catch (err) {
      return {
        success: false,
        message: `Auto-fix failed: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }
}
